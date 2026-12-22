/**
 * The declarations of `colors.elements` (#312): each bucket is the `<style>` block of its SNames, each `ElementColors`
 * property the `PName` of that block.
 */
import { writeFields, type Output, type Selector, type TableOf } from './theme-config-line.js';
import { entryOf, fieldsOf, ignored } from './theme-config-value.js';
import type { PName } from './style/PName.js';
import { retrieve } from './style/SName.js';
import type { USymbol } from './descriptive-keywords.js';
import { LINK_NOTE_BUCKET } from './style-element-scope.js';
import { ANY_ELEMENT_BUCKET, LOLLIPOP_BUCKET } from './theme-element-resolve.js';
import type { ElementColors } from './theme-graph-colors.js';

const own = (property: PName) => ({ style: [], property }) as const;
const header = (property: PName) => ({ style: ['header'], property }) as const;
const perTag = (property: PName) => ({ style: [], property, each: 'tag' }) as const;
const stereotypePerTag = (property: PName) => ({ style: ['stereotype'], property, each: 'tag' }) as const;
/** `line` for a field that holds a number. */
const numeric = <L extends object>(line: L) => ({ ...line, as: 'number' }) as const;

export const ELEMENT_FIELDS = {
  background: own('BackGroundColor'),
  backgroundGradient: own('BackGroundColor'),
  border: own('LineColor'),
  font: own('FontColor'),
  fontSize: numeric(own('FontSize')),
  fontFamily: own('FontName'),
  fontStyle: { style: [], property: 'FontStyle', as: 'face' },
  lineThickness: numeric(own('LineThickness')),
  lineStyle: { style: [], property: 'LineStyle', as: 'dash' },
  minimumWidth: numeric(own('MinimumWidth')),
  maximumWidth: numeric(own('MaximumWidth')),
  roundCorner: numeric(own('RoundCorner')),
  shadowing: numeric(own('Shadowing')),
  horizontalAlignment: own('HorizontalAlignment'),
  hyperlinkColor: own('HyperLinkColor'),
  titleFont: { style: ['title'], property: 'FontColor' },
  headerBackground: header('BackGroundColor'),
  headerFont: header('FontColor'),
  headerFontSize: numeric(header('FontSize')),
  headerFontFamily: header('FontName'),
  headerFontStyle: { style: ['header'], property: 'FontStyle', as: 'face' },
  stereotypeFont: { style: ['stereotype'], property: 'FontColor' },
  stereotypeFontSize: { style: ['stereotype'], property: 'FontSize', as: 'number' },
  backgroundColorByStereo: perTag('BackGroundColor'),
  borderByStereo: perTag('LineColor'),
  fontByStereo: perTag('FontColor'),
  fontSizeByStereo: numeric(perTag('FontSize')),
  hyperlinkColorByStereo: perTag('HyperLinkColor'),
  lineThicknessByStereo: numeric(perTag('LineThickness')),
  lineStyleByStereo: { style: [], property: 'LineStyle', each: 'tag', as: 'dash' },
  roundCornerByStereo: numeric(perTag('RoundCorner')),
  diagonalCornerByStereo: numeric(perTag('DiagonalCorner')),
  shadowingByStereo: numeric(perTag('Shadowing')),
  // The later of the two next fields, for the label (`skinparam-stereo-keys.ts#applyFontColorByStereo`); either beats
  // it.
  stereoTextFontByStereo: stereotypePerTag('FontColor'),
  stereotypeFontByStereo: stereotypePerTag('FontColor'),
  stereotypeFontSizeByStereo: numeric(stereotypePerTag('FontSize')),
} satisfies TableOf<ElementColors>;

/** {@link SELECTORS} of a symbol's bucket: a renamed symbol does not compile. */
const SYMBOL_BUCKETS: Partial<Record<USymbol, Selector>> = {
  'actor-business': ['business'], // USymbolActorBusiness.java:48
  'usecase-business': ['usecase', 'business'], // USymbolUsecase.java:67-69
  circle: ['interface'], // Entity.java:415-416
};

/** The buckets whose key is not the SName of their signature (`style-element-scope.ts`'s tables). */
const SELECTORS: Readonly<Record<string, Selector>> = {
  ...SYMBOL_BUCKETS,
  [ANY_ELEMENT_BUCKET]: [],
  [LOLLIPOP_BUCKET]: ['classDiagram', 'circle'], // EntityImageLollipopInterface.java:69-70
  [LINK_NOTE_BUCKET]: ['sequenceDiagram', 'note'], // ComponentType.java:98-99
};

/** The keys the port made up for a symbol's other signatures, by their first part. */
const SYMBOL_SELECTORS: Readonly<Record<string, (symbol: Selector) => Selector>> = {
  group: (symbol) => ['group', ...symbol], // Cluster.java:290-291
  composite: (symbol) => [...symbol, 'composite'], // FtileGroup.java:89-92
  'cluster-title': (symbol) => [...symbol, 'composite', 'title'], // ClusterHeader.java:157-165
};

/** A bucket key: SNames, dotted from the outside in. */
const BUCKET_KEY = /^(?:\*|[a-z][\w-]*(?:\.[a-z][\w-]*)*)$/iu;

function selectorOf(bucket: string): Selector {
  if (Object.hasOwn(SELECTORS, bucket)) return SELECTORS[bucket]!;
  const [first, ...rest] = bucket.split('.');
  if (rest.length === 0 || !Object.hasOwn(SYMBOL_SELECTORS, first!)) return [first!, ...rest];
  const symbol = rest.join('.');
  return SYMBOL_SELECTORS[first!]!(Object.hasOwn(SELECTORS, symbol) ? SELECTORS[symbol]! : rest);
}

/** The buckets every element's signature merges. */
const EVERY_ELEMENT_BUCKETS: ReadonlySet<string> = new Set(['root', 'element', ANY_ELEMENT_BUCKET]);

/** The selector of the bucket at `index`; reported when it names no element PlantUML knows. */
function knownSelectorOf(bucket: string, index: number, out: Output): Selector | undefined {
  if (!BUCKET_KEY.test(bucket)) {
    ignored(out.warn, entryOf('colors.elements', index), 'its name is not a well-formed element name');
    return undefined;
  }
  const selector = selectorOf(bucket);
  if (selector.every((name) => retrieve(name) !== undefined)) return selector;
  ignored(out.warn, `'colors.elements.${bucket}'`, 'there is no such element');
  return undefined;
}

/** The declarations of `colors.elements`. */
export function writeElements(elements: Readonly<Record<string, unknown>>, out: Output): void {
  for (const [index, [bucket, value]] of Object.entries(elements).entries()) {
    const selector = knownSelectorOf(bucket, index, out);
    if (selector === undefined) continue;
    const field = `colors.elements.${bucket}`;
    const colors = fieldsOf(field, value, out.warn);
    if (colors === undefined) continue;
    const phase = EVERY_ELEMENT_BUCKETS.has(bucket) ? 'everyElement' : 'element';
    writeFields(ELEMENT_FIELDS, colors, { path: `${field}.`, selector, phase }, out);
  }
}
