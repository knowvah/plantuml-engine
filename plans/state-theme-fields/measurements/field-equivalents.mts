/**
 * stf D4: each deleted `colors.graph` field against the `styleOverrides` entry that replaces it.
 *
 *   capture <file>   on the base: render every row with the field and with its replacement; exit 1 when they differ or
 *                    when the row's document does not react; write the renders to <file> when no row misses
 *   check <file>     after the deletion: the replacement still draws the captured render, and the field draws nothing
 *                    and is reported once to `onWarning`; exit 1 on any miss
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { renderSync } from '../../../src/index.js';

const STATES = [
  '[*] --> L',
  'state L <<foo>> : body [[http://x.y z]]',
  'state "N [[http://x.y z]]" as N',
  'state "T\\nlonger second line" as T {',
  '  state B',
  '}',
  'L --> T <<bar>> : lab',
  'N --> [*]',
];
const COMPONENTS = ['component A', 'component B', 'A --> B <<bar>> : t', 'A --> B : u'];
const RED = '#ff0000';
const ARROW_TAG = { bar: { color: RED, thickness: 4, fontColor: '#00aa00' } };
const ARROW_TAG_STYLE = { LineColor: RED, LineThickness: 4, FontColor: '#00aa00' };

type Overrides = Readonly<Record<string, Readonly<Record<string, string | number>>>>;
/** field -> its value, and the `styleOverrides` that says the same. */
const ROWS: Readonly<Record<string, readonly [value: unknown, overrides: Overrides]>> = {
  stateBorderColorByStereo: [{ foo: RED }, { 'state..foo': { LineColor: RED } }],
  stateBackgroundColorByStereo: [{ foo: RED }, { 'state..foo': { BackGroundColor: RED } }],
  stateFontColorByStereo: [{ foo: RED }, { 'state..foo': { FontColor: RED } }],
  stateFontSizeByStereo: [{ foo: 30 }, { 'state..foo': { FontSize: 30 } }],
  stateArrowLineColor: [RED, { 'stateDiagram.arrow': { LineColor: RED } }],
  stateArrowHeadColor: [RED, { 'stateDiagram.arrow': { HeadColor: RED } }],
  stateArrowLineThickness: [5, { 'stateDiagram.arrow': { LineThickness: 5 } }],
  stateArrowTagCascade: [ARROW_TAG, { 'stateDiagram.arrow..bar': ARROW_TAG_STYLE }],
  stateCascadeRoundCorner: [2, { stateDiagram: { RoundCorner: 2 } }],
  stateRoundCorner: [2, { 'stateDiagram.state': { RoundCorner: 2 } }],
  stateLineThickness: [5, { 'stateDiagram.state': { LineThickness: 5 } }],
  stateCircleStartLineThickness: [5, { 'stateDiagram.circle.start': { LineThickness: 5 } }],
  stateCircleEndLineThickness: [5, { 'stateDiagram.circle.end': { LineThickness: 5 } }],
  stateNameHyperlinkColor: [RED, { 'stateDiagram.state.name': { HyperLinkColor: RED } }],
  stateNameHyperlinkUnderlineThickness: [0, { 'stateDiagram.state.name': { HyperlinkUnderlineThickness: 0 } }],
  stateNameHorizontalAlignment: ['right', { 'stateDiagram.state.name': { HorizontalAlignment: 'right' } }],
  stateDescriptionHyperlinkColor: [RED, { 'stateDiagram.state.description': { HyperLinkColor: RED } }],
  descriptionCascadeArrowColor: [RED, { 'componentDiagram.arrow': { LineColor: RED } }],
  descriptionArrowTagCascade: [ARROW_TAG, { 'componentDiagram.arrow..bar': ARROW_TAG_STYLE }],
};

interface Drawn {
  readonly svg: string;
  readonly warnings: readonly string[];
}

function draw(field: string, theme: object | undefined): Drawn {
  const body = field.startsWith('description') ? COMPONENTS : STATES;
  const warnings: string[] = [];
  const onWarning = (message: string): void => void warnings.push(message);
  const options = { ...(theme === undefined ? {} : { theme }), onWarning } as Parameters<typeof renderSync>[1];
  const svg = renderSync(['@startuml', ...body, '@enduml'].join('\n'), options);
  return { svg, warnings };
}

const byField = (field: string, value: unknown): Drawn => draw(field, { colors: { graph: { [field]: value } } });

function captureRow(field: string, value: unknown, styleOverrides: Overrides): readonly [string, string[]] {
  const old = byField(field, value).svg;
  const misses: string[] = [];
  if (old === draw(field, undefined).svg) misses.push('the document does not react to the field');
  if (old !== draw(field, { styleOverrides }).svg) misses.push('the replacement draws something else');
  return [old, misses];
}

function checkRow(field: string, value: unknown, styleOverrides: Overrides, captured: unknown): string[] {
  if (typeof captured !== 'string') return ['no captured render: run capture on the base'];
  const old = byField(field, value);
  const misses: string[] = [];
  if (draw(field, { styleOverrides }).svg !== captured) misses.push('the replacement no longer draws the captured render');
  if (old.svg !== draw(field, undefined).svg) misses.push('the field still draws');
  if (old.warnings.filter((w) => w.includes(`colors.graph.${field}'`)).length !== 1) misses.push('not reported once');
  return misses;
}

const [mode, file] = process.argv.slice(2);
if (file === undefined || (mode !== 'capture' && mode !== 'check')) {
  console.error('usage: field-equivalents.mts capture|check <file>');
  process.exit(2);
}
const stored = mode === 'check' ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>) : {};
let failed = 0;
for (const [field, [value, overrides]] of Object.entries(ROWS)) {
  let misses: string[];
  if (mode === 'capture') [stored[field], misses] = captureRow(field, value, overrides);
  else misses = checkRow(field, value, overrides, stored[field]);
  if (misses.length > 0) failed++;
  console.log(`${misses.length === 0 ? 'ok  ' : 'MISS'} ${field} ${misses.join('; ')}`);
}
if (mode === 'capture' && failed === 0) writeFileSync(file, JSON.stringify(stored));
console.log(`rows ${String(Object.keys(ROWS).length)}, missed ${String(failed)}`);
process.exit(failed === 0 ? 0 : 1);
