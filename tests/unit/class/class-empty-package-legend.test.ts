/**
 * cdd6-T3d (bijufi-98-xafa015): a package holding only a legend collapses
 * to an empty-package leaf, and `EntityImageEmptyPackage` uses that legend
 * as the leaf's stereo block (`EntityImageEmptyPackage.java:121-124`,
 * `EntityImageLegend.create(legend.getDisplay(), skinParam)`) -- sized by
 * `mergeTB(desc, stereoBlock)` (:140-145) and drawn where the stereotype
 * would be.
 */
import { describe, it, expect } from 'vitest';
import { parseClass } from './parse-helper.js';
import { renderSync } from '../../../src/index.js';
import { Display } from '../../../src/core/klimt/creole/Display.js';
import { FormulaMeasurer } from '../../../src/core/measurer.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { measureEmptyPackageLeafDim } from '../../../src/diagrams/class/class-empty-package.js';
import { collapseEmptyNamespacesFinal } from '../../../src/diagrams/class/class-namespace.js';

const measurer = new FormulaMeasurer();
const SOURCE = ['package P {', 'legend', 'P legend', 'end legend', '}'];

describe('empty-package leaf legend', () => {
  it('carries the group legend onto the collapsed leaf', () => {
    const ast = collapseEmptyNamespacesFinal(parseClass({ lines: SOURCE, type: 'class' }));
    const leaf = ast.classifiers.find((c) => c.id === 'P');
    expect(leaf?.collapsedGroup).toBe(true);
    expect(leaf?.legend?.display).toEqual(['P legend']);
  });

  it('sizes the leaf with the legend block as its stereo block', () => {
    const ast = collapseEmptyNamespacesFinal(parseClass({ lines: SOURCE, type: 'class' }));
    const leaf = ast.classifiers.find((c) => c.id === 'P')!;
    const plain = measureEmptyPackageLeafDim(measurer, defaultTheme, 'P');
    const dim = measureEmptyPackageLeafDim(measurer, defaultTheme, 'P', [], { legend: leaf.legend });
    expect(dim.stereo?.body).toContain('P legend');
    const sw = dim.stereo!.width;
    const sh = dim.stereo!.height;
    expect(dim.width).toBeCloseTo(Math.max(plain.width - 20, sw) + 20, 6);
    const descH = (plain.height - 20) / 2;
    expect(dim.height).toBeCloseTo(Math.max(descH + sh, 2 * descH) + 20, 6);
  });

  it('routes the legend through core setLegend: onto the group entity, the diagram legend untouched', () => {
    const ast = parseClass({ lines: [...SOURCE, 'class A'], type: 'class' });
    const diagram = ast.classifiers.find((c) => c.id === 'A')!.entity!.getDiagram();
    const group = diagram.getRootGroup().groups()[0]!;
    expect(group.getLegend()?.getDisplay().asList().map(String)).toEqual(['P legend']);
    expect(Display.isNull(diagram.getLegend().getDisplay())).toBe(true);
    expect(ast.annotations?.legend.display).toBeNull();
  });

  it('routes a root legend to the diagram (AbstractClassOrObjectDiagram.java:352-363)', () => {
    const ast = parseClass({ lines: ['class A', 'legend', 'root legend', 'end legend'], type: 'class' });
    const diagram = ast.classifiers[0]!.entity!.getDiagram();
    expect(diagram.getLegend().getDisplay().asList().map(String)).toEqual(['root legend']);
    expect(ast.annotations?.legend.display).toEqual(['root legend']);
  });

  it('draws the legend inside the leaf', () => {
    const svg = renderSync(['@startuml', ...SOURCE, '@enduml'].join('\n'), { measurer });
    expect(svg).toMatch(/>P legend<\/text>/);
  });
});
