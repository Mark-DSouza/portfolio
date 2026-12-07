import { expect, test } from '@playwright/test';
import { posts, projects } from '../fixtures/facts';

// HTTP-level truths: behaviors that exist only in how the server answers, not
// in any built file. Serving semantics come from wrangler.jsonc (ADR-0002).

test('a mistyped URL answers with a real 404 status carrying the styled page', async ({
  page,
}) => {
  const response = await page.goto('/definitely-not-a-page');
  expect(response?.status()).toBe(404);
  // The styled 404 renders inside the real Layout, not a blank error body.
  await expect(page.locator('body')).toContainText("This page doesn't exist");
  await expect(page.getByRole('link', { name: '← back home' })).toBeVisible();
});

// Social scrapers fetch raw HTML — they never run a browser, so og:image is
// asserted over HTTP where that consumer meets it.
const ogImageOf = (html: string) =>
  html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];

test('a covered piece carries a resolvable absolute og:image; an uncovered one carries none', async ({
  request,
}) => {
  // Both Cover formats stay covered: Alpha (Post) keeps a PNG, while the
  // flagship (Case study) carries an animated GIF. og:image points at the
  // original asset, so each must resolve to its own format's bytes — checked
  // via the file signature: \x89PNG… (bytes 1–3 spell "PNG") and GIF8….
  for (const [path, signature] of [
    [posts.alpha.path, (b: Buffer) => b.subarray(1, 4).toString() === 'PNG'],
    [projects.flagship.path, (b: Buffer) => b.subarray(0, 4).toString() === 'GIF8'],
  ] as const) {
    const ogImage = ogImageOf(await (await request.get(path)).text());
    // Absolute against the production origin: a relative URL is useless to a
    // scraper reading the page off-site.
    expect(ogImage, `og:image on ${path}`).toMatch(/^https:\/\/markdsouza\.dev\//);
    // The fingerprinted asset path must actually resolve to image bytes.
    const asset = await request.get(new URL(ogImage!).pathname);
    expect(asset.status()).toBe(200);
    expect(signature(await asset.body()), `og:image bytes on ${path}`).toBe(true);
  }

  // Beta has no cover: no og:image may be emitted (a broken/empty one would
  // make scrapers render a dead image instead of falling back to text).
  const beta = await (await request.get(posts.beta.path)).text();
  expect(ogImageOf(beta)).toBeUndefined();
});

test('an animated GIF Cover still moves on its card after image conversion', async ({
  request,
}) => {
  // The landing page's Featured card for the flagship renders its Cover
  // through the image pipeline, which re-encodes it. Read the served card
  // image's src straight out of the card link's markup.
  const landing = await (await request.get('/')).text();
  const cardImg = landing.match(
    new RegExp(`<a href="${projects.flagship.path.replace(/\/$/, '')}/?"[^>]*>\\s*<img[^>]* src="([^"]+)"`),
  )?.[1];
  expect(cardImg, 'flagship card image src').toBeDefined();

  const asset = await request.get(cardImg!);
  expect(asset.status()).toBe(200);
  const bytes = await asset.body();
  // A RIFF/WEBP container whose ANIM chunk proves the frames survived;
  // a flattened conversion would be a still WebP with no ANIM chunk.
  expect(bytes.subarray(0, 4).toString()).toBe('RIFF');
  expect(bytes.subarray(8, 12).toString()).toBe('WEBP');
  expect(bytes.includes('ANIM'), 'WebP carries an ANIM chunk').toBe(true);
});

test('a full page load issues zero JavaScript requests', async ({ page }) => {
  const jsRequests: string[] = [];
  page.on('request', (request) => {
    const isScript = request.resourceType() === 'script';
    const isJsFile = new URL(request.url()).pathname.endsWith('.js');
    if (isScript || isJsFile) jsRequests.push(request.url());
  });

  await page.goto('/', { waitUntil: 'networkidle' });

  // The theme script is inline in <head>; nothing else may execute — the
  // zero-emitted-JS invariant, enforced where a visitor would feel it.
  expect(jsRequests).toEqual([]);
});
