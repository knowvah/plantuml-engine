/**
 * StyleBuilder — `style/StyleBuilder.java` (161 lines), over upstream's `StyleIndex` (sie T8).
 *
 * Jar oracle (`oracle/dist/plantuml-oracle.jar`, dumped by `fixtures/probe/`):
 * - `fixtures/plantuml-skin-storage.json` — the jar's `StyleBuilder` index after `plantuml.skin`
 *   alone (`@startmindmap / * r`), with specificities.
 * - `fixtures/mindmap-idea-styles.json` — for two `<style>` snippets (the `depth` corpus row and
 *   `probe/stereo.puml`), the jar's full index and every `Idea.getStyle()`.
 * - `StyleProbe` (T0c, `plans/mindmap-engine-port/tools/probe/`) PName lines, quoted inline.
 */
import { describe, expect, it } from 'vitest';
import { StyleBuilder } from '../../../../src/core/style/StyleBuilder.js';
import { Style } from '../../../../src/core/style/Style.js';
import { StyleQuery } from '../../../../src/core/style/StyleQuery.js';
import { MergeStrategy } from '../../../../src/core/style/MergeStrategy.js';
import { Specificity } from '../../../../src/core/style/Specificity.js';
import { ValueImpl } from '../../../../src/core/style/ValueImpl.js';
import type { PName } from '../../../../src/core/style/PName.js';
import type { SName } from '../../../../src/core/style/SName.js';
import type { Value } from '../../../../src/core/style/Value.js';
import { dumpStyle, ideaScenarioDump, skinStorageDump, styleFromDump } from './helpers/style-fixture.js';

/** Idea.java:92 `int ancestorRank = 0`: the own node's level. */
const OWN_RANK = 0;

const NODE: readonly SName[] = ['root', 'element', 'mindmapDiagram', 'node'];

function style(query: StyleQuery, values: Record<string, [string, number]>): Style {
  const map = new Map<PName, Value>();
  for (const [k, [v, order]] of Object.entries(values))
    map.set(k as PName, ValueImpl.regular(v, Specificity.atOrder(order)));
  return new Style(query, map);
}

/** Every stored PName as `asString()`, the shape `StyleProbe` prints. */
function probeLines(s: Style | undefined): Record<string, string | null> {
  if (s === undefined) return {};
  const out: Record<string, string | null> = {};
  for (const [k, v] of Object.entries(dumpStyle(s).values)) out[k] = v[0];
  return out;
}

function skinBuilder(): StyleBuilder {
  return new StyleBuilder().muteStyle(skinStorageDump().map(styleFromDump));
}

/** The jar's whole index for a scenario (skin + its `<style>`), as one builder. */
function scenarioBuilder(name: 'depth' | 'stereo'): StyleBuilder {
  return new StyleBuilder().muteStyle(ideaScenarioDump(name).storage.map(styleFromDump));
}

interface IdeaQuery {
  readonly snames: readonly SName[];
  readonly stereotype?: string;
}

/** `Idea.getDefaultStyleDefinitionNode(level)` (Idea.java:65-90) for a given node. */
function nodeSignature(q: IdeaQuery, level: number): StyleQuery {
  const sig = StyleQuery.of3(...q.snames);
  return (q.stereotype === undefined ? sig : sig.withStereotype(q.stereotype)).addLevel(level);
}

/**
 * `Idea.getStyle()` (Idea.java:91-101): own node special at ancestor rank 0, then
 * each ancestor's definition AT THIS NODE'S LEVEL, starred, one rank lower.
 */
function ideaGetStyle(builder: StyleBuilder, chain: readonly IdeaQuery[], level: number): Style | undefined {
  const [self, ...ancestors] = chain;
  let ancestorRank = OWN_RANK;
  let result = builder.getMergedStyleSpecial(nodeSignature(self as IdeaQuery, level), ancestorRank);
  for (const up of ancestors) {
    const ss = nodeSignature(up, level).addStar();
    ancestorRank--;
    result = result?.mergeWith(builder.getMergedStyleSpecial(ss, ancestorRank), MergeStrategy.OVERWRITE_EXISTING_VALUE);
  }
  return result;
}

describe('StyleBuilder — muteStyle / loadInternal', () => {
  const sig = StyleQuery.of3('root', 'element');

  it('muteStyle merges a second style on the same signature with OVERWRITE_EXISTING_VALUE', () => {
    const first = style(sig, { FontColor: ['black', 4], FontSize: ['14', 5] });
    const second = style(sig, { FontColor: ['red', 9], Padding: ['3', 1] });
    const b = new StyleBuilder().muteStyle([first, second]);
    expect(probeLines(b.getMergedStyle(sig))).toEqual({ FontColor: 'red', FontSize: '14', Padding: '3' });
  });

  it('muteStyle keeps the higher-priority value when the new one is lower', () => {
    const first = style(sig, { FontColor: ['black', 9] });
    const second = style(sig, { FontColor: ['red', 2] });
    const b = new StyleBuilder().muteStyle([first, second]);
    expect(b.getMergedStyle(sig)?.value('FontColor').asString()).toBe('black');
  });

  it('muteStyle returns a new builder and leaves the receiver untouched', () => {
    const base = new StyleBuilder();
    const muted = base.muteStyle([style(sig, { FontColor: ['red', 1] })]);
    expect(muted).not.toBe(base);
    expect(base.getMergedStyle(sig)).toBeUndefined();
    expect(muted.getMergedStyle(sig)?.value('FontColor').asString()).toBe('red');
  });

  it('muteStyle copies the counter', () => {
    const base = new StyleBuilder();
    base.getNextInt();
    base.getNextInt();
    expect(base.muteStyle([]).getNextInt()).toBe(3);
  });

  it('loadInternal stores, then merges into, a style in place', () => {
    const b = new StyleBuilder();
    b.loadInternal(sig, style(sig, { FontColor: ['black', 1] }));
    b.loadInternal(sig, style(sig, { FontColor: ['red', 2], FontSize: ['9', 3] }));
    expect(probeLines(b.getMergedStyle(sig))).toEqual({ FontColor: 'red', FontSize: '9' });
  });

  it('loadInternal rejects a starred signature (IllegalArgumentException)', () => {
    expect(() => new StyleBuilder().loadInternal(sig.addStar(), style(sig, {}))).toThrow('IllegalArgumentException');
  });
});

describe('StyleBuilder — getMergedStyle (StyleProbe merged)', () => {
  it('root node on plantuml.skin', () => {
    const sig = StyleQuery.of3('root', 'element', 'mindmapDiagram', 'node', 'rootNode').addLevel(0);
    expect(probeLines(skinBuilder().getMergedStyle(sig))).toEqual({
      Shadowing: '0.0',
      FontName: 'SansSerif',
      FontColor: 'black',
      FontSize: '14',
      FontStyle: 'plain',
      BackGroundColor: '#f1f1f1',
      RoundCorner: '25',
      LineThickness: '1.5',
      DiagonalCorner: '0',
      HyperLinkColor: 'blue',
      HyperlinkUnderlineThickness: '1',
      LineColor: '#181818',
      Padding: '10',
      Margin: '10',
      HorizontalAlignment: 'left',
    });
  });

  it('mindmap arrow on plantuml.skin (Idea.getStyleArrow signature)', () => {
    const sig = StyleQuery.of3('root', 'element', 'mindmapDiagram', 'arrow').addLevel(0);
    expect(probeLines(skinBuilder().getMergedStyle(sig))).toEqual({
      Shadowing: '0.0',
      FontName: 'SansSerif',
      FontColor: 'black',
      FontSize: '13',
      FontStyle: 'plain',
      BackGroundColor: 'black',
      RoundCorner: '0',
      LineThickness: '1.0',
      DiagonalCorner: '0',
      HyperLinkColor: 'blue',
      HyperlinkUnderlineThickness: '1',
      LineColor: '#181818',
      HorizontalAlignment: 'left',
    });
  });

  it('stereotyped level-1 node: a starred `.foo *` rule matches the unstarred query, no cascade tier', () => {
    const b = scenarioBuilder('stereo');
    const sig = StyleQuery.of3(...NODE)
      .addLevel(1)
      .withStereotype('foo');
    const merged = b.getMergedStyle(sig);
    expect(probeLines(merged)).toMatchObject({
      FontColor: '#00ff00',
      BackGroundColor: 'red',
      LineColor: 'green',
      LineStyle: '5-3',
      Padding: '4 8',
      MaximumWidth: '60',
      FontStyle: 'plain',
    });
    // the jar's old int 1350 = order 350 + DELTA_PRIORITY_FOR_STEREOTYPE
    expect(merged?.value('FontColor').getSpecificity().toString()).toBe('353,stereo=1');
  });

  it('caches per query value: an equal query returns the same Style instance, shared through cloneMe', () => {
    const b = skinBuilder();
    const a1 = b.getMergedStyle(StyleQuery.of3('root', 'element').addLevel(0));
    const a2 = b.getMergedStyle(StyleQuery.of3('element', 'root').addLevel(0));
    expect(a2).toBe(a1);
    // StyleIndex#sharedMergedStyleCache: a clone shares the index, hence the stereotype-free cache
    expect(b.cloneMe().getMergedStyle(StyleQuery.of3('root', 'element').addLevel(0))).toBe(a1);
    expect(skinBuilder().getMergedStyle(StyleQuery.of3('root', 'element').addLevel(0))).not.toBe(a1);
  });

  it('caches a stereotyped query per builder: a clone resolves it again (StyleBuilder.java:56-65)', () => {
    const b = skinBuilder();
    const q = StyleQuery.of3('root', 'element').withStereotype('foo');
    const first = b.getMergedStyle(q);
    expect(b.getMergedStyle(q)).toBe(first);
    expect(b.cloneMe().getMergedStyle(q)).not.toBe(first);
  });

  it('returns undefined when nothing matches, and does not cache the miss', () => {
    const b = new StyleBuilder();
    const sig = StyleQuery.of3('leafNode').addLevel(0);
    expect(b.getMergedStyle(sig)).toBeUndefined();
    b.loadInternal(StyleQuery.of3('leafNode'), style(StyleQuery.of3('leafNode'), { Margin: ['2', 1] }));
    expect(b.getMergedStyle(sig)?.value('Margin').asString()).toBe('2');
  });

  it('`# no style matched signature [leafNode]  0 []` on plantuml.skin', () => {
    expect(skinBuilder().getMergedStyle(StyleQuery.of3('leafNode').addLevel(0))).toBeUndefined();
  });
});

describe('StyleBuilder — getMergedStyleSpecial (StyleProbe special)', () => {
  it('returns undefined (Java null) when no stored style matches', () => {
    const sig = StyleQuery.of3('leafNode').addLevel(0);
    expect(skinBuilder().getMergedStyleSpecial(sig, OWN_RANK)).toBeUndefined();
  });

  it(':depth(2) * matches a level-2 node and puts only the starred declaration in the cascade tier', () => {
    const b = scenarioBuilder('depth');
    const merged = b.getMergedStyleSpecial(StyleQuery.of3(...NODE).addLevel(2), OWN_RANK);
    expect(probeLines(merged)).toEqual({
      Shadowing: '0.0',
      FontName: 'SansSerif',
      FontColor: 'red',
      FontSize: '14',
      FontStyle: 'plain',
      BackGroundColor: 'blue',
      RoundCorner: '25',
      LineThickness: '1.5',
      DiagonalCorner: '0',
      HyperLinkColor: 'blue',
      HyperlinkUnderlineThickness: '1',
      LineColor: '#181818',
      Padding: '10',
      Margin: '10',
      HorizontalAlignment: 'left',
    });
    // the jar's old ints: 1411065752 = 344 (347 since 1b659af4e) + the int-wrapped STEP_BY_PARENT * 1000, and 5
    expect(merged?.value('FontColor').getSpecificity().toString()).toBe('347,stereo=0,ancestor=0');
    expect(merged?.value('FontSize').getSpecificity().toString()).toBe('5');
  });

  it('a starred level-3 query matches only starred declarations', () => {
    const b = scenarioBuilder('depth');
    const sig = StyleQuery.of3(...NODE)
      .addLevel(3)
      .addStar();
    const merged = b.getMergedStyleSpecial(sig, OWN_RANK - 1);
    expect(probeLines(merged)).toEqual({ FontColor: 'red', BackGroundColor: 'blue' });
    expect(merged?.value('BackGroundColor').getSpecificity().toString()).toBe('348,stereo=0,ancestor=-1');
  });

  it('stereotyped root node', () => {
    const b = scenarioBuilder('stereo');
    const sig = StyleQuery.of3('root', 'element', 'mindmapDiagram', 'node', 'rootNode')
      .withStereotype('foo')
      .addLevel(0);
    expect(probeLines(b.getMergedStyleSpecial(sig, OWN_RANK))).toEqual({
      Shadowing: '0.0',
      FontName: 'SansSerif',
      FontColor: '#00ff00',
      FontSize: '14',
      FontStyle: 'bold',
      FontWeight: '300',
      BackGroundColor: 'red',
      RoundCorner: '25',
      LineThickness: '1.5',
      DiagonalCorner: '0',
      HyperLinkColor: 'blue',
      HyperlinkUnderlineThickness: '1',
      LineColor: '#181818',
      LineStyle: '5-3',
      Padding: '10',
      Margin: '10',
      MaximumWidth: '60',
      HorizontalAlignment: 'left',
    });
  });
});

describe('StyleBuilder — Idea.getStyle() walk equals the jar (star + level + ancestor rank)', () => {
  const ROOT: IdeaQuery = { snames: [...NODE, 'rootNode'] };
  const NODE_Q: IdeaQuery = { snames: NODE };
  const LEAF: IdeaQuery = { snames: [...NODE, 'leafNode'] };
  const foo = (q: IdeaQuery): IdeaQuery => ({ ...q, stereotype: 'foo' });

  const depthChains: Record<string, readonly IdeaQuery[]> = {
    r0: [ROOT],
    a: [NODE_Q, ROOT],
    a1: [NODE_Q, NODE_Q, ROOT],
    a11: [LEAF, NODE_Q, NODE_Q, ROOT],
  };
  const stereoChains: Record<string, readonly IdeaQuery[]> = {
    'r ': [foo(ROOT)],
    a: [NODE_Q, foo(ROOT)],
    a1: [LEAF, NODE_Q, foo(ROOT)],
    'b ': [foo(NODE_Q), foo(ROOT)],
    b1: [LEAF, foo(NODE_Q), foo(ROOT)],
  };

  it.each([
    ['depth', depthChains],
    ['stereo', stereoChains],
  ] as const)('%s: every idea (values, specificities, merged query)', (name, chains) => {
    const b = scenarioBuilder(name);
    const { ideas } = ideaScenarioDump(name);
    expect(ideas.length).toBeGreaterThan(3);
    for (const idea of ideas) {
      const chain = chains[idea.label];
      if (chain === undefined) throw new Error(`no chain for ${idea.label}`);
      const got = ideaGetStyle(b, chain, idea.level);
      expect({ label: idea.label, style: got === undefined ? undefined : dumpStyle(got) }).toEqual({
        label: idea.label,
        style: idea.style,
      });
    }
  });
});

describe('StyleBuilder — cloneMe / createStyleStereotype / getNextInt', () => {
  it('getNextInt counts from 1 (AutomaticCounter)', () => {
    const b = new StyleBuilder();
    expect([b.getNextInt(), b.getNextInt(), b.getNextInt()]).toEqual([1, 2, 3]);
  });

  it('cloneMe shares the index and copies the counter into an independent builder', () => {
    const sig = StyleQuery.of3('root');
    const b = new StyleBuilder();
    b.loadInternal(sig, style(sig, { FontColor: ['red', 1] }));
    b.getNextInt();
    const c = b.cloneMe();
    expect(c.getNextInt()).toBe(2);
    expect(b.getNextInt()).toBe(2);
    c.loadInternal(sig, style(sig, { FontColor: ['blue', 5] }));
    expect(c.getMergedStyle(sig)?.value('FontColor').asString()).toBe('blue');
    expect(b.getMergedStyle(sig)?.value('FontColor').asString()).toBe('red');
  });

  it('createStyleStereotype returns the stored stereotype style, lowercasing the name', () => {
    const sig = StyleQuery.empty().withStereotype('foo');
    const b = new StyleBuilder().muteStyle([style(sig, { BackGroundColor: ['red', 1] })]);
    const got = b.createStyleStereotype('FOO');
    expect(got.value('BackGroundColor').asString()).toBe('red');
    expect(got.getQuery().equals(sig)).toBe(true);
  });

  it('createStyleStereotype returns an empty style when none is stored', () => {
    const got = new StyleBuilder().createStyleStereotype('Bar');
    expect(got.hasValue('BackGroundColor')).toBe(false);
    expect([...got.getQuery().getStereotypes()]).toEqual(['bar']);
  });

  it('createStyleStereotype rejects a name containing the star', () => {
    expect(() => new StyleBuilder().createStyleStereotype('a*')).toThrow('IllegalArgumentException');
  });
});
