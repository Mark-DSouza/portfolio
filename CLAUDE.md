# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Mark D'Souza's engineering portfolio + blog at `markdsouza.dev`. Astro 7 (static output), Tailwind 4, Bun. The v1 spec is GitHub issue #1; the domain glossary is `CONTEXT.md` (Project, Case study, Demo, Post, Featured, Priority, Cover, Tag are canonical terms). Original stack rationale: `docs/handoffs/markdsouza-portfolio-handoff.md` — where it and issue #1 differ, the issue wins.

## Commands

```bash
bun install          # deps
bun run dev          # dev server
bun run build        # production build → dist/
bun run typecheck    # astro check
bun run test         # unit + e2e
bun run test:unit    # comparator unit tests only
bun run test:e2e     # Playwright suite against the wrangler-served fixture site
bun run lint:prose   # Vale prose lint; needs vale at .vale-version on PATH, then `vale sync` once
```

## Structure

```
src/content.config.ts     zod schemas for blog + projects collections
src/content/{blog,projects}/   real content (markdown, co-located images)
src/lib/ordering.ts       Featured → Priority desc → date desc comparator (unit-tested)
src/lib/content.ts        post sorting, tag derivation, project ordering
src/pages/                landing, blog (+tags), projects, rss.xml, 404
src/layouts/Layout.astro  head/meta/theme script, header, footer
tests/unit/               comparator tests
tests/e2e/                Playwright suite (journeys, HTTP truths); harness.ts owns the fixture-build protocol
tests/e2e/guards/         browserless build guards + artifact checks (own Playwright project, runs once)
tests/fixtures/           mock content the e2e suite builds and serves (plus failing-schema variants); facts.ts holds the hand-transcribed literals specs assert against
.vale.ini, .vale-version  Vale config (Vale + Microsoft styles, Microsoft package pinned by release URL) and pinned binary version
.vale/styles/            synced styles, gitignored except config/, which holds the committed vocabulary (vocabularies/Portfolio/accept.txt)
```

## Testing model (do not change without discussion)

Two seams, pre-agreed (ADR-0003): (1) **e2e** — Playwright builds the fixture content through `buildFixtureSite(variant)` in `tests/e2e/harness.ts`, serves it with `wrangler dev` under the production `wrangler.jsonc` semantics (ADR-0002), and asserts what a visitor experiences in Chromium (desktop + mobile projects) and over HTTP; build-time schema guards and artifact checks (zero emitted JS) live in `tests/e2e/guards/`, a browserless Playwright project scoped by directory so its real-build specs run exactly once. (2) **unit tests** for the ordering comparator. **Tests always use mock fixture data, never real content**, with expectations hardcoded from the fixture literals — the multi-consumer ones transcribed by hand into `tests/fixtures/facts.ts`, never generated from the fixtures (that would make the suite tautological). The harness is the single owner of the build dir protocol (`CONTENT_DIR`, per-variant `OUT_DIR`/`CACHE_DIR` split, pre-build output wipe) — never spawn `astro build` in a test directly; its why-comments explain the footguns. CI (`.github/workflows/ci.yml`: parallel `typecheck`, `test` — unit + e2e — a real-content `build`, and `lint-prose`, which is a linter over real prose, not a third seam) runs on every PR to main and every push to main. All four are required status checks in the "Protect Default Branches" ruleset, which also requires a PR into `main` and has no bypass actors: a red check blocks the merge, admins included.

## Behavior invariants (enforced by tests)

- Publishing is merging to `main` (ADR-0001): builds are environment-independent, and a WIP post lives on an unmerged branch and is previewed locally (`bun run dev`, or `bun run build` + `wrangler dev` for the deploy-faithful version). A stray `draft:` frontmatter key — or any unrecognized key, schemas are strict — fails the build.
- Projects order: featured first, then priority (higher first, default 0), then date desc. Featured projects render as landing-page cards.
- Every tag on a published post gets `/blog/tags/<tag>`; tags are zod-enforced lowercase-kebab; the blog index lists tags alphabetically.
- `/rss.xml` carries every post. Sitemap + robots.txt ship.
- A piece with a Cover emits an absolute, resolvable `og:image`; a piece without one emits none.
- Rendered calendar dates never shift with the build machine's timezone (fixture builds run at `TZ=Etc/GMT+12` to prove it).
- **Zero emitted JS files.** The only JavaScript is the inline theme script (dark default on first visit, toggle persisted to localStorage). No React in v1 — adding an island is a spec change, not a convenience.

## Design

Restrained synthwave: deep-night base, neon magenta/cyan accents (CSS vars in `src/styles/global.css`, flipped by `data-theme` on `<html>`), Space Grotesk display, mono for metadata, one horizon-gradient moment on the landing hero. Do not tip into Synthwave-'84 kitsch; do not ship anything that reads as a template.

## Content rules

- **Real content only — never invent case studies, posts, or claims.** Landing copy and the `the-life-ledger` case study were approved by Mark on 2026-07-10.
- Launched 2026-07-10: the first Post is published and `markdsouza.dev` is live.
- Scope boundary: engineering brand only — Flashback Photography (Mark's photography business) never appears here.
- **Prose lint (ADR-0004):** Vale checks Posts, Case studies, `docs/` and `CONTEXT.md` (frontmatter `title`/`description` included) against the Microsoft Writing Style Guide; only errors fail CI, warnings are advisory. Close up em dashes (`word—word`). No rule is ever disabled: a legitimate technical term or proper noun the lint flags is one line in the Portfolio `accept.txt`; a real error is fixed, never accepted.

## Deploy (Cloudflare Workers)

Workers Builds, Git-connected: build `bun run build`, deploy `npx wrangler deploy`, triggered only by `main` (non-production branch builds and previews are off — ADR-0001); `BUN_VERSION` pinned as a dashboard variable to the version in `.bun-version` (CI reads that file; the two must move together — nothing enforces it). `wrangler.jsonc` is **assets-only — no Worker script** (ADR-0002; Cloudflare's autoconfig bot proposed the `@astrojs/cloudflare` SSR adapter and was deliberately rejected), and its `name` must stay `portfolio`, the live worker. Serving semantics are explicit there: auto trailing slashes, styled 404 via `not_found_handling`. Custom domain: `markdsouza.dev` apex (zone in the same account); the workers.dev URL and preview URLs are off (SEO) via `workers_dev`/`preview_urls` in `wrangler.jsonc`, since each deploy re-applies that file over dashboard toggles. Publishing is merging to `main` (ADR-0001).

## Deferred (see handoff §6 / issue #1 out-of-scope)

Email routing, analytics, comments, contact form, defensive `.com`, demo subdomains.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `Mark-DSouza/portfolio` (via the `gh` CLI); external PRs are not a triage surface. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
