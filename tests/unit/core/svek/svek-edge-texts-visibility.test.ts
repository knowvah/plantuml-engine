/**
 * ssd T8 prerequisites. A state link's label is the command's raw `LABEL` group, guard and action included
 * (`CommandLinkStateCommon.java:186`); `LinkArg.build` takes a leading visibility character off it when
 * `classAttributeIconSize() > 0` (`:202`, `LinkArg.java:65-76`), and `SvekEdge#addVisibilityModifier` draws that
 * character's icon left of the label (`SvekEdge.java:389-400`). Each label's size is the golden's `svek-1.dot` table.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import type { HColorSimple } from '../../../../src/core/klimt/color/HColorSimple.js';
import { roseHtmlColor } from '../../../../src/core/svek/rose-html-color.js';
import { buildLabelOnly, labelFontOf, type EdgeTextContext } from '../../../../src/core/svek/svek-edge-texts.js';
import { ColorParam } from '../../../../src/core/skin/ColorParam.js';
import { Stereotype } from '../../../../src/core/stereo/Stereotype.js';
import { NO_GUIDE } from '../../../helpers/guide-line.js';
import { captureStateLayout, type StateLayoutCapture } from '../../../helpers/state-layout-capture.js';

const GOLDENS = join(import.meta.dirname, '../../../../oracle/goldens/state');

function capture(source: string): StateLayoutCapture {
  return captureStateLayout(source)!;
}

function golden(slug: string): StateLayoutCapture {
  return capture(readFileSync(join(GOLDENS, slug, 'input.puml'), 'utf8'));
}

/** Each link's `labelOnly` size, in link order. */
function labelSizes(cap: StateLayoutCapture): Array<[string, number, number]> {
  const skinParam = cap.ast.diagram!.getSkinParam();
  const ctx: EdgeTextContext = {
    diagramType: 'STATE',
    skinParam,
    stringBounder: new MeasurerStringBounder(cap.measurer),
  };
  return cap.ast
    .diagram!.getLinks()
    .filter((l) => !l.getLabel().isNull)
    .map((l) => {
      const dim = buildLabelOnly(l, labelFontOf(l, 'STATE', skinParam), ctx, NO_GUIDE).calculateDimension(
        ctx.stringBounder,
      );
      return [l.getLabel().get(0).toString(), dim.getWidth(), dim.getHeight()];
    });
}

/** The `svek-1.dot` label tables' `WIDTH`/`HEIGHT`, in edge order. */
function goldenTables(slug: string): Array<[number, number]> {
  const dot = readFileSync(join(GOLDENS, slug, 'svek-1.dot'), 'utf8');
  return [...dot.matchAll(/label=<<TABLE[^>]*WIDTH="(\d+)" HEIGHT="(\d+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
}

describe('the raw LABEL group (CommandLinkStateCommon.java:186)', () => {
  it('keeps a guard-only label on the link, sized as the jar sizes it (livuni-63)', () => {
    const sizes = labelSizes(golden('livuni-63-fira764'));
    expect(sizes.map(([text]) => text)).toEqual(['[Id <= 10]', '[Id > 10]']);
    expect(sizes.map(([, w, h]) => [Math.trunc(w), Math.trunc(h)])).toEqual(goldenTables('livuni-63-fira764'));
  });

  it('keeps no label for a link without one', () => {
    expect(capture('@startuml\nstate A\nA --> B\n@enduml').ast.diagram!.getLinks()[0]!.getLabel().isNull).toBe(true);
  });
});

describe('the visibility icon (LinkArg.java:65-76, SvekEdge.java:389-400)', () => {
  it('takes the character off the label and widens it by the icon, as the jar does (susena-02)', () => {
    const cap = golden('susena-02-gusa448');
    const links = cap.ast.diagram!.getLinks().filter((l) => !l.getLabel().isNull);
    expect(links.map((l) => l.getVisibilityModifier()?.name)).toEqual([
      'PUBLIC_METHOD',
      'PUBLIC_METHOD',
      'PRIVATE_METHOD',
      'PRIVATE_METHOD',
    ]);
    const sizes = labelSizes(cap);
    expect(sizes.map(([text]) => text)).toEqual(['OK', 'marche pas', 'marche pas', 'ok']);
    expect(sizes.map(([, w, h]) => [Math.trunc(w), Math.trunc(h)])).toEqual(goldenTables('susena-02-gusa448'));
  });

  it('keeps the character when classAttributeIconSize is 0', () => {
    const cap = capture('@startuml\nskinparam classAttributeIconSize 0\nstate A\nA --> B : +OK\n@enduml');
    const link = cap.ast.diagram!.getLinks()[0]!;
    expect(link.getVisibilityModifier()).toBeUndefined();
    expect(link.getLabel().get(0).toString()).toBe('+OK');
  });
});

describe('roseHtmlColor (Rose.java:68-80, SkinParam.java:390-415)', () => {
  const values = (map: Record<string, string>) => ({ getValue: (key: string) => map[key] ?? null });
  const hex = (c: unknown) => (c as HColorSimple).asString();

  it('reads the stereotype key, then the plain key, then the default', () => {
    const stereo = Stereotype.build('<<hot>>');
    expect(hex(roseHtmlColor(values({ 'iconPubliccolor<<hot>>': '#FF0000' }), stereo, ColorParam.iconPublic))).toBe(
      '#FF0000',
    );
    expect(hex(roseHtmlColor(values({ iconPubliccolor: '#00FF00' }), stereo, ColorParam.iconPublic))).toBe('#00FF00');
    expect(hex(roseHtmlColor(values({}), undefined, ColorParam.iconPublic))).toBe('#038048');
  });

  it('reads transparent and none as transparent for background and arrowHead only', () => {
    // `ColorParam.background`/`arrowHead` (`ColorParam.java:43,57`): core's `ColorParam` holds the icon rows only.
    const background = { name: 'background', defaultValue: '#FFFFFF' };
    const arrowHead = { name: 'arrowHead', defaultValue: '#A80036' };
    const transparent = roseHtmlColor(values({ backgroundcolor: 'none' }), undefined, background);
    expect(roseHtmlColor(values({ arrowHeadcolor: 'transparent' }), undefined, arrowHead)).toEqual(transparent);
    expect(hex(roseHtmlColor(values({ iconPubliccolor: 'none' }), undefined, ColorParam.iconPublic))).not.toBe(
      hex(transparent),
    );
  });
});
