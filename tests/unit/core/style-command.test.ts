/**
 * `style-command.ts` -- `CommandStyleMultilinesCSS#executeNow`'s command error
 * (`CommandStyleMultilinesCSS.java:84-98`) and where it cuts the dispatch.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import type { UmlSource } from '../../../src/core/block-extractor.js';
import { setErrorPageObserver } from '../../../src/core/error/error-renderer.js';
import { renderSync } from '../../../src/index.js';
import { commandCutsOf, styleCommandError, styleCutOf, withoutFailingSheets } from '../../../src/core/style-command.js';
import { DIAGRAM_STYLE_SCOPE_ROOT } from '../../oracle/svg-conformance/diagram-style-scope.js';

/** RawStyleParser.java:259-283 (`checkNumericValue`), prefixed as CommandStyleMultilinesCSS.java:93. */
const NOT_A_NUMBER = "Error in style definition: Invalid value 'abc' for LineThickness: a number is expected";

function sourceOf(lines: string[], linePositions?: number[]): UmlSource {
  return { lines, type: 'sequence', ...(linePositions === undefined ? {} : { linePositions }) };
}

function drawsErrorPage(markup: string): boolean {
  let errorPage = false;
  setErrorPageObserver(() => {
    errorPage = true;
  });
  try {
    renderSync(markup);
  } finally {
    setErrorPageObserver(undefined);
  }
  return errorPage;
}

describe('styleCommandError', () => {
  it('accepts a well-formed block and a stray closing brace (RawStyleParser.java:221-229)', () => {
    expect(styleCommandError('document {\n  BackgroundColor red\n}')).toBeUndefined();
    expect(styleCommandError('document {\n  BackgroundColor red\n}\n}')).toBeUndefined();
  });

  it('accepts a non-numeric key with no value, as the jar does (RawStyleParser.java:212-225)', () => {
    expect(styleCommandError('document {\n  BackgroundColor\n}\n}')).toBeUndefined();
  });

  it('rejects a non-numeric value for a numeric property (RawStyleParser.java:259-283)', () => {
    expect(styleCommandError('document {\n  LineThickness abc\n}')).toBe(NOT_A_NUMBER);
  });

  it('drops a line starting with a quote before parsing (REMOVE_STARTING_QUOTE)', () => {
    expect(styleCommandError("document {\n  ' BackgroundColor\n  BackgroundColor red\n}")).toBeUndefined();
  });
});

describe('styleCutOf', () => {
  it('is undefined when every block parses', () => {
    expect(styleCutOf({ styles: ['a { FontSize 3 }'], stylePositions: [1] }, sourceOf(['x']))).toBeUndefined();
  });

  it('cuts at the opening line of the first failing block, after the body lines before it', () => {
    const cut = styleCutOf(
      { styles: ['a { FontSize 3 }', 'a {\n LineThickness abc\n}'], stylePositions: [1, 6] },
      sourceOf(['x', 'y', 'z'], [4, 5, 9]),
    );
    expect(cut?.index).toBe(2);
    expect(cut?.refusal.message).toBe(NOT_A_NUMBER);
    expect(cut?.refusal.line).toBe(6);
    expect(cut?.commandFactoryOnly).toBe(true);
  });
});

describe('styleCutOf: the error at its own line (sie T15, 96380842043)', () => {
  it('a multi-line block reports the faulty line (CommandStyleMultilinesCSS.java:93-97)', () => {
    const cut = styleCutOf(
      { styles: ['a {\n LineThickness abc\n}'], stylePositions: [6], styleLinePositions: [[7, 8, 9]] },
      sourceOf(['x', 'y', 'z'], [4, 5, 11]),
    );
    expect(cut?.refusal.line).toBe(8);
    expect(cut?.refusal.message).toBe(NOT_A_NUMBER);
    expect(cut?.index).toBe(2);
  });

  it("maps the parser's line through the dropped quote lines (body.getAt(line), REMOVE_STARTING_QUOTE)", () => {
    const sheet = "a {\n' a comment\n LineThickness abc\n}";
    const cut = styleCutOf({ styles: [sheet], stylePositions: [6], styleLinePositions: [[7, 8, 9, 10]] }, sourceOf([]));
    expect(cut?.refusal.line).toBe(9);
  });

  it('a sheet with no line positions (single-line, imported) stays at its opening line', () => {
    const cut = styleCutOf({ styles: ['a { LineThickness abc }'], stylePositions: [3] }, sourceOf([]));
    expect(cut?.refusal.line).toBe(3);
  });
});

describe('commandCutsOf', () => {
  it('orders a skin cut and a style cut by line, the earlier first', () => {
    const cuts = commandCutsOf(
      { skinDirectives: [{ name: 'nope', position: 7 }], styles: ['a {\n LineThickness abc\n}'], stylePositions: [2] },
      sourceOf(['x', 'y'], [5, 9]),
    );
    expect(cuts.map((c) => c.refusal.message)).toEqual([NOT_A_NUMBER, 'Cannot find style nope']);
  });
});

describe('a failing <style> block draws the error page', () => {
  it('a numeric property with a non-numeric value', () => {
    const markup = '@startuml\n<style>\ndocument {\n  LineThickness abc\n}\n</style>\nA -> B\n@enduml\n';
    expect(drawsErrorPage(markup)).toBe(true);
  });

  it('neither class__malformed-novalue nor class__malformed-straybrace: the jar draws both (RawStyleParser.java:212-229)', () => {
    const read = (row: string): string => readFileSync(join(DIAGRAM_STYLE_SCOPE_ROOT, `${row}.puml`), 'utf8');
    expect(drawsErrorPage(read('class__malformed-novalue'))).toBe(false);
    expect(drawsErrorPage(read('class__malformed-straybrace'))).toBe(false);
  });

  it('keeps drawing a json diagram, whose factory logs the error (JsonDiagramFactory.java:99-103)', () => {
    const markup = '@startjson\n<style>\njsonDiagram {\n  LineThickness abc\n}\n</style>\n{"a": 1}\n@endjson\n';
    expect(drawsErrorPage(markup)).toBe(false);
  });
});

describe('withoutFailingSheets', () => {
  const BAD = 'root { LineThickness abc }';
  const GOOD = 'root { FontSize 12 }';
  const source: UmlSource = {
    lines: ['A -> B'],
    type: 'sequence',
    rawStyles: [GOOD, BAD, GOOD],
    stylePositions: [1, 3, 5],
    styleSource: {
      skinparam: new Map(),
      styles: [GOOD, BAD, GOOD],
      declarationOrder: { skinparam: new Map([['a', 1]]), styles: [0, 2, 4] },
    },
  };

  it('drops a sheet that does not parse from every parallel list', () => {
    expect(withoutFailingSheets(source)).toEqual({
      lines: ['A -> B'],
      type: 'sequence',
      rawStyles: [GOOD, GOOD],
      stylePositions: [1, 5],
      styleSource: {
        skinparam: new Map(),
        styles: [GOOD, GOOD],
        declarationOrder: { skinparam: new Map([['a', 1]]), styles: [0, 4] },
      },
    });
  });

  it('leaves out the lists a hand-built source does not carry', () => {
    const { lines, type } = source;
    const bare: UmlSource = { lines, type, styleSource: { skinparam: new Map(), styles: [BAD] } };
    expect(withoutFailingSheets(bare)).toStrictEqual({
      lines,
      type,
      styleSource: { skinparam: new Map(), styles: [] },
    });
  });

  it('is the source itself when every sheet parses, or there is none', () => {
    const { lines, type } = source;
    const valid: UmlSource = { lines, type, styleSource: { skinparam: new Map(), styles: [GOOD] } };
    expect(withoutFailingSheets(valid)).toBe(valid);
    expect(withoutFailingSheets({ lines, type })).toEqual({ lines, type });
  });
});
