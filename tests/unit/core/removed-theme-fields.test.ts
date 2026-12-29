/**
 * #313 deleted 19 state and description fields of `Theme['colors']['graph']`: no theme has one, an untyped caller who
 * still sets one is told once and draws the default, and the `styleOverrides` entry the release note names draws it.
 */
import { describe, expect, it } from 'vitest';
import { buildTheme } from '../../../src/core/build-theme.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { preprocess } from '../../../src/core/preprocessor.js';
import { defaultTheme, darkTheme, monochromeTheme, sketchyTheme } from '../../../src/core/theme.js';
import { renderSync, type RenderOptions } from '../../../src/index.js';
import { REMOVED_STATE_STYLE_FIELDS } from '../../helpers/removed-theme-fields.js';

/** Every declaration that used to fill one of the fields. */
const SETTINGS = [
  '<style>',
  'stateDiagram {',
  ' RoundCorner 2',
  ' arrow { LineColor red; HeadColor red; LineThickness 3 }',
  ' state { LineThickness 3; RoundCorner 4',
  '  name { HyperLinkColor red; HyperlinkUnderlineThickness 0; HorizontalAlignment right }',
  '  description { HyperLinkColor red }',
  ' }',
  ' circle { start { LineThickness 3 }',
  '  end { LineThickness 3 } }',
  '}',
  'componentDiagram { arrow { LineColor red } }',
  '</style>',
  'skinparam stateBorderColor<<foo>> red',
  'skinparam stateBackgroundColor<<foo>> red',
  'skinparam stateFontColor<<foo>> red',
  'skinparam stateFontSize<<foo>> 30',
  'skinparam arrowColor<<foo>> red',
  'skinparam arrowFontColor<<foo>> red',
  'skinparam roundCorner 8',
];
const sourceOf = (...lines: string[]): string => ['@startuml', ...lines, '@enduml'].join('\n');

type RemovedField = (typeof REMOVED_STATE_STYLE_FIELDS)[number];
type Overrides = Readonly<Record<string, Readonly<Record<string, string | number>>>>;

/** What a field used to hold, the `styleOverrides` that replaces it, and what the drawing says of it. */
interface Replacement {
  readonly value: unknown;
  readonly overrides: Overrides;
  /** Captures the drawn value; a group that takes no part is `undefined`. */
  readonly drawn: RegExp;
  readonly before: string | undefined;
  readonly after: string | undefined;
}

const STATES = [
  '[*] --> L',
  'state L <<foo>> : body [[http://x.y w]]',
  'state "N [[http://x.y z]]" as N',
  'state "T\\nlonger second line" as T {',
  '  state B',
  '}',
  'L --> T <<bar>> : lab',
  'N --> [*]',
];
const COMPONENTS = ['component A', 'component B', 'A --> B <<bar>> : lab'];
const RED = '#ff0000';
const TAG = { bar: { color: RED, thickness: 4, fontColor: '#00aa00' } };
const TAG_STYLE = { LineColor: RED, LineThickness: 4, FontColor: '#00aa00' };

/** An attribute of the state box `L`; its stroke and stroke width are declarations of its `style`, as the jar writes them. */
const box = (attribute: string): RegExp =>
  new RegExp(
    `data-qualified-name="L"[^>]*><rect [^>]*${attribute.startsWith('stroke') ? `${attribute}:([^;]*);` : `${attribute}="([^"]*)"`}`,
  );
const link = (id: string): RegExp => new RegExp(`style="stroke:([^"]*);" fill="none" id="${id}"`);
/** The link's stroke and its label's colour. */
const taggedLink = (id: string): RegExp => new RegExp(`${link(id).source}[^]*?<text [^>]*fill="(#0A0)?[^>]*>lab<`);
const linkText = (text: string): RegExp => new RegExp(`<text [^>]*fill="([^"]*)"[^>]*>${text}<`);
const PLAIN_LINK = '#181818;stroke-width:1';

const REPLACEMENTS: Readonly<Record<RemovedField, Replacement>> = {
  stateBorderColorByStereo: {
    value: { foo: RED },
    overrides: { 'state..foo': { LineColor: RED } },
    drawn: box('stroke'),
    before: '#181818',
    after: '#F00',
  },
  stateBackgroundColorByStereo: {
    value: { foo: RED },
    overrides: { 'state..foo': { BackGroundColor: RED } },
    drawn: box('fill'),
    before: '#F1F1F1',
    after: '#F00',
  },
  stateFontColorByStereo: {
    value: { foo: RED },
    overrides: { 'state..foo': { FontColor: RED } },
    drawn: linkText('L'),
    before: '#000',
    after: '#F00',
  },
  stateFontSizeByStereo: {
    value: { foo: 30 },
    overrides: { 'state..foo': { FontSize: 30 } },
    drawn: /<text [^>]*font-size="([^"]*)"[^>]*>L</,
    before: '14',
    after: '30',
  },
  stateArrowLineColor: {
    value: RED,
    overrides: { 'stateDiagram.arrow': { LineColor: RED } },
    drawn: link('L-to-T'),
    before: PLAIN_LINK,
    after: '#F00;stroke-width:1',
  },
  stateArrowHeadColor: {
    value: RED,
    overrides: { 'stateDiagram.arrow': { HeadColor: RED } },
    drawn: /id="L-to-T"\/><polygon [^>]*fill="([^"]*)"/,
    before: '#181818',
    after: '#F00',
  },
  stateArrowLineThickness: {
    value: 5,
    overrides: { 'stateDiagram.arrow': { LineThickness: 5 } },
    drawn: link('L-to-T'),
    before: PLAIN_LINK,
    after: '#181818;stroke-width:5',
  },
  stateArrowTagCascade: {
    value: TAG,
    overrides: { 'stateDiagram.arrow..bar': TAG_STYLE },
    drawn: taggedLink('L-to-T'),
    before: `${PLAIN_LINK} undefined`,
    after: '#F00;stroke-width:4 #0A0',
  },
  stateCascadeRoundCorner: {
    value: 2,
    overrides: { stateDiagram: { RoundCorner: 2 } },
    drawn: box('rx'),
    before: '12.5',
    after: '1',
  },
  stateRoundCorner: {
    value: 2,
    overrides: { 'stateDiagram.state': { RoundCorner: 2 } },
    drawn: box('rx'),
    before: '12.5',
    after: '1',
  },
  stateLineThickness: {
    value: 5,
    overrides: { 'stateDiagram.state': { LineThickness: 5 } },
    drawn: box('stroke-width'),
    before: '0.5',
    after: '5',
  },
  stateCircleStartLineThickness: {
    value: 5,
    overrides: { 'stateDiagram.circle.start': { LineThickness: 5 } },
    drawn: /class="start_entity"[^>]*><ellipse [^>]*stroke-width:([^;]*);/,
    before: '1',
    after: '5',
  },
  stateCircleEndLineThickness: {
    value: 5,
    overrides: { 'stateDiagram.circle.end': { LineThickness: 5 } },
    drawn: /class="end_entity"[^>]*><ellipse [^>]*stroke-width:([^;]*);/,
    before: '1',
    after: '5',
  },
  stateNameHyperlinkColor: {
    value: RED,
    overrides: { 'stateDiagram.state.name': { HyperLinkColor: RED } },
    drawn: linkText('z'),
    before: '#00F',
    after: '#F00',
  },
  stateNameHyperlinkUnderlineThickness: {
    value: 0,
    overrides: { 'stateDiagram.state.name': { HyperlinkUnderlineThickness: 0 } },
    drawn: /<text [^>]*?(?: text-decoration="([^"]*)")?>z</,
    before: 'underline',
    after: undefined,
  },
  stateNameHorizontalAlignment: {
    value: 'right',
    overrides: { 'stateDiagram.state.name': { HorizontalAlignment: 'right' } },
    drawn: /<text x="([^"]*)"[^>]*>T</,
    before: '69.544',
    after: '122.087',
  },
  stateDescriptionHyperlinkColor: {
    value: RED,
    overrides: { 'stateDiagram.state.description': { HyperLinkColor: RED } },
    drawn: linkText('w'),
    before: '#00F',
    after: '#F00',
  },
  descriptionCascadeArrowColor: {
    value: RED,
    overrides: { 'componentDiagram.arrow': { LineColor: RED } },
    drawn: link('A-to-B'),
    before: PLAIN_LINK,
    after: '#F00;stroke-width:1',
  },
  descriptionArrowTagCascade: {
    value: TAG,
    overrides: { 'componentDiagram.arrow..bar': TAG_STYLE },
    drawn: taggedLink('A-to-B'),
    before: `${PLAIN_LINK} undefined`,
    after: '#F00;stroke-width:4 #0A0',
  },
};

/** The field's own document: a component one for the description fields. */
function draw(field: RemovedField, theme: object, onWarning?: (message: string) => void): string {
  const source = sourceOf(...(field.startsWith('description') ? COMPONENTS : STATES));
  const options = { measurer: new DeterministicMeasurer(), theme, onWarning } as unknown as RenderOptions;
  return renderSync(source, options);
}

function drawnValue({ drawn }: Replacement, svg: string): string | undefined {
  const groups = drawn.exec(svg);
  if (groups === null) throw new Error(`the drawing has no ${String(drawn)}`);
  return groups.length === 2 ? groups[1] : groups.slice(1).map(String).join(' ');
}

function removedIn(graph: object): string[] {
  return REMOVED_STATE_STYLE_FIELDS.filter((field) => Object.hasOwn(graph, field));
}

describe('the state and description style fields (#313)', () => {
  it('lists the 19 of the ruling, each once', () => {
    expect(REMOVED_STATE_STYLE_FIELDS).toHaveLength(19);
    expect(new Set(REMOVED_STATE_STYLE_FIELDS).size).toBe(19);
  });

  // Code review: passes with the #313 deletion reverted, as no built-in theme set these fields; it guards only against
  // one gaining a value. Revisit if built-in themes are ever built from untyped data.
  it.each(Object.entries({ defaultTheme, darkTheme, sketchyTheme, monochromeTheme }))(
    '%s has none of them',
    (_name, theme) => {
      expect(removedIn(theme.colors.graph)).toEqual([]);
    },
  );

  it.each(['state', 'description'] as const)('a %s document setting all of them resolves none', (type) => {
    const { theme } = buildTheme(preprocess(sourceOf(...SETTINGS)), undefined, type);
    expect(theme.colors.elements?.['state']?.fontSizeByStereo).toEqual({ foo: 30 });
    expect(removedIn(theme.colors.graph)).toEqual([]);
  });
});

describe.each(REMOVED_STATE_STYLE_FIELDS)('a caller of %s (#313)', (field) => {
  const row = REPLACEMENTS[field];

  it('is warned once and draws the default', () => {
    const warnings: string[] = [];
    const svg = draw(field, { colors: { graph: { [field]: row.value } } }, (message) => void warnings.push(message));
    expect(svg).toBe(draw(field, {}));
    expect(drawnValue(row, svg)).toBe(row.before);
    expect(warnings).toEqual([`theme: 'colors.graph.${field}' is ignored, there is no such field`]);
  });

  it('draws it through styleOverrides, with no warning', () => {
    const warnings: string[] = [];
    const svg = draw(field, { styleOverrides: row.overrides }, (message) => void warnings.push(message));
    expect(drawnValue(row, svg)).toBe(row.after);
    expect(warnings).toEqual([]);
  });
});
