# factory-skills

- `skills/matt-pocock/` is a copy of someone else's repo. Never edit it. `npm run check` fails if you do. To change how one of those skills behaves, use the settings it reads from a project's `docs/agents/`, or write a skill in `skills/factory/`.
- Before you write or edit a skill in `skills/factory/`, read `skills/matt-pocock/writing-for-agents/SKILL.md`.
- Before you add a skill, check that no skill here already does it. A new one also goes in `.claude-plugin/plugin.json` and in `ask-factory`.
- A new guard rule needs a case in `tests/guard.test.mjs` for what it blocks and for something similar that it lets through.
- Run `npm run check` and `npm test` before you commit.
