---
name: break-it
description: Try to break a finished change by running it, and keep only the findings a run proves. Use after code-review when a change touches money, logins, permissions or stored data, when a small diff looks too safe, or when the user asks to stress-test a change or asks what it could break.
---

# Break It

`code-review` reads the diff. This skill **attacks** it: a finding counts only when a command shows the wrong behaviour.

Run it in a session that did not write the change. If this session wrote it, hand the whole job to a sub-agent with a fresh context window. The branch under attack stays as you found it: report findings, and leave the fixes to the author.

## 1. Pin the target

Settle three things before attacking:

- The **diff**: `git diff --merge-base <fixed-point>`. Use the fixed point the user gave, otherwise the default branch. Stop if the diff is empty.
- The **promises**: every statement in the spec or ticket that must be true once this change is in. With no spec, take them from the commits and say so.
- The **load-bearing fact**: the one thing that makes this change safe, such as "only the owner can reach this line". If it is false, most of the change is wrong, so it gets attacked first.

Done when each promise is written as something a command could show to be false.

## 2. Attack from four sides

Start one sub-agent per angle, in parallel, each with a fresh context window and its own worktree at the exact commit. Skip an angle only when the change cannot touch it, and say which you skipped.

- **Promises**: make each promise false with valid but awkward input. Empty, huge, missing, duplicated, already changed.
- **People**: be the wrong person. No login, an expired login, another user, another role, someone else's id in the path or the body.
- **Timing**: do it twice, at the same moment, out of order, or stop it halfway. For anything counted or sold, race for the last one.
- **Reach**: break something outside the diff. Other callers, the API contract, stored data in the old shape, the client that is live now.

Give each the diff command, the promises, the load-bearing fact, how to start the app, and this brief:

> Break this change from the angle named above. Run the real code: a failing test, a script, or requests to the running app. For each finding, give a title, the exact command, what it printed, and what the spec requires instead. Report only what you ran. Finding nothing is a valid result: list what you tried.

## 3. Reproduce

Run each finding's command yourself. Keep it when you see the same wrong behaviour and it breaks a promise. Drop the rest. Merge findings with one root cause.

Done when every finding is kept or dropped by a run of your own.

## 4. Report

- **Findings**, worst first: the command, its output, and the promise it breaks. Say what a user would notice.
- **Held**: the attacks that failed, one line each, with the load-bearing fact first.
- **Not tested**: the angles or promises you could not run, and why.

When a finding is kept, tell the author to add its command as a failing test before fixing it.
