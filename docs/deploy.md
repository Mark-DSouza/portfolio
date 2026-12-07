# Deploy: Cloudflare Workers

Publishing is merging to `main` (ADR-0001). Read this before changing `wrangler.jsonc`, `.bun-version`, or anything in the Cloudflare dashboard.

- **Workers Builds, Git-connected.** Build `bun run build`, deploy `npx wrangler deploy`, triggered only by `main`. Non-production branch builds and previews are off (ADR-0001).
- **Bun version, set in two places.** `BUN_VERSION` is a dashboard variable pinned to the version in `.bun-version`, which CI reads. The two must move together, and nothing enforces it.
- **Assets-only: no Worker script** (ADR-0002). Cloudflare's autoconfig bot proposed the `@astrojs/cloudflare` SSR adapter, and it was rejected. The `name` in `wrangler.jsonc` must stay `portfolio`, the live worker.
- **Serving semantics are explicit in `wrangler.jsonc`:** automatic trailing slashes, and the styled 404 through `not_found_handling`.
- **Custom domain:** the `markdsouza.dev` apex, with its zone in the same account. The workers.dev URL and preview URLs are off for SEO, through `workers_dev` and `preview_urls` in `wrangler.jsonc`: each deploy reapplies that file over the dashboard toggles.
