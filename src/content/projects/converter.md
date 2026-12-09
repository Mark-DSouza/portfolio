---
title: 'Converter'
description: 'An offline, installable converter for weight, height, BMI, distance, and pace—redesigned as a precision instrument, with a hand-written WebGL shader and zero runtime dependencies.'
date: 2026-11-18
tags: ['typescript', 'pwa', 'webgl', 'playwright', 'claude-code']
status: 'shipped'
featured: true
priority: 0
repoUrl: 'https://github.com/Mark-DSouza/converter'
demoUrl: 'https://mark-dsouza.github.io/converter/'
cover: './converter-cover.gif'
---

Converter is a single-page web app for the conversions Mark actually uses: weight, height, BMI, distance, and pace. All the math runs on the device, it works offline, and it stores nothing: no accounts, no back end, no saved inputs. [Try the Demo](https://mark-dsouza.github.io/converter/) or read the [source on GitHub](https://github.com/Mark-DSouza/converter).

## Origin: A converter built for one person

The [first specification](https://github.com/Mark-DSouza/converter/issues/1) states the problem in Mark's own words:

> I regularly need to convert my weight between kilograms and pounds, my height between metres and feet + inches, and work out my BMI. Today that means searching the web or opening a generic converter app full of units I never use, ads, and extra taps. None of them tell me what I actually want to know about BMI…

So the BMI card has no inputs of its own. It reads the weight and height already entered in the cards above, in either unit system, with no toggle. It shows the BMI with its WHO category and its Asian category side by side, so it's visible when they disagree. It also shows how many kilograms and pounds one BMI point is at the current height, and the exact weight that reaches the next whole BMI number down and up. Categories come from the BMI as displayed, so the number and its label always agree: 24.996 shows as 25.00 and reads WHO Overweight.

![Converter on a phone, with a height of 1.78 metres entered. Typing a weight of 92 kilograms, then 64, makes the pounds readout tick, sends a burst along the green trace, and slides the BMI marker and the logo's gauge needle between Normal and Overweight.](./converter-weight.gif)

Distance (km ⇄ mi) and Pace (min/km ⇄ min/mi) cards followed. Pace adds Finish times for 5K, 10K, half marathon, and marathon, worked out from the full-precision pace rather than the rounded one on screen.

Converter is hosted on GitHub Pages and installs through Chrome's own "Install app" prompt. Mark checked it on a real Android phone: the installed app opens standalone and converts in airplane mode.

## The redesign: Craft at first sight

Converter worked, but in the words of the [redesign specification](https://github.com/Mark-DSouza/converter/issues/21), "it looks like a settings page: one plain column of grey cards, one blue accent, nothing memorable." Recruiters and hiring managers decide in about ten seconds, often on a phone, and a static app has no back end or scale story to impress them. The craft has to show at first sight. The brief was a full visual redesign that changes nothing about behavior.

Mark compared three throwaway prototypes side by side in the browser, on a branch that was never merged: Precision instrument, Blueprint, and Aurora glass as the control. He chose **Instrument** and recorded why in the repo's first ADR: the app looks like a piece of precision measuring hardware. Each card is a module on the device, the numbers are big readouts, the labels are silkscreened, and orange is the only accent color. It grows out of what the app is (units, scales, measurement), it rewards a close look, and it doesn't read as a generic AI-generated look.

Blueprint, a cyan-on-navy technical drawing, was the strongest runner-up. Its all-mono type and line-only inputs made the numbers feel lighter and less like readouts, and it leaned toward a sci-fi HUD. Aurora glass looked polished, but it's the most widely used look of 2024–26 and says nothing about measurement.

The details follow the idea. The CONVERTER wordmark hides four instruments: the C is a protractor, the O is a gauge whose needle tracks BMI, the V is a pair of dividers, and the T is a vernier caliper. Under the BMI readout, WHO and Asian category bands light up and a marker slides along a 14–42 ruler. Behind everything, an electric-green phosphor trace runs like an oscilloscope, and each conversion sends a burst along it. Finish times appear one after another.

![The Pace card on a phone. Typing a pace of 5 minutes per kilometre brings in the Finish times for 5K, 10K, half marathon, and marathon one row after another, each with a growing bar. Adding 30 seconds makes every time tick to its new value.](./converter-pace.gif)

A calibration ruler sits in the right gutter, and an orange glow travels along it as the page scrolls. The scroll scale is decorative: it never changes values or focus, and it's absent from the accessibility tree.

![Converter scrolling down to the colophon and back up on a phone, while an orange glow travels down the calibration ruler on the right edge and returns.](./converter-ruler.gif)

From 960 pixels wide the device widens into a two-column panel, with each results module beside the modules it reads, so reading and focus order stay the same as on a phone.

![Converter's two-column desktop panel. Typing a new weight on the left updates the BMI module beside it: the readout ticks, the category bands change, the marker slides, and a burst runs along the trace across the top.](./converter-desktop.gif)

## Under the hood

**The constraints carried over from the specification.** Vanilla TypeScript and Vite, with no UI framework and no runtime JavaScript dependencies apart from self-hosted fonts. Still an offline, installable PWA. WCAG AA contrast in both themes. Lighthouse at or near 100. No intro, splash screen, or input delay. The colophon says it in one line: `offline · installable · 0 deps`.

**The shader draws only the traces.** The background is first a still frame drawn in CSS: the graticule, the vignette, and the traces as a masked SVG waveform. That frame is the source of truth. One hand-written fragment shader of about 5 KB, with no graphics library, draws the moving traces over it, and its first frame matches the static frame exactly, so the hand-over can't be seen. The shader reads each trace's position and color from the static frame's elements, so layout and theme stay in CSS and the light theme needs no shader variant. It loads after the first frame and an idle callback, and pauses while the tab is hidden. In the final Lighthouse runs, the page's largest paint was the static CSS trace, not the shader.

**The fallbacks are finished designs.** Under reduced motion, or without WebGL, the static frame stays and nothing animates. It isn't a placeholder: it's also what the visual baselines capture.

**Accessibility was a contract.** Labels, focus order, regions, and screen-reader output had to stay unchanged, and the existing behavior specs had to pass unedited; needing to change one counted as a regression, not a test update. Every decorative layer is hidden from assistive technology and never intercepts input.

**The phone performance rule was reversed on purpose.** The redesign specification said the shader should render at lower resolution and frame rate on phones. At about 0.6× resolution, 30 fps, and default 16-bit `mediump` precision, the trace visibly stepped and pixelated as it moved. So the shader renders at the device's pixel density (capped at 2×), at full frame rate, with `highp` precision where available and slope-corrected line distance. That costs more battery, and the ADR says not to "optimise" it back without checking the trace on a real phone.

## How it was built

Each act started as a specification issue agreed with Mark, then split into tickets. The redesign went from specification to prototypes, to the ADR, to tickets. Claude Code implemented the tickets, and the commits carry its co-author trailer. The behavior tests were the contract each ticket had to pass.

The tests have two seams. Vitest covers the pure calculation module (conversions, the BMI report, Finish times), which the first specification had written test-first. Playwright runs functional and visual tests against the production build, in Chromium at a phone and a desktop viewport, each in light and dark. It runs inside the official Playwright Docker image both locally and in CI, with the image tag read from `package.json`, so the screenshots match. Retries are off: a flaky test fails the run instead of passing on a second try. CI runs type checks, unit tests, build, and end-to-end tests, and deploys to GitHub Pages only when all pass on `main`.

The final acceptance ran Lighthouse's mobile preset against the live site, in light, dark, and dark with WebGL off: 100 for performance, accessibility, and SEO, and 96 for best practices. The one failing audit is legible font sizes, from the small silkscreen labels; raising them would clear it, so it's left open as a design call.

## Status

Shipped. Every redesign ticket is done, and every push to `main` is tested and deployed to GitHub Pages.
