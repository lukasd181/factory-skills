---
name: ship
description: Test the exact commit, push the branch, and open a pull request for you to merge.
disable-model-invocation: true
---

# Ship

Take this branch to an open pull request whose checks passed on the **exact commit** that was pushed. The user merges it.

## 1. Get ready

- You are on a feature branch and everything that belongs to the change is committed. Ask about any file you cannot explain.
- Fetch, then merge the current default branch from the remote into this one.
- If that merge or a later fix changed the code, call the Skill tool with "code-review" on what changed since the last review.

## 2. Test the exact commit

Run every check the repo has, using its own commands (`AGENTS.md`, the CI file, the project's `verify-*` skill). Note the commit.

- Fix the cause of a failure. The tests and checks keep their full strength: if this branch deleted, skipped or loosened one, restore it, or give the reason in the pull request.
- A failure counts as already there only after you see the same test fail the same way on the default branch.
- A run that executed no tests is not a pass.

Done when every check passes on the commit you are about to push. If one cannot run here, say which.

## 3. Look at what leaves the machine

Read the full outgoing history, `git log -p <remote default branch>..HEAD`, because a key that a later commit deleted is still in it. Look for keys, tokens, passwords, `.env` files and personal data.

If you find one, stop. When it was never pushed, take it out of the history. When it was, tell the user to replace it now: removing it is not enough.

## 4. Push and open

Push the branch normally. If the push is refused, find out why and tell the user.

Call the Skill tool with "pr" for the body, then open the pull request. Add to that body:

- What the spec asked for that is missing, or "nothing".
- Which checks ran, with their counts, and the commit.
- The line that closes the ticket, only when the whole ticket is done.

Open it as a draft when a check fails, a known problem is open, or `pr` calls the change a one-way door. Say which. On a public repo, tell the user about a security hole privately and leave it out of the pull request.

## 5. Read it back

The pull request's head is the commit you tested, and its remote checks have finished. When one fails, go back to step 2.

End with the link, the state of the checks, and the one thing the user should look at first before merging.
