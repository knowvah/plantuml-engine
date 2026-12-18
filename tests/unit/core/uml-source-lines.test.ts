/**
 * cdd3-T27 (C-9) — the line list upstream's `UmlSource#seed()` walks.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/UmlSource.java
 */
import { describe, expect, test } from 'vitest';
import { preprocess } from '../../../src/core/preprocessor.js';
import {
  loadInternal,
  mutateExpandsBreakline,
  patchBase64Line,
  umlSourceLines,
} from '../../../src/core/uml-source-lines.js';
import { BLOCK_E1_BREAKLINE } from '../../../src/core/tim/builtin/jaws-constants.js';
import { MapIncludeStore } from '../../../src/core/tim/IncludeStore.js';
import { buildBlockUmls, type BlockUmlOk } from '../../../src/core/BlockUmlBuilder.js';
import { SignatureUtils } from '../../../src/core/utils/SignatureUtils.js';
import { locatedLines, positionsOf, textsOf } from '../../helpers/located-lines.js';

const BL = BLOCK_E1_BREAKLINE;

describe('mutateExpandsBreakline — Jaws.java:65-120', () => {
  test('splits at every breakline outside {{...}}, keeping an empty tail', () => {
    expect(mutateExpandsBreakline(['a', `b${BL}c${BL}`])).toEqual(['a', 'b', 'c', '']);
  });

  test('a breakline inside {{...}} is content, not a split', () => {
    expect(mutateExpandsBreakline([`x{{a${BL}b}}y${BL}z`])).toEqual([`x{{a${BL}b}}y`, 'z']);
  });
});

describe('loadInternal — UmlSource.java:140-156', () => {
  test('without checkEndingBackslash the list is copied as is', () => {
    expect(textsOf(loadInternal(locatedLines(['a\\', 'b']), false).lines)).toEqual(['a\\', 'b']);
  });

  test('joins a single trailing backslash to the next line and drops a dangling run', () => {
    expect(textsOf(loadInternal(locatedLines(['a\\', 'b', 'c\\\\', 'd\\']), true).lines)).toEqual(['ab', 'c\\\\']);
  });
});

describe('patchBase64Line — UmlSource.java:332-368', () => {
  test('replaces each base64 run with its md5 hex, text around it untouched', () => {
    const md5 = SignatureUtils.getMD5Hex('QUJD+/==');
    expect(patchBase64Line('<img data:image/png;base64,QUJD+/=={scale=2}> x')).toBe(
      `<img data:image/png;md5,${md5}{scale=2}> x`,
    );
  });

  test('a line with no tag is returned unchanged', () => {
    expect(patchBase64Line('class A')).toBe('class A');
  });
});

describe('umlSourceLines — PSystemBuilder.java:225-229', () => {
  test('@startuml includes SEQUENCE, so a trailing backslash joins (DiagramType.java:199)', () => {
    expect(textsOf(umlSourceLines(locatedLines(['@startuml', 'a\\', 'b', '@enduml'])).lines)).toEqual([
      '@startuml',
      'ab',
      '@enduml',
    ]);
  });

  test('@startmindmap does not include SEQUENCE, so the backslash stays', () => {
    expect(textsOf(umlSourceLines(locatedLines(['@startmindmap', 'a\\', 'b', '@endmindmap'])).lines)).toEqual([
      '@startmindmap',
      'a\\',
      'b',
      '@endmindmap',
    ]);
  });
});

describe('sourceLines — TContext.java:455-472, the collected lines kept', () => {
  test('skinparam and <style> lines stay in place, substituted, !define dropped', () => {
    const source = ['@startuml', '!define MyBlue #6192d1', 'skinparam class {', '  BackgroundColor white\\MyBlue', '}']
      .concat(['<style>', 'root { }', '</style>', 'class A', '@enduml'])
      .join('\n');
    expect(textsOf(preprocess(source).sourceLines)).toEqual([
      '@startuml',
      'skinparam class {',
      '  BackgroundColor white\\#6192d1',
      '}',
      '<style>',
      'root { }',
      '</style>',
      'class A',
      '@enduml',
    ]);
  });
});

describe('loadInternal — where each line went', () => {
  test('a joined line stands at its last part, and every part indexes it', () => {
    const loaded = loadInternal(locatedLines(['a\\', 'b\\', 'c', 'd']), true);
    expect(textsOf(loaded.lines)).toEqual(['abc', 'd']);
    expect(positionsOf(loaded.lines)).toEqual([2, 3]);
    expect(loaded.indexes).toEqual([0, 0, 0, 1]);
  });

  test('a discarded dangling run indexes the last line', () => {
    expect(loadInternal(locatedLines(['a', 'b\\']), true).indexes).toEqual([0, 0]);
  });
});

describe('umlSourceLines — where each parsed line went', () => {
  test('a split line keeps one location and gets one index per piece', () => {
    const traced = umlSourceLines(locatedLines(['@startuml', `a${BL}b`, 'c', '@enduml']));
    expect(textsOf(traced.lines)).toEqual(['@startuml', 'a', 'b', 'c', '@enduml']);
    expect(positionsOf(traced.lines)).toEqual([0, 1, 1, 2, 3]);
    expect(traced.indexes).toEqual([0, 1, 2, 3, 4]);
  });

  test('a split line whose last piece joins the next line indexes every piece and the joined line', () => {
    const traced = umlSourceLines(locatedLines(['@startuml', `a${BL}b\\`, 'c', 'd', '@enduml']));
    expect(textsOf(traced.lines)).toEqual(['@startuml', 'a', 'bc', 'd', '@enduml']);
    expect(traced.indexes).toEqual([0, 1, 2, 2, 3, 4]);
  });

  test('a line of more pieces than a call takes arguments is split', () => {
    const pieces = 2 ** 17;
    const traced = umlSourceLines(locatedLines(['@startmindmap', `a${BL}`.repeat(pieces), '@endmindmap']));
    expect(traced.lines).toHaveLength(pieces + 3);
    expect(traced.indexes).toHaveLength(pieces + 3);
    expect(traced.indexes.at(-1)).toBe(pieces + 2);
  });

  test('a compiled stdlib sprite is one line, the index of each of its own', () => {
    const text = ['@startuml', '!include <lib/f>', 'class A', '@enduml'].join('\n');
    const includeStore = new MapIncludeStore({ 'lib/f': ['sprite $s [2x1/16] {', '00', '}'].join('\n') });
    const { lines, source, sourceLines } = blockOf(text, includeStore);
    expect(textsOf(sourceLines)).toEqual(['@startuml', 'sprite $s #lib#f:s', 'class A', '@enduml']);
    expect(lines).toEqual(['sprite $s [2x1/16] {', '00', '}', 'class A']);
    expect(source.traceIndexes).toEqual([1, 1, 1, 2]);
  });

  test('a stdlib sprite with variables is its lines joined, the index of each of its own', () => {
    const text = ['@startuml', '!include <lib/f>', 'class A', '@enduml'].join('\n');
    const svg = ['!$c = "red"', 'sprite s <svg viewBox="0 0 1 1">', '  <g fill="$c"/>', '</svg>'];
    const { source, sourceLines } = blockOf(text, new MapIncludeStore({ 'lib/f': svg.join('\n') }));
    expect(textsOf(sourceLines)).toEqual([
      '@startuml',
      'sprite s <svg viewBox="0 0 1 1"><g fill="red"/></svg>',
      'class A',
      '@enduml',
    ]);
    expect(source.traceIndexes).toEqual([1, 1, 1, 2]);
  });

  test('a base64 image is patched in place, its location kept', () => {
    const traced = umlSourceLines(locatedLines(['@startuml', 'A : <img data:image/png;base64,QUJD>', '@enduml']));
    expect(traced.lines[1]!.getString()).toBe(`A : <img data:image/png;md5,${SignatureUtils.getMD5Hex('QUJD')}>`);
    expect(positionsOf(traced.lines)).toEqual([0, 1, 2]);
  });
});

function blockOf(source: string, includeStore?: MapIncludeStore): BlockUmlOk & { readonly lines: readonly string[] } {
  const block = buildBlockUmls(source, { includeStore })[0];
  if (block === undefined || !block.ok) throw new Error('the block did not preprocess');
  return { ...block, lines: block.source.lines };
}

describe('BlockUmlOk.sourceLines', () => {
  test('holds the lines the jar iterates, each at its own document line', () => {
    const block = blockOf(['@startuml', "' note", '!define X', '', 'A -> B', '@enduml'].join('\n'));
    expect(block.seedSource).toEqual(['@startuml', '', 'A -> B', '@enduml']);
    expect(textsOf(block.sourceLines)).toEqual(block.seedSource);
    expect(positionsOf(block.sourceLines)).toEqual([0, 3, 4, 5]);
  });

  test('the two halves of a %breakline() share one location', () => {
    const block = blockOf(['@startuml', 'A -> B : a%breakline()c', '@enduml'].join('\n'));
    expect(block.seedSource).toEqual(['@startuml', 'A -> B : a', 'c', '@enduml']);
    expect(positionsOf(block.sourceLines)).toEqual([0, 1, 1, 2]);
  });

  test('a backslash line a macro built joins at the second line, for a block sequence can own', () => {
    const body = ['!$b = "\\"', 'A -> B : one$b', 'two'];
    const uml = blockOf(['@startuml', ...body, '@enduml'].join('\n'));
    expect(uml.seedSource).toEqual(['@startuml', 'A -> B : onetwo', '@enduml']);
    expect(positionsOf(uml.sourceLines)).toEqual([0, 3, 4]);
    const mindmap = blockOf(['@startmindmap', ...body, '@endmindmap'].join('\n'));
    expect(mindmap.seedSource).toEqual(['@startmindmap', 'A -> B : one\\', 'two', '@endmindmap']);
    expect(positionsOf(mindmap.sourceLines)).toEqual([0, 2, 3, 4]);
  });
});
