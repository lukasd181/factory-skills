# factory-skills

The skills my software factory runs on. [Matt Pocock's skills](https://github.com/mattpocock/skills) lead: they cover the way from an idea to reviewed code. A few skills of our own cover what comes after, which is breaking, proving and shipping the change.

Not sure where to start? Type `/ask-factory`.

## Install

In Claude Code:

```
/plugin marketplace add lukasd181/factory-skills
/plugin install factory-skills@lukasd181
```

Then run `/setup-matt-pocock-skills` once in each project. If you already have Matt's own plugin, remove it first, or you get every skill twice. You need Node 22 or later: without Node, the command guard blocks every shell command.

## What's inside

**Matt Pocock's, unmodified** in [`skills/matt-pocock/`](skills/matt-pocock)

| For | Skills |
|---|---|
| Finding out what to build | `grill-with-docs`, `grill-me`, `grilling`, `wayfinder`, `research`, `prototype`, `to-questionnaire` |
| Planning it | `to-spec`, `to-tickets`, `triage` |
| Building it | `implement`, `implement-spec`, `tdd`, `diagnosing-bugs` |
| Keeping the code good | `code-review`, `codebase-design`, `domain-modeling`, `improve-codebase-architecture` |
| Wrapping up | `pr`, `retro`, `handoff` |
| Everything else | `ask-matt`, `setup-matt-pocock-skills`, `software-factory`, `wizard`, `teach`, `wait-what`, `writing-for-agents` |

`software-factory` is one of his drafts, so expect it to change.

**Ours** in [`skills/factory/`](skills/factory)

| Skill | What it does | Written from |
|---|---|---|
| `ask-factory` | Says which step comes next, and where you decide | Our own rules |
| `break-it` | Attacks a finished change. Only findings proven by a run count | pstack's `interrogate` and `blast-radius` |
| `setup-verify` | Gives a project a script that uses the real app like a person would | pstack's `create-verification-skill` and `maintain-verification-skill` |
| `ship` | Opens a pull request on the exact commit that was tested. Never merges | gstack's `/gstack-ship` |

**The command guard** in [`hooks/`](hooks) checks every shell command an agent runs. It blocks merging, force-pushing and pushing to `main` or `master`. It asks first before deleting folders, unsaved work or stored data. It is active in every project where the plugin is on. It prevents mistakes, and is not a security boundary: a script can still do these things.

## Where the overlaps went

Matt's skill wins wherever two did the same job.

| Job | Before | Now |
|---|---|---|
| Question an idea | gstack `/office-hours` | `/grill-with-docs` |
| Plan it | gstack `/autoplan` | `/to-spec`, `/to-tickets` |
| Build it | pstack `poteto-mode` | `/implement`, with `tdd` |
| Fix a bug | pstack's bug-fix playbook and `tdd` | `diagnosing-bugs` |
| Review it | pstack `interrogate` | `code-review`, then `break-it` on risky changes |
| Write the pull request | gstack `/gstack-ship` | `pr` for the text, `/ship` for the checks |
| Learn from mistakes | pstack `reflect` and `correct` | `/retro` |
| Stop dangerous commands | gstack's hook | The guard here, which is smaller and checks fewer commands |

pstack and gstack are no longer installed. gstack's questions about whether a product is worth building have no replacement here.

## Take Matt's updates

```bash
node scripts/upstream.mjs diff      # read what changed
node scripts/upstream.mjs update    # take it
npm run check && npm test
```

`upstream.json` records the exact commit. The check fails if anyone edits one of his files here.

## Credits

[Matt Pocock](https://github.com/mattpocock/skills), [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan, and [gstack](https://github.com/garrytan/gstack) by Garry Tan, all under the MIT License. Their licences are in [`licenses/`](licenses).
