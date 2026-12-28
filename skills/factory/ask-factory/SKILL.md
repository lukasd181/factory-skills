---
name: ask-factory
description: Ask which skill comes next, from idea to merged pull request, and where you have to decide.
disable-model-invocation: true
---

# Ask Factory

Tell the user which step they are at and which skill to type next. Before you say what a skill does, read its `SKILL.md`: the lines here are only a map.

This router covers the whole trip from idea to merge. For choosing between Matt Pocock's skills in detail, tell the user to run `/ask-matt`. For the vocabulary of runs, triggers and runners, tell them to run `/software-factory`.

## The trip

**Gate** marks a decision that belongs to the user. Stop there and wait.

| Step | Skill | Ends when |
|---|---|---|
| 0. Prepare a repo, once | `/setup-matt-pocock-skills`, then `/setup-verify` | The skills know where tickets live, and a script can drive the real app |
| 1. Sharpen the idea | `/grill-with-docs`, or `/wayfinder` when it is too big for one session | No open decisions are left |
| 2. Write it down | `/to-spec`, then `/to-tickets` when it needs more than one session | A spec exists, with its acceptance checks |
| **Gate: approve the spec** | The user, in the tracker | The spec carries the project's approved status |
| 3. Build | `/implement`, or `/implement-spec` for a spec with tickets | The work is committed and `code-review` has run |
| 4. Try to break it | `break-it`, in a fresh session | Every finding is reproduced or dropped |
| 5. Prove it | The project's `verify-*` skill or verify command | Every acceptance check has passed on the final commit |
| 6. Open the pull request | `/ship` | The pull request is open on the tested commit |
| **Gate: merge** | The user, on the git host | |
| 7. Learn from it | `/retro` | Each mistake has become a check or a coding standard |

Something is broken: `diagnosing-bugs`, then join at step 4.
Requests are piling up: `/triage`, then join at the approval gate.
The code is getting hard to change: `/improve-codebase-architecture`, then join at step 1.

## Which steps to skip

- Skip 1 and 2 for a change whose right answer is already known, such as a reproduced bug.
- Skip 4 when a revert would undo everything and the change touches no money, logins, permissions or stored data.
- Every change goes through 5 and both gates.
