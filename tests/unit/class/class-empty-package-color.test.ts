/**
 * cdd3-T9 S-12 — an empty `package "X" #COLOR {}` keeps its `#COLOR` when it
 * becomes an `EntityImageEmptyPackage` leaf: the constructor reads
 * `entity.getColors().getColor(ColorType.BACK)` and uses it ahead of the
 * style's `BackGroundColor` (`svek/image/EntityImageEmptyPackage.java:
 * 97-112`). Jar-verified on rojoxi-79-vimu822 (`fill="#DDD"`).
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { parseClass } from './parse-helper.js';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { layoutClass } from '../../helpers/class-layout.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { viewOfEntity } from '../../helpers/class-view.js';

const ROJOXI = [
  'package "Classic Collections" #DDDDDD {}',
  'package "Classic Collections2" #DDDDDD {',
  '  Object <|-- ArrayList',
  '}',
].join('\n');

describe('empty package leaf back colour (EntityImageEmptyPackage.java:97-112)', () => {
  it('the group core mutes to a leaf keeps its back colour', () => {
    const block: UmlSource = { lines: ['package P #DDDDDD {', '}', 'class A'], type: 'class' };
    const geo = layoutClass(parseClass(block), defaultTheme, new DeterministicMeasurer());
    const muted = geo.leaves.filter((leaf) => leaf.entity.getLeafType() === LeafType.EMPTY_PACKAGE);
    expect(muted.map((leaf) => [leaf.entity.getName(), viewOfEntity(leaf.entity).color])).toEqual([['P', '#DDDDDD']]);
  });

  it('rojoxi-79-vimu822: the empty-package icon and the cluster are both filled #DDD', () => {
    const svg = renderSync(`@startuml\n${ROJOXI}\n@enduml`, { measurer: new DeterministicMeasurer() });
    const fills = [...svg.matchAll(/<path d="[^"]*"[^>]*? fill="([^"]*)"/g)].map((m) => m[1]);
    // Cluster outline, then the empty-package leaf (edges' own paths follow).
    expect(fills.slice(0, 2)).toEqual(['#DDD', '#DDD']);
  });

  it('keeps the theme fill when no colour was written', () => {
    const svg = renderSync('@startuml\npackage P {}\n@enduml', { measurer: new DeterministicMeasurer() });
    expect(svg).toContain('fill="#F1F1F1"');
  });
});
