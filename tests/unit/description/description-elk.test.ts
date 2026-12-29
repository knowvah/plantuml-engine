/**
 * cdd8 T3b: `!pragma layout elk` on a description diagram.
 *
 * Upstream: `CommandPragma.java:128-129` (`setUseElk(true)`), `CucaDiagram.java:478-479` (the maker swap, at the
 * cuca level, so a component / use-case diagram takes it too) and `:950-952` (`ELK_LIBRARY_REQUIRED`).
 *
 * The conformance cases render each `tests/fixtures/description-elk/*.puml` through `renderSync` with the ELK backend and
 * compare it with the 1.2026.8beta1 jar's own SVG of the same source (`scripts/oracle-render.sh`).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import type { ElkBackend } from '../../../src/core/elk/elk-backend.js';
import { loadElk } from '../../../src/core/elk/load-elk.js';
import { ELK_RENDER_SYNC_UNSUPPORTED } from '../../../src/core/elk/layout-services.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { ColorType } from '../../../src/core/abel/ColorType.js';
import { LinkDecor } from '../../../src/core/decoration/LinkDecor.js';
import { renderSync } from '../../../src/index.js';
import type { DescriptionDiagramAST } from '../../../src/diagrams/description/ast.js';
import { DescriptionElkAdapter, ROOT_GROUP } from '../../../src/diagrams/description/description-elk-adapter.js';
import { descriptionPlugin } from '../../../src/diagrams/description/index.js';
import { layoutDescription } from '../../../src/diagrams/description/layout.js';
import { compareSvg } from '../../oracle/svg-conformance/compare.js';
import { parseAst } from '../../helpers/parse-ast.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'fixtures', 'description-elk');
const measurer = new DeterministicMeasurer();

function parse(body: string) {
  return parseAst(descriptionPlugin, { lines: body.split('\n'), type: 'description' });
}

/** An adapter, and the ids it knows its entities by (their uids) against the names the source gives them. */
interface Opened {
  readonly adapter: DescriptionElkAdapter;
  readonly id: (name: string) => string;
  readonly namesOf: (ids: readonly string[]) => string[];
}

function openAst(ast: DescriptionDiagramAST, theme = defaultTheme): Opened {
  const diagram = ast.diagram!;
  const adapter = new DescriptionElkAdapter({ ast, theme, measurer });
  const uids = new Map([...diagram.leafs(), ...diagram.groups()].map((e) => [e.getName(), e.getUid()]));
  const names = new Map([...uids].map(([name, uid]) => [uid, name]));
  return { adapter, id: (name) => uids.get(name)!, namesOf: (ids) => ids.map((uid) => names.get(uid) ?? uid) };
}

const open = (body: string): Opened => openAst(parse(body));
const adapterOf = (body: string): DescriptionElkAdapter => open(body).adapter;

let elk: ElkBackend;
beforeAll(async () => {
  elk = await loadElk();
});

describe('!pragma layout elk (CommandPragma.java:128-129)', () => {
  it.each(['!pragma layout elk', '!PRAGMA LAYOUT ELK', '!pragma   layout   elk  '])('%s sets layoutEngine', (line) => {
    expect(parse(`${line}\ncomponent A`).layoutEngine).toBe('elk');
  });

  it('leaves other pragmas and the default alone', () => {
    expect(parse('!pragma layout smetana\ncomponent A').layoutEngine).toBeUndefined();
    expect(parse('!pragma svek_trace on\ncomponent A').layoutEngine).toBeUndefined();
    expect(parse('component A').layoutEngine).toBeUndefined();
  });

  it('requiresElk is true only for the elk pragma', () => {
    expect(descriptionPlugin.requiresElk?.(parse('!pragma layout elk\ncomponent A'))).toBe(true);
    expect(descriptionPlugin.requiresElk?.(parse('component A'))).toBe(false);
  });

  it('layoutSync without a backend throws the renderSync message', () => {
    const ast = parse('!pragma layout elk\ncomponent A\ncomponent B\nA --> B');
    expect(() => descriptionPlugin.layoutSync(ast, defaultTheme, measurer)).toThrow(ELK_RENDER_SYNC_UNSUPPORTED);
  });
});

describe('DescriptionElkAdapter', () => {
  const GROUPED = [
    'cloud F',
    'node H {',
    '  package A {',
    '    component B',
    '  }',
    '  package C {',
    '    component D',
    '  }',
    '}',
    'F -[bold,#green]- "2 (bla)" A',
    'B ..> D : "uses"',
  ].join('\n');

  it('answers the group structure the maker walks', () => {
    const { adapter, id, namesOf } = open(GROUPED);
    expect(adapter.getRootGroup()).toBe(ROOT_GROUP);
    expect(namesOf(adapter.leafs())).toEqual(['F', 'B', 'D']);
    expect(namesOf(adapter.getChildrenGroups(ROOT_GROUP))).toEqual(['H']);
    expect(namesOf(adapter.getChildrenGroups(id('H')))).toEqual(['A', 'C']);
    expect(namesOf(adapter.groupLeafs(id('A')))).toEqual(['B']);
    expect(adapter.groupLeafs(id('H'))).toEqual([]);
    expect(adapter.getParentContainer(id('B'))).toBe(id('A'));
    expect(adapter.getParentContainer(id('A'))).toBe(id('H'));
    expect(adapter.getParentContainer(id('F'))).toBe(ROOT_GROUP);
    expect(adapter.isEmpty(id('H'))).toBe(false);
  });

  it('resolves link ends to the leaf or the group named, and carries the quantifier', () => {
    const { adapter, namesOf } = open(GROUPED);
    const [toGroup, between] = adapter.getLinks();
    expect(namesOf([adapter.getEntity1(toGroup!), adapter.getEntity2(toGroup!)])).toEqual(['F', 'A']);
    expect(adapter.getQuantifier1(toGroup!)).toBeNull();
    expect(adapter.getQuantifier2(toGroup!)).toBe('2 (bla)');
    expect(namesOf([adapter.getEntity1(between!), adapter.getEntity2(between!)])).toEqual(['B', 'D']);
  });

  it('types a link from its decor tokens and style (CommandLinkElement.java:140)', () => {
    const adapter = adapterOf(GROUPED);
    const [, dependency] = adapter.getLinks();
    const type = dependency ? adapter.getType(dependency) : undefined;
    expect(type?.getDecor1()).toBe(LinkDecor.ARROW);
    expect(type?.getDecor2()).toBe(LinkDecor.NONE);
    expect(type?.getStyle().isNormal()).toBe(false);
    expect(adapter.isInvis(dependency!)).toBe(false);
  });

  it('appends applySingleStrategy chaining links as invisible links (CucaDiagram.java:679-702)', () => {
    const { adapter, namesOf } = open('rectangle S\nrectangle V1\nrectangle V2');
    const links = adapter.getLinks();
    expect(links).toHaveLength(2);
    expect(links.map((l) => namesOf([adapter.getEntity1(l), adapter.getEntity2(l)]))).toEqual([
      ['S', 'V1'],
      ['S', 'V2'],
    ]);
    expect(links.every((l) => adapter.isInvis(l))).toBe(true);
  });

  it('does not chain a leaf a real link touches', () => {
    const adapter = adapterOf('rectangle S\nrectangle V1\nrectangle V2\nS --> V1');
    expect(adapter.getLinks()).toHaveLength(1);
  });

  it('sizes a leaf with the number that becomes its dot node size', () => {
    const body = 'component A\ncomponent B\nA --> B';
    const { adapter, id } = open(body);
    const geo = layoutDescription(parse(body), defaultTheme, measurer);
    for (const node of geo.nodes) {
      const dim = adapter.calculateDimension(id(node.id), adapter.getDefaultStringBounder());
      expect([dim.getWidth(), dim.getHeight()]).toEqual([node.width, node.height]);
    }
  });

  it('measures a leaf once per bounder and answers the same size to every ask', () => {
    const { adapter, id } = open('component A\ncomponent B\nA --> B');
    const bounder = adapter.getDefaultStringBounder();
    const first = adapter.calculateDimension(id('A'), bounder);
    expect(adapter.calculateDimension(id('A'), bounder)).toBe(first);
    expect(adapter.calculateDimension(id('B'), bounder)).not.toBe(first);
  });

  it('maps the arrow body and the bracket modifiers onto the link type and colour', () => {
    const adapter = adapterOf(
      [
        'component A',
        'component B',
        'A --> B',
        'A -[hidden]-> B',
        'A -[#green,bold]-> B',
        'A .. B',
        'A -[dotted]- B',
      ].join('\n'),
    );
    const [plain, hidden, bold, dashedBody, dotted] = adapter.getLinks() as [string, string, string, string, string];
    expect(adapter.getType(plain).getStyle().isNormal()).toBe(true);
    expect([adapter.isHidden(hidden), adapter.isInvis(hidden)]).toEqual([true, false]);
    // `MyElkEdge.java:159-167` reads `Link#getColors()`, which is never null; `getSpecificColor` is its dead `else`.
    expect(adapter.getSpecificColor(bold)).toBeNull();
    expect(adapter.getLinkColors(bold)?.getColor(ColorType.ARROW, ColorType.LINE)).toBe('#008000');
    expect(adapter.getLinkColors(plain)?.getColor(ColorType.ARROW, ColorType.LINE)).toBeNull();
    expect(adapter.getType(bold).getStroke3(null).getThickness()).toBe(2);
    expect(adapter.getType(dashedBody).getStyle().isNormal()).toBe(false);
    expect(adapter.getType(dotted).getStroke3(null).getDashVisible()).toBe(1);
  });

  it('reads the arrow style from plantuml.skin (arrow LineThickness 1.0) and a link with no colour', () => {
    const adapter = adapterOf('component A\ncomponent B\nA --> B');
    const link = adapter.getLinks()[0]!;
    expect(adapter.getArrowStyle(link).stroke?.getThickness()).toBe(1);
    expect(adapter.getArrowStyle(link).lineColor).toBe(defaultTheme.colors.arrow);
    expect(adapter.getLinkColors(link)?.getSpecificLineStroke()).toBeNull();
    expect(adapter.getRole1(link)).toBeNull();
    expect(adapter.getArrowThickness()).toBeNull();
  });

  it('gives a titled group a header height and the folder border its cluster style', () => {
    const { adapter, id } = open(GROUPED);
    const a = id('A');
    const header = adapter.getClusterHeader(a, adapter.getDefaultStringBounder());
    expect(Number.isInteger(header.getTitleAndAttributeHeight())).toBe(true);
    expect(header.getTitleAndAttributeHeight()).toBeGreaterThan(0);
    expect(adapter.getClusterStyle(a).stroke.getThickness()).toBe(1.5);
    expect(adapter.getClusterStyleForMagneticBorder(a, adapter.getUSymbol(a)!)).toEqual(adapter.getClusterStyle(a));
    // `Cluster.getBackColor(null, ...)`: transparent for the skin's `group { BackGroundColor transparent }`
    // (`Cluster.java:703-715`, `plantuml.skin:102-103`).
    expect(adapter.getClusterBackColor(a)).toBe('#00000000');
    expect(adapter.getPackageStyle(a)).toBeNull();
  });

  it('drops a link whose end is removed (Link.java:492-498)', () => {
    const { adapter, id } = open('component A\ncomponent B\ncomponent C\nA --> B\nA --> C\nremove C');
    expect(adapter.getLinks()).toHaveLength(1);
    expect(adapter.isRemoved(id('C'))).toBe(true);
  });

  it('names an unknown link in the error', () => {
    expect(() => adapterOf('component A').getType('link9')).toThrow('unknown link link9');
  });

  it('gives a folder-shaped leaf a magnetic border and a plain one none', () => {
    const { adapter, id } = open('folder F\ncomponent C');
    const probe = { x: 0, y: 0 };
    const bounder = adapter.getDefaultStringBounder();
    expect(adapter.getMagneticBorder(id('C')).getForceAt(probe, bounder).getDx()).toBe(0);
    expect(adapter.getMagneticBorder(id('F'))).toBeDefined();
  });

  it('returns an empty label block for a link without a label', () => {
    const adapter = adapterOf('component A\ncomponent B\nA --> B');
    const label = adapter.getLabel(adapter.getLinks()[0]!, adapter.getDefaultStringBounder());
    const dim = label.calculateDimension(adapter.getDefaultStringBounder());
    expect([dim.getWidth(), dim.getHeight()]).toEqual([0, 0]);
  });
});

describe('the ELK maker over a description diagram, against the jar', () => {
  const CASES: readonly string[] = [
    'line-styles',
    'standalone-group',
    'table-label',
    'sprite-label',
    'group-title-sprite',
  ];

  it.each(CASES)('%s renders as the jar does', (name) => {
    const puml = readFileSync(join(FIXTURES, `${name}.puml`), 'utf8');
    const oracle = readFileSync(join(FIXTURES, `${name}.svg`), 'utf8');
    const { pass, diffs } = compareSvg(renderSync(puml, { measurer, elk }), oracle, 'deterministic');
    expect(diffs).toEqual([]);
    expect(pass).toBe(true);
  });

  it('puts the three standalone leaves of a group where the jar does (invisible chain, not a row)', () => {
    const puml = readFileSync(join(FIXTURES, 'standalone-group.puml'), 'utf8');
    const rects = [...renderSync(puml, { measurer, elk }).matchAll(/<rect x="([\d.]+)" y="([\d.]+)"/g)].map((m) => [
      Number(m[1]),
      Number(m[2]),
    ]);
    // cluster, S (top, centred), V1 and V2 (second row)
    expect(rects).toEqual([
      [12, 12],
      [48.344, 52],
      [27, 126],
      [147.063, 126],
    ]);
  });

  it('refuses with the renderSync message when no backend is passed', () => {
    const svg = renderSync('@startuml\n!pragma layout elk\ncomponent A\n@enduml', { measurer });
    expect(svg).toContain('options.elk');
  });
});

describe('DescriptionElkAdapter edge cases', () => {
  const theme = defaultTheme;

  it('rejects an entity it does not know', () => {
    const adapter = adapterOf('component A');
    expect(() => adapter.getUSymbol('nope')).toThrow('unknown entity nope');
    expect(() => adapter.calculateDimension('nope', adapter.getDefaultStringBounder())).toThrow('unknown entity nope');
  });

  it('skips a link its stereotype removes (Link.java:492-498)', () => {
    const adapter = adapterOf('component A\ncomponent B\nA --> B\nA --> B <<gone>>\nremove <<gone>>');
    expect(adapter.getLinks()).toEqual(['link0']);
  });

  it('draws a note leaf with no magnetic border', () => {
    const { adapter, id, namesOf } = open('component A\nnote as N1\n  hello\nend note');
    expect(namesOf(adapter.leafs())).toContain('N1');
    expect(
      adapter.getMagneticBorder(id('N1')).getForceAt({ x: 1, y: 1 }, adapter.getDefaultStringBounder()).getDx(),
    ).toBe(0);
  });

  it('gives a group with no title a zero header height (ClusterHeader.java:82-85)', () => {
    const { adapter, namesOf } = open('package {\ncomponent A\n}');
    const [group] = adapter.getChildrenGroups(ROOT_GROUP);
    expect(namesOf([group!])).toEqual(['##1']);
    expect(adapter.getClusterHeader(group!, adapter.getDefaultStringBounder()).getTitleAndAttributeHeight()).toBe(0);
  });

  it('keeps an empty label block and a non-empty one apart, and honours maxMessageSize', () => {
    const ast = parse('component A\ncomponent B\nA "q" --> B : x\nA --> B');
    const wide = { ...theme, maxMessageSize: 40 };
    for (const t of [theme, wide, { ...theme, maxMessageSize: 0 }]) {
      const adapter = openAst(ast, t).adapter;
      const sb = adapter.getDefaultStringBounder();
      const [labelled, blank] = adapter.getLinks() as [string, string];
      expect(adapter.getLabel(labelled, sb).calculateDimension(sb).getWidth()).toBeGreaterThan(0);
      expect(adapter.getLabel(blank, sb).calculateDimension(sb).getWidth()).toBeLessThan(
        adapter.getLabel(labelled, sb).calculateDimension(sb).getWidth(),
      );
      expect(adapter.getQuantifier(labelled, 1, sb)).not.toBeNull();
      expect(adapter.getQuantifier(blank, 1, sb)).toBeNull();
      expect(adapter.getQuantifier(labelled, 2, sb)).toBeNull(); // secondLabel undefined
      expect(adapter.getRoleLabel(labelled, 1, sb)).toBeNull();
    }
  });

  it('wraps a long label at maxMessageSize', () => {
    const ast = parse('component A\ncomponent B\nA --> B : alpha beta gamma delta epsilon zeta');
    const heightWith = (t: typeof theme): number => {
      const adapter = openAst(ast, t).adapter;
      const sb = adapter.getDefaultStringBounder();
      return adapter.getLabel(adapter.getLinks()[0]!, sb).calculateDimension(sb).getHeight();
    };
    expect(heightWith({ ...theme, maxMessageSize: 40 })).toBeGreaterThan(heightWith(theme));
  });

  it('muteToType turns an empty group into a leaf (CucaDiagramFileMakerElk.java:320-321)', () => {
    const { adapter, id } = open('package P {\n}\ncomponent A');
    const p = id('P');
    expect(adapter.isEmpty(p)).toBe(true);
    expect(adapter.leafs()).not.toContain(p);
    adapter.muteToType(p, 'EMPTY_PACKAGE');
    expect(adapter.leafs()).toContain(p);
  });
});
