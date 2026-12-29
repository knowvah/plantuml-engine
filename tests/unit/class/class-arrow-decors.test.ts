/**
 * Arrow-decoration gap coverage (mission A2 iteration 12, Group 1): six
 * fixtures were silently dropping their relationship line because the
 * composed HEAD1/HEAD2 grammar in class-relationship-parser.ts didn't cover
 * every LinkDecor.java glyph — see that file's LinkDecor citations in
 * HEAD1_SAFE/HEAD2/HEAD1_KIND/HEAD2_KIND for the exact enum members. One
 * case per construct, plus regressions on arrows that already worked.
 *
 * @see ~/git/plantuml/.../decoration/LinkDecor.java:69-100 (enum values)
 * @see ~/git/plantuml/.../decoration/LinkDecor.java:238-263 (getRegexDecors1/2)
 * @see ~/git/plantuml/.../classdiagram/command/CommandLinkClass.java:131-139
 *      (ARROW_HEAD1/ARROW_BODY1/.../INSIDE/.../ARROW_HEAD2 regex assembly)
 */
import { describe, it, expect } from 'vitest';
import { parseClass } from './parse-helper.js';
import { parseRelationshipLine } from '../../helpers/class-relationship-line.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { linkView, parsedLink } from '../../helpers/class-link-view.js';
import { renderSync } from '../../../src/index.js';

function parse(source: string): ReturnType<typeof parseClass> {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'class' };
  return parseClass(block);
}

describe('LinkDecor.SQUARE ("#") — zerofa-77-caro506, zuramo-86-liku129', () => {
  it('parses a bare `#` head decor instead of dropping the line', () => {
    const rel = parseRelationshipLine('foo2 #-- foo1');
    expect(rel).not.toBeNull();
    expect(rel?.length).toBe(2);
  });

  it('composes with a COMPOSITION `*` on the other end (`#--*`)', () => {
    const rel = parseRelationshipLine('foo #--* bar');
    expect(rel).not.toBeNull();
    expect(linkView(rel)?.type).toBe('composition');
  });

  it('auto-creates both endpoints via full parseClass', () => {
    const ast = parse('foo2 #-- foo1');
    expect(ast.classifiers.map((c) => c.id).sort()).toEqual(['foo1', 'foo2']);
    expect(ast.relationships).toHaveLength(1);
  });
});

describe('LinkDecor.EXTENDS second decor "^" — zuramo-86-liku129', () => {
  it('resolves `^` as an extends-like decor, not a parse failure', () => {
    const rel = parseRelationshipLine('foo <||--^ bar');
    expect(rel).not.toBeNull();
    expect(linkView(rel)?.type).toBe('extension');
    expect(rel?.length).toBe(2);
  });

  // T5/M6: `LinkDecor.java:71` -- `EXTENDS(decors1("<|","^"),
  // decors2("|>","^"),...)` -- `^` resolves to EXTENDS via EITHER lookup, so
  // it draws the same triangle `<|`/`|>` do, never the unrelated
  // `ARROW_TRIANGLE` (`<<`/`>>`). The near-source extremity reads
  // `LinkType#getDecor2()`, the near-target one `getDecor1()`
  // (`SvekEdge.java:677-709`).
  it('binds REDEFINES to the source end and EXTENDS (not ARROW_TRIANGLE) to the target end', () => {
    const { rel, view } = parsedLink('foo <||--^ bar');
    expect([rel.from, rel.to]).toEqual(['foo', 'bar']);
    expect([view.sourceDecor, view.targetDecor]).toEqual(['REDEFINES', 'EXTENDS']);
  });
});

describe('LinkDecor.REDEFINES ("<||"/"||>") — zuramo-86-liku129, nixema-71-tuke505', () => {
  it('parses "<||" as ARROW_HEAD1 (folds into the extends-like kind)', () => {
    const rel = parseRelationshipLine('foo <||--^ bar');
    expect(rel).not.toBeNull();
  });

  it('parses "||>" as ARROW_HEAD2', () => {
    const rel = parseRelationshipLine('A --||>C');
    expect(rel).not.toBeNull();
    expect(linkView(rel)?.type).toBe('extension');
  });

  it('T5/M6: "||>" carries the redefines decor at the target end', () => {
    const { rel, view } = parsedLink('A --||>C');
    expect([rel.from, rel.to]).toEqual(['A', 'C']);
    expect([view.sourceDecor, view.targetDecor]).toEqual(['NONE', 'REDEFINES']);
  });
});

describe('LinkDecor.DEFINEDBY ("<|:"/":|>") — nixema-71-tuke505', () => {
  it('parses "<|:" as ARROW_HEAD1', () => {
    const rel = parseRelationshipLine('A <|:-- B');
    expect(rel).not.toBeNull();
    expect(linkView(rel)?.type).toBe('extension');
    expect(rel?.length).toBe(2);
  });

  it('auto-creates both endpoints (previously the whole line was dropped)', () => {
    const ast = parse('class A\nclass B\nA <|:-- B');
    expect(ast.relationships).toHaveLength(1);
  });

  // T5/M6: an EXTENDS-like ARROW_HEAD1 alone (no decor at ARROW_HEAD2)
  // swaps from/to (parent written first) exactly like plain `<|--`; the
  // definedBy decor rides the target (parent) end, `'none'` at source.
  it('T5/M6: "<|:" swaps from/to and carries definedBy at the target (parent) end', () => {
    const { rel, view } = parsedLink('A <|:-- B');
    expect([rel.from, rel.to]).toEqual(['B', 'A']);
    expect([view.sourceDecor, view.targetDecor]).toEqual(['NONE', 'DEFINEDBY']);
  });
});

describe('LinkDecor.CIRCLE_CROWFOOT ("}o"/"o{") mixed with a real decor — zuramo-86-liku129', () => {
  it('parses "o{" as ARROW_HEAD2 alongside an EXTENDS ARROW_HEAD1 ("<|--o{")', () => {
    const rel = parseRelationshipLine('foo <|--o{ bar');
    expect(rel).not.toBeNull();
    expect(rel?.length).toBe(2);
  });

  it('parses "}o" as ARROW_HEAD1 (symmetric form)', () => {
    const rel = parseRelationshipLine('foo }o--> bar');
    expect(rel).not.toBeNull();
  });
});

describe('CommandLinkClass INSIDE middle-circle marker ("0)"/"(0"/"0"/"(0)") — cenubi-27-xova754', () => {
  it('parses "-0)-" as a plain association, not a dropped line', () => {
    const rel = parseRelationshipLine('foo1 -0)- foo2');
    expect(rel).not.toBeNull();
    expect(linkView(rel)?.type).toBe('association');
    expect(rel?.length).toBe(2);
  });

  it('auto-creates both endpoints via full parseClass', () => {
    const ast = parse('foo1 -0)- foo2');
    expect(ast.classifiers.map((c) => c.id).sort()).toEqual(['foo1', 'foo2']);
    expect(ast.relationships).toHaveLength(1);
  });

  // T5/M6: `"0)"` is `LinkMiddleDecor.CIRCLE_CIRCLED1`
  // (`withMiddleCircleCircled1()`, CommandLinkClass.java:499-500) -- NOT
  // `LinkDecor.CIRCLE_CONNECT` (a different Java enum, a HEAD decor, glyph
  // "0)"/"(0" used only when NO body char separates it from an entity).
  it('T5/M6: "-0)-" is the middle decor CIRCLE_CIRCLED1, not the head decor CIRCLE_CONNECT', () => {
    expect(parsedLink('foo1 -0)- foo2').view.middleDecor).toBe('CIRCLE_CIRCLED1');
  });

  // The sibling three INSIDE forms (CommandLinkClass.java:498-507) -- same
  // four-armed Java method, ported alongside the corpus-reachable "0)" case
  // rather than as a speculative extension of it (zero corpus reach for
  // these three, verified by grep over test-results/dot-cache/class and
  // oracle/goldens/svg-class).
  it.each([
    ['foo1 -0- foo2', 'CIRCLE'],
    ['foo1 -(0- foo2', 'CIRCLE_CIRCLED2'],
    ['foo1 -(0)- foo2', 'CIRCLE_CIRCLED'],
    ['foo1 --> foo2', 'NONE'],
  ] as const)('T5/M6: %s -> middle decor %s', (line, expected) => {
    expect(parsedLink(line).view.middleDecor).toBe(expected);
  });
});

describe('T5/M4: dashed BODY independent of the decor that wins resolveType', () => {
  // CommandLinkClass.java:495-497: `goDashed()` applies whenever
  // ARROW_BODY1/ARROW_BODY2 contains "." REGARDLESS of decor.
  it.each([
    ['A ..> B', 'dependency', 'DASHED(null)'],
    ['A *..> B', 'composition', 'DASHED(null)'],
    ['A *--> B', 'composition', 'NORMAL(null)'],
  ] as const)('%s: type %s, style %s', (line, type, style) => {
    const { rel, link } = parsedLink(line);
    expect(linkView(rel).type).toBe(type);
    expect(link.getType().getStyle().toString()).toBe(style);
  });
});

describe('T5/M12: -[hidden]- hides the link — guxode-39-dobi371', () => {
  it.each([
    ['A -[hidden]- B', true],
    ['A -- B', false],
    ['A -[plain]- B', false],
  ] as const)('%s: isHidden() %s', (line, hidden) => {
    expect(parsedLink(line).link.isHidden()).toBe(hidden);
  });
});

describe('T5/M3: [[url]] on a relationship — fitini-85-kupo803', () => {
  const urlOf = (line: string): readonly (string | undefined)[] => {
    const url = parsedLink(line).link.getUrl();
    return [url?.getUrl(), url?.getTooltip(), url?.getLabel()];
  };

  it('a1 --> a2 [[http://x]] : foo sets the url and keeps the label', () => {
    expect(urlOf('a1 --> a2 [[http://x]] : foo')).toEqual(['http://x', 'http://x', 'http://x']);
    expect(parsedLink('a1 --> a2 [[http://x]] : foo').view.label).toBe('foo');
  });

  it('a relationship with no [[url]] has none', () => {
    expect(parsedLink('a1 --> a2 : foo').link.getUrl()).toBeUndefined();
  });

  it('carries a labelled url ([[url label]])', () => {
    expect(urlOf('a1 --> a2 [[http://x my label]]')).toEqual(['http://x', 'http://x', 'my label']);
  });
});

describe('inline `#color;attr` block after the arrow (ColorParser PART2) — nuvake-96-gofe203, xoxuni-96-fere626', () => {
  it('keeps the relationship label when a color block sits before the colon', () => {
    const { rel, view } = parsedLink('Dummy --> Foo2 #blue;text:red : Another link');
    expect([rel.from, rel.to, view.label]).toEqual(['Dummy', 'Foo2', 'Another link']);
  });

  it('does not swallow the label separator for a simple `#color;attr:value` block', () => {
    expect(parsedLink('cl1 --> cl2 #red;text:blue : foo3').view.label).toBe('foo3');
  });

  it('still parses when no color block is present (regression)', () => {
    expect(parsedLink('Dummy --> Foo : A link').view.label).toBe('A link');
  });
});

describe('regressions on already-working arrow forms', () => {
  it.each([
    ['foo --> bar', 'association'],
    ['foo <|.. bar', 'implementation'],
    ['foo *-- bar', 'composition'],
    ['foo o-- bar', 'aggregation'],
    ['foo <-- bar', 'association'],
    ['foo +--o bar', 'aggregation'],
  ] as const)('%s -> %s', (line, type) => {
    const rel = parseRelationshipLine(line);
    expect(rel).not.toBeNull();
    expect(linkView(rel)?.type).toBe(type);
  });

  it('still parses symmetric crow-foot links as association (unaffected by new HEAD glyphs)', () => {
    const ast = parse('A |o--o| B\nC ||--|| D\nE }o--o{ F\nG }|--|{ H\nfoo1 }-- foo2');
    expect(ast.relationships).toHaveLength(5);
    expect(ast.relationships.every((r) => linkView(r).type === 'association')).toBe(true);
  });
});

describe('LinkDecor.CIRCLE ("0") — zefefo-37-xigo245', () => {
  // LinkDecor.java:90: CIRCLE(decors1("0"), decors2("0"), 0, false, 0.5)
  it.each(['0--0', '0-[dashed]--0'])('maps both `0` heads of %s to CIRCLE', (arrow) => {
    const { view } = parsedLink(`A ${arrow} B`);
    expect([view.sourceDecor, view.targetDecor]).toEqual(['CIRCLE', 'CIRCLE']);
  });

  it('draws two circle extremities and no data-link-type (LinkType.java:301-307 returns null)', () => {
    const svg = renderSync('@startuml\nclass a\nclass b\na 0--0 b\n@enduml');
    const link = /<g class="link"[^>]*>[\s\S]*?<\/g>/.exec(svg)![0];
    expect(link).not.toContain('data-link-type');
    expect(link.match(/<ellipse /g)).toHaveLength(2);
  });
});

// T1d (cdd6, unknown/xuloxo-85-vibu502 + c4/gikaju-64-bari602):
// `decoration/LinkDecor.java:87`: `ARROW_TRIANGLE(decors1("<<"),
// decors2(">>"), 10, true, 0.8)`. Before this fix `class-relationship-
// parser.ts`'s `HEAD1_SAFE`/`HEAD2_CHARS` had no `<<`/`>>` alternative, so
// `A -->> B` failed to match REL_DISPATCH_RE and the class engine refused
// the line entirely -- the diagram fell through to DESCRIPTION routing.
describe('LinkDecor.ARROW_TRIANGLE ("<<"/">>") — xuloxo-85-vibu502, gikaju-64-bari602', () => {
  it('parses a target-side `-->>` head instead of refusing the line', () => {
    const rel = parseRelationshipLine('A -->> B');
    expect(rel).not.toBeNull();
    expect(rel?.from).toBe('A');
    expect(rel?.to).toBe('B');
    expect(linkView(rel)?.type).toBe('association');
    expect(rel?.length).toBe(2);
  });

  // Mirrors the bare `A <-- B` precedent (parser.test.ts:1094, from=B/to=A):
  // `<<` is a direction-kind decor (isDirectionKind('arrow')) with nothing
  // opposing it, so `resolveArrow`'s decorSwap flips from/to exactly like
  // the plain ARROW head does.
  it('parses a source-side `<<--` head (mirror direction, from/to swap)', () => {
    const rel = parseRelationshipLine('A <<-- B');
    expect(rel).not.toBeNull();
    expect(rel?.from).toBe('B');
    expect(rel?.to).toBe('A');
    expect(linkView(rel)?.type).toBe('association');
    expect(rel?.length).toBe(2);
  });

  it('resolves both heads to ARROW_TRIANGLE, at the end each is written beside', () => {
    const [right, left] = [parsedLink('A -->> B').link.getType(), parsedLink('A <<-- B').link.getType()];
    expect([right.getDecor2(), right.getDecor1()]).toEqual(['NONE', 'ARROW_TRIANGLE']);
    expect([left.getDecor2(), left.getDecor1()]).toEqual(['ARROW_TRIANGLE', 'NONE']);
  });

  it('auto-creates both endpoints via full parseClass (routes CLASS, not DESCRIPTION)', () => {
    const ast = parse('foo -->> bar');
    expect(ast.classifiers.map((c) => c.id).sort()).toEqual(['bar', 'foo']);
    expect(ast.relationships).toHaveLength(1);
    expect(linkView(ast.relationships[0])?.type).toBe('association');
  });

  it('draws a filled triangle head and a dependency data-link-type (LinkType.java:292)', () => {
    const svg = renderSync('@startuml\nclass a\nclass b\na -->> b\n@enduml');
    const link = /<g class="link"[^>]*>[\s\S]*?<\/g>/.exec(svg)![0];
    expect(link).toContain('data-link-type="dependency"');
    expect(link.match(/<polygon /g)).toHaveLength(1);
  });

  it('does not disturb the plain ARROW glyphs it shares a prefix with (regression)', () => {
    expect(parseRelationshipLine('A --> B')).toMatchObject({ from: 'A', to: 'B' });
    expect(linkView(parseRelationshipLine('A --> B'))).toMatchObject({ type: 'association' });
    // parser.test.ts:1094: bare left-pointing arrow swaps from/to.
    expect(parseRelationshipLine('A <-- B')).toMatchObject({ from: 'B', to: 'A' });
    expect(linkView(parseRelationshipLine('A <-- B'))).toMatchObject({ type: 'association' });
    expect(parseRelationshipLine('A --_> B')).toMatchObject({ from: 'A', to: 'B' });
    expect(linkView(parseRelationshipLine('A --_> B'))).toMatchObject({ type: 'association' });
  });
});
