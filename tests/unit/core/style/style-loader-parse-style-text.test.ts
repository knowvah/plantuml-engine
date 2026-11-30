/**
 * `StyleLoader.parseStyleText`, ported from upstream `style/StyleLoaderParseStyleTextTest.java`
 * (sie T8): `RawStyleParser` → `MergedStyleNode#mergeAll` → `LegacyStyleFlattener.flatten`.
 * @see ~/git/plantuml/src/test/java/net/sourceforge/plantuml/style/StyleLoaderParseStyleTextTest.java
 */
import { describe, expect, it } from 'vitest';
import { AutomaticCounterBasic } from '../../../../src/core/style/AutomaticCounterBasic.js';
import type { SName } from '../../../../src/core/style/SName.js';
import type { Style } from '../../../../src/core/style/Style.js';
import { parseStyleText } from '../../../../src/core/style/StyleLoader.js';
import type { StyleQuery } from '../../../../src/core/style/StyleQuery.js';
import { BlocLines } from '../../../../src/core/utils/BlocLines.js';

const parse = (text: string): Style[] => parseStyleText(BlocLines.getWithNewlines(text), new AutomaticCounterBasic());

function theOneStyle(styles: readonly Style[]): Style {
  expect(styles).toHaveLength(1);
  return styles[0] as Style;
}

/** Every SName tag `query` carries (StyleLoaderParseStyleTextTest.java:73-80). */
function snamesOf(query: StyleQuery): SName[] {
  return [...query.getAtoms()].flatMap((atom) => (atom.isName() ? [atom.getSName() as SName] : []));
}

describe('StyleLoader.parseStyleText (StyleLoaderParseStyleTextTest.java)', () => {
  it('a light and a dark declaration of the same selector are folded into one style', () => {
    const text = 'root { FontColor black }\n@media (prefers-color-scheme:dark) {\n  root { FontColor white }\n}\n';
    expect(theOneStyle(parse(text)).value('FontColor').toString()).toBe('black/white (1)');
  });

  it("a stereotype selector's properties carry their stereotype count", () => {
    const style = theOneStyle(parse('class {\n  .myStereo {\n    FontColor red\n  }\n}\n'));
    expect(style.value('FontColor').toString()).toBe('red/null (1,stereo=1)');
  });

  it('an unrecognized selector word is folded in as a stereotype, like the legacy parser', () => {
    const style = theOneStyle(parse('totoNotARealSName {\n  FontColor green\n}\n'));
    expect(snamesOf(style.getQuery())).toEqual([]);
    expect(style.value('FontColor').toString()).toBe('green/null (1,stereo=1)');
  });

  it('a depth star selector keeps its level and star', () => {
    const style = theOneStyle(parse('wbsDiagram { node { depth(2)* {\n  FontColor blue\n} } }\n'));
    expect(style.getQuery().getLevelConstraint().getLevel()).toBe(2);
    expect(style.getQuery().getLevelConstraint().isStar()).toBe(true);
  });

  it('a comma-separated selector list shares one priority across every alternative', () => {
    const styles = parse('composite,package {\n  title {\n    FontStyle bold\n  }\n}\n');
    expect(styles.map((s) => s.value('FontStyle').toString())).toEqual(['bold/null (1)', 'bold/null (1)']);
  });

  it('a quoted font name is carried through without its quote characters', () => {
    expect(theOneStyle(parse('task { FontName "Cascadia Code PL" }\n')).value('FontName').asString()).toBe(
      'Cascadia Code PL',
    );
  });

  it('produces the same styles as the legacy parser for a representative sample (frozen)', () => {
    const samples: readonly (readonly [string, string])[] = [
      [
        'root { FontColor black }\n@media (prefers-color-scheme:dark) {\n root { FontColor white }\n}\n',
        '[root]  {FontColor=black/white (1)}',
      ],
      ['class {\n .myStereo {\n  FontColor red\n }\n}\n', '[class_, .mystereo]  {FontColor=red/null (1,stereo=1)}'],
      [
        'wbsDiagram { node { depth(2)* {\n FontColor blue\n} } }\n',
        '[node, wbsDiagram] depth(2)* {FontColor=blue/null (1)}',
      ],
      [
        'mindmapDiagram {}\nmindmapDiagram { node {\n RoundCorner 25\n} }\n',
        '[mindmapDiagram, node]  {RoundCorner=25/null (1)}',
      ],
    ];
    for (const [text, expected] of samples) expect(theOneStyle(parse(text)).toString()).toBe(expected);
  });

  it('empty text produces no styles', () => {
    expect(parse('')).toEqual([]);
  });

  it('a stray closing brace back at the top level is silently ignored, like the legacy parser', () => {
    const text =
      'wbsDiagram {\n  BackGroundColor white\n}\n\n.americaStyle * {\n  FontColor red\n  BackGroundColor blue\n}\n\n}\n';
    expect(parse(text)).toHaveLength(2);
  });

  it('a starred and a plain declaration of the same stereotype produce two independent styles', () => {
    const text =
      'wbsDiagram {\n  .europeStyle * {\n    node {\n      FontColor red\n    }\n  }\n' +
      '  .europeStyle {\n    node {\n      FontSize 20\n    }\n  }\n}\n';
    const styles = parse(text);
    expect(styles).toHaveLength(2);
    const starred = styles.find((s) => s.getQuery().getLevelConstraint().isStar());
    const plain = styles.find((s) => !s.getQuery().getLevelConstraint().isStar());
    expect([starred?.value('FontSize').asString(), starred?.value('FontColor').asString()]).toEqual(['', 'red']);
    expect([plain?.value('FontColor').asString(), plain?.value('FontSize').asString()]).toEqual(['', '20']);
  });

  it('a block left unclosed at end of text is silently closed, like the legacy parser', () => {
    const text = 'activityDiagram {\n  arrow  {\n    LineColor green\n    FontColor blue\n    LineThickness 2\n';
    const style = theOneStyle(parse(text));
    expect(['LineColor', 'FontColor', 'LineThickness'].map((p) => style.value(p as never).asString())).toEqual([
      'green',
      'blue',
      '2',
    ]);
  });

  it('a stereotype selector name may contain a literal embedded space, like the legacy parser', () => {
    const styles = parse('.static lib {\n  BackGroundColor DarkKhaki\n}\n.shared lib {\n  BackGroundColor Green\n}\n');
    expect(styles).toHaveLength(2);
    const byStereo = (word: string): Style | undefined =>
      styles.find((s) => [...s.getQuery().getStereotypes()].join().includes(word));
    expect(byStereo('static')?.value('BackGroundColor').asString()).toBe('DarkKhaki');
    expect(byStereo('shared')?.value('BackGroundColor').asString()).toBe('Green');
  });
});

/** Ported from upstream `style/parser/StyleParserTest.java` (its single-line case, wrapped as upstream now does). */
describe('StyleParserTest', () => {
  it('parses a bare property list wrapped in a throwaway selector (StyleParserTest.java:17-48)', () => {
    const styles = parseStyleText(
      BlocLines.singleString('wrapper { BackGroundColor: lightblue; FontColor: red; }'),
      new AutomaticCounterBasic(),
    );
    expect(styles).toHaveLength(1);
    const style = styles[0] as Style;
    expect(style.toString()).toBe(
      '[.wrapper]  {FontColor=red/null (2,stereo=1), BackGroundColor=lightblue/null (1,stereo=1)}',
    );
    expect(style.value('FontColor').asString()).toBe('red');
    expect(style.value('BackGroundColor').asString()).toBe('lightblue');
  });
});
