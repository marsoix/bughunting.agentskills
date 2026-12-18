/**
 * Build-time ingestion for security.agentskillsmd.online
 *
 * Reads the Claude-BugHunter source tree and produces the typed JSON
 * snapshots consumed by the Astro site. Nothing here runs in the browser.
 *
 *   npm run ingest
 *
 * Set SKILLS_SOURCE to point at a different checkout. When the source tree is
 * absent the script leaves the committed snapshots untouched so a build from a
 * clean clone still works.
 *
 * What is ingested:
 *   - skills/          -> 87 SKILL.md entries (plus bundled reference files)
 *   - commands/        -> 17 slash-command entries
 *   - docs/disclosed-reports/ -> per-class cited-report pattern libraries
 *   - ENGAGEMENTS.md   -> the authorized-engagement calibration index
 *   - docs/credits.md  -> corpus provenance counts
 *   - research/reports/README.md -> honest corpus-construction constraints
 *
 * What is deliberately ignored: .github, .githooks, engine/, scripts/,
 * tests/, eval/, mcp/, cbh/, assets/ - internal tooling and repo plumbing.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.resolve(__dirname, "..");
const OUT_DIR = path.join(PROJECT_DIR, "src", "data");
const SOURCE_DIR =
  process.env.SKILLS_SOURCE ?? "C:\\Users\\Alx\\Desktop\\Bug Hunting\\Claude-BugHunter-main";

if (!existsSync(path.join(SOURCE_DIR, "skills"))) {
  console.log(`[ingest] Source not found at ${SOURCE_DIR} - keeping existing snapshots.`);
  process.exit(0);
}

/* -------------------------------------------------------------------------- */
/* Security domains                                                           */
/* -------------------------------------------------------------------------- */

const CATEGORY_DEFS = [
  {
    id: "web-api",
    label: "Web & API",
    shortLabel: "Web",
    accent: "#b45309",
    blurb: "Core web and API vulnerability classes, from XSS and SQLi to business logic.",
    intro:
      "The classic bug-hunting ground: per-class detection patterns for cross-site scripting, injection, broken access control, cross-origin mistakes, and API misuse, each curated from publicly disclosed reports and kept current with modern single-page and API-first architectures. These skills pair detection order with proof contracts - what counts as a real finding versus noise - so a hunt ends with something a triager can reproduce.",
  },
  {
    id: "platform-stack",
    label: "Platforms & Stacks",
    shortLabel: "Stacks",
    accent: "#0f766e",
    blurb: "Stack-specific hunting for Next.js, Node.js, Laravel, Spring Boot, ASP.NET and SharePoint.",
    intro:
      "Framework and server-stack hunting: the same vulnerability classes land differently in Next.js rehydration, Node.js deserialization, Laravel bindings, Spring Boot actuators, ASP.NET validators, and on-prem SharePoint farms. These skills encode the per-stack fingerprints, misconfiguration defaults, and bypass shapes that only apply when you know what the target is built on.",
  },
  {
    id: "auth-identity",
    label: "Auth & Identity",
    shortLabel: "Auth",
    accent: "#9f1239",
    blurb: "Session, token, SSO and identity-provider attack surfaces, including Okta and Entra.",
    intro:
      "Authentication, session handling, and federated identity: account takeover, OAuth and SAML flows, JWT crypto flaws, MFA and captcha bypasses, password-reset weaknesses, and post-credential escalation in enterprise identity providers such as Okta and Microsoft Entra. Findings here chain hard - a small token flaw often becomes full account takeover.",
  },
  {
    id: "exploit-research",
    label: "Exploit Research",
    shortLabel: "Exploit",
    accent: "#b91c1c",
    blurb: "RCE, SSTI, deserialization, XXE, race conditions and deep injection research.",
    intro:
      "The high-severity craft: remote code execution, server-side template injection, insecure deserialization, file upload chains, XML entities, request smuggling, host-header and cache-poisoning tricks, and race conditions. Each skill is built around an out-of-band confirmation gate - the payload is only real when the evidence comes back - and around the false-positive shapes that get findings rejected.",
  },
  {
    id: "cloud-infra",
    label: "Cloud & Infrastructure",
    shortLabel: "Cloud",
    accent: "#0369a1",
    blurb: "Cloud misconfigurations, Kubernetes, CI/CD, IAM depth, TLS and appliance CVE chains.",
    intro:
      "Perimeter and platform infrastructure: cloud bucket and IAM misconfigurations, Kubernetes exposure, CI/CD pipeline injection, TLS and network-layer weaknesses, and current CVE chains for vCenter and SSL-VPN appliances. These skills lean on vendor advisories and public postmortems, and they carry the escalation paths that turn a foothold into an estate.",
  },
  {
    id: "recon-osint",
    label: "Recon & OSINT",
    shortLabel: "Recon",
    accent: "#0e7490",
    blurb: "Attack-surface mapping, subdomain takeover, source leaks and open-source intelligence.",
    intro:
      "Everything before the first payload: subdomain enumeration and takeover checks, attack-surface ranking, SPA and shadow-API discovery, source-code leaks, supply-chain recon, and the OSINT methodology that keeps an engagement inside scope. These skills are also where triage starts - scope is resolved deterministically before any request is sent.",
  },
  {
    id: "ai-emerging",
    label: "AI, Mobile & Web3",
    shortLabel: "Emerging",
    accent: "#7c3aed",
    blurb: "LLM and RAG abuse, mobile red-team pipelines, Web3 and meme-coin auditing.",
    intro:
      "Newer target classes: LLM prompt injection and agent abuse, RAG and vector-store poisoning, mobile red-team pipelines for Android and iOS, and Web3 plus meme-coin auditing. The discipline is the same as everywhere else - authorized scope, reproducible evidence, honest severity - applied to surfaces whose security norms are still being written.",
  },
  {
    id: "ops-methodology",
    label: "Methodology, Reporting & Triage",
    shortLabel: "Method",
    accent: "#475569",
    blurb: "Hunting methodology, red-team mindset, evidence hygiene, validation and report writing.",
    intro:
      "The operating system around the hunting: five-phase methodology, red-team discipline, the seven-question triage gate, out-of-band validation, evidence and PII hygiene, platform-aware report writing, and mid-engagement detection awareness. These are the skills that separate a reproducible, remediable finding a program pays for from a noisy submission it does not.",
  },
];

/* Every skill directory must land in exactly one domain. */
const CATEGORY_MEMBERS = {
  "web-api": [
    "hunt-xss", "hunt-sqli", "hunt-nosqli", "hunt-cors", "hunt-csrf", "hunt-idor",
    "hunt-graphql", "hunt-fintech-graphql", "hunt-grpc", "hunt-websocket", "hunt-ssrf",
    "hunt-open-redirect", "hunt-html-injection", "hunt-dom", "hunt-clickjacking",
    "hunt-business-logic", "hunt-exceptional-conditions", "hunt-api-misconfig",
    "hunt-shadow-api", "hunt-misc",
  ],
  "platform-stack": [
    "hunt-nextjs", "hunt-nodejs", "hunt-laravel", "hunt-springboot", "hunt-aspnet",
    "hunt-sharepoint",
  ],
  "auth-identity": [
    "hunt-ato", "hunt-auth-bypass", "hunt-brute-force", "hunt-captcha-bypass",
    "hunt-forgot-password", "hunt-jwt-crypto", "hunt-mfa-bypass", "hunt-oauth",
    "hunt-saml", "hunt-session", "hunt-ldap", "hunt-ntlm-info",
    "okta-attack", "m365-entra-attack",
  ],
  "exploit-research": [
    "hunt-rce", "hunt-ssti", "hunt-lfi", "hunt-xxe", "hunt-deserialization",
    "hunt-file-upload", "hunt-race-condition", "hunt-http-smuggling",
    "hunt-host-header", "hunt-cache-poison", "exploit-research", "exploit-completion",
  ],
  "cloud-infra": [
    "hunt-cloud-misconfig", "hunt-k8s", "hunt-cicd", "cloud-iam-deep",
    "hunt-tls-network", "vmware-vcenter-attack", "enterprise-vpn-attack",
  ],
  "recon-osint": [
    "hunt-subdomain", "hunt-source-leak", "hunt-spa-api", "offensive-osint",
    "osint-methodology", "web2-recon", "recon-scope-triage",
    "supply-chain-attack-recon",
  ],
  "ai-emerging": [
    "hunt-llm-ai", "hunt-rag-vector", "web3-audit", "meme-coin-audit",
    "apk-redteam-pipeline", "ios-redteam-pipeline",
  ],
  "ops-methodology": [
    "bb-methodology", "bug-bounty", "bb-local-toolkit", "security-arsenal",
    "redteam-mindset", "grill-me", "hunt-dispatch", "report-writing",
    "bugcrowd-reporting", "redteam-report-template", "triage-validation",
    "evidence-hygiene", "regression-hunting", "mid-engagement-ir-detection",
  ],
};

/* Slash commands also land in a domain so hubs and filters stay uniform. */
const COMMAND_CATEGORY = {
  hunt: "web-api",
  recon: "recon-osint",
  surface: "recon-osint",
  intel: "recon-osint",
  "token-scan": "recon-osint",
  "web3-audit": "ai-emerging",
  autopilot: "ops-methodology",
  chain: "ops-methodology",
  diff: "ops-methodology",
  "grill-me": "ops-methodology",
  "memory-gc": "ops-methodology",
  pickup: "ops-methodology",
  remember: "ops-methodology",
  report: "ops-methodology",
  scope: "ops-methodology",
  triage: "ops-methodology",
  validate: "ops-methodology",
};

const CATEGORY_BY_SKILL = new Map();
for (const [categoryId, members] of Object.entries(CATEGORY_MEMBERS)) {
  for (const slug of members) {
    if (CATEGORY_BY_SKILL.has(slug)) {
      throw new Error(`Skill ${slug} assigned to two domains`);
    }
    CATEGORY_BY_SKILL.set(slug, categoryId);
  }
}

/* -------------------------------------------------------------------------- */
/* Source-token labels (no hosting-platform brand names in the UI)            */
/* -------------------------------------------------------------------------- */

const SOURCE_LABELS = {
  github: "public code disclosures",
  "github-security-blog": "vendor security research blog",
  github_security_lab: "vendor security-lab research",
  github_security_advisories: "public code advisories",
  "github-actions-security": "CI workflow security research",
  hackerone_public: "HackerOne public disclosures",
  bugcrowd: "Bugcrowd public disclosures",
  bugcrowd_public: "Bugcrowd public disclosures",
  "authorized-engagement": "authorized engagements",
  "authorized-engagement-deliverable": "authorized engagements",
  "enterprise-redteam-report-conventions": "enterprise red-team report conventions",
  operator_experience: "operator experience",
  public_research: "public research",
  community: "community knowledge",
  cve_database: "CVE database",
  "public-cve-databases": "public CVE databases",
  "disclosed-cves": "disclosed CVEs",
  "cisa-kev": "CISA KEV catalog",
  "cisa-advisories": "CISA advisories",
  portswigger_research: "PortSwigger Research",
  "projectdiscovery_research": "ProjectDiscovery research",
  omergil_research: "Omer Gil research",
  youstin_research: "Youstin research",
  synacktiv_research: "Synacktiv research",
  snyk_research: "Snyk research",
  sonarsource_research: "SonarSource research",
  binarysecurity_research: "BinarySecurity research",
  "can-i-take-over-xyz_research": "subdomain-takeover research",
  "rhinosecuritylabs_research": "Rhino Security Labs research",
  "assetnote_research": "Assetnote research",
  splunk_security: "Splunk security research",
  offensive_research: "offensive security research",
  "hackingthe.cloud": "cloud attack research",
  pacu: "Pacu",
  peirates: "Peirates",
  prowler: "Prowler",
  "aws-iam-docs": "AWS IAM documentation",
  "azure-rbac-docs": "Azure RBAC documentation",
  "gcp-iam-docs": "GCP IAM documentation",
  owasp: "OWASP guidance",
  "owasp_api_top10_2023": "OWASP API Top 10",
  "owasp_genai_2025_2026": "OWASP GenAI security",
  owasp_wstg: "OWASP WSTG",
  owasp_mastg: "OWASP MAS",
  "owasp-api-top10-2023": "OWASP API Top 10",
  gitlab_security: "GitLab security research",
  grpc_security_research: "gRPC security research",
  cert_cc_advisory: "CERT/CC advisory",
  "ssl_labs_research": "SSL Labs research",
  hstspreload_org: "HSTS preload list",
  nist_800_63b: "NIST SP 800-63B",
  oasis_saml_spec: "OASIS SAML specification",
  academic_research: "academic research",
  salt_labs: "Salt Labs research",
  descope: "Descope research",
  detectify_labs: "Detectify Labs research",
  harel_research: "Harel research",
  "flatt_security": "Flatt Security research",
  "spring_security_advisories": "Spring Security advisories",
  embracethered_research: "Embrace The Red research",
  "public-okta-docs": "public Okta documentation",
  "idp-redteam-knowledge": "identity-provider red-team knowledge",
  "disclosed-incidents": "disclosed incidents",
  "microsoft-docs": "Microsoft documentation",
  AADInternals: "AADInternals",
  frida_docs: "Frida documentation",
  objection_docs: "Objection documentation",
  "vmware-security-advisories": "VMware security advisories",
  "redteam-knowledge": "red-team knowledge",
  "mandiant-zdi-writeups": "Mandiant ZDI write-ups",
  "mandiant-tag": "Mandiant research",
  "alex-birsan-dependency-confusion": "dependency-confusion research",
  "supply-chain-research": "supply-chain security research",
  okta: "public Okta documentation",
};

function sourceLabel(token) {
  const key = token.trim();
  if (!key) return null;
  if (SOURCE_LABELS[key]) return SOURCE_LABELS[key];
  if (SOURCE_LABELS[key.toLowerCase()]) return SOURCE_LABELS[key.toLowerCase()];
  // Strip trailing parenthetical detail, then fall back to a clean human form.
  const base = key.replace(/\s*\(.*\)\s*$/, "").trim();
  if (SOURCE_LABELS[base]) return SOURCE_LABELS[base];
  return base
    .replace(/[_-]+/g, " ")
    .replace(/\bdocs\b/i, "documentation")
    .replace(/\bapi\b/i, "API")
    .split(" ")
    .map((part) => (part.length <= 3 && part === part.toUpperCase() ? part : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(" ");
}

function parseSources(raw) {
  const text = String(raw ?? "").trim();
  if (!text) return [];
  const inner = text.replace(/^["']|["']$/g, "");
  return inner
    .split(/,(?![^(]*\))/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map(sourceLabel)
    .filter(Boolean)
    .slice(0, 8);
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const STOPWORDS = new Set(
  (`a an and are as at be by for from has have how in into is it its may more most must not of on or
   other over own per same so some such than that the their them then there these they this those
   through to under until up use used using via was we were what when where which while who will
   with within without you your skill skills hunt hunting bug bounty target targets vulnerability
   vulnerabilities built cited public reports report patterns chain template workflow`).split(/\s+/),
);

function slugTokens(text) {
  return new Set(
    (text.toLowerCase().match(/[a-z][a-z0-9-]{2,}/g) ?? []).filter(
      (token) => !STOPWORDS.has(token),
    ),
  );
}

function jaccard(a, b) {
  let shared = 0;
  for (const token of a) if (b.has(token)) shared += 1;
  const union = a.size + b.size - shared;
  return union === 0 ? 0 : shared / union;
}

function wordCount(text) {
  return text.split(/\s+/).filter(Boolean).length;
}

function firstSentence(text) {
  const plain = text
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  const match = plain.match(/^(.+?[.!?])(?:\s|$)/);
  return (match ? match[1] : plain).trim();
}

const ACRONYMS = {
  xss: "XSS", sqli: "SQLi", nosqli: "NoSQLi", ssrf: "SSRF", xxe: "XXE", rce: "RCE",
  idor: "IDOR", csrf: "CSRF", cors: "CORS", jwt: "JWT", mfa: "MFA", ato: "ATO",
  saml: "SAML", ldap: "LDAP", ntlm: "NTLM", oauth: "OAuth", k8s: "Kubernetes",
  cicd: "CI/CD", tls: "TLS", osint: "OSINT", iam: "IAM", api: "API", spa: "SPA",
  llm: "LLM", rag: "RAG", ai: "AI", web3: "Web3", m365: "M365", apk: "APK",
  ios: "iOS", vpn: "VPN", http: "HTTP", dns: "DNS", ssti: "SSTI", lfi: "LFI",
  dom: "DOM", grpc: "gRPC", aspnet: "ASP.NET", nextjs: "Next.js",
  nodejs: "Node.js", laravel: "Laravel", springboot: "Spring Boot",
  sharepoint: "SharePoint", vmware: "VMware", vcenter: "vCenter", entra: "Entra",
  okta: "Okta", graphql: "GraphQL", websocket: "WebSocket", h1: "HackerOne",
  ir: "IR", cic: "CIC", cve: "CVE", cisa: "CISA", kev: "KEV", oob: "OOB",
  pi: "PII", vrt: "VRT", sow: "SoW", nda: "NDA", waf: "WAF", cdn: "CDN",
  ci: "CI", cd: "CD", xp: "XP", mcp: "MCP",
};

function humanize(slug) {
  return slug
    .split("-")
    .map((part) => ACRONYMS[part] ?? (part.length <= 3 && part === part.toUpperCase()
      ? part
      : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(" ");
}

const FILE_KINDS = {
  markdown: new Set([".md", ".mdx"]),
  script: new Set([".py", ".sh", ".js", ".mjs", ".ts", ".ps1"]),
  data: new Set([".csv", ".tsv", ".json", ".jsonl", ".txt", ".xml", ".yaml", ".yml"]),
  config: new Set([".toml", ".ini", ".cfg", ".gitignore"]),
  asset: new Set([".png", ".jpg", ".jpeg", ".svg", ".gif", ".pdf", ".docx"]),
};

function fileKind(relPath) {
  const ext = path.extname(relPath).toLowerCase();
  for (const [kind, extensions] of Object.entries(FILE_KINDS)) {
    if (extensions.has(ext)) return kind;
  }
  return "other";
}

async function walkFiles(root) {
  const out = [];
  const stack = [""];
  while (stack.length) {
    const rel = stack.pop();
    const abs = path.join(root, rel);
    const entries = await readdir(abs, { withFileTypes: true });
    for (const entry of entries) {
      const childRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) stack.push(childRel);
      else if (entry.isFile()) out.push(childRel);
    }
  }
  return out.sort((a, b) => a.localeCompare(b));
}

/* -------------------------------------------------------------------------- */
/* Markdown sanitising                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Split text into {code, text} segments so prose replacements never touch
 * fenced code blocks or inline code spans (CI workflow expressions, module
 * paths and shell commands stay technically intact).
 */
function segmentText(text) {
  const segments = [];
  const fenceRe = /```[\s\S]*?(?:```|$)/g;
  let lastIndex = 0;
  let match;
  while ((match = fenceRe.exec(text))) {
    if (match.index > lastIndex) segments.push({ code: false, text: text.slice(lastIndex, match.index) });
    segments.push({ code: true, text: match[0] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) segments.push({ code: false, text: text.slice(lastIndex) });

  // Split remaining prose chunks on inline code spans.
  const expanded = [];
  const inlineRe = /`[^`\n]+`/g;
  for (const segment of segments) {
    if (segment.code) {
      expanded.push(segment);
      continue;
    }
    let index = 0;
    let innerMatch;
    inlineRe.lastIndex = 0;
    while ((innerMatch = inlineRe.exec(segment.text))) {
      if (innerMatch.index > index) {
        expanded.push({ code: false, text: segment.text.slice(index, innerMatch.index) });
      }
      expanded.push({ code: true, text: innerMatch[0] });
      index = innerMatch.index + innerMatch[0].length;
    }
    if (index < segment.text.length) {
      expanded.push({ code: false, text: segment.text.slice(index) });
    }
  }
  return expanded;
}

const HOSTING_URL =
  /^https?:\/\/(?:www\.)?(?:github\.com|raw\.githubusercontent\.com|gist\.github\.com|(?:[a-z0-9-]+\.)?github\.io|github\.blog)/i;

/** Replace `source` with `replacement`, preserving the source's casing. */
function caseMatch(source, replacement) {
  if (source === source.toUpperCase()) return replacement.toUpperCase();
  if (source[0] === source[0].toUpperCase()) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

/**
 * Keep the security content, drop repository plumbing: the vendored install
 * section, links into the source checkout, hosting-platform links, and any
 * mention of the site's own hosting/brand infrastructure. Technical tokens
 * inside fenced code blocks and inline code spans are preserved verbatim so
 * the copy/download payload stays a working skill file.
 */
function sanitizeMarkdown(markdown) {
  let text = markdown.replace(/\r\n/g, "\n");

  // Drop the vendored INSTALLATION section wholesale, up to the separator
  // that closes it (never a `#` inside its own code fence).
  text = text.replace(
    /^#{1,2}[^\S\n]*INSTALLATION[^\n]*\n[\s\S]*?\n---[^\S\n]*\n/m,
    "",
  );

  // Bundle-name headings and self-referential repo mentions.
  text = text
    .replace(/^##\s+Operator Notes \(Claude-BugHunter\)\s*$/gm, "## Operator Notes")
    .replace(/\bthis repo's\b/gi, (full) => caseMatch(full, "the collection's"))
    .replace(/\bthis repo\b/gi, (full) => caseMatch(full, "the collection"));

  const segments = segmentText(text);
  const cleaned = segments.map((segment) => {
    if (segment.code) return segment.text;
    let prose = segment.text;

    // Markdown links: keep the label, drop hosting-platform and relative URLs.
    prose = prose.replace(      /\[([^\]]+)\]\((?:<([^>]+)>|([^)\s]+))(?:\s+"[^"]*")?\)/g,
      (full, label, angleUrl, plainUrl) => {
        const url = (angleUrl ?? plainUrl ?? "").trim();
        if (HOSTING_URL.test(url)) return label;
        if (/^(https?:|#|mailto:)/i.test(url)) return full;
        return label; // relative link into the source checkout
      },
    );

    // Bare hosting URLs in prose - with or without a scheme.
    prose = prose
      .replace(
        /<?https?:\/\/(?:www\.)?(?:github\.com|raw\.githubusercontent\.com|gist\.github\.com)[^\s)>\]}]*>?/gi,
        "public project",
      )
      .replace(/<?https?:\/\/(?:www\.)?(?:[a-z0-9-]+\.)?github\.io[^\s)>\]}]*>?/gi, "public project page")
      .replace(/<?https?:\/\/(?:www\.)?github\.blog[^\s)>\]}]*>?/gi, "vendor security blog")
      .replace(/\b(?:www\.)?github\.com\/[^\s)>\]}"']+/gi, (full) => caseMatch(full, "public project"))
      .replace(/\b(?:www\.)?github\.blog\/[^\s)>\]}"']+/gi, (full) => caseMatch(full, "vendor security blog"))
      .replace(/\b(?:www\.)?github\.com\b/gi, (full) => caseMatch(full, "public code hosting"));

    // Bare third-party advisory URLs whose slug names the platform it
    // analyzes -> labeled citation (the visible text stays clean, the
    // citation URL is preserved).
    prose = prose.replace(
      /(^|[\s(])(https?:\/\/(?:www\.)?(?!(?:[a-z0-9-]+\.)*github\.(?:com|io|blog)|raw\.githubusercontent\.com|gist\.github\.com)[^\s)\]]*github[^\s)\]]*)/gi,
      (_full, lead, url) => {
        if (/cisa\.gov/i.test(url)) return `${lead}[CISA advisory](${url})`;
        if (/projectdiscovery/i.test(url)) return `${lead}[ProjectDiscovery advisory](${url})`;
        if (/wiz\.io/i.test(url)) return `${lead}[Wiz analysis](${url})`;
        return `${lead}[vendor advisory](${url})`;
      },
    );

    // Our own hosting story never appears in the content.
    prose = prose.replace(/\bCloudflare\s+Pages\b/gi, "static hosting");

    // Internal engine file paths -> what they are, not where they live.
    prose = prose
      .replace(/`?engine\/test_diff\.py`?/g, "its unit tests")
      .replace(/`?engine\/scope\.py`?/g, "the deterministic scope engine")
      .replace(/`?engine\/diff\.py`?/g, "the deterministic diff engine")
      .replace(/`?engine\/memory\.py`?/g, "the memory engine")
      .replace(/`?engine\/skill_map\.py`?/g, "the skill-mapping engine")
      .replace(/engine\/autopilot/g, "the autopilot engine")
      .replace(/engine\/[a-z_./]+/g, "the backing engine");

    // Hosting-platform brand names in prose -> neutral, case-preserving terms.
    prose = prose
      .replace(
        /\b(GITHUB_TOKEN|GITHUB_ENV|GITHUB_PATH|GITHUB_OUTPUT|GITHUB_HEAD_REF|GITHUB_WORKSPACE)\b/g,
        "`$1`",
      )
      .replace(
        /\bgithub\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)?\b/g,
        (full) => (/`/.test(full) ? full : `\`${full}\``),
      )
      .replace(/\bGitHub\s+Security\s+Lab\b/g, "vendor security lab")
      .replace(/\bGitHub\s+Security\s+Advisories\b/g, "public code advisories")
      .replace(/\bGitHub\s+Advisory\s+Database\b/g, "public advisory database")
      .replace(/\bGitHub\s+Advisor(?:y|ies)\b/g, "public code advisory")
      .replace(/\bGitHub\s+Security\s+Blog\b/g, "vendor security research blog")
      .replace(/\bGitHub\s+Actions\b/g, "CI Actions")
      .replace(/\bgithub(\s+dorks?|\s+dorking)\b/gi, (full, tail) =>
        `${caseMatch(full.slice(0, 6), "public-repo")}${tail}`,
      )
      .replace(/\bGitHub\s+PATs?\b/g, "hosting-platform tokens")
      .replace(/\bGitHub\s+users?\b/gi, (full) => full.replace(/GitHub\s*/i, "platform "))
      .replace(/\bGitHub's\b/g, "the platform's")
      .replace(/\bGitHub\b/g, "public code hosting");

    // Catalog self-references in the disclosed-report docs.
    prose = prose.replace(
      /per the convention in this directory's README/gi,
      "per the collection's catalog convention",
    );

    return prose;
  });

  return cleaned
    .join("")
    .replace(/\n---[^\S\n]*\n(?:[^\S\n]*\n?)+---[^\S\n]*\n/g, "\n---\n\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function sanitizeLine(value) {
  return sanitizeMarkdown(String(value ?? ""))
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/* -------------------------------------------------------------------------- */
/* Parsing                                                                    */
/* -------------------------------------------------------------------------- */

function parseFrontmatter(raw) {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) return { frontmatter: {}, body: raw };
  let frontmatter = {};
  try {
    frontmatter = YAML.parse(match[1]) ?? {};
  } catch (error) {
    console.warn(`[ingest] Could not parse frontmatter: ${error.message}`);
  }
  return { frontmatter, body: raw.slice(match[0].length) };
}

function firstHeading(body) {
  const match = body.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : "";
}

/* -------------------------------------------------------------------------- */
/* Corpus notes: engagements, provenance, research constraints                */
/* -------------------------------------------------------------------------- */

async function readEngagements() {
  const filePath = path.join(SOURCE_DIR, "ENGAGEMENTS.md");
  if (!existsSync(filePath)) return { engagements: [], note: "" };
  const raw = (await readFile(filePath, "utf8")).replace(/\r\n/g, "\n");

  const engagements = [];
  const rowRe =
    /^\|\s*(\d+)\s*\|\s*([0-9]{4} Q[1-4])\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)\s*\|\s*([^|]+?)\s*\|$/gm;
  let match;
  while ((match = rowRe.exec(raw))) {
    engagements.push({
      id: Number(match[1]),
      period: match[2],
      type: sanitizeLine(match[3]),
      region: sanitizeLine(match[4]),
      stackClass: sanitizeLine(match[5]),
      findings: {
        critical: Number(match[6]),
        high: Number(match[7]),
        medium: Number(match[8]),
        low: Number(match[9]),
      },
      skillsNote: sanitizeLine(match[10]),
    });
  }

  const noteMatch = raw.match(
    /Specifics are intentionally redacted per signed SoWs \/ NDAs\./,
  );
  return {
    engagements,
    note: noteMatch ? "Client specifics are redacted per signed SoWs / NDAs; only engagement shape is recorded." : "",
  };
}

async function readProvenance() {
  const filePath = path.join(SOURCE_DIR, "docs", "credits.md");
  const provenance = [];
  if (!existsSync(filePath)) return provenance;
  const raw = (await readFile(filePath, "utf8")).replace(/\r\n/g, "\n");

  const wanted = [
    ["Original / personally-curated skills", "originalSkills"],
    ["Community-contributed skills", "communitySkills"],
    ["Vendored foundation skills", "vendoredSkills"],
    ["Vendored slash commands", "vendoredCommands"],
  ];
  for (const line of raw.split("\n")) {
    const match = line.match(/^\|\s*(?:\*\*)?(.+?)(?:\*\*)?\s*\|\s*(\d+)\s*\|/);
    if (!match) continue;
    const wantedEntry = wanted.find(([prefix]) => match[1].startsWith(prefix));
    if (wantedEntry) {
      provenance.push({ label: sanitizeLine(match[1]), count: Number(match[2]), key: wantedEntry[1] });
    }
  }
  return provenance;
}

async function readCorpusConstraints() {
  const filePath = path.join(SOURCE_DIR, "research", "reports", "README.md");
  const constraints = [];
  if (!existsSync(filePath)) return constraints;
  const raw = (await readFile(filePath, "utf8")).replace(/\r\n/g, "\n");
  const block = raw.split("## Why it's shaped this way")[1]?.split(/\n## /)[0] ?? "";
  for (const line of block.split(/\n/)) {
    const match = line.match(/^-\s+\*\*(.+?)\*\*\s+(.+)$/);
    if (!match) continue;
    constraints.push({
      lead: sanitizeLine(match[1]).replace(/\.$/, ""),
      detail: firstSentence(match[2]),
    });
  }
  return constraints;
}

/* -------------------------------------------------------------------------- */
/* Main                                                                       */
/* -------------------------------------------------------------------------- */

const skillsRoot = path.join(SOURCE_DIR, "skills");
const commandsRoot = path.join(SOURCE_DIR, "commands");
const disclosedRoot = path.join(SOURCE_DIR, "docs", "disclosed-reports");

const skillDirs = (await readdir(skillsRoot, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b));

const commandFiles = (await readdir(commandsRoot))
  .filter((name) => name.endsWith(".md"))
  .sort((a, b) => a.localeCompare(b));

console.log(
  `[ingest] ${skillDirs.length} skill directories, ${commandFiles.length} commands found`,
);

const categoryMeta = new Map(CATEGORY_DEFS.map((category) => [category.id, category]));
const skills = [];
let totalFiles = 0;
let totalWords = 0;
let citedReportCount = 0;
let guideCount = 0;
let vulnClassCount = 0;

/* --- Skills ---------------------------------------------------------------- */

for (const slug of skillDirs) {
  const categoryId = CATEGORY_BY_SKILL.get(slug);
  if (!categoryId) {
    throw new Error(`Uncategorized skill: ${slug}. Add it to CATEGORY_MEMBERS.`);
  }
  const category = categoryMeta.get(categoryId);
  const skillRoot = path.join(skillsRoot, slug);
  const files = await walkFiles(skillRoot);
  const manifestPath = path.join(skillRoot, "SKILL.md");
  if (!existsSync(manifestPath)) {
    throw new Error(`Missing SKILL.md for ${slug}`);
  }
  const manifestRaw = (await readFile(manifestPath, "utf8")).replace(/\r\n/g, "\n");
  const { frontmatter, body } = parseFrontmatter(manifestRaw);

  const fileEntries = [];
  let referenceWords = 0;
  let referenceCount = 0;
  for (const rel of files) {
    const abs = path.join(skillRoot, rel);
    const stat = await readFile(abs);
    fileEntries.push({ path: rel, kind: fileKind(rel), bytes: stat.byteLength });
    if (rel !== "SKILL.md" && /\.mdx?$/i.test(rel)) {
      referenceCount += 1;
      referenceWords += wordCount(stat.toString("utf8"));
    }
  }

  // Per-class cited-report pattern library, when one exists.
  let guide = null;
  let vulnClass = null;
  const disclosedPath = path.join(disclosedRoot, `${slug}.md`);
  if (existsSync(disclosedPath)) {
    const guideRaw = (await readFile(disclosedPath, "utf8")).replace(/\r\n/g, "\n");
    guide = sanitizeMarkdown(guideRaw);
    guideCount += 1;
    vulnClassCount += 1;
    const heading = firstHeading(guideRaw);
    const classMatch = heading.match(/[—-]\s*(.+)$/);
    if (classMatch) vulnClass = sanitizeLine(classMatch[1]);
  }

  const docs = sanitizeMarkdown(body);
  const raw = sanitizeMarkdown(manifestRaw);
  const skillWordCount = wordCount(body);
  const guideWords = guide ? wordCount(guide) : 0;
  const words = skillWordCount + referenceWords + guideWords;

  const reportCount =
    frontmatter.report_count === undefined || frontmatter.report_count === null
      ? null
      : Number(frontmatter.report_count);
  if (reportCount !== null) citedReportCount += reportCount;

  const description = sanitizeLine(frontmatter.description);
  const useCase = sanitizeLine(firstSentence(description) || description);

  skills.push({
    slug,
    name: String(frontmatter.name ?? slug),
    type: "skill",
    title: sanitizeLine(firstHeading(body) || humanize(slug)),
    displayTitle: humanize(slug),
    description,
    category: categoryId,
    categoryLabel: category.label,
    sources: parseSources(frontmatter.sources),
    reportCount,
    vulnClass,
    guide,
    docs,
    raw,
    files: fileEntries,
    fileCount: fileEntries.length,
    referenceCount,
    skillWordCount,
    wordCount: words,
    useCase,
    related: [],
    relatedCommands: [],
  });

  totalFiles += fileEntries.length;
  totalWords += words;
}

/* --- Commands --------------------------------------------------------------- */

const commands = [];
for (const file of commandFiles) {
  const slug = file.replace(/\.md$/, "");
  const categoryId = COMMAND_CATEGORY[slug];
  if (!categoryId) {
    throw new Error(`Uncategorized command: ${slug}. Add it to COMMAND_CATEGORY.`);
  }
  const category = categoryMeta.get(categoryId);
  const raw = (await readFile(path.join(commandsRoot, file), "utf8")).replace(/\r\n/g, "\n");
  const { frontmatter, body } = parseFrontmatter(raw);

  const docs = sanitizeMarkdown(body);
  const sanitizedRaw = sanitizeMarkdown(raw);
  const description = sanitizeLine(frontmatter.description);
  const useCase = sanitizeLine(firstSentence(description) || description);

  commands.push({
    slug,
    name: `/${String(frontmatter.name ?? slug)}`,
    type: "command",
    title: sanitizeLine(firstHeading(body) || `/${slug}`),
    displayTitle: `/${slug}`,
    description,
    category: categoryId,
    categoryLabel: category.label,
    sources: [],
    reportCount: null,
    vulnClass: null,
    guide: null,
    docs,
    raw: sanitizedRaw,
    files: [{ path: `${slug}.md`, kind: "markdown", bytes: Buffer.byteLength(raw, "utf8") }],
    fileCount: 1,
    referenceCount: 0,
    skillWordCount: wordCount(body),
    wordCount: wordCount(body),
    useCase,
    related: [],
    relatedCommands: [],
  });

  totalFiles += 1;
  totalWords += wordCount(body);
}

if (skills.length !== 87) {
  console.warn(`[ingest] Expected 87 skills, ingested ${skills.length}`);
}
if (commands.length !== 17) {
  console.warn(`[ingest] Expected 17 commands, ingested ${commands.length}`);
}

/* --- Related entries -------------------------------------------------------- */

const skillBySlug = new Map(skills.map((skill) => [skill.slug, skill]));

for (const skill of skills) {
  const own = slugTokens(`${skill.name} ${skill.displayTitle} ${skill.description}`);
  const scored = skills
    .filter((other) => other.slug !== skill.slug && other.category === skill.category)
    .map((other) => ({
      slug: other.slug,
      score: jaccard(own, slugTokens(`${other.name} ${other.displayTitle} ${other.description}`)),
    }))
    .sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
  skill.related = scored.slice(0, 4).map((entry) => entry.slug);
}

for (const command of commands) {
  const haystack = command.raw;

  // Skills the command routes to, mentioned by name in its own body.
  const mentioned = skills
    .filter((skill) => new RegExp(`\\b${skill.slug.replace(/[-]/g, "[-_]")}\\b`).test(haystack))
    .sort((a, b) => a.slug.localeCompare(b.slug));
  const own = slugTokens(`${command.slug} ${command.description}`);
  const fill = skills
    .filter((skill) => !mentioned.includes(skill))
    .map((skill) => ({
      slug: skill.slug,
      score: jaccard(own, slugTokens(`${skill.name} ${skill.displayTitle} ${skill.description}`)),
    }))
    .sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
  command.related = [...mentioned, ...fill.map((entry) => skillBySlug.get(entry.slug))].slice(0, 5).map((s) => s.slug);

  // Sibling commands referenced as /name in the body.
  command.relatedCommands = commands
    .filter((other) => other.slug !== command.slug)
    .filter((other) => new RegExp(`/${other.slug}\\b`).test(haystack))
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .slice(0, 5)
    .map((other) => other.slug);
}

// Reverse mapping: which commands route to which skills.
for (const command of commands) {
  for (const skillSlug of command.related.slice(0, 5)) {
    const skill = skillBySlug.get(skillSlug);
    if (skill && skill.relatedCommands.length < 4 && !skill.relatedCommands.includes(command.slug)) {
      skill.relatedCommands.push(command.slug);
    }
  }
}

/* --- Categories --------------------------------------------------------------- */

const categories = CATEGORY_DEFS.map((definition) => ({
  id: definition.id,
  label: definition.label,
  shortLabel: definition.shortLabel,
  accent: definition.accent,
  blurb: definition.blurb,
  intro: definition.intro,
  count:
    skills.filter((skill) => skill.category === definition.id).length +
    commands.filter((command) => command.category === definition.id).length,
}));

/* --- Corpus notes --------------------------------------------------------------- */

const engagementData = await readEngagements();
const provenance = await readProvenance();
const constraints = await readCorpusConstraints();

const corpus = {
  provenance,
  constraints,
  engagements: engagementData.engagements,
  engagementNote: engagementData.note,
  attribution: {
    collection: "Claude-BugHunter",
    author: "Sachin Sharma",
    codeLicense: "MIT",
    contentLicense: "CC BY 4.0",
  },
};

const meta = {
  generatedAt: new Date().toISOString(),
  siteName: "Security Skills Directory",
  skillCount: skills.length,
  commandCount: commands.length,
  categoryCount: categories.length,
  vulnClassCount,
  citedReportCount,
  guideCount,
  totalFiles,
  totalWords,
  engagementCount: engagementData.engagements.length,
};

await mkdir(OUT_DIR, { recursive: true });
await writeFile(path.join(OUT_DIR, "skills.json"), `${JSON.stringify(skills, null, 2)}\n`);
await writeFile(path.join(OUT_DIR, "commands.json"), `${JSON.stringify(commands, null, 2)}\n`);
await writeFile(path.join(OUT_DIR, "categories.json"), `${JSON.stringify(categories, null, 2)}\n`);
await writeFile(path.join(OUT_DIR, "corpus.json"), `${JSON.stringify(corpus, null, 2)}\n`);
await writeFile(path.join(OUT_DIR, "meta.json"), `${JSON.stringify(meta, null, 2)}\n`);

console.log(
  `[ingest] Wrote ${skills.length} skills, ${commands.length} commands, ${categories.length} domains, ` +
    `${vulnClassCount} vulnerability classes, ~${citedReportCount} cited reports, ` +
    `${totalWords.toLocaleString("en-US")} words to src/data/`,
);
