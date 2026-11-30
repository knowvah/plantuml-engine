/**
 * ssq T1 (D2): the state skin param answers `getCurrentStyleBuilder()` with the document's builder, muted during the
 * parse as upstream's `skinparam`/`<style>` commands mute it (`CommonCommands.java:78-81`, `SkinParam.java:164-167`),
 * and that builder answers what `currentStyleBuilderOf(pre)` (`document-back-color.ts`) answers for every query the
 * state images name.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildBlockUmls } from '../../../src/core/BlockUmlBuilder.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { currentStyleBuilderOf, isDark } from '../../../src/core/document-back-color.js';
import type { PName } from '../../../src/core/style/PName.js';
import { setDarkScheme, type StyleBuilder } from '../../../src/core/style/StyleBuilder.js';
import { StyleQueries } from '../../../src/core/style/StyleQueries.js';
import type { StyleQuery } from '../../../src/core/style/StyleQuery.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { hcolorToPaint } from '../../../src/diagrams/state/state-colors.js';
import { HColorSet } from '../../../src/core/klimt/color/HColorSet.js';

const FIXTURE_DIR = join(__dirname, '..', '..', 'fixtures', 'state-style');

const PROPERTIES: readonly PName[] = [
  'BackGroundColor',
  'LineColor',
  'FontColor',
  'FontSize',
  'LineThickness',
  'RoundCorner',
];

const QUERIES: ReadonlyArray<readonly [string, StyleQuery]> = [
  ['STATEDIAG_STATE', StyleQueries.STATEDIAG_STATE],
  ['STATEDIAG_STATE_NAME', StyleQueries.STATEDIAG_STATE_NAME],
  ['STATEDIAG_STATE_GROUP', StyleQueries.STATEDIAG_STATE_GROUP],
  ['ARROW+stateDiagram', StyleQueries.ARROW.add('stateDiagram')],
  // EntityImagePseudoState.java:72-90: `DIAMOND.add(getStyleName())` with the implicit `history` stereotype.
  ['DIAMOND+stateDiagram<<history>>', StyleQueries.DIAMOND.add('stateDiagram').withStereotype('history')],
];

/** The first block as `index.ts#umlSourceOfBlock` hands it to an engine, with its preprocessor result. */
function blockOf(text: string): {
  source: UmlSource;
  pre: Parameters<typeof currentStyleBuilderOf>[0] & { skinparam: ReadonlyMap<string, string> };
} {
  const [first] = buildBlockUmls(text);
  if (first === undefined || !first.ok) throw new Error('no block');
  return {
    source: {
      ...first.source,
      stylePositions: first.preprocessed.stylePositions,
      skinparamAssignments: first.preprocessed.skinparamAssignments,
      styleSource: first.preprocessed,
    },
    pre: first.preprocessed,
  };
}

function parsed(source: UmlSource): StateDiagramAST {
  const result = parseState(source);
  if (!('states' in result)) throw new Error(`refused: ${JSON.stringify(result)}`);
  return result;
}

function builderOf(ast: StateDiagramAST): StyleBuilder {
  const entity = ast.states[0]?.entity;
  if (entity === undefined) throw new Error('no projected state');
  return entity.getSkinParam().getCurrentStyleBuilder() as StyleBuilder;
}

/** `currentStyleBuilderOf(pre)`, tagged dark as `SkinParam#isDark` tags every builder (`SkinParam.java:114-116`). */
function referenceOf(pre: ReturnType<typeof blockOf>['pre']): StyleBuilder {
  const reference = currentStyleBuilderOf(pre);
  if (!isDark(pre)) return reference;
  const dark = reference.cloneMe();
  setDarkScheme(dark, true);
  return dark;
}

/** Every query × property's `Value#toString`, `-` for a query with no merged style. */
function answers(builder: StyleBuilder): string[] {
  return QUERIES.flatMap(([name, query]) =>
    PROPERTIES.map((p) => `${name}.${p}=${builder.getMergedStyle(query)?.value(p).toString() ?? '-'}`),
  );
}

const INLINE_SOURCES: Readonly<Record<string, string>> = {
  style: '@startuml\n<style>\nstate { BackGroundColor gold }\n</style>\nstate A\n@enduml',
  stereoSkinparam: '@startuml\nskinparam stateBackgroundColor<<x>> red\nstate A <<x>>\n@enduml',
  skin: '@startuml\nskin rose\nstate A\n@enduml',
  embed: '@startuml\nskinparam stateFontColor blue\nstate A : {{\nstate B\n}}\n@enduml',
  dark: '@startuml\nskinparam mode dark\nstate A\n[*] --> A\n@enduml',
  after: '@startuml\nstate A\nskinparam ArrowColor green\n<style>\narrow { LineThickness 3 }\n</style>\n@enduml',
};

function fixtureSources(): Record<string, string> {
  let names: string[];
  try {
    names = readdirSync(FIXTURE_DIR).filter((f) => f.endsWith('.puml'));
  } catch {
    return {};
  }
  return Object.fromEntries(names.map((f) => [f, readFileSync(join(FIXTURE_DIR, f), 'utf8')]));
}

describe('state skin param holds the document builder (ssq T1, D2)', () => {
  it('answers a <style> state BackGroundColor through a projected entity', () => {
    const ast = parsed(blockOf(INLINE_SOURCES.style!).source);
    const style = builderOf(ast).getMergedStyle(StyleQueries.STATEDIAG_STATE);

    expect(style?.value('BackGroundColor').asString()).toBe('gold');
    expect(hcolorToPaint(style!.value('BackGroundColor').asColor(HColorSet.instance()))).toBe('#FFD700');
  });

  it('builds one builder per parse, shared by every entity of that parse', () => {
    const one = parsed(blockOf('@startuml\nstate A\nstate B\n@enduml').source);
    const two = parsed(blockOf('@startuml\nstate A\n@enduml').source);

    expect(builderOf(one)).not.toBe(builderOf(two));
    expect(one.states[1]!.entity!.getSkinParam().getCurrentStyleBuilder()).toBe(builderOf(one));
  });

  it('executes a declaration written after the last state line', () => {
    const ast = parsed(blockOf(INLINE_SOURCES.after!).source);
    const arrow = builderOf(ast).getMergedStyle(StyleQueries.ARROW.add('stateDiagram'));

    expect(arrow?.value('LineThickness').asString()).toBe('3');
    expect(arrow?.value('LineColor').asString()).toBe('green');
  });

  const sources = { ...INLINE_SOURCES, ...fixtureSources() };
  it.each(Object.keys(sources))('answers what currentStyleBuilderOf answers: %s', (name) => {
    const { source, pre } = blockOf(sources[name]!);
    const result = parseState(source);
    if (!('states' in result) || result.states.length === 0) return;

    expect(answers(builderOf(result))).toEqual(answers(referenceOf(pre)));
  });
});
