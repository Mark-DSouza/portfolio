# Prose is linted against the Microsoft Style Guide: Errors block, warnings print

The repo's prose had no shared standard, and merging to `main` publishes (ADR-0001), so a typo or an inconsistent term in a Post goes live the moment it merges. Vale now lints that prose, using its built-in `Vale` style and the `Microsoft` style package (the Microsoft Writing Style Guide). The lint covers `*.{md,mdx}` in Posts and Case studies (`src/content`), `docs`, and `CONTEXT.md`. The `lint:prose` package script lists those targets, and CI runs that same script, so local runs and CI can't drift apart. `CLAUDE.md`, vendored agent skills, test fixtures, and `.astro` page prose are out of scope.

Only error-level alerts fail. Many Microsoft rules are heuristics (passive voice, sentence length, word choice), and a heuristic shouldn't block personal writing from publishing. The rules keep their shipped severities. The config shows everything down to suggestions in an editor, while the script runs at `warning`. Vale exits non-zero only when an error is present, so errors fail the job and warnings print.

## Consequences

- **No rule is disabled.** `Microsoft.Dashes` stays on, so em dashes are closed up (`word—word`) everywhere in scope, including frontmatter `title` and `description`, which Vale lints too. When a rule flags a legitimate technical term or proper noun, the term gets an entry in the `Portfolio` vocabulary's accept list. A debatable warning stays a warning. A real error gets fixed, never accepted. A case-insensitive entry such as `(?i)agents?` silences a `Microsoft.Terms` substitution without making a sentence-initial "Agents" a `Vale.Terms` error, which a plain lowercase entry would.
- **Inline toggles are rare.** Vale's comment-based toggles are the escape hatch for a deliberate, local deviation, not a way to silence a file.
- **Pinned, first-party tooling.** The Vale binary's version is pinned in `.vale-version`, the same pattern as `.bun-version`. CI downloads that official release and checks it against the release's own checksums. The Microsoft package is pinned to one release download in `.vale.ini`. `vale sync` fetches it, and only the vocabulary is committed. A given commit lints the same way everywhere, just as it builds the same way everywhere (ADR-0001). Locally, Mark installs the same Vale version by hand.
- **Required checks.** `lint-prose` is a fourth parallel CI job beside `typecheck`, `test`, and `build`. All four are required status checks in the ruleset on `main`, so a red check blocks the merge. The ruleset has no bypass actors, by decision: issue #31 planned an admin bypass for emergencies, and Mark chose against it. If an outage turns a check red, nothing merges until the check passes or someone edits the ruleset.
- **No new test seam.** ADR-0003's two seams are unchanged. `lint-prose` is a linter over real prose, the same category as the real-content `build` job, so it doesn't conflict with tests using only mock fixture data. No Playwright guard runs Vale over a planted error, because that would mostly test Vale's own rule engine and pull the Vale binary into the `test` job.

## Considered options

- **Gating on warnings:** rejected. It would turn style heuristics into publishing blockers for personal prose.
- **The official Vale GitHub Action:** rejected. It needs `pull-requests: write` and runs differently from a local `lint:prose`.
- **The npm Vale wrapper:** rejected. It's third-party, lags Vale releases, and downloads its binary in a postinstall step that would need `trustedDependencies`.
