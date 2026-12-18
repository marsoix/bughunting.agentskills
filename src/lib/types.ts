/** Typed shapes for the build-time JSON snapshots in src/data/. */

export type CategoryId =
  | "web-api"
  | "platform-stack"
  | "auth-identity"
  | "exploit-research"
  | "cloud-infra"
  | "recon-osint"
  | "ai-emerging"
  | "ops-methodology";

export type EntryType = "skill" | "command";

export type FileKind = "markdown" | "script" | "data" | "config" | "asset" | "other";

export interface EntryFile {
  path: string;
  kind: FileKind;
  bytes: number;
}

export interface Entry {
  slug: string;
  /** Skills use the bare name; commands include the leading slash. */
  name: string;
  type: EntryType;
  /** First h1 of the source document. */
  title: string;
  /** Humanized display form used in meta titles. */
  displayTitle: string;
  description: string;
  category: CategoryId;
  categoryLabel: string;
  /** Clean, brand-free labels for the curated sources. */
  sources: string[];
  /** Cited public reports backing a hunt-class skill. */
  reportCount: number | null;
  /** Human label of the vulnerability class ("CORS Misconfiguration"). */
  vulnClass: string | null;
  /** Per-class disclosed-report pattern library, when one exists. */
  guide: string | null;
  /** Sanitized SKILL.md / command body, frontmatter stripped. */
  docs: string;
  /** Full sanitized source document, ready for copy/download. */
  raw: string;
  files: EntryFile[];
  fileCount: number;
  referenceCount: number;
  skillWordCount: number;
  wordCount: number;
  useCase: string;
  related: string[];
  relatedCommands: string[];
}

export type Skill = Entry;
export type Command = Entry;

export interface Category {
  id: CategoryId;
  label: string;
  shortLabel: string;
  accent: string;
  blurb: string;
  intro: string;
  count: number;
}

export interface ProvenanceRow {
  label: string;
  count: number;
  key: string;
}

export interface CorpusConstraint {
  lead: string;
  detail: string;
}

export interface Engagement {
  id: number;
  period: string;
  type: string;
  region: string;
  stackClass: string;
  findings: { critical: number; high: number; medium: number; low: number };
  skillsNote: string;
}

export interface CorpusNotes {
  provenance: ProvenanceRow[];
  constraints: CorpusConstraint[];
  engagements: Engagement[];
  engagementNote: string;
  attribution: {
    collection: string;
    author: string;
    codeLicense: string;
    contentLicense: string;
  };
}

export interface SiteMeta {
  generatedAt: string;
  siteName: string;
  skillCount: number;
  commandCount: number;
  categoryCount: number;
  vulnClassCount: number;
  citedReportCount: number;
  guideCount: number;
  totalFiles: number;
  totalWords: number;
  engagementCount: number;
}
