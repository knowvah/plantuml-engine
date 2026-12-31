/**
 * What the two standing rulings accept, checked on the drawing. The v1.0 final check (#136) renders each row that
 * claims one of them, and does not take the claim for granted.
 *
 * - **Smetana** (2026-08-09): "the same elements, labels, colours and structure", at other places
 *   (`docs-site/guide/why-no-smetana.md`). The size of a commit box of `@startgit` belongs to the engine too (ruling
 *   2026-12-31): `SmetanaForGit.java:129-134` reads it back from the layout. So does the frame around placed nodes.
 * - **Formulas** (signed 2026-12-31): KaTeX draws an image where JLaTeXMath draws glyph paths. What is around it keeps
 *   its elements, texts and colours, and moves with the size of the formula.
 */
import { readFileSync } from 'node:fs';
import { hasActiveSmetanaPragma } from '../../../scripts/lib/survey-dot-equal.js';
import type { Ruling } from '../../../scripts/lib/v1-final-check.js';
import { fixturePair } from '../../../scripts/lib/v1-final-check-inputs.js';
import { compareSvg } from './compare.js';
import { normalizeSvg, type NormalizedNode } from './normalize.js';
import { isPositionalDiff, readManifest, structuralDiffs } from './json-family-structural.js';
import { renderFixtureGit } from './render-fixture-git.js';

// ---------------------------------------------------------------------------
// Smetana
// ---------------------------------------------------------------------------

const GIT_START = /^\s*@startgit\b/m;
const JSON_FAMILY_START = /^\s*@start(?:json|yaml|hcl)\b/m;

/** The closed set of the ruling: `@startjson`, `@startyaml`, `@starthcl`, `@startgit` and the pragma. */
export function isSmetanaSource(markup: string): boolean {
  return GIT_START.test(markup) || JSON_FAMILY_START.test(markup) || hasActiveSmetanaPragma(markup);
}

const RECT_SIZE = /\/rect\[\d+\]\/@(?:width|height)$/;
const GROUP_RECT = /^svg\/g\[1\]\/g\[(\d+)\]\/rect\[1\]\//;
const FIRST_RECT = 'svg/g[1]/rect[1]/@';

const attributeOf = (tag: string | undefined, name: string): string | undefined =>
  new RegExp(` ${name}="([^"]*)"`).exec(tag ?? '')?.[1];

/** Whether the first rectangle of the page is its background: it starts at the origin. */
function hasBackgroundRect(golden: string): boolean {
  const first = /<rect[^>]*>/.exec(golden)?.[0];
  return attributeOf(first, 'x') === '0' && attributeOf(first, 'y') === '0';
}

/** Whether a difference is a size that follows from where the engine put the nodes. */
export function isPlacedSize(path: string, markup: string, golden: string): boolean {
  if (!RECT_SIZE.test(path)) return false;
  if (GIT_START.test(markup)) return true;
  if (path.startsWith(FIRST_RECT)) return hasBackgroundRect(golden);
  const group = GROUP_RECT.exec(path)?.[1];
  if (group === undefined) return false;
  const classes = [...golden.matchAll(/<g class="([^"]*)"/g)].map((match) => match[1]);
  return classes[Number(group) - 1] === 'cluster';
}

/** The rows that `structuralDiffs` finds by type and slug; it knows which canvas Smetana rounds. */
const JSON_FAMILY_ID = /^(?:svg|authored)-(json|yaml|hcl)\/(.+)$/;

function jsonFamilyDiffs(type: string, slug: string): readonly string[] {
  // Three rows have a named consequence of the placement and a ceiling of their own (json-family-structural.test.ts).
  return `${type}/${slug}` in readManifest().divergent ? [] : structuralDiffs(type, slug).diffs;
}

function smetanaDiffs(id: string, markup: string, golden: string): readonly string[] {
  const [, type, slug] = JSON_FAMILY_ID.exec(id) ?? [];
  if (type !== undefined && slug !== undefined) return jsonFamilyDiffs(type, slug);
  return compareSvg(renderFixtureGit(markup), golden, 'deterministic')
    .diffs.filter(({ path }) => !isPositionalDiff(path) && !isPlacedSize(path, markup, golden))
    .map(({ path, actual, expected }) => `${path}: ${String(actual)} != ${String(expected)}`);
}

// ---------------------------------------------------------------------------
// Formulas
// ---------------------------------------------------------------------------

export function isFormulaSource(markup: string): boolean {
  return /<(?:math|latex)>|^\s*@start(?:math|latex)\b|^\s*\{\{\s*(?:math|latex)\b/im.test(markup);
}

/** Where a shape is and how large it is. A text keeps its `textLength`. */
const GEOMETRY = new Set(['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'd', 'points', 'width', 'height', 'transform']);
/** What a page that is scaled to a size multiplies too, by a factor that the size of the formula decides. */
const SCALED = new Set(['rx', 'ry', 'stroke-width', 'stroke-dasharray', 'font-size', 'textLength']);
const SCALE_TO_FIT = /^\s*scale\s+(?:max\b|\d+\s*(?:width|height|[*x]))/im;

interface Shape {
  readonly tag: string;
  /** The element without its geometry. */
  readonly look: string;
}

const JAR_VERSION = '$version$';

/** How two drawings of one source are read. */
interface Reading {
  /** What this library prints where the jar prints its own version (ruling: DIVERGENCES.md). */
  readonly version: string;
  /** The page is scaled to a size. */
  readonly scaled: boolean;
}

function lookOf(node: NormalizedNode, { version, scaled }: Reading): string {
  const text = (node.children ?? []).flatMap((child) => (child.type === 'text' ? [child.text ?? ''] : [])).join('');
  const versioned = text.includes(version) || text.includes(JAR_VERSION);
  const kept = Object.entries(node.attrs ?? {})
    .filter(([name]) => !GEOMETRY.has(name) && !(scaled && SCALED.has(name)) && !(versioned && name === 'textLength'))
    .map(([name, value]) => `${name}="${value}"`);
  return [node.tag, ...kept, text.replaceAll(version, JAR_VERSION)].join(' ');
}

/** The shapes below a node, in the order they are drawn. */
function shapesBelow(node: NormalizedNode, reading: Reading): Shape[] {
  return (node.children ?? [])
    .filter((child) => child.type === 'element' && child.tag !== 'defs')
    .flatMap((child) => [{ tag: child.tag ?? '', look: lookOf(child, reading) }, ...shapesBelow(child, reading)]);
}

const isArtwork = ({ tag }: Shape): boolean => tag === 'path' || tag === 'image';
const looks = (shapes: readonly Shape[], tag: string): string[] =>
  shapes.filter((shape) => shape.tag === tag).map(({ look }) => look);

/** A path of the diagram has a line, and a glyph has none. */
const isLine = (look: string): boolean => / stroke="(?!none)/.test(look);

const PLAIN: Reading = { version: JAR_VERSION, scaled: false };

/** What differs between two drawings of a source with formulas, apart from the formulas. */
export function formulaDiffs(ours: string, jar: string, reading: Reading = PLAIN): string[] {
  const [mine, theirs] = [ours, jar].map((svg) => shapesBelow(normalizeSvg(svg), reading)) as [Shape[], Shape[]];
  if (looks(mine, 'image').length <= looks(theirs, 'image').length) return ['no image of a formula'];
  const rest = (shapes: readonly Shape[]): string[] => shapes.filter((s) => !isArtwork(s)).map(({ look }) => look);
  const [a, b] = [rest(mine), rest(theirs)];
  const texts = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => i)
    .filter((i) => a[i] !== b[i])
    .map((i) => `${a[i] ?? 'nothing'} != ${b[i] ?? 'nothing'}`);
  const [lines, theirLines] = [looks(mine, 'path').filter(isLine), looks(theirs, 'path').filter(isLine)];
  const sameLines = lines.length === theirLines.length && lines.every((look, i) => look === theirLines[i]);
  return sameLines ? texts : [...texts, `lines: ${lines.join(', ')} != ${theirLines.join(', ')}`];
}

const packageVersion = (): string =>
  (JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')) as { version: string }).version;

// ---------------------------------------------------------------------------
// The check
// ---------------------------------------------------------------------------

/** The ruling that a row's source falls under, if any. */
export function rulingFor(id: string): Ruling | undefined {
  const pair = fixturePair(id);
  if (pair === undefined) return undefined;
  if (isSmetanaSource(pair.markup)) return 'smetana';
  return isFormulaSource(pair.markup) ? 'formula' : undefined;
}

/** What the ruling does not cover in the drawing of a row; nothing, where the row is accepted. */
export function diffsBeyond(ruling: Ruling, id: string): readonly string[] {
  const pair = fixturePair(id);
  if (pair === undefined) return [`${id}: no such fixture`];
  const { markup, golden } = pair;
  if (ruling === 'smetana') return smetanaDiffs(id, markup, golden);
  return formulaDiffs(renderFixtureGit(markup), golden, {
    version: packageVersion(),
    scaled: SCALE_TO_FIT.test(markup),
  });
}
