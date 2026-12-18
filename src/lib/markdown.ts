import { marked } from "marked";

const slugCounts = new Map<string, number>();

function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .replace(/&[a-z]+;/g, " ")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  return base || "section";
}

function uniqueSlug(value: string): string {
  const base = slugify(value);
  const count = slugCounts.get(base) ?? 0;
  slugCounts.set(base, count + 1);
  return count === 0 ? base : `${base}-${count + 1}`;
}

function stripTags(value: string): string {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export interface Heading {
  id: string;
  text: string;
  depth: number;
}

/** Fenced code blocks removed - headings and sections never live inside them. */
function stripFences(markdown: string): string {
  return markdown.replace(/```[\s\S]*?(?:```|$)/g, "\n\n");
}

/** Extract h1/h2/h3 headings from raw markdown using the same slugs as renderMarkdown. */
export function extractHeadings(markdown: string, prefix = ""): Heading[] {
  slugCounts.clear();
  const headings: Heading[] = [];
  const re = /^(#{1,3})\s+(.+)$/gm;
  let match: RegExpExecArray | null;
  while ((match = re.exec(stripFences(markdown)))) {
    const depth = match[1].length === 1 ? 2 : match[1].length;
    const text = match[2]
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[*_~]/g, "")
      .trim();
    headings.push({ id: `${prefix}${uniqueSlug(text)}`, text, depth });
  }
  return headings;
}

/**
 * Render trusted, build-time markdown to HTML with heading anchors,
 * scrollable tables and safe external links.
 */
export function renderMarkdown(markdown: string, prefix = ""): string {
  slugCounts.clear();
  const raw = marked.parse(markdown, { gfm: true, async: false }) as string;

  const withHeadingIds = raw.replace(
    /<h([1-4])([^>]*)>([\s\S]*?)<\/h\1>/g,
    (full, level: string, attrs: string, inner: string) => {
      if (/\bid=/.test(attrs)) return full;
      const tag = level === "1" ? "2" : level;
      return `<h${tag}${attrs} id="${prefix}${uniqueSlug(stripTags(inner))}">${inner}</h${tag}>`;
    },
  );

  const withTableWraps = withHeadingIds
    .replace(/<table>/g, '<div class="table-wrap"><table>')
    .replace(/<\/table>/g, "</table></div>");

  return withTableWraps.replace(
    /<a href="(https?:\/\/[^"]+)">/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer">',
  );
}

/** Plain text from markdown, for FAQ answers and metadata. */
export function toPlainText(markdown: string): string {
  return stripTags(marked.parseInline(markdown, { async: false }) as string);
}

/** First paragraph of a `## Heading` section. */
export function sectionParagraph(markdown: string, heading: string): string {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const body = stripFences(markdown);
  const match = body.match(new RegExp(`^#{2,3}\\s+${escaped}\\s*$`, "m"));
  if (!match || match.index === undefined) return "";
  const rest = body.slice(match.index + match[0].length);
  const stop = rest.search(/^#{2,3}\s+/m);
  const section = stop === -1 ? rest : rest.slice(0, stop);
  const paragraph = section
    .split(/\r?\n\s*\r?\n/)
    .map((part) => part.trim())
    .find((part) => part && !part.startsWith("|") && !part.startsWith("- "));
  return paragraph ? toPlainText(paragraph) : "";
}

/** List items from the first list inside a `## Heading` section. */
export function sectionList(markdown: string, heading: string): string[] {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const body = stripFences(markdown);
  const match = body.match(new RegExp(`^#{2,3}\\s+${escaped}\\s*$`, "m"));
  if (!match || match.index === undefined) return [];
  const rest = body.slice(match.index + match[0].length);
  const stop = rest.search(/^#{2,3}\s+/m);
  const section = stop === -1 ? rest : rest.slice(0, stop);
  return (section.match(/^(?:\d+\.|[-*])\s+(.+)$/gm) ?? []).map((item) =>
    toPlainText(item.replace(/^(?:\d+\.|[-*])\s+/, "")),
  );
}
