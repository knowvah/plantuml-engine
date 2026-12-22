/**
 * Every mapped `Theme` field reaches what it names (#312, ctc D2). A field is proven by a built theme that holds its
 * value, or by its colour in a drawn document; the lines of the others are pinned here, checked against
 * `plans/caller-theme-config/field-map.md`.
 */
import { describe, expect, it, vi } from 'vitest';
import { ELEMENT_FIELDS } from '../../../src/core/theme-config-elements.js';
import { COLOR_FIELDS, ROOT_FIELDS } from '../../../src/core/theme-config-fields.js';
import { GRAPH_FIELDS } from '../../../src/core/theme-config-graph.js';
import type { FieldTable, TableOf } from '../../../src/core/theme-config-line.js';
import { CI_RENDER_BUDGET_MS } from '../../helpers/ci-test-budgets.js';
import { changesADrawing, drawAll } from '../../helpers/theme-config-documents.js';
import { heldOnlyOf, probesOf, unprovenOf, unreadKeysOf } from '../../helpers/theme-config-probe.js';

// The probes draw every field of a table in one test: `Theme.colors.graph` passed 5,000ms on CI (run 51127099779).
vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });

/** Every table's probes, by the table they are of. */
const PROBES = {
  root: probesOf(ROOT_FIELDS),
  colors: probesOf(COLOR_FIELDS, ['colors']),
  graph: probesOf(GRAPH_FIELDS, ['colors', 'graph']),
  elements: probesOf(ELEMENT_FIELDS, ['colors', 'elements', 'rectangle']),
};

/** A built theme holds these, and the probe documents draw the same with and without them. */
const HELD_ONLY: readonly string[] = [
  'fixCircleLabelOverlapping',
  'componentStyle',
  'packageStyle',
  'topurl',
  'groupInheritance',
  'tabSize',
  'svgLinkTarget',
  'swimlaneWrapTitleWidth',
  'colors.arrowLollipopColor',
  'colors.graph.interfaceBackground',
  'colors.graph.enumBackground',
  'colors.graph.packageBorderThickness',
  'colors.graph.activityBarColorByStereo',
  'colors.graph.circledCharacterFontSize',
  'colors.graph.circledCharacterFontFamily',
  'colors.graph.circledCharacterFontBold',
  'colors.graph.monospacedFontName',
  'colors.graph.diagramBorderThickness',
  'colors.graph.diagramBorderRoundCorner',
  'colors.graph.iconPrivateColor',
  'colors.graph.iconPrivateBackgroundColor',
  'colors.graph.iconPackageColor',
  'colors.graph.iconPackageBackgroundColor',
  'colors.graph.iconProtectedColor',
  'colors.graph.iconProtectedBackgroundColor',
  'colors.graph.classStereotypeFontItalic',
  'colors.graph.stateMessageAlignment',
];

/** The pairs of `table`, each with the two entries it is listed under. */
function pairsOf(table: FieldTable): readonly (readonly [string, readonly unknown[]])[] {
  return Object.entries(table).flatMap(([key, line]) => {
    if ('fields' in line) return pairsOf(line.fields);
    return 'pair' in line ? [[key, line.pair.map((name) => table[name])] as const] : [];
  });
}

describe('a table is checked against the fields it is for', () => {
  it('a pair is listed under both its fields, as one line', () => {
    const pairs = pairsOf(GRAPH_FIELDS);
    expect(pairs).toHaveLength(22);
    for (const [key, [first, second]] of pairs) expect(second, key).toEqual(first);
  });

  it('what the type refuses', () => {
    interface Sample {
      size?: number;
      bold?: boolean;
      italic?: boolean;
      sizes?: Readonly<Record<string, number>>;
      group?: { size?: number };
      tags?: Readonly<Record<string, { size?: number }>>;
    }
    const face = { pair: ['bold', 'italic'], join: 'face', line: { skinparam: 'x' } } as const;
    const size = { skinparam: 'size', as: 'number' } as const;
    const good = {
      size,
      bold: face,
      italic: face,
      sizes: { ...size, each: 'stereotype' },
      group: { fields: { size } },
      tags: { fields: { size }, each: 'tag' },
    } satisfies TableOf<Sample>;
    // @ts-expect-error a number printed as a text
    ({ ...good, size: { skinparam: 'size' } }) satisfies TableOf<Sample>;
    // @ts-expect-error a map without `each`
    ({ ...good, sizes: size }) satisfies TableOf<Sample>;
    // @ts-expect-error `each` on a single value
    ({ ...good, size: { ...size, each: 'stereotype' as const } }) satisfies TableOf<Sample>;
    // @ts-expect-error a pair that does not hold the field
    ({ ...good, italic: { ...face, pair: ['bold', 'size'] as const } }) satisfies TableOf<Sample>;
    // @ts-expect-error the table of another object
    ({ ...good, group: { fields: { width: size } } }) satisfies TableOf<Sample>;
    // @ts-expect-error a map of objects without `each`
    ({ ...good, tags: { fields: { size } } }) satisfies TableOf<Sample>;
    // @ts-expect-error a property PlantUML does not have
    ({ ...good, size: { style: [], property: 'FontSiz', as: 'number' as const } }) satisfies TableOf<Sample>;
    // @ts-expect-error a field without an entry
    ({ size }) satisfies TableOf<Sample>;
    expect(Object.keys(good)).toEqual(['size', 'bold', 'italic', 'sizes', 'group', 'tags']);
  });
});

describe('each skinparam key has a reader', () => {
  it.each(Object.entries(PROBES))('%s', (_name, probes) => {
    expect(unreadKeysOf(probes)).toEqual([]);
  });
});

describe('each mapped field is held, drawn or pinned', () => {
  it.each(Object.entries(PROBES))('%s: the held fields that no document draws', (_name, probes) => {
    const names = new Set(probes.map((probe) => probe.name));
    expect(heldOnlyOf(probes, changesADrawing)).toEqual(HELD_ONLY.filter((name) => names.has(name)));
  });

  it('Theme', () => {
    // #404: the sequence layout never sees `skinparam footbox`.
    expect(unprovenOf(PROBES.root, drawAll)).toEqual({ footbox: 'skinparam footbox hide' });
  });

  it('Theme.colors', () => {
    expect(unprovenOf(PROBES.colors, drawAll)).toEqual({
      'colors.noteTagCascade.foo.fontSize': '<style> note { .foo { FontSize 17 } } </style>',
      'colors.noteTagCascade.foo.fontFamily': '<style> note { .foo { FontName Courier } } </style>',
      'colors.noteTagCascade.foo.fontStyle': '<style> note { .foo { FontStyle bold } } </style>',
      'colors.noteTagCascade.foo.lineThickness': '<style> note { .foo { LineThickness 17 } } </style>',
      'colors.noteTagCascade.foo.lineStyle': '<style> note { .foo { LineStyle 3-4 } } </style>',
      'colors.noteTagCascade.foo.minimumWidth': '<style> note { .foo { MinimumWidth 17 } } </style>',
      'colors.noteTagCascade.foo.maximumWidth': '<style> note { .foo { MaximumWidth 17 } } </style>',
      'colors.noteTagCascade.foo.roundCorner': '<style> note { .foo { RoundCorner 17 } } </style>',
      'colors.noteTagCascade.foo.shadowing': '<style> note { .foo { Shadowing 17 } } </style>',
      'colors.noteTagCascade.foo.horizontalAlignment': '<style> note { .foo { HorizontalAlignment right } } </style>',
      'colors.noteTagCascade.foo.hyperlinkColor': '<style> note { .foo { HyperLinkColor #123456 } } </style>',
      'colors.noteTagCascade.foo.titleFont': '<style> note { .foo { title { FontColor #123456 } } } </style>',
      'colors.noteTagCascade.foo.headerBackground':
        '<style> note { .foo { header { BackGroundColor #123456 } } } </style>',
      'colors.noteTagCascade.foo.headerFont': '<style> note { .foo { header { FontColor #123456 } } } </style>',
      'colors.noteTagCascade.foo.headerFontSize': '<style> note { .foo { header { FontSize 17 } } } </style>',
      'colors.noteTagCascade.foo.headerFontFamily': '<style> note { .foo { header { FontName Courier } } } </style>',
      'colors.noteTagCascade.foo.headerFontStyle': '<style> note { .foo { header { FontStyle bold } } } </style>',
      'colors.noteTagCascade.foo.stereotypeFont': '<style> note { .foo { stereotype { FontColor #123456 } } } </style>',
      'colors.noteTagCascade.foo.stereotypeFontSize': '<style> note { .foo { stereotype { FontSize 17 } } } </style>',
      'colors.noteTagCascade.foo.fontSizeByStereo': '<style> note { .foo { .foo { FontSize 17 } } } </style>',
      'colors.noteTagCascade.foo.hyperlinkColorByStereo':
        '<style> note { .foo { .foo { HyperLinkColor #123456 } } } </style>',
      'colors.noteTagCascade.foo.lineThicknessByStereo': '<style> note { .foo { .foo { LineThickness 17 } } } </style>',
      'colors.noteTagCascade.foo.lineStyleByStereo': '<style> note { .foo { .foo { LineStyle 3-4 } } } </style>',
      'colors.noteTagCascade.foo.roundCornerByStereo': '<style> note { .foo { .foo { RoundCorner 17 } } } </style>',
      'colors.noteTagCascade.foo.diagonalCornerByStereo':
        '<style> note { .foo { .foo { DiagonalCorner 17 } } } </style>',
      'colors.noteTagCascade.foo.shadowingByStereo': '<style> note { .foo { .foo { Shadowing 17 } } } </style>',
      'colors.noteTagCascade.foo.stereoTextFontByStereo':
        '<style> note { .foo { stereotype { .foo { FontColor #123456 } } } } </style>',
      'colors.noteTagCascade.foo.stereotypeFontByStereo':
        '<style> note { .foo { stereotype { .foo { FontColor #123456 } } } } </style>',
      'colors.noteTagCascade.foo.stereotypeFontSizeByStereo':
        '<style> note { .foo { stereotype { .foo { FontSize 17 } } } } </style>',
    });
  });

  it('Theme.colors.graph', () => {
    expect(unprovenOf(PROBES.graph, drawAll)).toEqual({
      'colors.graph.descriptionArrowTagCascade.foo.thickness':
        '<style> componentDiagram { arrow { .foo { LineThickness 17 } } } </style>',
      'colors.graph.classCascadeFontSize': '<style> classDiagram { class { FontSize 17 } } </style>',
      'colors.graph.classCascadeFontBold': '<style> classDiagram { class { FontStyle bold } } </style>',
      'colors.graph.classCascadeFontItalic': '<style> classDiagram { class { FontStyle italic } } </style>',
      'colors.graph.classCascadeLineThickness': '<style> classDiagram { class { LineThickness 17 } } </style>',
      'colors.graph.classCascadeMaximumWidth': '<style> classDiagram { class { MaximumWidth 17 } } </style>',
      'colors.graph.classCascadeHyperlinkUnderlineThickness':
        '<style> classDiagram { class { HyperlinkUnderlineThickness 17 } } </style>',
      'colors.graph.classCascadeHeaderFontSize': '<style> classDiagram { class { header { FontSize 17 } } } </style>',
      'colors.graph.classCascadeHeaderFontBold':
        '<style> classDiagram { class { header { FontStyle bold } } } </style>',
      'colors.graph.classCascadeHeaderFontItalic':
        '<style> classDiagram { class { header { FontStyle italic } } } </style>',
      'colors.graph.classCascadeHeaderMaximumWidth':
        '<style> classDiagram { class { header { MaximumWidth 17 } } } </style>',
      'colors.graph.classCascadeHeaderHyperlinkUnderlineThickness':
        '<style> classDiagram { class { header { HyperlinkUnderlineThickness 17 } } } </style>',
      'colors.graph.classTagCascade.foo.roundCorner':
        '<style> classDiagram { class { .foo { RoundCorner 17 } } } </style>',
      'colors.graph.classTagCascade.foo.fontBold':
        '<style> classDiagram { class { .foo { FontStyle bold } } } </style>',
      'colors.graph.classTagCascade.foo.fontItalic':
        '<style> classDiagram { class { .foo { FontStyle italic } } } </style>',
      'colors.graph.arrowTagCascade.foo.thickness':
        '<style> classDiagram { arrow { .foo { LineThickness 17 } } } </style>',
      'colors.graph.stateArrowLineThickness': '<style> stateDiagram { arrow { LineThickness 17 } } </style>',
      'colors.graph.stateArrowTagCascade.foo.thickness':
        '<style> stateDiagram { arrow { .foo { LineThickness 17 } } } </style>',
      'colors.graph.stateCircleStartLineThickness':
        '<style> stateDiagram { circle { start { LineThickness 17 } } } </style>',
      'colors.graph.stateCircleEndLineThickness':
        '<style> stateDiagram { circle { end { LineThickness 17 } } } </style>',
      'colors.graph.stateNameHorizontalAlignment':
        '<style> stateDiagram { state { name { HorizontalAlignment right } } } </style>',
      'colors.graph.json.headerBackground':
        '<style> jsonDiagram, yamlDiagram { node { header { BackGroundColor #123456 } } } </style>',
      'colors.graph.json.headerFontBold':
        '<style> jsonDiagram, yamlDiagram { node { header { FontStyle bold } } } </style>',
      'colors.graph.json.roundCorner': '<style> jsonDiagram, yamlDiagram { node { RoundCorner 17 } } </style>',
      'colors.graph.json.maximumWidth': '<style> jsonDiagram, yamlDiagram { node { MaximumWidth 17 } } </style>',
      'colors.graph.json.textAlign': '<style> jsonDiagram, yamlDiagram { node { HorizontalAlignment right } } </style>',
      'colors.graph.json.nodeLineThickness': '<style> jsonDiagram, yamlDiagram { node { LineThickness 17 } } </style>',
      'colors.graph.json.nodeFontSize': '<style> jsonDiagram, yamlDiagram { node { FontSize 17 } } </style>',
      'colors.graph.json.nodeFontFamily': '<style> jsonDiagram, yamlDiagram { node { FontName Courier } } </style>',
      'colors.graph.json.nodeFontBold': '<style> jsonDiagram, yamlDiagram { node { FontStyle bold } } </style>',
      'colors.graph.json.nodeFontItalic': '<style> jsonDiagram, yamlDiagram { node { FontStyle italic } } </style>',
      'colors.graph.json.nodeLineDasharray': '<style> jsonDiagram, yamlDiagram { node { LineStyle 3-4 } } </style>',
      'colors.graph.json.arrowThickness': '<style> jsonDiagram, yamlDiagram { arrow { LineThickness 17 } } </style>',
      'colors.graph.json.arrowDasharray': '<style> jsonDiagram, yamlDiagram { arrow { LineStyle 3-4 } } </style>',
      'colors.graph.json.separatorThickness':
        '<style> jsonDiagram, yamlDiagram { node { separator { LineThickness 17 } } } </style>',
      'colors.graph.json.separatorDasharray':
        '<style> jsonDiagram, yamlDiagram { node { separator { LineStyle 3-4 } } } </style>',
      'colors.graph.json.highlightFontBold':
        '<style> jsonDiagram, yamlDiagram { node { highlight { FontStyle bold } } } </style>',
      'colors.graph.json.highlightFontItalic':
        '<style> jsonDiagram, yamlDiagram { node { highlight { FontStyle italic } } } </style>',
      'colors.graph.json.highlightClasses.foo.fontBold':
        '<style> jsonDiagram, yamlDiagram { node { highlight { .foo { FontStyle bold } } } } </style>',
      'colors.graph.json.highlightClasses.foo.fontItalic':
        '<style> jsonDiagram, yamlDiagram { node { highlight { .foo { FontStyle italic } } } } </style>',
    });
  });

  it('Theme.colors.elements', () => {
    expect(unprovenOf(PROBES.elements, drawAll)).toEqual({
      'colors.elements.rectangle.fontFamily': '<style> rectangle { FontName Courier } </style>',
      'colors.elements.rectangle.headerFontFamily': '<style> rectangle { header { FontName Courier } } </style>',
      'colors.elements.rectangle.headerFontStyle': '<style> rectangle { header { FontStyle bold } } </style>',
      'colors.elements.rectangle.fontSizeByStereo': '<style> rectangle { .foo { FontSize 17 } } </style>',
      'colors.elements.rectangle.lineStyleByStereo': '<style> rectangle { .foo { LineStyle 3-4 } } </style>',
      'colors.elements.rectangle.diagonalCornerByStereo': '<style> rectangle { .foo { DiagonalCorner 17 } } </style>',
      'colors.elements.rectangle.shadowingByStereo': '<style> rectangle { .foo { Shadowing 17 } } </style>',
    });
  });
});
