/**
 * MergedStyleNode — ported from upstream `style/parser/MergedStyleNodeTest.java`,
 * over the port's embedded `plantuml.skin` (the jar's bytes, drift-gated).
 * @see ~/git/plantuml/src/test/java/net/sourceforge/plantuml/style/parser/MergedStyleNodeTest.java
 */
import { describe, expect, it } from 'vitest';
import { AutomaticCounterBasic } from '../../../../../src/core/style/AutomaticCounterBasic.js';
import { getInputStreamForStyle } from '../../../../../src/core/style/StyleLoader.js';
import { MergedStyleNode } from '../../../../../src/core/style/parser/MergedStyleNode.js';
import { RawStyleParser } from '../../../../../src/core/style/parser/RawStyleParser.js';
import { RawStyleRule } from '../../../../../src/core/style/parser/RawStyleRule.js';
import { RawSelector } from '../../../../../src/core/style/parser/RawSelector.js';
import { BlocLines } from '../../../../../src/core/utils/BlocLines.js';
import type { RawStyleSheet } from '../../../../../src/core/style/parser/RawStyleSheet.js';

function loadPlantumlSkin(): MergedStyleNode {
  const lines = BlocLines.load(getInputStreamForStyle('plantuml.skin') ?? '', undefined);
  const root = MergedStyleNode.newTopLevelContainer();
  root.mergeAll(RawStyleParser.parse(lines), new AutomaticCounterBasic());
  return root;
}

const parse = (text: string): RawStyleSheet => RawStyleParser.parse(BlocLines.getWithNewlines(text));

describe('MergedStyleNode (MergedStyleNodeTest.java)', () => {
  const base = loadPlantumlSkin();

  it('root properties are readable, var() already substituted', () => {
    const root = base.getNamedChildren().get('root');
    expect(root?.getProperty('FontName')?.getValue()).toBe('SansSerif');
    expect(root?.getProperty('BackGroundColor')?.getValue()).toBe('#f1f1f1');
  });

  it('repeated top-level declarations are merged into one node', () => {
    const mindmap = base.getNamedChildren().get('mindmapDiagram');
    expect(mindmap?.getNamedChildren().get('arrow')).toBeDefined();
    expect(mindmap?.getNamedChildren().get('node')?.getProperty('RoundCorner')?.getValue()).toBe('25');
  });

  it('comma-separated selectors are expanded to independent nodes', () => {
    const element = base.getNamedChildren().get('element');
    const compositeTitle = element?.getNamedChildren().get('composite')?.getNamedChildren().get('title');
    const packageTitle = element?.getNamedChildren().get('package_')?.getNamedChildren().get('title');
    expect(compositeTitle?.getProperty('FontStyle')?.getValue()).toBe('bold');
    expect(packageTitle?.getProperty('FontStyle')?.getValue()).toBe('bold');
    expect(compositeTitle).not.toBe(packageTitle);
    // same raw rule, one priority for both alternatives (MergedStyleNode.java:177-200)
    expect(compositeTitle?.getProperty('FontStyle')?.getPriority()).toBe(
      packageTitle?.getProperty('FontStyle')?.getPriority(),
    );
  });

  it('a plain and a starred declaration of the same selector stay on two independent nodes', () => {
    const counter = new AutomaticCounterBasic();
    const tree = MergedStyleNode.newTopLevelContainer();
    tree.mergeAll(parse('wbsDiagram {\\n  FontColor black\\n}\\n'), counter);
    tree.mergeAll(
      parse(
        'wbsDiagram {\\n  .europeStyle * {\\n    node {\\n      FontColor red\\n    }\\n  }\\n' +
          '  .europeStyle {\\n    node {\\n      FontSize 20\\n    }\\n  }\\n}\\n',
      ),
      counter,
    );
    const wbs = tree.getNamedChildren().get('wbsDiagram');
    const plain = wbs?.getOtherChildren().get('europestyle');
    const starred = wbs?.getStarredOtherChildren().get('europestyle');
    expect(plain?.isStar()).toBe(false);
    expect(starred?.isStar()).toBe(true);
    expect(wbs?.getOtherChildKind('europestyle')).toBe('STEREOTYPE');
    expect(plain?.getNamedChildren().get('node')?.getProperty('FontColor')).toBeUndefined();
    expect(plain?.getNamedChildren().get('node')?.getProperty('FontSize')?.getValue()).toBe('20');
    expect(starred?.getNamedChildren().get('node')?.getProperty('FontColor')?.getValue()).toBe('red');
    expect(starred?.getNamedChildren().get('node')?.getProperty('FontSize')).toBeUndefined();
  });

  it('a dark @media declaration is folded into the same node as its light counterpart', () => {
    const fontColor = base.getNamedChildren().get('root')?.getProperty('FontColor');
    expect(fontColor?.getLight()).toBe('black');
    expect(fontColor?.getDark()).toBe('white');
  });

  it('children and properties iterate in enum ordinal order (EnumMap), toString prints them', () => {
    const tree = MergedStyleNode.newTopLevelContainer();
    tree.mergeAll(
      parse('root {\\n  node, arrow {\\n    LineColor red\\n    FontSize 3\\n  }\\n}\\n'),
      new AutomaticCounterBasic(),
    );
    const root = tree.getNamedChildren().get('root');
    expect([...(root?.getNamedChildren().keys() ?? [])]).toEqual(['arrow', 'node']);
    expect([...(root?.getNamedChildren().get('node')?.getProperties().keys() ?? [])]).toEqual([
      'FontSize',
      'LineColor',
    ]);
    expect(tree.toString()).toBe(
      '[root] {\n  [arrow] {\n    FontSize = 3/null (2)\n    LineColor = red/null (1)\n  }\n' +
        '  [node] {\n    FontSize = 3/null (2)\n    LineColor = red/null (1)\n  }\n}\n',
    );
  });

  it('mergeRule refuses an @media block (java:181-182)', () => {
    const tree = MergedStyleNode.newTopLevelContainer();
    expect(() => tree.mergeRule(RawStyleRule.forMedia('media x'), new AutomaticCounterBasic(), false)).toThrow(
      'An @media block is not a selector; merge its children instead',
    );
    tree.mergeRule(RawStyleRule.forSelectors([RawSelector.classify('.x')], true), new AutomaticCounterBasic(), false);
    expect(tree.toString()).toBe('[x *] {\n}\n');
  });
});
