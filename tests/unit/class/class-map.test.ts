/**
 * `map Name { ... }` declaration + body, ported into the class engine
 * (class-map-commands.ts) — upstream `CommandCreateMap` + `BodierMap`.
 *
 * `map` is always multi-line (no single-line map command upstream) and its
 * body rows (`key => value` / `key *-> dest`) are collected into
 * `Classifier.rows`, not `members` — a map row is a `MapRow`, not a
 * `Member`. A `key *-> dest` row also produces a `Relationship` from the map
 * to `dest` (`fromPort` = key, `length` = arrow-body-char-count - 1),
 * mirroring `LinkType(LinkDecor.ARROW, LinkDecor.NONE)`, which is exactly
 * the LinkType a plain `entity1 -> entity2` relationship line produces.
 *
 * @see ~/git/plantuml/.../objectdiagram/command/CommandCreateMap.java
 * @see ~/git/plantuml/.../cucadiagram/BodierMap.java
 */

import { describe, it, expect } from 'vitest';
import { parseClass } from './parse-helper.js';
import { linkView } from '../../helpers/class-link-view.js';
import { LinkDecor } from '../../../src/core/decoration/LinkDecor.js';
import { parseClass as parseClassRaw } from '../../../src/diagrams/class/parser.js';
import { parseRefusalOf } from '../../../src/core/dispatcher.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { ClassDiagramAST, Classifier } from '../../../src/diagrams/class/ast.js';
import { MAP_POINT_SENTINEL } from '../../helpers/class-solved.js';
import { entityView, mapEntries } from '../../helpers/class-view.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parse(source: string): ClassDiagramAST {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'class' };
  return parseClass(block);
}

function findClassifier(source: string, id: string): Classifier {
  const ast = parse(source);
  const c = ast.classifiers.find((cl) => cl.id === id);
  if (c === undefined) throw new Error(`Expected classifier "${id}"`);
  return c;
}

// ---------------------------------------------------------------------------
// Basic `key => value` row
// ---------------------------------------------------------------------------

describe('map body — "key => value" row', () => {
  it('parses one row from "k => v"', () => {
    const c = findClassifier('map m {\nk => v\n}', 'm');
    expect(c.kind).toBe('map');
    expect(mapEntries(c)).toEqual([['k', 'v']]);
  });
});

// ---------------------------------------------------------------------------
// Header: display/code split, stereotype, color
// ---------------------------------------------------------------------------

describe('map header — display, stereotype, color', () => {
  it('captures quoted-display-as-code, <<stereotype>>, and a #color', () => {
    const ast = parse('map "Display" as M1 <<s>> #pink {\nk => v\n}');
    const c = ast.classifiers.find((cl) => cl.id === 'M1');
    expect(c).toBeDefined();
    expect(c!.display).toBe('Display');
    expect(entityView(c!).stereotype).toBe('s');
    expect(entityView(c!).color).toBe('#FFC0CB');
    expect(c!.kind).toBe('map');
    expect(mapEntries(c!)).toEqual([['k', 'v']]);
  });
});

// ---------------------------------------------------------------------------
// Blank lines dropped
// ---------------------------------------------------------------------------

describe('map body — blank lines', () => {
  it('drops blank lines inside the body (row count unaffected)', () => {
    const c = findClassifier('map m {\nk1 => v1\n\nk2 => v2\n}', 'm');
    expect(c.rows).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// Linked entry: "key *-> dest" (dest already declared)
// ---------------------------------------------------------------------------

describe('map body — "key *-> dest" linked row', () => {
  it('adds a row with linkedCode + a relationship (fromPort, length 1) when dest exists', () => {
    const ast = parse('object POL\nmap m {\nWarsaw *-> POL\n}');
    const m = ast.classifiers.find((c) => c.id === 'm');
    expect(m).toBeDefined();
    expect(m!.kind).toBe('map');
    expect(mapEntries(m!)).toEqual([['Warsaw', MAP_POINT_SENTINEL]]);

    expect(ast.relationships).toHaveLength(1);
    expect(ast.relationships[0]).toMatchObject({ from: 'm', to: 'POL', fromPort: 'Warsaw', length: 1 });
    expect(linkView(ast.relationships[0])).toMatchObject({ type: 'association' });
    // `new LinkType(LinkDecor.ARROW, LinkDecor.NONE)` (CommandCreateMap.java:191).
    expect(linkView(ast.relationships[0]!)).toMatchObject({
      sourceDecor: LinkDecor.NONE,
      targetDecor: LinkDecor.ARROW,
    });
  });

  it('a longer arrow body ("*-->") drives length 2', () => {
    const ast = parse('object POL\nmap m {\nWarsaw *--> POL\n}');
    expect(ast.relationships).toHaveLength(1);
    expect(ast.relationships[0]).toMatchObject({ length: 2 });
  });
});

// ---------------------------------------------------------------------------
// Block refusals (`CommandCreateMap#executeNow`'s three errors)
// ---------------------------------------------------------------------------

describe('map body — block refusals', () => {
  const refused = (source: string): string | undefined => {
    const lines = source.split('\n');
    return parseRefusalOf(parseClassRaw({ lines, type: 'class' }))?.message;
  };

  it('a line with neither "=>" nor a linked-entry arrow refuses the block', () => {
    expect(refused('map m {\njust text\n}')).toBe('Map definition should contains key => value');
  });

  it('a second map of one name refuses the block, by the id as written', () => {
    expect(refused('map m {\nk1 => v1\n}\nmap m {\nk2 => v2\n}')).toBe('Map already exists: m');
  });

  it('a link to no entity refuses the block, by the quark name', () => {
    expect(refused('map m {\na *-> London\n}')).toBe('No such entity London');
    expect(refused('map m {\na *-> pk.London\n}')).toBe('No such entity London');
  });
});

// ---------------------------------------------------------------------------
// Relationship name-start guard: "map" as a class name, not a keyword
// ---------------------------------------------------------------------------

describe('map keyword — relationship endpoint named "map"', () => {
  it('parses "map <|-- Foo" as a class relationship, not a map declaration', () => {
    const ast = parse('map <|-- Foo');
    expect(ast.relationships).toHaveLength(1);
    expect(ast.relationships[0]).toMatchObject({ from: 'Foo', to: 'map' });
    expect(linkView(ast.relationships[0])).toMatchObject({ type: 'extension' });
    // Auto-created relationship endpoints default to kind "class", never "map".
    const mapEndpoint = ast.classifiers.find((c) => c.id === 'map');
    expect(mapEndpoint?.kind).toBe('class');
  });
});

// ---------------------------------------------------------------------------
// M3: `BodierMap.map` is a `Map<String, String>` (a LinkedHashMap,
// `BodierMap.java:55`), and `addFieldOrMethod` reaches it through
// `map.put(...)` (`:74`/`:79`) — so a REPEATED key keeps its FIRST position
// and takes its LAST value; it does not add a second row.
//
// Oracle: test-results/dot-cache/object/satuco-50-vusa163/in.svg — the
// `CCC C` map declares four body lines (`oooo`, `ssss`, `=> uuuu`,
// `=> yyyy`, the last two both keyed `""`) and the jar draws THREE rows,
// the third showing `yyyy`.
// ---------------------------------------------------------------------------

describe('map body — repeated key (LinkedHashMap put semantics)', () => {
  it('replaces the value in place instead of appending a second row', () => {
    const ast = parse('map CCCC {\n  oooo => pppp\n  ssss => tttt\n  => uuuu\n  => yyyy\n}');
    const m = ast.classifiers.find((c) => c.id === 'CCCC');
    expect(mapEntries(m!)).toEqual([
      ['oooo', 'pppp'],
      ['ssss', 'tttt'],
      ['', 'yyyy'],
    ]);
  });
});
