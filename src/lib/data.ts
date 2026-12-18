import skillsJson from "../data/skills.json";
import commandsJson from "../data/commands.json";
import categoriesJson from "../data/categories.json";
import corpusJson from "../data/corpus.json";
import metaJson from "../data/meta.json";
import type { Category, Command, CorpusNotes, Entry, SiteMeta, Skill } from "./types";

export const skills = skillsJson as unknown as Skill[];
export const commands = commandsJson as unknown as Command[];
export const categories = categoriesJson as unknown as Category[];
export const corpus = corpusJson as unknown as CorpusNotes;
export const siteMeta = metaJson as unknown as SiteMeta;

export const entries: Entry[] = [...skills, ...commands];

export const skillBySlug = new Map(skills.map((skill) => [skill.slug, skill]));
export const commandBySlug = new Map(commands.map((command) => [command.slug, command]));
export const categoryById = new Map(categories.map((category) => [category.id, category]));

export function getSkill(slug: string): Skill | undefined {
  return skillBySlug.get(slug);
}

export function getCommand(slug: string): Command | undefined {
  return commandBySlug.get(slug);
}

export function getSkills(slugs: string[]): Skill[] {
  return slugs
    .map((slug) => skillBySlug.get(slug))
    .filter((skill): skill is Skill => Boolean(skill));
}

export function getCommands(slugs: string[]): Command[] {
  return slugs
    .map((slug) => commandBySlug.get(slug))
    .filter((command): command is Command => Boolean(command));
}

export function getCategory(id: string): Category | undefined {
  return categoryById.get(id as Category["id"]);
}

export function entriesInCategory(id: Category["id"]): Entry[] {
  return entries.filter((entry) => entry.category === id);
}

export function skillsInCategory(id: Category["id"]): Skill[] {
  return skills.filter((skill) => skill.category === id);
}

export function commandsInCategory(id: Category["id"]): Command[] {
  return commands.filter((command) => command.category === id);
}

export const featuredSkill: Skill =
  skillBySlug.get("hunt-xss") ?? skillBySlug.get("hunt-idor") ?? skills[0];

export const featuredCommand: Command =
  commandBySlug.get("hunt") ?? commandBySlug.get("recon") ?? commands[0];

export const lastUpdated = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
}).format(new Date(siteMeta.generatedAt));
