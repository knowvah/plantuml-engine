/**
 * The error-page footer exemption the authored gates apply to an error row: which `compareSvg` paths count as footer.
 *
 * Two rulings define it. 2026-10-10: the stock jar's error page and ours are conformant apart from the footer, whose
 * version line prints this port's version and whose `[From ` box names `in.puml` (DIVERGENCES.md "Error pages").
 * 2026-11-24 (#283, option 1): when the version line is the widest block on both pages, the page width it sets also
 * counts as footer. Having no Welcome block is not enough: `ocr-desc-map-dup` has none, and a listing line is wider
 * (docs/svg-conformance.md "The version line's width").
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/error/PSystemError.java#getGraphicalFormatted
 */
import { fullDescription } from '../../../src/core/version.js';
import { compareSvg } from './compare.js';
import type { NormalizedNode } from './normalize.js';
import { normalizeSvg } from './normalize.js';

/** The footer's version line: its text is this port's version, not the jar's (DIVERGENCES.md "Error pages"). */
export const FOOTER_VERSION = 'PlantUML version';
/** The footer's source box, `[From <file> (line N) ]`: its file name differs (`in.puml`). */
export const FOOTER_FROM = '[From ';

/**
 * The page-size paths the version line's width can move (D2): the width and the viewBox width. This deliberately
 * narrows the list in the #283 ruling (2026-11-24), which also names `svg/@height` and all of `svg/@viewBox`, to the
 * part its own condition, "that comes from the version line's width", can reach. The header is
 * `withMargin(new TextBlockRaw(header(), fc4), 0, 2, 0, 8)` (`PSystemError.java:128`) and the blocks are stacked with
 * `mergeTB` (`:130-133`), so the version line sets the width only; the height never follows it.
 */
export const WIDTH_PATHS: readonly string[] = ['svg/@width', 'svg/@viewBox[2]'];

/** The version header's right margin, the `x2` of `withMargin(..., 0, 2, 0, 8)` (`PSystemError.java:128`). */
const VERSION_RIGHT_MARGIN = 2;

/** The page's right margin, `withMargin(result, 5, 5)` (`PSystemError.java:134`); the left one is in every `x`. */
const PAGE_RIGHT_MARGIN = 5;

/** Tags whose presence means something other than the error text blocks shapes the width (banner, Welcome logo). */
const NON_TEXT_SHAPES: ReadonlySet<string> = new Set(['image', 'path', 'polygon']);

function textOf(n: NormalizedNode): string {
  return (n.children ?? []).map((t) => t.text ?? '').join('');
}

/** Whether a text is the jar's version line. */
export function isJarVersionText(text: string): boolean {
  return text.startsWith(FOOTER_VERSION);
}

/** The paths one `<text>` adds to the footer: itself, and for the `[From ` text the rect drawn just before it. */
function footerPathsOfText(text: string, path: string, rectBefore: string | undefined): string[] {
  if (isJarVersionText(text)) return [path];
  if (!text.startsWith(FOOTER_FROM)) return [];
  return rectBefore === undefined ? [path] : [path, rectBefore];
}

/**
 * The `compareSvg` paths of the jar's footer elements, named as `compareSvg` names a node (per-tag sibling counters):
 * the version `<text>`, the `[From ` `<text>`, and the `<rect>` drawn just before it, behind it (the backcolor of
 * `withMargin(..., 1, 1, 1, 4)`, `PSystemError.java:123-124`). Ruling 2026-10-10.
 */
export function footerPaths(jar: NormalizedNode): string[] {
  const paths: string[] = [];
  const walk = (n: NormalizedNode, path: string): void => {
    const counters: Record<string, number> = {};
    let lastRect: string | undefined;
    for (const c of n.children ?? []) {
      if (c.type !== 'element' || c.tag === undefined) continue;
      counters[c.tag] = (counters[c.tag] ?? 0) + 1;
      const childPath = `${path}/${c.tag}[${String(counters[c.tag])}]`;
      if (c.tag === 'rect') lastRect = childPath;
      if (c.tag === 'text') paths.push(...footerPathsOfText(textOf(c), childPath, lastRect));
      walk(c, childPath);
    }
  };
  walk(jar, jar.tag ?? 'svg');
  return paths;
}

/** A numeric attribute: 0 when missing, NaN when present but not a number. */
function attrNumber(n: NormalizedNode, name: string): number {
  return Number(n.attrs?.[name] ?? 0);
}

/**
 * The right edge one element reaches: `x + textLength` for a `<text>` (missing = 0), `x + width` for a `<rect>`.
 *
 * Code review: a `<text>` with no `textLength` counts as width 0 (D3; the jar's blank listing line has none), so a wide
 * non-blank text lacking `textLength` would let the version line pass as widest; NaN attributes fail closed. Revisit if
 * the jar or this port ever emits a non-blank `<text>` without `textLength`.
 */
function rightEdge(n: NormalizedNode): number {
  if (n.tag === 'text') return attrNumber(n, 'x') + attrNumber(n, 'textLength');
  if (n.tag === 'rect') return attrNumber(n, 'x') + attrNumber(n, 'width');
  return Number.NEGATIVE_INFINITY;
}

interface PageEdges {
  /** The version block's right edge: its `<text>`'s right edge plus `VERSION_RIGHT_MARGIN`. */
  readonly version: number | undefined;
  /** The furthest right edge of every other `<text>` and `<rect>`. */
  readonly other: number;
  /** The first `NON_TEXT_SHAPES` tag the page draws. */
  readonly shape: string | undefined;
}

/** Every element under `n`, in document order. */
function* elementsUnder(n: NormalizedNode): Generator<NormalizedNode> {
  for (const c of n.children ?? []) {
    if (c.type !== 'element') continue;
    yield c;
    yield* elementsUnder(c);
  }
}

function pageEdges(page: NormalizedNode, isVersion: (text: string) => boolean): PageEdges {
  let version: number | undefined;
  let other = Number.NEGATIVE_INFINITY;
  let shape: string | undefined;
  for (const n of elementsUnder(page)) {
    if (n.tag !== undefined && NON_TEXT_SHAPES.has(n.tag)) shape ??= n.tag;
    // Code review: the last text matching the version predicate sets the version edge, and `footerPaths` exempts every
    // text starting with a footer prefix. Revisit if an error listing can echo a line beginning `PlantUML version` or
    // `[From `.
    if (n.tag === 'text' && isVersion(textOf(n))) version = rightEdge(n) + VERSION_RIGHT_MARGIN;
    else other = Math.max(other, rightEdge(n));
  }
  return { version, other, shape };
}

/**
 * Why the version line does not set this page's width, or `undefined` when it does (#283 ruling 2026-11-24, D3). It does
 * when the version block's right edge is at least every other `<text>`'s and `<rect>`'s, the page draws no `<image>`,
 * `<path>` or `<polygon>`, and the page's `@width` and viewBox width end where that edge puts them. The jar draws a page
 * of width `w` at `(int) (w + 1)` (`SvgGraphics.java:135-137`), so both are more than 0 and at most 1 past `w`; any other
 * width comes from somewhere else.
 */
export function versionWidthRefusal(page: NormalizedNode, isVersion: (text: string) => boolean): string | undefined {
  const { version, other, shape } = pageEdges(page, isVersion);
  if (version === undefined) return 'no version line was found';
  if (shape !== undefined) return `the page draws <${shape}>`;
  // `!(>=)`, not `<`: an edge that is NaN must refuse.
  if (!(version >= other)) return `a block reaches ${String(other)}, past the version block at ${String(version)}`;
  const right = version + PAGE_RIGHT_MARGIN;
  const width = attrNumber(page, 'width');
  const viewBoxWidth = Number(page.attrs?.viewBox?.split(/[\s,]+/)[2]);
  if ([width, viewBoxWidth].every((w) => w > right && w <= right + 1)) return undefined;
  return (
    `the page is ${String(width)} wide (viewBox ${String(viewBoxWidth)}), but the version block and the page margin ` +
    `${String(PAGE_RIGHT_MARGIN)} end at ${String(right)}`
  );
}

export interface ErrorPageFooter {
  /** Whether a `compareSvg` path counts as footer. */
  readonly exempts: (path: string) => boolean;
  /** Why the `WIDTH_PATHS` are not exempt, naming the page; `undefined` when they are. */
  readonly widthRefusal: string | undefined;
}

function parsePage(owner: string, svg: string): NormalizedNode {
  try {
    return normalizeSvg(svg);
  } catch (cause) {
    throw new Error(`${owner} error page is not parseable SVG`, { cause });
  }
}

function widthRefusalOf(ours: NormalizedNode, jar: NormalizedNode): string | undefined {
  const portVersion = fullDescription();
  const jarRefusal = versionWidthRefusal(jar, isJarVersionText);
  if (jarRefusal !== undefined) return `the jar's page: ${jarRefusal}`;
  const oursRefusal = versionWidthRefusal(ours, (t) => t === portVersion);
  return oursRefusal === undefined ? undefined : `our page: ${oursRefusal}`;
}

/**
 * The footer exemption for one error row: a path on or under a `footerPaths(jar)` entry (ruling 2026-10-10), and a
 * `WIDTH_PATHS` entry when the version line sets the width on both the jar page (found by its `FOOTER_VERSION` prefix)
 * and ours (found by equality with `fullDescription()`) (#283 ruling 2026-11-24).
 */
export function errorPageFooter(ours: string, jar: string): ErrorPageFooter {
  const oursPage = parsePage('our', ours);
  const jarPage = parsePage("the jar's", jar);
  const footer = footerPaths(jarPage);
  const widthRefusal = widthRefusalOf(oursPage, jarPage);
  return {
    exempts: (path) =>
      footer.some((f) => path === f || path.startsWith(`${f}/`)) ||
      (widthRefusal === undefined && WIDTH_PATHS.includes(path)),
    widthRefusal,
  };
}

/** Every `compareSvg` diff off the footer, as JSON; a width diff carries the reason it is not exempt. */
export function nonFooterDiffs(ours: string, jar: string): string[] {
  const { exempts, widthRefusal } = errorPageFooter(ours, jar);
  const describe = (path: string): string =>
    WIDTH_PATHS.includes(path) && widthRefusal !== undefined ? ` (width not exempt: ${widthRefusal})` : '';
  return compareSvg(ours, jar, 'svg')
    .diffs.filter((d) => !exempts(d.path))
    .map((d) => JSON.stringify(d) + describe(d.path));
}
