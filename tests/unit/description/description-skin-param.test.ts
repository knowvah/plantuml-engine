/**
 * dsd T8: the skin param a parsed description diagram answers is the one the core svek driver reads
 * (`SvekSkinParam`): its values come from the block's skinparams and commands, not from the theme.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:333-341, 678-688, 881-891,
 *   991-998, 1041-1048
 */
import { describe, expect, it } from 'vitest';
import { Rankdir } from '../../../src/core/klimt/geom/Rankdir.js';
import type { SvekSkinParam } from '../../../src/core/svek/svek-skin-param.js';
import { descriptionDiagramOf } from '../../helpers/description-core-dot.js';

function skinParamOf(...lines: string[]): SvekSkinParam {
  return descriptionDiagramOf(...lines, 'component A').getSkinParam();
}

describe("the description diagram's skin param", () => {
  it('answers the layout skinparams', () => {
    const sp = skinParamOf(
      'skinparam linetype ortho',
      'skinparam nodesep 10',
      'skinparam ranksep 20',
      'skinparam maxMessageSize 50',
    );
    expect([sp.getDotSplines(), sp.getNodesep(), sp.getRanksep()]).toEqual(['ortho', 10, 20]);
    expect(sp.maxMessageSize().getMaxWidth()).toBe(50);
  });

  it('answers unset values as upstream does', () => {
    const sp = skinParamOf();
    expect([sp.getDotSplines(), sp.getNodesep(), sp.getRanksep()]).toEqual([undefined, 0, 0]);
    expect(sp.maxMessageSize().getMaxWidth()).toBe(0);
    expect(sp.getRankdir()).toBe(Rankdir.TOP_TO_BOTTOM);
  });

  it('takes the direction commands, the last one winning (CommandRankDir.java:77-81)', () => {
    expect(skinParamOf('left to right direction').getRankdir()).toBe(Rankdir.LEFT_TO_RIGHT);
    expect(skinParamOf('left to right direction', 'top to bottom direction').getRankdir()).toBe(Rankdir.TOP_TO_BOTTOM);
  });

  it("answers the diagram's own sprites", () => {
    const sp = skinParamOf('sprite $dot [2x2/16] {', 'FF', 'FF', '}');
    expect(sp.getSprite('dot')).not.toBeNull();
    expect(skinParamOf().getSprite('dot')).toBeNull();
  });
});
