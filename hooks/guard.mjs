// Checks each shell command an agent wants to run. It prevents mistakes. It is
// not a security boundary: a command built at run time, or a script, gets past it.
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { basename } from "node:path";
import { pathToFileURL } from "node:url";

const deny = (reason) => ({ decision: "deny", reason });
const ask = (reason) => ({ decision: "ask", reason });
const MAIN = new Set(["main", "master"]);
const OPERATORS = new Set([";", "&", "|", "&&", "||", "\n", "(", ")"]);
const SCRATCH = /^(\/tmp\/.|\/var\/tmp\/.|(\.\/)?(node_modules|dist|build|coverage|\.next|\.turbo|\.cache)(\/|$))/;

// Splits a command line into simple commands, each a list of words, honouring
// quotes. Heredoc bodies are dropped unless they are fed to a shell.
export function parse(line) {
  const commands = [[]];
  let word = null;
  const end = () => {
    if (word !== null) commands.at(-1).push(word);
    word = null;
  };
  const text = line.replace(/\\\n/g, "").replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$)/g, "$3");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "'") {
      const close = text.indexOf("'", i + 1);
      word = (word ?? "") + text.slice(i + 1, close < 0 ? undefined : close);
      i = close < 0 ? text.length : close;
    } else if (c === '"') {
      word ??= "";
      while (++i < text.length && text[i] !== '"') word += text[i] === "\\" ? text[++i] ?? "" : text[i];
    } else if (c === "\\") {
      word = (word ?? "") + (text[++i] ?? "");
    } else if (c === "#" && word === null) {
      while (i + 1 < text.length && text[i + 1] !== "\n") i++;
    } else if (OPERATORS.has(c)) {
      end();
      if (commands.at(-1).length) commands.push([]);
    } else if (/\s/.test(c)) end();
    else word = (word ?? "") + c;
  }
  end();
  return commands.filter((c) => c.length);
}

// Drops leading VAR=value and wrappers such as sudo, so the real command is first.
function unwrap(words) {
  let w = [...words];
  for (;;) {
    if (/^\w+=/.test(w[0] ?? "")) w = w.slice(1);
    else if (["then", "do", "else", "if", "while", "until", "!", "{", "time", "exec", "command", "nohup", "builtin"].includes(w[0])) w = w.slice(1);
    else if (["sudo", "env", "nice", "timeout", "xargs"].includes(basename(w[0] ?? ""))) {
      w = w.slice(1);
      while (/^(-|\w+=|\d+[smh]?$)/.test(w[0] ?? "")) w = w.slice(1);
    } else return w;
  }
}

const hasShort = (args, letter) => args.some((a) => /^-[a-zA-Z]+$/.test(a) && a.includes(letter));

function git(args, context) {
  let dir = context.cwd;
  while (args[0]?.startsWith("-")) {
    if (args[0] === "-C") dir = args[1]?.startsWith("/") ? args[1] : `${dir}/${args[1]}`;
    args = args.slice(["-C", "-c", "--git-dir", "--work-tree"].includes(args[0]) ? 2 : 1);
  }
  const [sub, ...rest] = args;
  const paths = rest.filter((a) => !a.startsWith("-"));
  if (sub === "push") {
    if (rest.includes("--dry-run") || hasShort(rest, "n")) return null;
    if (rest.some((a) => a === "--force" || a === "--mirror") || hasShort(rest, "f") || paths.slice(1).some((r) => r.startsWith("+"))) {
      return deny("Force-pushing rewrites history other people and agents rely on. Push a new commit instead.");
    }
    const targets = paths.slice(1).map((r) => r.split(":").at(-1).replace("refs/heads/", ""));
    if (targets.some((t) => MAIN.has(t))) return deny("Changes reach the main branch through a pull request that the owner merges.");
    if (rest.includes("--all") || ((!targets.length || targets.includes("HEAD")) && !rest.includes("--tags") && MAIN.has(context.branch(dir)))) {
      return deny("This would push the main branch. Make a feature branch and open a pull request.");
    }
    if (rest.includes("--delete") || hasShort(rest, "d") || paths.slice(1).some((r) => r.startsWith(":"))) return ask("This deletes a branch on the remote.");
    if (rest.some((a) => a.startsWith("--force-with-lease"))) return ask("This replaces the branch's history on the remote.");
  }
  if (sub === "reset" && rest.includes("--hard")) return ask("This throws away uncommitted work.");
  if (sub === "clean" && (hasShort(rest, "f") || rest.includes("--force")) && !hasShort(rest, "n")) return ask("This deletes files git does not have a copy of.");
  if (sub === "branch" && (hasShort(rest, "D") || (rest.includes("--delete") && rest.includes("--force")))) return ask("This can delete commits that were never merged.");
  if (sub === "checkout" && (rest.includes("--") || rest.includes(".") || hasShort(rest, "f") || rest.includes("--force"))) return ask("This throws away uncommitted changes.");
  if (sub === "restore" && !(rest.includes("--staged") && !rest.includes("--worktree"))) return ask("This throws away uncommitted changes.");
  if (sub === "stash" && ["drop", "clear"].includes(rest[0])) return ask("This deletes stashed work.");
  if (sub === "worktree" && rest[0] === "remove" && (rest.includes("--force") || hasShort(rest, "f"))) return ask("This deletes a worktree with unsaved work in it.");
  return null;
}

function judge(words, context, depth) {
  const [first, ...args] = unwrap(words);
  if (!first) return null;
  const name = basename(first);
  if (name === "git") return git(args, context);
  if (["bash", "sh", "zsh", "dash"].includes(name)) {
    const at = args.findIndex((a) => /^-[a-z]*c$/.test(a));
    return at >= 0 && depth < 3 ? check(args[at + 1] ?? "", context, depth + 1) : null;
  }
  if (name === "eval") return depth < 3 ? check(args.join(" "), context, depth + 1) : null;
  if (name === "gh") {
    const plain = args.filter((a, i) => !a.startsWith("-") && !["-R", "--repo", "--hostname"].includes(args[i - 1]));
    if (plain[0] === "pr" && plain[1] === "merge") return deny("Only the owner merges.");
    if (plain[0] === "api" && /\/merge$|mergePullRequest|\/rulesets|\/protection/.test(args.join(" ")) && /(-X|--method)[ =]?(PUT|POST|PATCH|DELETE)|graphql|(^| )(-f|-F|--input)/.test(args.join(" "))) {
      return deny("Only the owner merges, or changes the branch rules.");
    }
    if (plain[0] === "repo" && ["delete", "archive"].includes(plain[1])) return deny("Only the owner deletes or archives a repo.");
    return null;
  }
  if (name === "rm" && (hasShort(args, "r") || hasShort(args, "R") || args.includes("--recursive"))) {
    const targets = args.filter((a) => !a.startsWith("-"));
    if (targets.some((t) => /^(\/|~|\$HOME|\$\{HOME\})\/?\*?$/.test(t))) return deny("This would delete the whole disk or home folder.");
    if (targets.some((t) => !SCRATCH.test(t) || t.includes(".."))) return ask("This deletes a folder for good.");
    return null;
  }
  if (["psql", "mysql", "mariadb", "sqlite3", "mongosh", "mongo"].includes(name) &&
      /\b(drop\s+(table|database|schema|collection)|truncate|delete\s+from)\b|\.(drop|dropDatabase|deleteMany|deleteOne|remove)\s*\(/i.test(args.join(" "))) {
    return ask("This deletes stored data.");
  }
  if (name === "dropdb" || (args.includes("migrate") && args.includes("reset"))) return ask("This wipes a database.");
  return null;
}

// The strictest answer for a whole command line, or null when it is fine.
export function check(line, context, depth = 0) {
  const answers = parse(line).map((words) => judge(words, context, depth)).filter(Boolean);
  return answers.find((a) => a.decision === "deny") ?? answers[0] ?? null;
}

export function currentBranch(dir) {
  try {
    return execFileSync("git", ["-C", dir, "symbolic-ref", "--short", "-q", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const answer = check(input.tool_input?.command ?? "", { cwd: input.cwd ?? process.cwd(), branch: currentBranch });
  if (answer) {
    console.log(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: answer.decision,
        permissionDecisionReason: `Factory guard: ${answer.reason}`,
      },
    }));
  }
}
