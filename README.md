# security.agentskillsmd.online

A 100% static directory of security and bug-hunting agent skills, published at
**security.agentskillsmd.online** — the security & bug-hunting subdomain of
[agentskillsmd.online](https://agentskillsmd.online).

The site indexes a curated bug-hunting skill collection: **87 skills**, **17 slash
commands**, **48 vulnerability classes** with cited public-report pattern libraries,
and **~682 cited public reports**, grouped into eight security domains.

## Domains

| Domain | What it covers |
| --- | --- |
| Web & API | Core web and API vulnerability classes |
| Platforms & Stacks | Next.js, Node.js, Laravel, Spring Boot, ASP.NET, SharePoint |
| Auth & Identity | Sessions, tokens, SSO, Okta, Microsoft Entra |
| Exploit Research | RCE, SSTI, deserialization, XXE, race conditions |
| Cloud & Infrastructure | Cloud misconfig, Kubernetes, CI/CD, IAM, TLS, appliance CVE chains |
| Recon & OSINT | Surface mapping, subdomain takeover, source leaks, scope triage |
| AI, Mobile & Web3 | LLM/RAG abuse, mobile red-team pipelines, Web3 audits |
| Methodology, Reporting & Triage | Hunting methodology, validation gates, evidence hygiene, report writing |

## Stack

- [Astro](https://astro.build/) 7, TypeScript strict, zero client framework
- Build-time ingestion: `scripts/ingest.mjs` parses the source skill tree into
  typed JSON snapshots in `src/data/` (`npm run ingest`, runs automatically on
  `npm run build` via `prebuild`)
- Live client-side search and category/type filter pills persisted in URL query
  params — no runtime API calls
- `@astrojs/sitemap` for `sitemap-index.xml`, plus `robots.txt`, canonical/OG/Twitter
  tags and JSON-LD (`WebSite`, `ItemList`, `BreadcrumbList`, `TechArticle`,
  `FAQPage`, `CollectionPage`)

## Commands

```bash
npm install        # install dependencies
npm run ingest     # rebuild src/data snapshots from the source tree
npm run dev        # local dev server
npm run check      # astro check (0 errors, 0 warnings)
npm run build      # static build to dist/
npm run preview    # serve dist/ locally
```

Set `SKILLS_SOURCE` to point at a different checkout of the source collection.
When the source tree is absent, `ingest` leaves the committed snapshots untouched
so a clean clone still builds.

## Content policy

- Skill content is compiled from the Claude-BugHunter collection by Sachin Sharma
  (code MIT, content CC BY 4.0). Attribution is kept in the footer and in
  `TechArticle` JSON-LD metadata.
- The corpus is written for authorized engagements: bug-bounty scope, signed
  engagement letters, or infrastructure you own. Detail pages carry a concise
  authorized-scope / defensive-triage note.
- The rendered UI carries no references to hosting platforms or repository
  infrastructure. `scripts/audit-sanitize.mjs` verifies the guarantee:
  visible prose contains zero platform-brand mentions; the only surviving tokens
  are CI exploit syntax inside `<code>`/`<pre>` (e.g. workflow context
  expressions), kept verbatim so the copy/download payload stays a working
  skill file.
