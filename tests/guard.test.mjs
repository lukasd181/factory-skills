import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { check } from "../hooks/guard.mjs";

const on = (branch) => ({ cwd: "/repo", branch: (dir) => (dir === "/repo/other" ? "main" : branch) });
const cases = {
  deny: [
    "git push --force", "git push -f origin feature", "git push -uf origin feature", "git push origin +feature",
    "git push origin main", "git push origin HEAD:main", "git push origin x:refs/heads/master", "git push --all origin",
    "git -C other push", "cd x && git push --force", "GIT_SSH=1 git push -f", "sudo git push --force",
    'bash -c "git push --force"', "git status; git push origin master", "git push \\\n  --force",
    "gh pr merge 12 --squash", "gh -R a/b pr merge 12", "gh api -X PUT repos/a/b/pulls/1/merge", "gh api repos/a/b/rulesets --method POST --input x.json",
    "gh repo delete a/b", "rm -rf /", "rm -rf ~", 'rm -rf "$HOME"', "if true; then git push --force; fi",
    "/usr/bin/git push --force", "echo ok | xargs -n 1 git push --force", "(git push origin main)",
  ],
  ask: [
    "git reset --hard HEAD~1", "git clean -fd", "git branch -D old", "git checkout -- .", "git checkout .", "git restore src",
    "git stash drop", "git worktree remove --force x", "git push origin --delete old", "git push origin :old", "git push --force-with-lease origin x",
    "rm -rf src", "rm -r /tmp/../etc", "rm -rf node_modules src", 'psql -c "DELETE FROM users"', 'mongosh --eval "db.users.drop()"',
    "npx prisma migrate reset", "dropdb app",
  ],
  allow: [
    "git push", "git push -u origin feature", "git push origin HEAD", "git push --tags", "git push --dry-run --force", "git status",
    "git restore --staged a.js", "git clean -nd", "git checkout -b fix/main-page", "git push origin fix/main", "git branch -d done",
    "rm file.txt", "rm -rf node_modules dist", "rm -rf /tmp/work", "gh pr create --title 'merge main'", "gh pr view 3", "gh api repos/a/b/pulls",
    'git commit -m "stop git push --force from working"', "echo 'rm -rf /'", "grep -r 'git push --force' docs", "npm test",
    "cat <<'EOF' > notes.md\ngit push --force\nEOF", 'psql -c "SELECT 1"', "# git push --force",
  ],
};

for (const [want, commands] of Object.entries(cases)) {
  for (const command of commands) {
    test(`${want}: ${JSON.stringify(command)}`, () => {
      assert.equal(check(command, on("feature"))?.decision ?? "allow", want);
    });
  }
}

test("a plain push from the main branch is denied", () => {
  for (const command of ["git push", "git push origin", "git push origin HEAD"]) {
    assert.equal(check(command, on("main"))?.decision, "deny", command);
  }
});

test("the hook speaks Claude Code's format, also through a link", () => {
  const hook = fileURLToPath(new URL("../hooks/guard.mjs", import.meta.url));
  const repo = mkdtempSync(join(tmpdir(), "guard-"));
  execFileSync("git", ["init", "-q", "-b", "main", repo]);
  const link = join(repo, "guard-link.mjs");
  symlinkSync(hook, link);
  for (const file of [hook, link]) {
    const run = (command) => spawnSync(process.execPath, [file], { input: JSON.stringify({ cwd: repo, tool_name: "Bash", tool_input: { command } }), encoding: "utf8" });
    const blocked = run("git push");
    assert.equal(blocked.status, 0);
    assert.equal(JSON.parse(blocked.stdout).hookSpecificOutput.permissionDecision, "deny", file);
    assert.equal(run("ls").stdout, "");
  }
});
