/**
 * `skinparam <sname>FontSize<<label>>` — the ELEMENT's OWN font size when it
 * carries a stereotype, as distinct from the stereotype TEXT's size that
 * `<sname>StereotypeFontSize<<label>>` already sets.
 *
 * Upstream reaches it through `EntityImageObject#getStyleHeader()`
 * (`svek/image/EntityImageObject.java:130-134`), whose signature
 * `{root, element, objectDiagram, object, header}` is merged
 * `.withTOBECHANGED(getEntity().getStereotype())` — a stereotype-qualified
 * merge of the SAME `SName.object` style that `objectFontSize` writes via
 * `addConFont("object", SName.object)` (`FromSkinparamToStyle.java:200`).
 *
 * Both spellings arrive as ONE key: `SkinLoader#getFullParam`
 * (`command/SkinLoader.java:69-75,95-101`) concatenates the block context, so
 * `skinparam object { <<Foo1>> { FontSize 8 } }` becomes
 * `object<<Foo1>>FontSize`; `SkinParam#cleanForKeySlow`
 * (`skin/SkinParam.java:283-300`) then lowercases it and moves the `<<x>>` to
 * the END — `objectfontsize<<foo1>>`, exactly what the flat key spells.
 *
 * Fixture: `object/tenalu-53-meri239` — `object { FontSize 16, <<Foo1>> {
 * FontSize 8 } }` with a stereotyped `A` and a plain `B`. Oracle dims from
 * `oracle/goldens/object/tenalu-53-meri239/svek-1.dot` (inches × 72 = px).
 */
import { describe, it, expect } from 'vitest';

import { preprocess } from '../../../src/core/preprocessor.js';
import { resolveSkinparam } from '../../../src/core/skinparam.js';
import { defaultTheme } from '../../../src/core/theme.js';

/** `tenalu-53-meri239`'s own skinparam block, verbatim. */
const TENALU_SKINPARAM = `skinparam object {
  BackgroundColor LightCoral
  FontSize 16

  <<Foo1>> {
  \tFontSize 8
     BackgroundColor LightBlue
  }

}`;

describe('preprocessor — nested `<<label>> {` scope inside a selector block', () => {
  it('normalizes tenalu-53-meri239’s block the way cleanForKeySlow does', () => {
    const { skinparam } = preprocess(`@startuml\n${TENALU_SKINPARAM}\n@enduml`);
    // Inner entries carry the scope label at the END of the key...
    expect(skinparam.get('objectfontsize<<foo1>>')).toBe('8');
    expect(skinparam.get('objectbackgroundcolor<<foo1>>')).toBe('LightBlue');
    // ...and the OUTER entries are untouched by it. Before the scope existed
    // both flattened onto one key and the inner value overwrote the outer.
    expect(skinparam.get('objectfontsize')).toBe('16');
    expect(skinparam.get('objectbackgroundcolor')).toBe('LightCoral');
  });

  it('closes only the stereotype scope on the inner `}` — entries after it stay outer', () => {
    const { skinparam } = preprocess('skinparam object {\n  <<foo>> {\n    FontSize 8\n  }\n  FontSize 16\n}');
    expect(skinparam.get('objectfontsize<<foo>>')).toBe('8');
    expect(skinparam.get('objectfontsize')).toBe('16');
  });
});

describe('skinparam front-end — <sname>FontSize<<label>>', () => {
  it('routes the flat key to the element bucket’s fontSizeByStereo', () => {
    const { theme, unknown } = resolveSkinparam(new Map([['objectfontsize<<x>>', '20']]), defaultTheme);
    expect(theme.colors.elements?.['object']).toEqual({ fontSizeByStereo: { x: 20 } });
    expect(unknown).toEqual([]);
  });

  it('keeps the ELEMENT size and the STEREOTYPE-TEXT size on separate fields', () => {
    // The one thing the new regex can break: `objectstereotypefontsize<<x>>`
    // also ends in `fontsize<<...>>`, so the specific matcher must claim it.
    const { theme, unknown } = resolveSkinparam(
      new Map([
        ['objectstereotypefontsize<<x>>', '9'],
        ['objectfontsize<<x>>', '20'],
      ]),
      defaultTheme,
    );
    expect(theme.colors.elements?.['object']).toEqual({
      stereotypeFontSizeByStereo: { x: 9 },
      fontSizeByStereo: { x: 20 },
    });
    expect(unknown).toEqual([]);
  });

  it('takes statefontsize<<X>> like any other element (#313: state has no slot of its own)', () => {
    const { theme, unknown } = resolveSkinparam(new Map([['statefontsize<<foo>>', '30']]), defaultTheme);
    expect(theme.colors.elements?.['state']).toEqual({ fontSizeByStereo: { foo: 30 } });
    expect(unknown).toEqual([]);
  });

  it('accumulates two labels rather than overwriting, and leaves the plain key alone', () => {
    const { theme } = resolveSkinparam(
      new Map([
        ['objectfontsize<<one>>', '8'],
        ['objectfontsize<<two>>', '9'],
        ['objectfontsize', '16'],
      ]),
      defaultTheme,
    );
    expect(theme.colors.elements?.['object']).toEqual({
      fontSize: 16,
      fontSizeByStereo: { one: 8, two: 9 },
    });
  });

  it('routes classFontSize<<label>> to its own graph-level slot (tabaxa-70-pomu341)', () => {
    // `class` is NOT in ELEMENT_BUCKET_SNAMES — it keeps explicit handlers —
    // so this key needs its own matcher rather than the generic element one.
    const { theme, unknown } = resolveSkinparam(
      new Map([
        ['classfontsize', '16'],
        ['classfontsize<<foo1>>', '8'],
      ]),
      defaultTheme,
    );
    expect(theme.colors.graph.classFontSize).toBe(16);
    expect(theme.colors.graph.classFontSizeByStereo).toEqual({ foo1: 8 });
    expect(theme.colors.elements?.['class']).toBeUndefined();
    expect(unknown).toEqual([]);
  });

  it('records a non-bucket SName and a non-numeric value as unknown, not silently dropped', () => {
    const { theme, unknown } = resolveSkinparam(
      new Map([
        ['widgetfontsize<<bar>>', '10'],
        ['objectfontsize<<baz>>', 'huge'],
      ]),
      defaultTheme,
    );
    expect(theme.colors.elements?.['object']).toBeUndefined();
    expect(unknown).toEqual(['widgetfontsize<<bar>>', 'objectfontsize<<baz>>']);
  });
});
