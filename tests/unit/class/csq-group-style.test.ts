/**
 * csq T11: a class diagram's package, namespace, symbol container and empty package read their own merged styles
 * (`Cluster.java:352-405`, `ClusterHeader.java:117-220`, `EntityImageEmptyPackage.java:86-143`). Each expected value is
 * the jar's, from the `tests/fixtures/class-style/` oracles named in the titles.
 */
import { describe, expect, it } from 'vitest';
import { skinParamFont } from '../../../src/core/skin/SkinParamFont.js';
import { FontStyle } from '../../../src/core/klimt/shape/UText.js';
import { Stereotype } from '../../../src/core/stereo/Stereotype.js';
import { defaultTheme, type ThemeOverride } from '../../../src/core/theme.js';
import { clusterLooks, namespaceLooks, scaleGroupLooks } from '../../../src/diagrams/class/class-group-looks.js';
import { annotateGroupStyles } from '../../../src/diagrams/class/class-group-style.js';
import { parseClassLines } from '../../helpers/class-parse.js';
import {
  jarSvg as jar,
  partialTheme,
  render as renderSource,
  renderFixture as render,
  uml,
} from '../../helpers/class-style.js';
import { rawAttr, rawAttrs } from '../../helpers/svg-tags.js';

function cluster(svg: string, name: string): string {
  const found = new RegExp(`<g class="cluster" data-qualified-name="${name}".*?</g>`).exec(svg)?.[0];
  if (found === undefined) throw new Error(`no cluster ${name}`);
  return found;
}
const size = (svg: string): string | undefined => / viewBox="([^"]*)"/.exec(svg)?.[1];
const filters = (svg: string): number => [...svg.matchAll(/<filter /g)].length;

describe('groups read their own styles', () => {
  it('p_package_tag: a tag paints the folder, its title and its stereotype, with the shadow filter', () => {
    const p = cluster(render('p_package_tag'), 'p');
    expect(p).toMatch(/<path [^>]*fill="#FFC0CB" stroke="#00F" stroke-width="3" filter="url\(#\w+\)"/);
    expect([...p.matchAll(/<text [^>]*fill="([^"]*)"/g)].map((m) => m[1])).toEqual(['#008000', '#008000']);
  });

  it('p_pkg_shadow_mixed: a folder, a node, a leaf and a class share the one filter the document defines', () => {
    const svg = render('p_pkg_shadow_mixed');
    expect(filters(jar('p_pkg_shadow_mixed'))).toBe(1);
    expect(filters(svg)).toBe(1);
    const id = /<filter [^>]*id="([^"]*)"/.exec(svg)?.[1];
    expect(new Set([...svg.matchAll(/filter="url\(#([^)]*)\)"/g)].map((m) => m[1]))).toEqual(new Set([id]));
  });

  it('p_pkg_shadow_titled: the arc and the shadow grow the canvas under a title too (SvgGraphics.java:899)', () => {
    expect(size(render('p_pkg_shadow_titled'))).toBe(size(jar('p_pkg_shadow_titled')));
  });

  it('p_pkg_rect_diagonal: a cut-corner rectangle is a path, and its corner is not the round one', () => {
    const p = cluster(render('p_pkg_rect_diagonal'), 'p');
    expect(p).toContain('<path ');
    expect(p).not.toContain('<rect ');
    expect(cluster(render('p_pkg_rect_diagonal'), 'r')).toMatch(/<rect [^>]*rx="4" ry="4"/);
  });

  it('p_pkg_stereo_font: an empty package takes its stereotype font from skinparam lines', () => {
    expect(render('p_pkg_stereo_font')).toMatch(
      /<text x="21" y="93\.556" font-size="20" font-style="italic" fill="#F00"/,
    );
  });

  it('a caller theme keeps its reach over a border the document does not set', () => {
    const svg = render('p_pkg_empty_tag', { theme: { colors: { ...defaultTheme.colors, border: '#123456' } } });
    const own = renderSource(uml('package q {', '}', 'class A'), {
      theme: { colors: { ...defaultTheme.colors, border: '#123456' } },
    });
    expect(svg).toContain('stroke="#00F" stroke-width="3"');
    expect(own).toContain('stroke="#123456" stroke-width="0.5"');
  });
});

describe('the resolved looks of a group', () => {
  it('the symbol an opener names is the entity`s, so a node reads `group.node` and a package `package`', () => {
    const ast = parseClassLines(
      'package p {',
      'class A',
      '}',
      'node n {',
      'class B',
      '}',
      'package c <<Cloud>> {',
      'class C',
      '}',
    );
    annotateGroupStyles(ast);
    const looks = ast.namespaces.map((ns) => namespaceLooks(ns, defaultTheme));
    expect(looks.map((l) => l.stroke.getThickness())).toEqual([1.5, 1, 1]);
    expect(ast.namespaces.map((ns) => ns.entity?.getUSymbol()?.getSNames())).toEqual([undefined, ['node'], ['cloud']]);
  });

  it('strictuml squares a cluster (Cluster.java:371-372)', () => {
    expect(clusterLooks({ tags: [] }, { ...defaultTheme, strictUml: true }, undefined).roundCorner).toBe(0);
    expect(clusterLooks({ tags: [] }, defaultTheme, undefined).roundCorner).toBe(5);
  });

  it('scaling multiplies each length once and no colour', () => {
    const looks = clusterLooks({ tags: [], color: '#AABBCC' }, defaultTheme, undefined);
    const scaled = scaleGroupLooks(looks, 2);
    expect(scaled.stroke.getThickness()).toBe(3);
    expect(scaled.roundCorner).toBe(10);
    expect(scaled.title.font.size).toBe(28);
    expect(scaled.back).toBe('#AABBCC');
    expect(scaleGroupLooks(looks, 1)).toBe(looks);
  });
});

describe('skinParamFont: a legacy FontParam (SkinParam.java:453-565)', () => {
  const skin = (values: Record<string, string>) => ({ getValue: (key: string): string | null => values[key] ?? null });
  const PARAM = 'packagestereotype';

  it('answers nothing no line names', () => {
    expect(skinParamFont(skin({}), PARAM, undefined)).toEqual({});
  });

  it('takes the stereotype`s key, then the parameter`s, then the default one, each property alone', () => {
    const values = {
      'packagestereotypefontsize<<t>>': '20',
      packagestereotypefontsize: '12',
      packagestereotypefontname: '"Courier"',
      defaultfontname: 'Arial',
      defaultfontcolor: 'red',
      defaultfontstyle: 'Bold Italic',
    };
    const tagged = skinParamFont(skin(values), PARAM, Stereotype.build('<<t>>'));
    expect(tagged).toEqual({
      size: 20,
      family: 'Courier',
      color: 'red',
      styles: new Set([FontStyle.BOLD, FontStyle.ITALIC]),
    });
    expect(skinParamFont(skin(values), PARAM, undefined).size).toBe(12);
  });

  it('a style that names neither bold nor italic is plain, not absent', () => {
    const values = { packagestereotypefontstyle: 'plain', defaultfontstyle: 'bold' };
    expect(skinParamFont(skin(values), PARAM, undefined)).toEqual({ styles: new Set() });
  });

  it('a size past int range fails as Integer.parseInt does', () => {
    const values = { packagestereotypefontsize: '99999999999' };
    expect(() => skinParamFont(skin(values), PARAM, undefined)).toThrow(
      'NumberFormatException: For input string: "99999999999"',
    );
  });

  it('skips a size that is not digits, as isDigits does', () => {
    const values = { packagestereotypefontsize: 'big', defaultfontsize: '18' };
    expect(skinParamFont(skin(values), PARAM, undefined)).toEqual({ size: 18 });
  });
});

describe('the stereotype of an empty package (`EntityImageEmptyPackage.java:131`)', () => {
  const stereoOf = (svg: string): string => /<text [^>]*>«t»/.exec(svg)![0];
  const doc = (skinparam: string): string => uml(skinparam, 'package q <<t>> {', '}', 'class A');

  it('is drawn in the face the skinparam names, not in its default italic', () => {
    const stereo = stereoOf(renderSource(doc('skinparam packageStereotypeFontStyle bold')));
    expect(rawAttrs(stereo, 'font-weight', 'font-style')).toEqual(['700', undefined]);
  });

  it('is white for a colour that does not exist (`HColorSet.java:58-63`)', () => {
    expect(rawAttr(stereoOf(renderSource(doc('skinparam packageStereotypeFontColor nosuchcolor'))), 'fill')).toBe(
      '#FFF',
    );
  });

  it('a caller that replaced `colors.elements` keeps its own colour over the skinparam one (#312)', () => {
    const source = doc('skinparam packageStereotypeFontColor red');
    const fill = (theme: ThemeOverride): string | undefined =>
      rawAttr(stereoOf(renderSource(source, partialTheme(theme))), 'fill');
    const own = { package: { stereotypeFont: '#123456' } };
    expect(fill({ colors: { text: '#123456' } })).toBe('#F00');
    expect(fill({ colors: { elements: own } })).toBe('#123456');
  });
});

describe('a caller`s minimumWidth (csq D4)', () => {
  const width = (source: string, minimumWidth?: number): number => {
    const bucket = minimumWidth === undefined ? {} : { minimumWidth };
    const elements = { package: bucket, node: bucket };
    return Number(/ viewBox="0 0 (\S+)/.exec(renderSource(source, partialTheme({ colors: { elements } })))![1]);
  };

  it.each(['package', 'node'])('does not widen a %s, which never read it', (keyword) => {
    const source = uml(`${keyword} p {`, 'class A', '}');
    expect(width(source, 200)).toBe(width(source));
  });

  it('widens the title of a port frontier, the one place that did', () => {
    const source = uml('allow_mixing', 'node n {', 'port p1', 'class A', '}');
    expect(width(source, 200)).toBeGreaterThan(width(source) + 50);
  });
});
