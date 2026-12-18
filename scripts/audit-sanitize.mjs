// Temporary sanitization audit (not part of the build).
import { readFileSync } from "node:fs";

const skills = JSON.parse(readFileSync("src/data/skills.json", "utf8"));
const commands = JSON.parse(readFileSync("src/data/commands.json", "utf8"));
const entries = [...skills, ...commands];

function stripCode(text) {
  return text
    .replace(/```[\s\S]*?(?:```|$)/g, " ")
    .replace(/`[^`\n]*`/g, " ");
}

const banned = [
  ["github", /github/i],
  ["cloudflare-pages", /cloudflare pages/i],
  ["elementalsouls", /elementalsouls/i],
  ["claude-bughunter", /claude-bughunter/i],
  ["engine-path", /engine\//],
  ["shuvonsec", /shuvonsec/i],
  ["this-repo", /this repo/i],
];

let hits = 0;
for (const entry of entries) {
  // Visible prose = code stripped, and citation URLs unwrapped to labels
  // (third-party advisory slugs may name the platform they *analyze*).
  const prose = stripCode(
    [entry.docs, entry.guide ?? "", entry.description, entry.useCase, entry.title, entry.sources.join(" ")].join("\n"),
  ).replace(/\[([^\]]+)\]\((?:https?:\/\/|mailto:)[^)]*\)/g, "$1");
  for (const [name, re] of banned) {
    re.lastIndex = 0;
    const at = prose.search(re);
    if (at !== -1) {
      hits += 1;
      console.log(entry.slug, "->", name, "::", prose.slice(Math.max(0, at - 60), at + 80).replace(/\n/g, " "));
    }
  }
}
console.log("VISIBLE-PROSE VIOLATIONS:", hits);

// External citations whose URL slug happens to name the platform it analyzes
// (kept: the visible label stays clean; the target is the platform itself).
let slugCitations = 0;
for (const entry of entries) {
  const raw = [entry.docs, entry.guide ?? ""].join("\n");
  const links = raw.match(/\]\(https?:\/\/[^)]*github[^)]*\)/gi) ?? [];
  if (links.some((link) => !/github\.(com|io|blog)/i.test(link))) slugCitations += 1;
}
console.log("entries citing third-party advisories with the platform in the URL slug:", slugCitations);

let codeSurvivors = 0;
for (const entry of entries) {
  const raw = [entry.docs, entry.guide ?? ""].join("\n");
  if (/github/i.test(raw)) codeSurvivors += 1;
}
console.log("entries with github tokens inside code (expected for CI content):", codeSurvivors);
