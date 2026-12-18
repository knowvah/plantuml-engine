/**
 * `UmlSource.traceIndexes` and `ParseRefusal.traceIndex`: where a parsed line and a refused one stand in the list the
 * jar's factory iterates (`IteratorCounter2Impl#getTrace`). Every expected page is the oracle jar's.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { buildBlockUmls, type BlockUmlOk } from '../../../src/core/BlockUmlBuilder.js';
import { blockErrorSvg, DiagramRefusal } from '../../../src/core/error/error-diagrams.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { finalRefusedAt, refusedAt } from '../../../src/core/parse-refusal.js';
import { errorPageText } from '../../helpers/error-page-text.js';
import { fixtureIncludeStore } from '../../helpers/fixture-include-store.js';

const STYLE_FAULT =
  "Error in style definition: Invalid value 'abc' for LineThickness: a number is expected (Assumed diagram type: sequence)";

function blockOf(lines: readonly string[]): BlockUmlOk {
  const block = buildBlockUmls(lines.join('\n'))[0]!;
  if (!block.ok) throw new Error('the preprocessor refused the block');
  return block;
}

/** Each parsed line with the line `traceIndexes` says it is. */
function pairs(block: BlockUmlOk): [string, string, number][] {
  const { lines, traceIndexes } = block.source;
  return lines.map((line, i) => [line, block.sourceLines[traceIndexes![i]!]!.getString(), traceIndexes![i]!]);
}

/** `renderSync` of `lines`, with `frag.iuml` holding `fragment`. */
function pageOf(lines: readonly string[], fragment: readonly string[] = []): ReturnType<typeof errorPageText> {
  const files = new Map([['frag.iuml', fragment.join('\n')]]);
  const includeStore = { has: (path: string) => files.has(path), get: (path: string) => files.get(path) };
  return errorPageText(renderSync(lines.join('\n'), { measurer: new DeterministicMeasurer(), includeStore }));
}

describe('UmlSource.traceIndexes', () => {
  it('skips a hoisted skinparam between two body lines', () => {
    const block = blockOf(['@startuml', 'A -> B', 'skinparam x 1', 'B -> A', '@enduml']);
    expect(pairs(block)).toEqual([
      ['A -> B', 'A -> B', 1],
      ['B -> A', 'B -> A', 3],
    ]);
  });

  it('gives a procedure called twice distinct indexes for its body lines', () => {
    const block = blockOf(['@startuml', '!procedure $p()', 'A -> B', '!endprocedure', '$p()', '$p()', '@enduml']);
    expect(block.source.linePositions).toEqual([2, 2]);
    expect(block.source.traceIndexes).toEqual([1, 2]);
  });

  it('is cut with the blank lines at either end', () => {
    const block = blockOf(['@startuml', '', '', 'A -> B', '', '@enduml']);
    expect(pairs(block)).toEqual([['A -> B', 'A -> B', 3]]);
  });

  it('gives a line joined from two the index of that one line', () => {
    const block = blockOf(['@startuml', 'A -> B : one \\', 'two', 'B -> A', '@enduml']);
    expect(block.source.traceIndexes).toEqual([1, 2]);
  });
});

describe('refusedAt', () => {
  it('reads both places of an interior line off the source', () => {
    expect(refusedAt({ linePositions: [1, 4], traceIndexes: [1, 3] }, 1)).toEqual({ line: 4, traceIndex: 3 });
  });

  it('has the interior index alone for a hand-built source', () => {
    expect(refusedAt({}, 2)).toEqual({ line: 2, traceIndex: undefined });
  });

  it("keeps a multi-line command's opening line, and ends the trace on its last one", () => {
    expect(refusedAt({ linePositions: [1, 4, 5], traceIndexes: [1, 3, 4] }, 0, 2)).toEqual({ line: 1, traceIndex: 4 });
  });

  it('puts a final error on the line after the start line, which no interior line may hold', () => {
    expect(finalRefusedAt({ linePositions: [3], traceIndexes: [3] })).toEqual({ line: 3, traceIndex: 1 });
    expect(finalRefusedAt({})).toEqual({ line: 0, traceIndex: undefined });
  });
});

describe('the page of a refusal with a trace index', () => {
  it('ends on a failing skin line inside an include', () => {
    const source = ['@startuml', 'A -> B : zero', '!include frag.iuml', 'A -> B : last', 'A -> B : last', '@enduml'];
    expect(pageOf(source, ['A -> B : one', 'skin nosuchskin', 'A -> B : two'])).toEqual({
      from: [2, 3],
      listing: ['@startuml', 'A -> B : zero', 'A -> B : one', 'skin nosuchskin'],
      label: 'Cannot find style nosuchskin (Assumed diagram type: sequence)',
      welcome: false,
    });
  });

  it('ends on the faulty line of a <style> sheet inside an include', () => {
    const sheet = ['A -> B : one', '<style>', 'root {', '  LineThickness abc', '  FontSize 12', '}', '</style>'];
    const page = pageOf(['@startuml', 'A -> B : zero', '!include frag.iuml', 'A -> B : last', '@enduml'], sheet);
    expect(page.from).toEqual([4, 3]);
    expect(page.listing).toEqual([
      '@startuml',
      'A -> B : zero',
      'A -> B : one',
      '<style>',
      'root {',
      'LineThickness abc',
    ]);
    expect(page.label).toBe(STYLE_FAULT);
  });

  it('ends on the last pass of a faulty sheet line in a loop, where traceUpTo finds it', () => {
    const loop = ['!$i = 0', '!while $i < 2', '  LineThickness abc', '  FontSize 12', '!$i = $i + 1', '!endwhile'];
    const page = pageOf(['@startuml', 'A -> B : zero', '<style>', 'root {', ...loop, '}', '</style>', '@enduml']);
    expect(page.from).toEqual([7]);
    expect(page.listing.slice(4)).toEqual(['LineThickness abc', 'FontSize 12', 'LineThickness abc']);
    expect(page.label).toBe(STYLE_FAULT);
  });

  it('lists the noise-free source when the factory dropped the leading noise', () => {
    const block = blockOf(['@startuml', '!pragma x y', '', 'skinparam a b', 'one', 'two', '@enduml']);
    const options = { measurer: new DeterministicMeasurer() };
    const page = errorPageText(
      blockErrorSvg(block, new DiagramRefusal('no', { line: 4, traceIndex: 1, noiseFree: true }, 'uml'), options),
    );
    expect(page).toEqual({
      from: [5],
      listing: ['@startuml', 'one'],
      label: 'no (Assumed diagram type: uml)',
      welcome: true,
    });
  });

  it('is found by document position without one', () => {
    const block = blockOf(['@startuml', 'one', "' comment", 'two', 'three', '@enduml']);
    const options = { measurer: new DeterministicMeasurer() };
    const page = errorPageText(blockErrorSvg(block, new DiagramRefusal('no', { line: 3 }, 'uml'), options));
    expect(page.from).toEqual([4]);
    expect(page.listing).toEqual(['@startuml', 'one', 'two']);
  });

  it.each([
    ['gantt', ['@startgantt', 'note bottom', 'foo', 'end note', '[A] requires 2 days', '@endgantt'], 4],
    ['wbs', ['@startwbs', '* a', '****:foo', 'bar;', '* c', '* d', '@endwbs'], 4],
    ['timing', ['@startuml', 'robust "R" as R', '@0', 'note top of Q', 'foo', 'end note', 'R is y', '@enduml'], 6],
  ])('ends on the last line a failed multi-line command read: %s', (_type, lines, last) => {
    const page = pageOf(lines);
    expect(page.from).toEqual([last]);
    expect(page.listing).toEqual(lines.slice(0, last));
  });

  it.each(['salt/mode-line-is-data', 'unwind-U2/skinparam-only', 'bpm/cov-theme'])("is the jar's for %s", (row) => {
    const read = (extension: string): string => readFileSync(`tests/fixtures/${row}.${extension}`, 'utf8');
    const options = { measurer: new DeterministicMeasurer(), includeStore: fixtureIncludeStore() };
    expect(errorPageText(renderSync(read('puml'), options))).toEqual(errorPageText(read('svg')));
  });
});
