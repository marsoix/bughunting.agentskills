import type { Entry } from "./types";
import { getSkills } from "./data";
import { sectionList, toPlainText } from "./markdown";
import { formatNumber, pluralize } from "./format";

export interface FaqItem {
  question: string;
  answer: string;
}

function clean(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function shorten(value: string, max = 340): string {
  const text = clean(value);
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastStop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("; "));
  return `${cut.slice(0, lastStop > 120 ? lastStop + 1 : max).trimEnd()}...`;
}

/** Build a small, page-specific FAQ that explains when and how to apply an entry. */
export function buildFaq(entry: Entry): FaqItem[] {
  const items: FaqItem[] = [];
  const isSkill = entry.type === "skill";

  const useCase = clean(entry.useCase || entry.description);
  if (useCase) {
    items.push({
      question: `When should I use ${entry.name}?`,
      answer: shorten(useCase),
    });
  }

  if (entry.description) {
    items.push({
      question: `What does ${entry.name} cover?`,
      answer: shorten(toPlainText(entry.description)),
    });
  }

  const workflow = sectionList(entry.docs, "Autonomous Testing Priority");
  const steps = workflow.slice(0, 3);
  if (steps.length) {
    items.push({
      question: `How does ${entry.name} order the work?`,
      answer: shorten(`Work the problem in the documented priority: ${steps.join(" ")}`),
    });
  }

  if (isSkill && entry.reportCount !== null && entry.reportCount > 0) {
    items.push({
      question: `Where do ${entry.name}'s patterns come from?`,
      answer: `The skill is curated from ${pluralize(entry.reportCount, "publicly disclosed bug-bounty report")}${entry.sources.length ? `, cross-checked against ${entry.sources.slice(0, 3).join(", ")}` : ""}. Patterns are distilled, targets are genericized, and each cited report stays public and auditable.`,
    });
  }

  items.push({
    question: `Is ${entry.name} scoped to authorized testing?`,
    answer: `Yes. ${isSkill ? "The skill" : "The command"} assumes a written authorization basis - an in-scope bug-bounty program, a signed engagement letter, or infrastructure you own - and the workflow stops at an out-of-scope host rather than widening. Findings are validated against a triage gate before anything ships, and the deliverable is a reproducible, remediable report for the defending team.`,
  });

  items.push({
    question: `What is included with ${entry.name}?`,
    answer: `The snapshot bundles ${pluralize(entry.fileCount, "file")} at about ${formatNumber(entry.wordCount)} words${entry.referenceCount ? `, plus ${pluralize(entry.referenceCount, "modular reference document")}` : ""}. It is filed under ${entry.categoryLabel} on this site, and the full markdown can be copied or downloaded.`,
  });

  const related = getSkills(entry.related).map((item) => item.name);
  if (related.length) {
    items.push({
      question: `Which entries pair well with ${entry.name}?`,
      answer: `Related ${entry.categoryLabel} entries: ${related.join(", ")}. Each one has its own guide, snapshot and copyable markdown.`,
    });
  }

  return items;
}

/** Site-level questions for the home page, mirrored in FAQPage JSON-LD. */
export function buildSiteFaq(
  skillCount: number,
  commandCount: number,
  vulnClassCount: number,
): FaqItem[] {
  return [
    {
      question: "What is the Security Skills Directory?",
      answer: `A static, searchable index of ${skillCount} security and bug-hunting agent skills plus ${commandCount} slash commands, grouped into eight domains. Every entry has a readable guide, a technical snapshot, and markdown you can copy or download.`,
    },
    {
      question: "What counts as a security skill here?",
      answer: `A focused capability for one vulnerability class, platform, or phase of an engagement - ${vulnClassCount} hunt skills map one-to-one to a vulnerability class with a cited public-report pattern library, and the rest cover identity providers, cloud and CI/CD infrastructure, recon and OSINT, AI and mobile targets, and the methodology around all of it.`,
    },
    {
      question: "How do I use a skill with my agent?",
      answer:
        "Open a skill page, read the snapshot for bundled files and scope assumptions, then use Copy Markdown or Download .md. Drop the markdown into your agent's skills directory and invoke it by describing the task in plain language.",
    },
    {
      question: "Are these skills only for authorized testing?",
      answer:
        "Yes. The collection is written for authorized engagements: bug-bounty scope, signed engagement letters, or infrastructure you own. Scope checks run before any request is sent, findings pass a validation gate before reporting, and the output is a reproducible, remediable report aimed at the defenders who fix it.",
    },
    {
      question: "Where do the patterns come from?",
      answer:
        "Hunt skills are curated from publicly disclosed bug-bounty reports and vendor advisories: patterns are distilled rather than copied, targets are genericized, and the cited reports stay public and auditable. Enterprise platform skills add authorized-engagement observations, and every entry lists its sources on its detail page.",
    },
  ];
}
