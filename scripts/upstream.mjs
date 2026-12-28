// Keeps Matt Pocock's skills identical to his repo.
//   node scripts/upstream.mjs check          fail if any vendored file was edited
//   node scripts/upstream.mjs diff [ref]     show what an update would change
//   node scripts/upstream.mjs update [ref]   take that version
// `ref` is a commit, tag or branch. The default is his main branch.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCK = join(ROOT, "upstream.json");
const lock = JSON.parse(readFileSync(LOCK, "utf8"));
const vendored = Object.keys(lock.skills).map((s) => s.split("/")[1]);

function files(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]))
    .sort();
}

function hash(dir) {
  const h = createHash("sha256");
  for (const f of files(dir)) h.update(relative(dir, f).replaceAll("\\", "/")).update("\0").update(readFileSync(f)).update("\0");
  return h.digest("hex");
}

const local = (name) => join(ROOT, "skills", "matt-pocock", name);

function check() {
  const problems = [];
  for (const [path, want] of Object.entries(lock.skills)) {
    const dir = local(path.split("/")[1]);
    if (!existsSync(dir)) problems.push(`${path} is missing.`);
    else if (hash(dir) !== want) problems.push(`${path} was edited here. Undo it, or put the change in a skill of your own.`);
  }
  for (const name of readdirSync(join(ROOT, "skills", "matt-pocock"))) {
    if (!vendored.includes(name)) problems.push(`skills/matt-pocock/${name} is not in upstream.json. Your own skills go in skills/factory/.`);
  }
  if (problems.length) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  console.log(`${vendored.length} skills match ${lock.repo} at ${lock.commit.slice(0, 7)}.`);
}

function withUpstream(ref, use) {
  const dir = mkdtempSync(join(tmpdir(), "upstream-"));
  const git = (...args) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" }).trim();
  try {
    git("init", "-q");
    git("fetch", "-q", "--depth", "1", lock.repo, ref);
    git("-c", "advice.detachedHead=false", "checkout", "-q", "FETCH_HEAD");
    use(dir, git("rev-parse", "HEAD"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function diff(ref) {
  withUpstream(ref, (dir, commit) => {
    console.log(`${lock.commit.slice(0, 7)} -> ${commit.slice(0, 7)}`);
    for (const path of Object.keys(lock.skills)) {
      const theirs = join(dir, "skills", path);
      if (!existsSync(theirs)) {
        console.log(`\n${path}: removed or moved upstream`);
        continue;
      }
      try {
        execFileSync("git", ["--no-pager", "diff", "--no-index", "--", local(path.split("/")[1]), theirs], { stdio: ["ignore", "inherit", "inherit"] });
      } catch (e) {
        if (e.signal === "SIGPIPE") return; // the reader, such as `head`, closed early
        if (e.status !== 1) throw e; // 1 only means "there are differences"
      }
    }
    const shipped = JSON.parse(readFileSync(join(dir, ".claude-plugin", "plugin.json"), "utf8")).skills.map((s) => s.replace("./skills/", ""));
    const added = shipped.filter((s) => !(s in lock.skills));
    if (added.length) console.log(`\nNew upstream, not in this repo: ${added.join(", ")}`);
  });
}

function update(ref) {
  withUpstream(ref, (dir, commit) => {
    const gone = Object.keys(lock.skills).filter((p) => !existsSync(join(dir, "skills", p, "SKILL.md")));
    if (gone.length) {
      console.error(`Moved or removed upstream: ${gone.join(", ")}. Fix those lines in upstream.json first. Nothing was changed.`);
      process.exit(1);
    }
    for (const path of Object.keys(lock.skills)) {
      const to = local(path.split("/")[1]);
      rmSync(to, { recursive: true, force: true });
      cpSync(join(dir, "skills", path), to, { recursive: true });
      lock.skills[path] = hash(to);
    }
    cpSync(join(dir, "LICENSE"), join(ROOT, "licenses", "mattpocock-skills.txt"));
    lock.commit = commit;
    writeFileSync(LOCK, JSON.stringify(lock, null, 2) + "\n");
    console.log(`Now at ${commit.slice(0, 7)}. Read the diff before you commit it.`);
  });
}

const [command, ref = "HEAD"] = process.argv.slice(2);
const run = { check, diff: () => diff(ref), update: () => update(ref) }[command];
if (!run) {
  console.error("Use: check, diff [ref], or update [ref].");
  process.exit(1);
}
run();
