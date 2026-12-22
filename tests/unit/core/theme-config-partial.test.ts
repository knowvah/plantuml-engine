/**
 * A caller's `Partial<Theme>` as config lines: order, printed values, selectors and what is refused (#312, ctc D2, D4,
 * D6).
 */
import { describe, expect, it, vi } from 'vitest';
import { partialThemeLines, unmappedFieldsOf } from '../../../src/core/theme-config-partial.js';
import { KEYWORD_TO_SYMBOL } from '../../../src/core/descriptive-keywords.js';
import { ELEMENT_BUCKET_SNAMES } from '../../../src/core/skinparam-element-buckets.js';
import { ELEMENT_SIGNATURES } from '../../../src/core/style-element-scope.js';
import type { ThemeOverride } from '../../../src/core/theme.js';
import { renderSync } from '../../../src/index.js';
import { linesOf, themesOf } from '../../helpers/theme-config-probe.js';

const text = (option: ThemeOverride): string => linesOf(option).join(' ');
const colors = (value: object): ThemeOverride => ({ colors: value });

describe('partialThemeLines: order, a later declaration wins', () => {
  it('an empty theme is no line', () => {
    expect(linesOf({})).toEqual([]);
  });

  it('root before arrow, whatever the order of the fields', () => {
    expect(text(colors({ arrow: 'red', border: 'blue' }))).toBe(
      '<style> root { LineColor blue } </style> <style> arrow { LineColor red } </style>',
    );
  });

  it('root and every element, skinparams, one element, stereotypes', () => {
    const option = colors({
      elements: { rectangle: { background: '#C10000' } },
      graph: {
        classBackgroundColorByStereo: { foo: '#C20000' },
        classBackground: '#C30000',
        rootElementBackground: '#C40000',
      },
      text: '#C50000',
    });
    expect(text({ ...option, fontFamily: 'Courier' })).toBe(
      '<style> root { FontColor #C50000 } element { BackGroundColor #C40000 } </style> skinparam defaultFontName Courier ' +
        'skinparam classBackgroundColor #C30000 <style> rectangle { BackGroundColor #C10000 } </style> ' +
        'skinparam classBackgroundColor<<foo>> #C20000',
    );
  });

  it('a symbol before its group, whose signature holds both', () => {
    const elements = { 'group.rectangle': { background: '#C10000' }, rectangle: { background: '#C20000' } };
    expect(text(colors({ elements }))).toBe(
      '<style> rectangle { BackGroundColor #C20000 } group { rectangle { BackGroundColor #C10000 } } </style>',
    );
  });
});

describe('partialThemeLines: values', () => {
  it('a gradient reads back as the same two colours and policy', () => {
    const lines = linesOf(colors({ backgroundGradient: { color1: '#112233', color2: '#445566', policy: '|' } }));
    expect(lines).toEqual(['skinparam backgroundColor #112233|#445566']);
    expect(themesOf(lines)[0]!.colors.backgroundGradient).toMatchObject({
      color1: '#112233',
      color2: '#445566',
      policy: '|',
    });
  });

  it.each<[string, ThemeOverride, string]>([
    [
      'two flags of one font',
      colors({ graph: { classFontBold: true, classFontItalic: false } }),
      'classFontStyle bold',
    ],
    ['a flag alone', colors({ graph: { classFontItalic: true } }), 'classFontStyle italic'],
    ['no flag on', colors({ graph: { classFontBold: false } }), 'classFontStyle plain'],
    ['guillemets', colors({ graph: { guillemetStart: '<', guillemetEnd: '>' } }), 'guillemet < >'],
    ['one guillemet', colors({ graph: { guillemetStart: '[' } }), 'guillemet [ \u00bb'],
    ['no guillemets', colors({ graph: { guillemetStart: '', guillemetEnd: '' } }), 'guillemet none'],
    ['double angles', colors({ graph: { guillemetStart: '<<', guillemetEnd: '>>' } }), 'guillemet false'],
    ['a swimlane width', { swimlaneWidth: 120 }, 'swimlaneWidth 120'],
    ['the same swimlane width', { swimlaneWidth: -1 }, 'swimlaneWidth same'],
  ])('%s', (_name, option, line) => {
    expect(linesOf(option)).toEqual([`skinparam ${line}`]);
  });

  it('a flag whose default has no spelling writes nothing when it is off', () => {
    expect(linesOf({ strictUml: false, genericDisplayOld: false })).toEqual([]);
  });

  it('handwritten is the option, because the skinparam draws a deprecation banner', () => {
    expect(linesOf({ handwritten: true })).toEqual(['!option handwritten true']);
  });
});

describe('partialThemeLines: elements', () => {
  it.each([
    ['*', 'element'],
    ['circle.start', 'circle { start'],
    ['circle', 'interface'],
    ['circle.lollipop', 'classDiagram { circle'],
    ['note.link', 'sequenceDiagram { note'],
    ['actor-business', 'business'],
    ['usecase-business', 'usecase { business'],
    ['composite.partition', 'partition { composite'],
    ['cluster-title.rectangle', 'rectangle { composite { title'],
  ])('%s', (bucket, selector) => {
    const close = '} '.repeat(selector.split('{').length);
    expect(text(colors({ elements: { [bucket]: { border: 'red' } } }))).toBe(
      `<style> ${selector} { LineColor red ${close}</style>`,
    );
  });

  it.each([
    ['last', { class: { background: '#111213' }, '*': { background: '#212223' } }],
    ['first', { '*': { background: '#212223' }, class: { background: '#111213' } }],
  ])("the bucket of every element is under one element's when it is %s", (_name, elements) => {
    expect(text(colors({ elements }))).toBe(
      '<style> element { BackGroundColor #212223 } </style> <style> class { BackGroundColor #111213 } </style>',
    );
  });

  it('the bucket of every element is under the fields of one, and over those of every element', () => {
    const elements = { '*': { background: '#212223', fontSize: 12 } };
    const option = { fontSize: 16, ...colors({ elements, graph: { classCascadeBackground: '#111213' } }) };
    expect(text(option)).toBe(
      'skinparam defaultFontSize 16 <style> element { BackGroundColor #212223 FontSize 12 } </style> ' +
        '<style> classDiagram { class { BackGroundColor #111213 } } </style>',
    );
  });

  it.each(['nosuch', 'group.nosuch', 'rectangle.nosuch'])('reports %s, which is no element', (bucket) => {
    expect(refused(colors({ elements: { [bucket]: { border: 'red' } } }))).toEqual({
      lines: [],
      warnings: [`theme: 'colors.elements.${bucket}' is ignored, there is no such element`],
    });
  });

  it('knows every bucket the port reads', () => {
    const signed = Object.values(ELEMENT_SIGNATURES).flatMap((rows) => rows.map((row) => row.bucket));
    const buckets = new Set([...signed, ...ELEMENT_BUCKET_SNAMES, ...KEYWORD_TO_SYMBOL.values()]);
    const elements = Object.fromEntries([...buckets].map((bucket) => [bucket, { border: 'red' }]));
    expect(buckets.size).toBeGreaterThan(100);
    expect(refused(colors({ elements })).warnings).toEqual([]);
  });

  it('takes a name of any depth without an exception', () => {
    const { lines, warnings } = refused(
      colors({ elements: { [`${'group.'.repeat(20_000)}node`]: { border: 'red' } } }),
    );
    expect(warnings).toEqual([]);
    expect(lines.filter((line) => line === 'group {')).toHaveLength(20_000);
  });

  it('two stereotypes each reach only their own box', () => {
    const lines = linesOf(
      colors({ elements: { rectangle: { backgroundColorByStereo: { foo: '#111213', bar: '#212223' } } } }),
    );
    const svg = renderSync(['@startuml', ...lines, 'rectangle A <<foo>>', 'rectangle B <<bar>>', '@enduml'].join('\n'));
    expect([...svg.matchAll(/<rect[^>]*fill="([^"]*)"/gu)].map((match) => match[1])).toEqual(['#111213', '#212223']);
  });
});

const refusal = (field: string) =>
  `theme: '${field}' is ignored, its value cannot be written as a skinparam or style value`;
const badName = (field: string, entry = 1) =>
  `theme: entry ${String(entry)} of '${field}' is ignored, its name cannot be written in a config line`;
const notObject = (field: string) => `theme: '${field}' is ignored, it is not a plain object`;
const noColor = (field: string) => `theme: '${field}' holds no PlantUML colour, it is drawn as an unknown one`;
const noKind = (field: string, kind: string) => `theme: '${field}' is ignored, its value is no ${kind}`;
/** What an untyped caller passes. */
const untyped = (value: unknown): ThemeOverride => value as ThemeOverride;
const JAWS_BREAK = '\uE103';

function refused(option: ThemeOverride): { lines: readonly string[]; warnings: readonly unknown[] } {
  const warn = vi.fn();
  return { lines: partialThemeLines(option, warn), warnings: warn.mock.calls.map(([message]) => message as unknown) };
}

describe('partialThemeLines: what cannot be written (D6)', () => {
  const graph = (value: object): ThemeOverride => colors({ graph: value });

  it.each<[string, ThemeOverride, string]>([
    ['a line break', { fontFamily: 'x\n!include y' }, refusal('fontFamily')],
    ['a line break of Jaws', { fontFamily: `x${JAWS_BREAK}title y` }, refusal('fontFamily')],
    ['a brace in a style value', colors({ border: 'red }' }), refusal('colors.border')],
    ['a comment instead of a style value', colors({ border: '//red' }), refusal('colors.border')],
    ['a comma, which starts a selector list', colors({ border: ',red' }), refusal('colors.border')],
    ['a star, which ends a selector', colors({ border: '*red' }), refusal('colors.border')],
    ['a number that is none', { nodeSep: Number.NaN }, refusal('nodeSep')],
    [
      'a stereotype that ends its selector',
      graph({ classTagCascade: { 'a,b': { border: 'red' } } }),
      badName('colors.graph.classTagCascade'),
    ],
    [
      'a stereotype with a brace',
      graph({ classTagCascade: { 'a}': { border: 'red' } } }),
      badName('colors.graph.classTagCascade'),
    ],
    [
      'a stereotype with a line break in a skinparam key',
      graph({ classBackgroundColorByStereo: { 'a\nb': 'red' } }),
      badName('colors.graph.classBackgroundColorByStereo'),
    ],
    [
      'a stereotype with a line break of Jaws',
      graph({ classBackgroundColorByStereo: { [`a${JAWS_BREAK}b`]: 'red' } }),
      badName('colors.graph.classBackgroundColorByStereo'),
    ],
    [
      'an element name',
      colors({ elements: { 'x{': { border: 'red' } } }),
      `theme: entry 1 of 'colors.elements' is ignored, its name is not a well-formed element name`,
    ],
    [
      'a style selector, once for its two properties',
      { styleOverrides: { 'a}b': { LineColor: 'red', FontColor: 'red' } } },
      `theme: entry 1 of 'styleOverrides' is ignored, its name is not a style selector`,
    ],
    [
      'an empty style selector',
      { styleOverrides: { '': { LineColor: 'red' } } },
      `theme: entry 1 of 'styleOverrides' is ignored, its name is not a style selector`,
    ],
    [
      'a style property',
      { styleOverrides: { arrow: { 'Line Color': 'red' } } },
      `theme: entry 1 of 'styleOverrides.arrow' is ignored, its name is not a style property`,
    ],
    [
      'the value of a style override',
      { styleOverrides: { arrow: { LineColor: 'red }' } } },
      refusal('styleOverrides.arrow.LineColor'),
    ],
    [
      'one side of the guillemets',
      graph({ guillemetStart: '[', guillemetEnd: '{' }),
      refusal('colors.graph.guillemetStart/guillemetEnd'),
    ],
    [
      'one empty guillemet, which reads as the default pair',
      graph({ guillemetStart: '', guillemetEnd: ']' }),
      refusal('colors.graph.guillemetStart/guillemetEnd'),
    ],
    [
      'a guillemet with a space, which reads as two',
      graph({ guillemetStart: '[ [', guillemetEnd: ']' }),
      refusal('colors.graph.guillemetStart/guillemetEnd'),
    ],
  ])('%s', (_name, option, message) => {
    expect(refused(option)).toEqual({ lines: [], warnings: [message] });
  });

  it.each(['@pause', '\\pause', '@enduml', '@startuml', "'x", '//x', 'a b'])(
    'a visibility kind that starts a line with %s',
    (kind) => {
      expect(refused(graph({ visibilityIconLineCascade: { [kind]: 'red', public: 'blue' } }))).toEqual({
        lines: ['<style>', 'visibilityIcon {', 'public {', 'LineColor blue', '}', '}', '</style>'],
        warnings: [badName('colors.graph.visibilityIconLineCascade')],
      });
    },
  );

  it('keeps a skinparam value that starts as a style value may not', () => {
    expect(linesOf({ topurl: '//host/' })).toEqual(['skinparam topurl //host/']);
  });

  it('tells two refused names of one map apart', () => {
    const { warnings } = refused(graph({ classBackgroundColorByStereo: { 'a{': 'red', b: 'blue', 'c}': 'red' } }));
    const field = 'colors.graph.classBackgroundColorByStereo';
    expect(warnings).toEqual([badName(field), badName(field, 3)]);
  });

  it('names the entry of a map or a tag group, and keeps the others', () => {
    const option = graph({
      classFontColorByStereo: { a: 'red', b: 'x{' },
      classTagCascade: { c: { border: 'x{', fontColor: 'red' } },
    });
    expect(refused(option)).toEqual({
      lines: [
        '<style>',
        'classDiagram {',
        'class {',
        '.c {',
        'FontColor red',
        '}',
        '}',
        '}',
        '</style>',
        'skinparam classFontColor<<a>> red',
      ],
      warnings: [refusal('colors.graph.classFontColorByStereo.b'), refusal('colors.graph.classTagCascade.c.border')],
    });
  });

  it.each(['rgb(1,2,3)', 'var(--x)', 'currentColor'])('reports the colour %s and writes it as it is', (color) => {
    expect(refused(colors({ border: color }))).toEqual({
      lines: ['<style>', 'root {', `LineColor ${color}`, '}', '</style>'],
      warnings: [noColor('colors.border')],
    });
  });

  it('reports a colour of a skinparam that is none', () => {
    expect(refused(colors({ background: 'rgb(1,2,3)' }))).toEqual({
      lines: ['skinparam backgroundColor rgb(1,2,3)'],
      warnings: [noColor('colors.background')],
    });
  });

  it.each(['red', '#1B1B1B', '#red|blue', 'transparent', 'none', 'automatic', '?black:white'])(
    'reads the colour %s',
    (color) => {
      expect(refused(colors({ background: color })).warnings).toEqual([]);
    },
  );
});

describe('partialThemeLines: an untyped caller', () => {
  it.each<[string, unknown]>([
    ['theme', null],
    ['colors', { colors: null }],
    ['colors.graph', { colors: { graph: null } }],
    ['colors.elements', { colors: { elements: null } }],
    ['an element', { colors: { elements: { class: null } } }],
    ['a stereotype', { colors: { graph: { classTagCascade: { foo: null, bar: undefined } } } }],
    ['the entry of a map', { colors: { graph: { classFontColorByStereo: { foo: null } } } }],
    ['styleOverrides', { styleOverrides: null }],
    ['a style selector', { styleOverrides: { root: null } }],
    ['a style property', { styleOverrides: { root: { FontSize: null } } }],
  ])('null for %s is the same as none', (_name, option) => {
    expect(refused(untyped(option))).toEqual({ lines: [], warnings: [] });
  });

  it.each<[string, unknown, string]>([
    ['colors', { colors: 'red' }, notObject('colors')],
    ['colors.graph', { colors: { graph: 3 } }, notObject('colors.graph')],
    ['colors.elements', { colors: { elements: ['a'] } }, notObject('colors.elements')],
    ['an element', { colors: { elements: { node: 'red' } } }, notObject('colors.elements.node')],
    [
      'a map',
      { colors: { graph: { classFontColorByStereo: 'red' } } },
      notObject('colors.graph.classFontColorByStereo'),
    ],
    ['a tag group', { colors: { graph: { classTagCascade: 'red' } } }, notObject('colors.graph.classTagCascade')],
    ['a tag', { colors: { graph: { classTagCascade: { a: 1 } } } }, notObject('colors.graph.classTagCascade.a')],
    ['styleOverrides', { styleOverrides: 'red' }, notObject('styleOverrides')],
    ['a style selector', { styleOverrides: { root: 'red' } }, notObject('styleOverrides.root')],
    ['a map of another kind', { colors: { elements: new Map() } }, notObject('colors.elements')],
    ['a text for a number', { fontSize: 'abc' }, refusal('fontSize')],
    ['a flag for a number', { nodeSep: true }, refusal('nodeSep')],
    ['a word for a number', { shadowing: 'maybe' }, refusal('shadowing')],
    ['a text for a flag', { sameClassWidth: 'maybe' }, refusal('sameClassWidth')],
    ['a text for the flag of an option', { handwritten: 'yes' }, refusal('handwritten')],
    ['a number for a text', { fontFamily: 12 }, refusal('fontFamily')],
    ['a number for a colour', { colors: { border: 5 } }, refusal('colors.border')],
    [
      'a text for the number of an element',
      colors({ elements: { class: { fontSize: 'big' } } }),
      refusal('colors.elements.class.fontSize'),
    ],
    [
      'a text for the number of a stereotype',
      colors({ graph: { classFontSizeByStereo: { a: 'big' } } }),
      refusal('colors.graph.classFontSizeByStereo.a'),
    ],
    ['a gradient of objects', colors({ background: { color1: {}, policy: '/' } }), refusal('colors.background')],
    [
      'a gradient whose colour has no text',
      colors({ background: { color1: Object.create(null) as unknown, color2: 'red', policy: '-' } }),
      refusal('colors.background'),
    ],
    [
      'a gradient whose colour is a symbol',
      colors({ background: { color1: Symbol('x'), color2: 'red', policy: '-' } }),
      refusal('colors.background'),
    ],
    [
      'a gradient of no such policy',
      colors({ background: { color1: 'red', color2: 'blue', policy: '+' } }),
      refusal('colors.background'),
    ],
    ['a text for a gap', { sequence: { participantGap: 'abc' } }, noKind('sequence.participantGap', 'number')],
    ['a gap that is no number', { sequence: { participantGap: NaN } }, noKind('sequence.participantGap', 'number')],
    ['a number for an unmapped colour', { colors: { error: 5 } }, noKind('colors.error', 'string')],
    ['the sprites', { sprites: { a: 1 } }, "theme: 'sprites' is ignored, a theme cannot set it"],
    ['a dash', colors({ elements: { node: { lineStyle: 'dashed' } } }), refusal('colors.elements.node.lineStyle')],
    [
      'half a dash',
      colors({ elements: { node: { lineStyle: { dashVisible: 3 } } } }),
      refusal('colors.elements.node.lineStyle'),
    ],
    ['a face', colors({ elements: { node: { fontStyle: 'bold' } } }), refusal('colors.elements.node.fontStyle')],
    ['a flag', colors({ graph: { classFontBold: 'yes' } }), refusal('colors.graph.classFontBold/classFontItalic')],
    ['a json flag', colors({ graph: { json: { headerFontBold: 1 } } }), refusal('colors.graph.json.headerFontBold')],
    [
      'a dash array',
      colors({ graph: { json: { nodeLineDasharray: {} } } }),
      refusal('colors.graph.json.nodeLineDasharray'),
    ],
    ['one margin of four', { diagramMargin: { top: 5 } }, refusal('diagramMargin')],
    [
      'a margin that is no number',
      { diagramMargin: { top: Number.NaN, right: 1, bottom: 1, left: 1 } },
      refusal('diagramMargin'),
    ],
    ['a swimlane width that is no number', { swimlaneWidth: Number.NaN }, refusal('swimlaneWidth')],
    ['a flag of a skinparam', { strictUml: 'yes' }, refusal('strictUml')],
    ['a guillemet', colors({ graph: { guillemetStart: {} } }), refusal('colors.graph.guillemetStart/guillemetEnd')],
    ['a field of no such name', { fontsize: 3 }, "theme: 'fontsize' is ignored, there is no such field"],
    ['a colour of no such name', { colors: { txt: 'red' } }, "theme: 'colors.txt' is ignored, there is no such field"],
    [
      'a sequence field of no such name',
      { sequence: { gap: 1 } },
      "theme: 'sequence.gap' is ignored, there is no such field",
    ],
    [
      'an element field of no such name',
      { colors: { elements: { node: { backgroundColour: 'red' } } } },
      "theme: 'colors.elements.node.backgroundColour' is ignored, there is no such field",
    ],
    [
      'a field name that is no name',
      { colors: { 'a\nb': 1 } },
      "theme: entry 1 of 'colors' is ignored, there is no such field",
    ],
  ])('%s is left out and reported', (_name, option, message) => {
    expect(refused(untyped(option))).toEqual({ lines: [], warnings: [message] });
  });

  it('prints a number of styleOverrides', () => {
    expect(text(untyped({ styleOverrides: { root: { FontSize: 20 } } }))).toBe('<style> root { FontSize 20 } </style>');
  });

  it.each([
    [{ classFontBold: null, classFontItalic: true }, 'classFontStyle italic'],
    [{ guillemetStart: null, guillemetEnd: ']' }, 'guillemet \u00ab ]'],
  ])('null for the first of two fields keeps the second: %j', (graph, line) => {
    expect(linesOf(untyped({ colors: { graph } }))).toEqual([`skinparam ${line}`]);
  });
});

describe('partialThemeLines: styleOverrides', () => {
  it('keeps its selectors and properties, a stereotype dotted twice', () => {
    const styleOverrides = { document: { BackGroundColor: 'red' }, 'arrow..foo': { LineColor: 'blue' } };
    expect(text({ styleOverrides })).toBe(
      '<style> document { BackGroundColor red } arrow { .foo { LineColor blue } } </style>',
    );
  });

  it.each([
    ['root', 'FontColor', { text: 'blue' }, 'root { FontColor blue }'],
    ['classDiagram.class', 'LineColor', { border: 'blue' }, 'root { LineColor blue }'],
  ])('a field wins over %s, as it is written later', (selector, property, fields, line) => {
    const nested = selector.split('.');
    const override = `${nested.join(' { ')} { ${property} red ${'} '.repeat(nested.length)}`;
    expect(text({ styleOverrides: { [selector]: { [property]: 'red' } }, colors: fields })).toBe(
      `<style> ${override}</style> <style> ${line} </style>`,
    );
  });

  it('reports a colour that is none', () => {
    expect(refused({ styleOverrides: { arrow: { LineColor: 'rgb(1,2,3)' } } })).toEqual({
      lines: ['<style>', 'arrow {', 'LineColor rgb(1,2,3)', '}', '</style>'],
      warnings: [noColor('styleOverrides.arrow.LineColor')],
    });
  });
});

describe('unmappedFieldsOf (D4)', () => {
  it.each([
    null,
    5,
    { sequence: null, colors: null },
    { colors: { graph: null } },
    { sequence: { participantGap: 'abc', activationWidth: null } },
    { sequence: { participantGap: Number.NaN } },
    { colors: { error: 5, graph: { activity: { circleStyle: 'x' }, classBackgroundExplicit: 1 } } },
    { sprites: {} },
  ])('%j has none', (option) => {
    expect(unmappedFieldsOf(untyped(option))).toBeUndefined();
  });

  it('is undefined when every field has a line', () => {
    expect(
      unmappedFieldsOf({ fontSize: 12, ...colors({ text: 'red', graph: { classBorder: 'red' } }) }),
    ).toBeUndefined();
  });

  it('keeps only the fields without a declaration, in place', () => {
    const option = {
      fontSize: 12,
      sequence: { participantGap: 77 },
      colors: {
        text: 'red',
        error: 'blue',
        graph: { classBorder: 'red', edgeLabel: 'green', json: { nullValue: '#C10000', border: '#C20000' } },
      },
    } as unknown as ThemeOverride;
    expect(unmappedFieldsOf(option)).toEqual({
      sequence: { participantGap: 77 },
      colors: { error: 'blue', graph: { edgeLabel: 'green', json: { nullValue: '#C10000' } } },
    });
  });
});
