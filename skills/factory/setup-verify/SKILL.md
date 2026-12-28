---
name: setup-verify
description: Give this repo a scripted way to start the real app and use it like a person would, or refresh the one it has.
disable-model-invocation: true
---

# Setup Verify

Tests check the parts. This skill gives the repo a `verify-<app>` skill that starts the **real app**, uses it the way a person would, and saves **evidence**. Its reader is an agent that has never seen the app and is in the middle of something else.

If `.claude/skills/verify-*/` already exists, read [REFRESH.md](REFRESH.md) and follow that instead.

## 1. Learn how the app runs

Read the repo first, and ask the user only for what it cannot tell you:

- **Surface**: what a person touches. Pages, an API, a command line. Pick the main one and list the rest.
- **Start**: the repo's own command, with its ports, environment, database and sign-in.
- **Drive**: what can press the buttons. Use what is there (Playwright, HTTP scripts) before adding anything.
- **Side by side**: whether two copies can run at once. Agents work in parallel, so ports and databases must be separate.

Done when you have started the app yourself from an empty database. If it will not start, fix or report that first.

## 2. Write the skill

Call the Skill tool with "writing-for-agents", then write `.claude/skills/verify-<app>/SKILL.md`. Make it model-invoked, with a description that names the app and says to use it before calling any change finished. Fill each section with commands you have run:

- **Start**: from an empty database to usable, how to tell it is ready, and how to stop it.
- **Health check**: one read-only command that says whether this copy is worth driving.
- **Drive**: the real selectors, routes and commands. Prefer labels and roles to positions.
- **Evidence**: what to capture and where it goes. Show the action and the state after it, and read stored data back through the app.
- **Clean up**: stop only what this run started, by its process id. Keep the evidence.

## 3. Map the journeys

Add one file per user journey in `journeys/`, starting with the three to five that matter most. Each says what the person wants, the steps, and what must be visible at the end. When a journey fails, it reports the failure and stays as strict as it was.

## 4. Prove it

Follow your own instructions from the top in a fresh sub-agent: start, health check, one whole journey, evidence, clean up. Then break the app on purpose and watch that journey fail.

Done when it has passed once, failed once for the right reason, and the evidence is still there after the clean-up.
