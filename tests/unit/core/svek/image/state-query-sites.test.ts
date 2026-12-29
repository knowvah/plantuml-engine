/**
 * ssq T5 (D3): the query parts of the state images, in core — `EntityImageStateCommon`'s statics
 * (`EntityImageStateCommon.java:63,91-116`), `EntityImagePseudoState`/`EntityImageDeepHistory`'s query and implicit
 * stereotypes (`EntityImagePseudoState.java:72-102`, `EntityImageDeepHistory.java:46-49`) and
 * `Cluster.getDefaultStyleDefinition` (`Cluster.java:288-298`).
 */
import { describe, expect, it } from 'vitest';
import { GroupType } from '../../../../../src/core/abel/GroupType.js';
import { Cluster } from '../../../../../src/core/svek/Cluster.js';
import { EntityImageDeepHistory } from '../../../../../src/core/svek/image/EntityImageDeepHistory.js';
import { EntityImagePseudoState } from '../../../../../src/core/svek/image/EntityImagePseudoState.js';
import {
  getStyleState,
  getStyleStateBody,
  getStyleStateDescription,
  getStyleStateDescriptionOfImage,
  getStyleStateName,
  STYLE,
} from '../../../../../src/core/svek/image/EntityImageStateCommon.js';
import { StyleQueries } from '../../../../../src/core/style/StyleQueries.js';
import type { State } from '../../../../../src/diagrams/state/ast.js';
import { builderOfState, parseStyledState, stateById } from '../../../../helpers/state-style-source.js';
import type { LeafImageSkinParam } from '../../../../../src/core/svek/image/AbstractEntityImage.js';
import { renderDrawableToFragment } from '../../../../../src/core/klimt/document-shell-fragment.js';
import { DeterministicMeasurer } from '../../../../../src/core/measurer-deterministic.js';
import { MeasurerStringBounder } from '../../../../../src/core/measurer-bounder.js';
import { ShapeType } from '../../../../../src/core/svek/ShapeType.js';

const MEASURER = new DeterministicMeasurer();

const ZONES_SOURCE = `@startuml
<style>
stateDiagram {
  state { BackGroundColor orange; RoundCorner 7 }
  name { FontColor blue }
  description { FontColor red }
  body { BackGroundColor palegreen }
  .x { BackGroundColor gold }
}
</style>
state A <<x>>
state B
@enduml`;

const HISTORY_SOURCE = `@startuml
<style>
stateDiagram {
  .history { BackGroundColor gold }
  .deepHistory { LineColor red }
}
</style>
state S {
  [*] --> A
  A --> [H]
  A --> [H*]
}
@enduml`;

function historyStates(states: readonly State[], kind: State['kind']): State[] {
  const out: State[] = [];
  const walk = (list: readonly State[]): void => {
    for (const s of list) {
      if (s.kind === kind && s.entity !== undefined) out.push(s);
      walk(s.children);
    }
  };
  walk(states);
  return out;
}

describe('EntityImageStateCommon statics (ssq T5)', () => {
  const ast = parseStyledState(ZONES_SOURCE);
  const a = stateById(ast.states, 'A')!;
  const b = stateById(ast.states, 'B')!;
  const builder = builderOfState(a);

  it('STYLE is STATEDIAG_STATE', () => {
    expect(STYLE.toString()).toBe(StyleQueries.STATEDIAG_STATE.toString());
  });

  it('merges the state, name, description and body zones with the stereotype', () => {
    expect(getStyleState(b.entity!.getStereotype(), builder).value('BackGroundColor').asString()).toBe('orange');
    expect(getStyleState(b.entity!.getStereotype(), builder).value('RoundCorner').asString()).toBe('7');
    expect(getStyleState(a.entity!.getStereotype(), builder).value('BackGroundColor').asString()).toBe('gold');
    expect(getStyleStateName(undefined, builder).value('FontColor').asString()).toBe('blue');
    expect(getStyleStateDescription(undefined, builder).value('FontColor').asString()).toBe('red');
    expect(getStyleStateBody(undefined, builder).value('BackGroundColor').asString()).toBe('palegreen');
  });

  it('the instance getStyleStateDescription reads the name zone (EntityImageStateCommon.java:113-116)', () => {
    expect(getStyleStateDescriptionOfImage(undefined, builder).value('FontColor').asString()).toBe('blue');
  });
});

describe('EntityImagePseudoState / EntityImageDeepHistory (ssq T5, #303)', () => {
  const ast = parseStyledState(HISTORY_SOURCE);
  const skinParam = ast.diagram!.getSkinParam() as unknown as LeafImageSkinParam;
  const [shallow] = historyStates(ast.states, 'history');
  const [deep] = historyStates(ast.states, 'deepHistory');
  /** `image` drawn at the origin. */
  const drawn = (image: EntityImagePseudoState): string =>
    renderDrawableToFragment(image, { uid: 'pseudo', width: 0, height: 0, measurer: MEASURER }).body;

  it('queries DIAMOND plus the diagram style name', () => {
    const image = new EntityImagePseudoState(shallow!.entity!, skinParam);
    expect(image.getStyleQuery().toString()).toBe(StyleQueries.DIAMOND.add('stateDiagram').toString());
  });

  // `EntityImagePseudoState.java:109-132`: the circle in the style's colours, then the letter centred in it.
  it('[H] answers to .history, not to .deepHistory', () => {
    expect(drawn(new EntityImagePseudoState(shallow!.entity!, skinParam))).toBe(
      '<ellipse cx="11" cy="11" rx="11" ry="11" fill="#FFD700" style="stroke:#181818;stroke-width:0.5;"/>' +
        '<text x="5.925" y="14.889" fill="#000" font-size="14">H</text>',
    );
  });

  it('[H*] answers to both .history and .deepHistory (EntityImageDeepHistory.java:46-49)', () => {
    const image = new EntityImageDeepHistory(deep!.entity!, skinParam);
    expect(drawn(image)).toBe(
      '<ellipse cx="11" cy="11" rx="11" ry="11" fill="#FFD700" style="stroke:#F00;stroke-width:0.5;"/>' +
        '<text x="3.213" y="14.889" fill="#000" font-size="14" textLength="15.575">H*</text>',
    );
    const dim = image.calculateDimension(new MeasurerStringBounder(MEASURER));
    expect([dim.getWidth(), dim.getHeight(), image.getShapeType()]).toEqual([22, 22, ShapeType.CIRCLE]);
  });
});

describe('Cluster.getDefaultStyleDefinition (ssq T5)', () => {
  it('is STATEDIAG_STATE_GROUP for a state diagram', () => {
    expect(Cluster.getDefaultStyleDefinition('stateDiagram', undefined, GroupType.STATE).toString()).toBe(
      StyleQueries.STATEDIAG_STATE_GROUP.toString(),
    );
  });

  it('is the package group for a PACKAGE elsewhere, else the plain group', () => {
    expect(Cluster.getDefaultStyleDefinition('classDiagram', undefined, GroupType.PACKAGE).toString()).toBe(
      StyleQueries.PACKAGE_GROUP.add('classDiagram').toString(),
    );
    expect(Cluster.getDefaultStyleDefinition('classDiagram', undefined, GroupType.STATE).toString()).toBe(
      StyleQueries.GROUP.add('classDiagram').toString(),
    );
  });
});
