/**
 * One page's svek pass through the core driver (csd T12, D1): class's one seam supplier.
 *
 * Class's own renderer still draws the leaves and the clusters (D3), so the pass's extent is the union of its ink rules
 * over the read-back geometry and core's walk of what core draws (D4). The walk and the draw each move the pass's state
 * (a cluster with ports is refitted, a qualifier box moves its line), in that order, as upstream's two `drawU` calls do
 * (D5): `SvekResult#calculateDimension` walks once, and the renderer draws from the state it left.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/CucaDiagramFileMakerSvek.java:59-120
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekResult.java:69-135
 */
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { driverBounderFor, runInkWalkDrawn } from '../../core/klimt/drawing/ink-walk.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import { MinMax } from '../../core/klimt/geom/MinMax.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import { CucaDiagramFileMakerSvek } from '../../core/svek/CucaDiagramFileMakerSvek.js';
import type { EntityImageDegenerated } from '../../core/svek/EntityImageDegenerated.js';
import type { EntityImageSimpleEmpty } from '../../core/svek/EntityImageSimpleEmpty.js';
import {
  drawGroupNotes,
  drawLines,
  drawnClusters,
  fitClusters,
  indexPass,
  type SolvedSvekPass,
} from '../../core/svek/solved-svek-pass.js';
import { keepDrawState } from '../../core/svek/svek-draw-state.js';
import { svekDriverSeamsOf } from '../../core/svek/svek-driver-seams.js';
import { edgeInputsOf } from '../../core/svek/svek-result-edges.js';
import { drawUntranslated } from '../../core/svek/svek-result-untranslated.js';
import { SvekResult, svekDimension, type InkExtent } from '../../core/svek/SvekResult.js';
import { classifierLeaves, noteLeaves, type ClassLeafGeo, type NamespaceGeo } from './class-geo-types.js';
import { buildInkBox } from './class-ink-box.js';
import { readLeaves, readNamespaces, type ClassReadContext } from './class-svek-read.js';
import { iconSizeOf } from './class-visibility-icon.js';

export interface ClassPassInput extends ClassReadContext {
  /** A mainframe draws the pass where it was solved: `calculateDimension`'s shift never runs. */
  readonly mainframe: boolean;
}

/** A page's solved pass, where its layout left it. */
export interface PlacedPass {
  readonly pass: SolvedSvekPass;
  readonly leaves: ClassLeafGeo[];
  readonly namespaces: NamespaceGeo[];
  /** The block's own size, before any document margin. */
  readonly block: { readonly width: number; readonly height: number };
  /** What moves the read-back geometry and the drawn lines to the block's origin. */
  readonly shift: { readonly dx: number; readonly dy: number };
  /** Puts the lines back where the ink walk left them ({@link keepDrawState}). */
  readonly restore: () => void;
}

interface InkResult {
  readonly pass: SolvedSvekPass;
  readonly minMax: MinMax;
}

function inkOf(minMax: MinMax): InkExtent {
  return { minX: minMax.getMinX(), minY: minMax.getMinY(), maxX: minMax.getMaxX(), maxY: minMax.getMaxY() };
}

/** `SvekResult#calculateDimension`'s ink walk (`minMaxOf`). */
class InkPass {
  private walked: InkResult | undefined;

  constructor(
    private readonly input: ClassPassInput,
    private readonly stringBounder: StringBounder,
  ) {}

  result(): InkResult {
    if (this.walked === undefined) throw new IllegalStateException('class pass: minMaxOf never ran');
    return this.walked;
  }

  walk(result: SvekResult): MinMax {
    const { diagram, images } = this.input;
    const bibliotekon = result.getDotStringFactory().getBibliotekon();
    fitClusters(bibliotekon, this.stringBounder);
    const skinParam = diagram.getSkinParam();
    const ctx = { diagramType: diagram.getDiagramType(), skinParam, stringBounder: this.stringBounder };
    const inputs = edgeInputsOf(bibliotekon, ctx);
    const pass = {
      bibliotekon,
      inputs,
      skinParam,
      diagramType: diagram.getDiagramType(),
      ...indexPass(bibliotekon, images.entities()),
    };
    const minMax = this.engineInk(pass, this.coreInk(pass));
    this.walked = { pass, minMax };
    return minMax;
  }

  /** What core draws. `respectHidden` false: `LimitFinder` counts a hidden shape (`LimitFinder.java:79`). */
  private coreInk(pass: SolvedSvekPass): MinMax | undefined {
    const { diagram, measurer } = this.input;
    const ctx = { diagramType: diagram.getDiagramType(), skinParam: diagram.getSkinParam() };
    const draw = (ug: UGraphic): void => {
      for (const cluster of drawnClusters(pass.bibliotekon)) drawGroupNotes(ug, pass, cluster.getGroup().getUid());
      for (const node of pass.bibliotekon.allNodes()) drawUntranslated(ug, node, ctx);
      drawLines(ug, pass, false);
    };
    return runInkWalkDrawn(draw, driverBounderFor(measurer), measurer);
  }

  /** What class draws, on top of `core`. A hidden cluster draws nothing at all (`Cluster.java:312-313`). */
  private engineInk(pass: SolvedSvekPass, core: MinMax | undefined): MinMax {
    const leaves = readLeaves(pass, this.input, this.stringBounder);
    const namespaces = readNamespaces(pass, this.input).filter((ns) => ns.hidden !== true);
    const iconSize = iconSizeOf(this.input.theme);
    const box = buildInkBox(classifierLeaves(leaves), namespaces, noteLeaves(leaves), { iconSize });
    // An empty walk is a point at the origin (`LimitFinder.java:245-250`).
    if (!Number.isFinite(box.minX)) return core ?? MinMax.getEmpty(true);
    return (core ?? MinMax.getEmpty(false)).addPoint(box.minX, box.minY).addPoint(box.maxX, box.maxY);
  }
}

/** The block a mainframe is drawn around, off the pass where it was solved. @see DiagramChromeFactory.java:282-343 */
function framedBlock({ minX, minY, maxX, maxY }: InkExtent): Pick<PlacedPass, 'block' | 'shift'> {
  return {
    block: { width: minX >= 0 ? maxX : maxX - minX, height: minY >= 0 ? maxY : maxY - minY },
    shift: { dx: minX < 0 ? -minX : 0, dy: minY < 0 ? -minY : 0 },
  };
}

function placedPass(result: SvekResult, ink: InkPass, input: ClassPassInput, sb: StringBounder): PlacedPass {
  if (input.mainframe) ink.walk(result);
  else result.calculateDimension(sb);
  const { pass, minMax } = ink.result();
  const restore = keepDrawState(pass.bibliotekon);
  fitClusters(pass.bibliotekon, sb); // the draw's own refit
  const extent = inkOf(minMax);
  const placed = input.mainframe ? framedBlock(extent) : { block: svekDimension(extent), shift: { dx: 0, dy: 0 } };
  return { pass, leaves: readLeaves(pass, input, sb), namespaces: readNamespaces(pass, input), restore, ...placed };
}

/** Lays the page out, or answers the image core draws without a layout (`GraphvizImageBuilder.java:226-243`). */
export function layoutClassPass(input: ClassPassInput): PlacedPass | EntityImageDegenerated | EntityImageSimpleEmpty {
  const { diagram, images, measurer } = input;
  diagram.eventuallyBuildPhantomGroups(undefined);
  const seams = svekDriverSeamsOf(measurer);
  const ink = new InkPass(input, seams.stringBounder);
  const image = new CucaDiagramFileMakerSvek(diagram).getTextBlock({
    ...seams,
    leafImageOf: images.imageOf,
    minMaxOf: (result) => ink.walk(result),
    svekFrame: true,
  });
  return image instanceof SvekResult ? placedPass(image, ink, input, seams.stringBounder) : image;
}
