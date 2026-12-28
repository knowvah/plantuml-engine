/**
 * csq T11: a class diagram's package, namespace, symbol container and empty package read their own merged styles
 * (`Cluster.java:352-405`, `ClusterHeader.java:117-220`, `EntityImageEmptyPackage.java:86-143`). Each expected value is
 * the jar's, from the `tests/fixtures/class-style/` oracles named in the titles.
 */
import { describe, expect, it } from 'vitest';
import { skinParamFont } from '../../../src/core/skin/SkinParamFont.js';
import { FontStyle } from '../../../src/core/klimt/shape/UText.js';
import { Stereotype } from '../../../src/core/stereo/Stereotype.js';
import { defaultTheme } from '../../../src/core/theme.js';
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
    expect(p).toMatch(/<path [^>]*style="stroke:#00F;stroke-width:3;" fill="#FFC0CB" filter="url\(#\w+\)"/);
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
    expect(render('p_pkg_stereo_font')).toContain(
      '<text x="21" y="93.556" fill="#F00" font-size="20" textLength="27.75" font-style="italic">«t»',
    );
  });

  it('a caller theme keeps its reach over a border the document does not set', () => {
    const svg = render('p_pkg_empty_tag', { theme: { colors: { ...defaultTheme.colors, border: '#123456' } } });
    const own = renderSource(uml('package q {', '}', 'class A'), {
      theme: { colors: { ...defaultTheme.colors, border: '#123456' } },
    });
    expect(svg).toContain('style="stroke:#00F;stroke-width:3;" fill="#FFC0CB"');
    expect(own).toContain('style="stroke:#123456;stroke-width:0.5;" fill="#F1F1F1"');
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

  // A caller theme is config lines (#312): its `package.stereotypeFont` is the rule `package { stereotype { FontColor } }`
  // (`theme-config-elements.ts`), and this font is `FontParam.PACKAGE_STEREOTYPE`'s, read from `skinparam` lines alone
  // (`FontConfiguration.java:202-206`). So the rule colours a drawn cluster's stereotype and not an empty package's.
  it('reads no `<style>` rule, a caller theme`s included (#312)', () => {
    const own = { colors: { elements: { package: { stereotypeFont: '#123456' } } } };
    const fill = (skinparam: string): string | undefined =>
      rawAttr(stereoOf(renderSource(doc(skinparam), partialTheme(own))), 'fill');
    expect(fill('skinparam packageStereotypeFontColor red')).toBe('#F00');
    expect(fill("' none")).toBe('#000');
    const filled = renderSource(uml('package q <<t>> {', 'class A', '}'), partialTheme(own));
    expect(rawAttr(stereoOf(filled), 'fill')).toBe('#123456');
  });
});

describe('a caller`s minimumWidth is its style`s MinimumWidth (#312)', () => {
  const width = (source: string, minimumWidth?: number): number => {
    const bucket = minimumWidth === undefined ? {} : { minimumWidth };
    const elements = { package: bucket, node: bucket };
    return Number(/ viewBox="0 0 (\S+)/.exec(renderSource(source, partialTheme({ colors: { elements } })))![1]);
  };

  it.each([
    ['package', 237],
    ['node', 257],
  ])('widens a %s as the written declaration does in the jar', (keyword, jarWidth) => {
    expect(width(uml('allow_mixing', `${keyword} p {`, 'class A', '}'), 200)).toBe(jarWidth);
  });

  it('widens the title of a port frontier', () => {
    const source = uml('allow_mixing', 'node n {', 'port p1', 'class A', '}');
    expect(width(source, 200)).toBeGreaterThan(width(source) + 50);
  });
});
