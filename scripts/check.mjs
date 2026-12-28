// Catches the mistakes that make a skill silently fail to load or point nowhere.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];
const json = (file) => JSON.parse(readFileSync(join(ROOT, file), "utf8"));

const skills = new Map();
for (const group of ["factory", "matt-pocock"]) {
  for (const folder of readdirSync(join(ROOT, "skills", group))) {
    const path = `skills/${group}/${folder}`;
    const file = join(ROOT, path, "SKILL.md");
    if (!existsSync(file)) {
      problems.push(`${path} has no SKILL.md.`);
      continue;
    }
    const text = readFileSync(file, "utf8");
    const head = text.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
    const field = (name) => head.match(new RegExp(`^${name}: *(.+)$`, "m"))?.[1];
    const name = field("name");
    const description = field("description");
    if (name !== folder) problems.push(`${path}: the name must be "${folder}".`);
    if (!description) problems.push(`${path}: there is no description.`);
    else if (!/^["']/.test(description) && /: |^[\[{>|*&!%@`]| #/.test(description)) problems.push(`${path}: put the description in quotes.`);
    if (skills.has(name)) problems.push(`${path}: another skill is already called ${name}.`);
    skills.set(name, { path, text, typedOnly: field("disable-model-invocation") === "true" });
  }
}

for (const [name, { path, text }] of skills) {
  // A skill can only call skills that the model may start.
  for (const [sentence] of text.matchAll(/(?:[Cc]all(?:s|ing)?) the Skill tool[^.\n]*/g)) {
    for (const [, target] of sentence.matchAll(/["`]([a-z][a-z-]+)["`]/g)) {
      if (!skills.has(target)) problems.push(`${path} calls "${target}", which is not in this repo.`);
      else if (skills.get(target).typedOnly) problems.push(`${path} calls "${target}", but only a person can start that one.`);
    }
  }
  for (const [, target] of text.replace(/```[\s\S]*?```/g, "").matchAll(/\]\((?!https?:|#|mailto:)([^)#]+)/g)) {
    if (!existsSync(join(ROOT, path, target))) problems.push(`${path} links to ${target}, which does not exist.`);
  }
  if (path.startsWith("skills/factory/") && name !== "ask-factory" && !skills.get("ask-factory")?.text.includes(name)) {
    problems.push(`ask-factory does not mention ${name}.`);
  }
}
// Every skill the router names has to exist.
for (const [, target] of skills.get("ask-factory").text.matchAll(/`\/([a-z][a-z-]+)`/g)) {
  if (!skills.has(target)) problems.push(`ask-factory names /${target}, which is not in this repo.`);
}

const plugin = json(".claude-plugin/plugin.json");
const listed = plugin.skills.map((s) => s.replace("./", "")).sort();
const present = [...skills.values()].map((s) => s.path).sort();
for (const s of present.filter((s) => !listed.includes(s))) problems.push(`${s} is not listed in .claude-plugin/plugin.json.`);
for (const s of listed.filter((s) => !present.includes(s))) problems.push(`.claude-plugin/plugin.json lists ${s}, which does not exist.`);
if (json(".claude-plugin/marketplace.json").plugins[0].version !== plugin.version) problems.push("plugin.json and marketplace.json have different versions.");

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`${skills.size} skills are well formed, linked and listed.`);
