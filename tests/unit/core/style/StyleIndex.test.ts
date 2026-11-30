/**
 * StyleIndex and LegacyStyleFlattener (sie T6), plus the merged-value half of upstream's
 * `StyleSignatureStereotypeFanOutTest` (deferred from T2, journal row 3), built the way
 * `StyleLoader#parseStyleText` builds styles (StyleLoader.java:112-121):
 * `RawStyleParser` → `MergedStyleNode#mergeAll` → `LegacyStyleFlattener.flatten`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleIndex.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LegacyStyleFlattener.java
 */
import { describe, expect, it } from 'vitest';
import { AutomaticCounterBasic } from '../../../../src/core/style/AutomaticCounterBasic.js';
import type { AutomaticCounter } from '../../../../src/core/style/AutomaticCounter.js';
import { flatten } from '../../../../src/core/style/LegacyStyleFlattener.js';
import { MergedStyleNode } from '../../../../src/core/style/parser/MergedStyleNode.js';
import { RawStyleParser } from '../../../../src/core/style/parser/RawStyleParser.js';
import type { Style } from '../../../../src/core/style/Style.js';
import { StyleIndex } from '../../../../src/core/style/StyleIndex.js';
import { getInputStreamForStyle } from '../../../../src/core/style/StyleLoader.js';
import { StyleQuery } from '../../../../src/core/style/StyleQuery.js';
import { Stereotype } from '../../../../src/core/stereo/Stereotype.js';
import { BlocLines } from '../../../../src/core/utils/BlocLines.js';

function stylesOf(text: string, counter: AutomaticCounter): Style[] {
  const root = MergedStyleNode.newTopLevelContainer();
  root.mergeAll(RawStyleParser.parse(BlocLines.getWithNewlines(text)), counter);
  return flatten(root);
}

/** `new StyleBuilder().muteStyle(styles)`'s index (StyleSignatureStereotypeFanOutTest.java:76-80). */
function indexFrom(text: string): StyleIndex {
  return StyleIndex.empty().withMuted(stylesOf(text, new AutomaticCounterBasic()));
}

function merged(index: StyleIndex, query: StyleQuery): Style | undefined {
  return index.getMergedStyle(query, new Map());
}

describe('LegacyStyleFlattener over plantuml.skin', () => {
  const skin = getInputStreamForStyle('plantuml.skin') ?? '';
  const root = MergedStyleNode.newTopLevelContainer();
  root.mergeAll(RawStyleParser.parse(BlocLines.load(skin, undefined)), new AutomaticCounterBasic());
  const styles = flatten(root);

  it('emits one style per node with properties, in EnumMap (SName ordinal) tree order', () => {
    expect(styles).toHaveLength(138);
    expect(styles.slice(0, 3).map((s) => s.getQuery().toString())).toEqual([
      '[activity, activityDiagram] ',
      '[activityBar, activityDiagram] ',
      '[activityDiagram, arrow] ',
    ]);
  });

  it('keeps a node folded light/dark into one value with its parse priority', () => {
    const rootStyle = styles.find((s) => s.getQuery().equals(StyleQuery.of3('root')));
    expect(rootStyle?.value('FontColor').toString()).toBe('black/white (4)');
    expect(rootStyle?.value('BackGroundColor').toString()).toBe('#f1f1f1/#313139 (12)');
  });

  it('gives a stereotype-scoped node its stereotype count (LegacyStyleFlattener.java:138-139)', () => {
    const highlight = styles.find((s) => s.getQuery().hasStereotype());
    expect(highlight?.getQuery().toString()).toBe('[filesDiagram, .highlight] ');
    expect(highlight?.value('BackGroundColor').toString()).toBe('#FFF3CD/#4D3D00 (272,stereo=1)');
  });

  it('turns an unknown selector word into a stereotype tag and depth(n) into a level', () => {
    const out = stylesOf('foo { LineColor red }\nnode { depth(2) { LineColor blue } }', new AutomaticCounterBasic());
    expect(out.map((s) => s.getQuery().toString())).toEqual(['[node] depth(2)', '[.foo] ']);
  });
});

describe('StyleIndex', () => {
  it('folds two declarations of the same query into one entry, in place (StyleIndex.java:130-169)', () => {
    const counter = new AutomaticCounterBasic();
    let index = StyleIndex.empty();
    for (const s of stylesOf('root { FontColor black }\nnode { FontColor green }', counter))
      index = index.withLoaded(s);
    for (const s of stylesOf('@media (dark) { root { FontColor white } }', counter)) index = index.withLoaded(s);
    expect(index.getAllStyles().map((s) => s.toString())).toEqual([
      '[node]  {FontColor=green/null (2)}',
      '[root]  {FontColor=black/white (1)}', // the light half's specificity: DarkString.java:61-62
    ]);
  });

  it('is immutable: withLoaded and withMuted leave the receiver as it was', () => {
    const base = indexFrom('root { FontColor black }');
    const loaded = base.withMuted(stylesOf('root { FontColor red }', new AutomaticCounterBasic()));
    expect(merged(base, StyleQuery.of3('root'))?.value('FontColor').asString()).toBe('black');
    expect(base.withMuted([])).toBe(base);
    expect(loaded.getAllStyles()).toHaveLength(1);
  });

  it('caches a stereotyped query per diagram only, never on the shared index (StyleIndex.java:199-217)', () => {
    const index = indexFrom('root { FontColor black }\n.foo { FontColor red }');
    const diagramA = new Map<string, Style>();
    const diagramB = new Map<string, Style>();
    const stereo = StyleQuery.of3('root').withStereotype('foo');

    expect(index.getMergedStyle(stereo, diagramA)?.value('FontColor').asString()).toBe('red');
    expect([...diagramA.keys()]).toEqual([stereo.keyString()]);
    expect(diagramB.size).toBe(0);

    expect(index.getMergedStyle(StyleQuery.of3('root'), diagramA)?.value('FontColor').asString()).toBe('black');
    expect(diagramA.size).toBe(1);
  });

  it('answers undefined, uncached, when nothing matches', () => {
    const index = indexFrom('.foo { FontColor red }');
    const cache = new Map<string, Style>();
    expect(index.getMergedStyle(StyleQuery.of3('root').withStereotype('bar'), cache)).toBeUndefined();
    expect(cache.size).toBe(0);
  });
});

describe('StyleSignatureStereotypeFanOutTest (merged values)', () => {
  const base = StyleQuery.of3('root');

  it('settles two single-stereotype declarations by file order, not the label order', () => {
    const index = indexFrom('.foo {\n  BackGroundColor red\n}\n.bar {\n  BackGroundColor blue\n}\n');
    const fooFirst = merged(index, base.withStereotype(Stereotype.build('<<foo>><<bar>>')));
    const barFirst = merged(index, base.withStereotype(Stereotype.build('<<bar>><<foo>>')));
    expect(fooFirst?.value('BackGroundColor').asString()).toBe('blue');
    expect(barFirst?.value('BackGroundColor').asString()).toBe('blue');
  });

  it('lets a declaration requiring both stereotypes win over either single one', () => {
    const index = indexFrom(
      '.foo {\n  BackGroundColor red\n}\n.bar {\n  BackGroundColor blue\n}\n.foo {\n  .bar {\n    BackGroundColor green\n  }\n}\n',
    );
    const result = merged(index, base.withStereotype(Stereotype.build('<<foo>><<bar>>')));
    const reversed = merged(index, base.withStereotype(Stereotype.build('<<bar>><<foo>>')));
    expect(result?.value('BackGroundColor').asString()).toBe('green');
    expect(reversed?.value('BackGroundColor').asString()).toBe('green');
  });
});
