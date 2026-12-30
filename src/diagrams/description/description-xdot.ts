/**
 * What description hands the xdot export of its layout (ADR-004, decision 1): the boxes and names of its
 * elements, its links in the order of the source, and what a reader can ask of each (#422). Upstream PlantUML
 * has no such output.
 */
import type { Entity } from '../../core/abel/Entity.js';
import { Display } from '../../core/klimt/creole/Display.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import type { SolvedSvekPass } from '../../core/svek/solved-svek-pass.js';
import { elementAttributes, linkAttributes, type AttributeContext } from '../../core/xdot-export/xdot-attributes.js';
import { recordedContent, type ElementFactsOf } from '../../core/xdot-export/titled-xdot-picture.js';
import type { XdotElement, XdotLink, XdotPicture } from '../../core/xdot-export/xdot-picture.js';
import { CUCA_DOCUMENT_MARGIN, calculateMargin, marginedDimension } from '../../core/document-margin.js';
import { curvePointsOf } from '../../core/klimt/drawing/element-mark.js';
import { driverBounderFor } from '../../core/klimt/drawing/ink-walk.js';
import { stringBounderOf } from '../../core/klimt/drawing/svg/u-graphic-svg.js';
import { UGraphicRecorder } from '../../core/klimt/drawing/xdot/u-graphic-recorder.js';
import { colorMapperOf } from '../../core/klimt/drawing/xdot/u-graphic-xdot.js';
import type { DotPath } from '../../core/klimt/shape/DotPath.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { warningBannerOver } from '../../core/skinparam-warnings.js';
import type { SvekEdgeLine } from '../../core/svek/svek-edge-line.js';
import type { Theme } from '../../core/theme.js';
import type { DescriptionDiagram } from './DescriptionDiagram.js';
import type { DescriptionGeometry, DescriptionNodeGeo } from './layout-helpers-types.js';
import { degenerateBlockDims, descriptionPicture, type DescriptionPicture } from './renderer.js';
import { tickOf } from './parse-state-entities.js';

/** What the attributes of a layout are read with: the mapper and the measurer of its drawing. */
export type XdotDrawingContext = Pick<AttributeContext, 'mapper' | 'measurer'>;

/** The model behind a layout, and what its attributes are read with. */
interface Model {
  readonly diagram: DescriptionDiagram;
  readonly entities: ReadonlyMap<string, Entity>;
  readonly ctx: AttributeContext;
}

function modelOf(diagram: DescriptionDiagram, drawing: XdotDrawingContext): Model {
  const entities = new Map([...diagram.leafs(), ...diagram.groups()].map((entity) => [entity.getUid(), entity]));
  return { diagram, entities, ctx: { skin: diagram.getSkinParam(), ...drawing } };
}

/** The attributes of a node: its kind is the author's keyword, or what a leaf holds (`json`, `map`). */
function attributesOf(node: DescriptionNodeGeo, model: Model): XdotElement['attributes'] {
  const entity = model.entities.get(node.uid);
  if (entity === undefined) throw new IllegalStateException(`the node ${node.uid} is not in the diagram`);
  const facts = {
    // What the entity image draws (`EntityImageDescriptionDelegates.ts#buildDesc`): one line per line break.
    display: Display.create(node.display.split('\n')),
    type: node.leafType ?? node.symbol,
    position: model.diagram.getNode(entity)?.line,
  };
  return elementAttributes(entity, facts, model.ctx);
}

/** Where the layout's own corner is on the page: the body is drawn inside the page's margin, under any banner. */
export interface PageOffset {
  readonly x: number;
  readonly y: number;
}

const NO_OFFSET: PageOffset = { x: 0, y: 0 };

/** What the elements of a layout are read with: the model, or none, and where the layout is on the page. */
interface Reading {
  readonly model: Model | undefined;
  readonly at: PageOffset;
}

/** The elements of `nodes`, each with the attributes the model gives it, or none without a model. */
function elementsOf(nodes: readonly DescriptionNodeGeo[], reading: Reading): XdotElement[] {
  const { model, at } = reading;
  return nodes
    .filter((node) => node.hidden !== true)
    .map((node) => {
      const { uid, path, width, height, children } = node;
      const box = { x: node.x + at.x, y: node.y + at.y, width, height };
      return {
        uid,
        path,
        ...box,
        order: tickOf({ getUid: () => uid }),
        attributes: model === undefined ? {} : attributesOf(node, model),
        children: elementsOf(children, reading),
      };
    });
}

/** The control points of a path as one curve of `3n + 1` points, moved to the page. */
function curveOf(path: DotPath, at: PageOffset): number[] {
  return curvePointsOf(path).map((value, index) => value + (index % 2 === 0 ? at.x : at.y));
}

/**
 * The connector of a line that its note draws (`GraphvizImageBuilder.java:282-296` hands the note the line, and
 * `SvekEdge#drawU` then draws nothing, `SvekEdge.java:884-885`): the solved path, in the frame the nodes are in.
 */
function connectorOf(line: SvekEdgeLine, at: PageOffset): Pick<XdotLink, 'connector'> {
  if (!line.isOpale()) return {};
  const { link } = line;
  const [tail, head] = [link.getEntity1().getUid(), link.getEntity2().getUid()];
  return { connector: { tail, head, points: curveOf(line.getDotPath(), at) } };
}

/** The links of a solved pass, in the order the source makes them: the layout draws them in another order. */
function linksOf(pass: SolvedSvekPass, { diagram, ctx }: Model, at: PageOffset): XdotLink[] {
  return [...pass.inputs.keys()]
    .sort((a, b) => tickOf(a.link) - tickOf(b.link))
    .map((line) => ({
      uid: line.link.getUid(),
      attributes: linkAttributes(line.link, diagram.getLinkRecord(line.link)?.line, ctx),
      ...connectorOf(line, at),
    }));
}

type Layout = Pick<DescriptionGeometry, 'nodes' | 'lines' | 'diagram'>;

/**
 * The elements of a layout. A hidden element is laid out and not drawn (`SvekResult.java:82-91`,
 * `Cluster.java:300-302`), so it is left out, with what is inside it. A geometry that is built by hand has no
 * diagram, and its elements no attributes.
 */
export function xdotElementsOf(geo: Layout, drawing: XdotDrawingContext, at: PageOffset = NO_OFFSET): XdotElement[] {
  return elementsOf(geo.nodes, { model: geo.diagram && modelOf(geo.diagram, drawing), at });
}

/** The links of a layout. A lone leaf is laid out without a pass, and has none. */
export function xdotLinksOf(geo: Layout, drawing: XdotDrawingContext, at: PageOffset = NO_OFFSET): XdotLink[] {
  const { lines, diagram } = geo;
  return lines === undefined || diagram === undefined ? [] : linksOf(lines, modelOf(diagram, drawing), at);
}

/** `net.sourceforge.plantuml.core.DiagramType#DESCRIPTION`: what a legend's style is read for. */
const DIAGRAM_TYPE_DESCRIPTION = 'DESCRIPTION';

/**
 * The block of a chromed geometry: the layout without the page's margin, under its warning banner if it has
 * one. `originalY` is how far the banner moved the layout down.
 */
function blockOf(picture: DescriptionPicture, geo: DescriptionGeometry, page: PageContext): BannerBlock {
  const { theme, measurer } = page;
  const margin = calculateMargin(theme, CUCA_DOCUMENT_MARGIN);
  const size =
    geo.degenerate === true
      ? degenerateBlockDims(geo)
      : { width: geo.preChromeWidth ?? 0, height: geo.preChromeHeight ?? 0 };
  // `descriptionPicture` draws its body inside the margin, and no border on a chromed geometry.
  const body = { ...size, draw: (ug: UGraphic) => picture.draw(ug.apply(new UTranslate(-margin.left, -margin.top))) };
  if (geo.warnings === undefined || geo.warnings.length === 0) return { ...body, originalY: 0 };
  // `DiagramChromeFactory#addWarnings` is the first step (`DiagramChromeFactory.java:126`), as in `render`.
  const bounder = stringBounderOf(driverBounderFor(measurer), measurer);
  return warningBannerOver(body, geo.warnings, bounder, theme.handwritten === true);
}

type BannerBlock = ReturnType<typeof warningBannerOver>;

/** The picture of a page whose parts are left to the caller, with what `draw` put around the layout. */
function chromedPicture(picture: DescriptionPicture, geo: DescriptionGeometry, page: PageContext): XdotPicture {
  const margin = calculateMargin(page.theme, CUCA_DOCUMENT_MARGIN);
  const block = blockOf(picture, geo, page);
  const at = { x: margin.left, y: margin.top + block.originalY };
  const drawing = { mapper: colorMapperOf(picture.option), measurer: page.measurer };
  const { width, height } = block;
  const ink = geo.frameInk === undefined ? {} : { ink: geo.frameInk };
  const extent = geo.frameExtent === undefined ? {} : { extent: geo.frameExtent };
  return {
    ...marginedDimension(block, margin),
    option: picture.option,
    draw: (ug) => block.draw(ug.apply(new UTranslate(margin.left, margin.top))),
    elements: xdotElementsOf(geo, drawing, at),
    links: xdotLinksOf(geo, drawing, at),
    block: { width, height, margin, diagramType: DIAGRAM_TYPE_DESCRIPTION, ...ink, ...extent },
  };
}

/** What a page is drawn with. */
interface PageContext {
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
}

/** What the element of an entity says, read from the record its command kept: the geometry of ELK has no nodes. */
function recordFactsOf(diagram: DescriptionDiagram): ElementFactsOf {
  return (entity) => {
    const record = diagram.getNode(entity);
    const leafType = entity.isGroup() ? undefined : record?.leafType;
    return {
      display: Display.create((record?.display ?? entity.getName()).split('\n')),
      // Only the phantom group of `set separator` has no record, and it draws as a package.
      type: leafType ?? record?.symbol ?? 'package',
      position: record?.line,
    };
  };
}

/**
 * The picture with the elements and the links that its own drawing names, where ELK laid the diagram out: the
 * maker's drawing has the boxes, and the geometry has none (`DescriptionGeometry.elk`).
 */
function withDrawnContent(picture: XdotPicture, geo: DescriptionGeometry, measurer: StringMeasurer): XdotPicture {
  const { diagram } = geo;
  if (geo.elk === undefined || diagram === undefined) return picture;
  const recorder = UGraphicRecorder.build(picture.option, driverBounderFor(measurer), measurer);
  picture.draw(recorder);
  const { ctx } = modelOf(diagram, { mapper: colorMapperOf(picture.option), measurer });
  const content = recordedContent(recorder.getDisplayList(), {
    diagram,
    links: diagram.getLinks(),
    factsOf: recordFactsOf(diagram),
    ctx,
    positionOfLink: (link) => diagram.getLinkRecord(link)?.line,
  });
  return { ...picture, ...content };
}

/**
 * The xdot picture of a layout (ADR-004, decision 1): the body as the SVG draws it, and the boxes of the
 * layout on the page. A geometry with page parts (`DescriptionGeometry#chromed`) hands over its block, for
 * `core/xdot-export/xdot-page.ts` to put them around; `scale` changes nothing in xdot, where a viewer zooms.
 */
export function descriptionXdotPicture(geo: DescriptionGeometry, theme: Theme, measurer: StringMeasurer): XdotPicture {
  const picture = descriptionPicture(geo, theme);
  if (geo.chromed === true) return withDrawnContent(chromedPicture(picture, geo, { theme, measurer }), geo, measurer);
  const margin = calculateMargin(theme, CUCA_DOCUMENT_MARGIN);
  const at = { x: margin.left, y: margin.top };
  const drawing = { mapper: colorMapperOf(picture.option), measurer };
  const page: XdotPicture = {
    ...picture.dims,
    option: picture.option,
    draw: (ug) => picture.draw(ug),
    elements: xdotElementsOf(geo, drawing, at),
    links: xdotLinksOf(geo, drawing, at),
  };
  return withDrawnContent(page, geo, measurer);
}
