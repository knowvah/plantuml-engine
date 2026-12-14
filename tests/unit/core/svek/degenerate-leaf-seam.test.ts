/**
 * dsd T7: a diagram of one root leaf is imaged without graphviz, from the engine's own leaf image when it supplies one;
 * and the phantom groups of a dotted id, which an engine builds before it hands its diagram to the driver.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GraphvizImageBuilder.java:210-222
 * @see ~/git/knowvah/plantuml/src/main/java/net/atmp/CucaDiagram.java:325-337, 462-465
 */
import { describe, expect, it } from 'vitest';
import { XDimension2D } from '../../../../src/core/klimt/geom/XDimension2D.js';
import { CucaDiagramFileMakerSvek } from '../../../../src/core/svek/CucaDiagramFileMakerSvek.js';
import { EntityImageDegenerated } from '../../../../src/core/svek/EntityImageDegenerated.js';
import type { GraphvizImage } from '../../../../src/core/svek/GraphvizImageBuilder.js';
import { SvekResult } from '../../../../src/core/svek/SvekResult.js';
import { captureGraphs } from '../../../helpers/capture-graphs.js';
import { descriptionDiagramOf } from '../../../helpers/description-core-dot.js';
import { SEAMS } from '../../../helpers/legacy-activity-dot.js';
import { stubImage } from '../../../helpers/svek-node-image.js';

/** The block the driver answers for `lines`, every leaf 40x50, and how many graphs it laid out. */
function imageOf(...lines: string[]) {
  let block: GraphvizImage | undefined;
  const graphs = captureGraphs(() => {
    block = new CucaDiagramFileMakerSvek(descriptionDiagramOf(...lines)).getTextBlock({
      ...SEAMS,
      leafImageOf: () => stubImage(40, 50),
    });
  });
  return { block: block!, layouts: graphs.length };
}

describe('degenerated with a leaf image seam', () => {
  it("wraps the engine's image of the one leaf, and lays nothing out", () => {
    const { block, layouts } = imageOf('component A');
    expect(block).toBeInstanceOf(EntityImageDegenerated);
    // `delta(7 * 2, 7 * 2)`, EntityImageDegenerated.java:53, 72-74.
    expect(block.calculateDimension(SEAMS.stringBounder)).toEqual(new XDimension2D(54, 64));
    expect(layouts).toBe(0);
  });

  it('lays a lone hexagon out', () => {
    const { block, layouts } = imageOf('hexagon H');
    expect(block).toBeInstanceOf(SvekResult);
    expect(layouts).toBe(1);
  });
});

describe('eventuallyBuildPhantomGroups', () => {
  it('opens a package per intermediate name, with uids after the last link', () => {
    const diagram = descriptionDiagramOf('set separator .', 'component a.b.c', 'component d', 'a.b.c --> d');
    const uidNumber = (uid: string): number => Number(/\d+$/.exec(uid)![0]);
    const lastLink = uidNumber(diagram.getLinks().at(-1)!.getUid());
    expect(diagram.groups()).toHaveLength(0);

    diagram.eventuallyBuildPhantomGroups(undefined);

    const groups = diagram.groups();
    expect(groups.map((g) => g.getName())).toEqual(['a', 'b']);
    expect(groups.map((g) => uidNumber(g.getUid()))).toEqual([lastLink + 1, lastLink + 2]);
  });
});
