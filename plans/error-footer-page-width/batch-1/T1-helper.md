# T1 — shared error-page footer helper

## Context

Three authored gates each carry an identical `footerPaths(jar)` and an `onFooter` closure:
`tests/oracle/svg-conformance/class-oneline-body.authored.test.ts:54-58,215-260`,
`actor-line-routing.authored.test.ts:62-66,273-318`, `object-colour-refusal.authored.test.ts:66-70,~319-368`. The
#283 ruling adds a width rule to that exemption ([decisions.md D1–D3](../decisions.md#auto-confirmed-unattended)).

## Task

Create `tests/oracle/svg-conformance/error-page-footer.ts` (test first, `error-page-footer.test.ts`):

- Move verbatim: `FOOTER_VERSION = 'PlantUML version'`, `FOOTER_FROM = '[From '`, `footerPaths(jar)` (with their
  JSDoc and the `PSystemError.java` citations).
- Add `WIDTH_PATHS = ['svg/@width', 'svg/@viewBox[2]']` (D2; cite `PSystemError.java:128-134`).
- Add `versionLineSetsWidth(svg, isVersion)`: true when the version `<text>`'s `x + textLength + 2` (right margin,
  `PSystemError.java:128`) is `>=` every other `<text>`'s `x + textLength` (missing `textLength` = 0) and every
  `<rect>`'s `x + width`, and the page has no `<image>`, `<path>` or `<polygon>` (D3). False when no version text is
  found. Walk `normalizeSvg` output (`attrs`, `children`).
- Add the one entry point the gates use:
  `errorPageFooter(ours: string, jar: string): (path: string) => boolean`. It is true for a path on or under a
  `footerPaths(jar)` entry, and for a `WIDTH_PATHS` entry when `versionLineSetsWidth` holds for the jar (version by
  `startsWith(FOOTER_VERSION)`) **and** for ours (version text `=== fullDescription()`, `src/core/version.ts:40`).
- Each export gets JSDoc naming the 2026-10-10 and 2026-11-24 (#283) rulings.

## Write-set

`tests/oracle/svg-conformance/error-page-footer.ts`, `tests/oracle/svg-conformance/error-page-footer.test.ts`.

## Read-set

`class-oneline-body.authored.test.ts:200-260`, `normalize.ts` (`NormalizedNode`), `svg-comments.test.ts` (shape),
`src/core/version.ts:35-42`, `tests/fixtures/class-oneline-body/ocb-long.svg`,
`tests/fixtures/object-colour-refusal/ocr-desc-map-dup.svg`, `measurements/widest-probe.mts`.

## Interface contract (consumed by T2–T4)

```ts
export const FOOTER_VERSION: 'PlantUML version';
export const FOOTER_FROM: '[From ';
export function footerPaths(jar: string): string[];
export function errorPageFooter(ours: string, jar: string): (path: string) => boolean;
```

## Acceptance (Given/When/Then)

- Given the jar `ocb-long.svg`, when `footerPaths`, then exactly `['svg/g[1]/text[1]', 'svg/g[1]/text[2]',
  'svg/g[1]/rect[1]']` (check the real paths once and pin them).
- Given a synthetic jar/ours pair whose version text is the widest block on both, when `errorPageFooter(...)`, then
  `'svg/@width'` and `'svg/@viewBox[2]'` are true and `'svg/@height'`, `'svg/@viewBox[3]'` are false.
- Given the same pair with one body `<text>` on ours whose right edge exceeds ours' version edge + 2 (the
  `ocr-desc-map-dup` shape), then `'svg/@width'` is false.
- Given a page with an `<image>` (Welcome logo shape), then `'svg/@width'` is false.
- Given a body text path (e.g. `svg/g[1]/text[5]`), then false in every case.

## Quality bar

Assert exact booleans and arrays. Vitest. ≤30 NLOC per function, CCN ≤10.
Observability: N/A — no new observable operations. Rollback: Reversible.

Commit: `test(oracle): share the error-page footer exemption, with #283 width` · `Refs: #283`.
