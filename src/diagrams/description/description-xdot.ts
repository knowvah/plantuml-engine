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
import type { XdotElement, XdotLink } from '../../core/xdot-export/xdot-picture.js';
import type { DescriptionDiagram } from './DescriptionDiagram.js';
import type { DescriptionGeometry, DescriptionNodeGeo } from './layout-helpers-types.js';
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

/** The elements of `nodes`, each with the attributes `model` gives it, or none without a model. */
function elementsOf(nodes: readonly DescriptionNodeGeo[], model: Model | undefined): XdotElement[] {
  return nodes
    .filter((node) => node.hidden !== true)
    .map((node) => {
      const { uid, path, x, y, width, height, children } = node;
      const box = { x, y, width, height };
      return {
        uid,
        path,
        ...box,
        order: tickOf({ getUid: () => uid }),
        attributes: model === undefined ? {} : attributesOf(node, model),
        children: elementsOf(children, model),
      };
    });
}

/** The links of a solved pass, in the order the source makes them: the layout draws them in another order. */
function linksOf(pass: SolvedSvekPass, { diagram, ctx }: Model): XdotLink[] {
  const links = [...pass.inputs.keys()].map((line) => line.link);
  return links
    .sort((a, b) => tickOf(a) - tickOf(b))
    .map((link) => ({
      uid: link.getUid(),
      attributes: linkAttributes(link, diagram.getLinkRecord(link)?.line, ctx),
    }));
}

type Layout = Pick<DescriptionGeometry, 'nodes' | 'lines' | 'diagram'>;

/**
 * The elements of a layout. A hidden element is laid out and not drawn (`SvekResult.java:82-91`,
 * `Cluster.java:300-302`), so it is left out, with what is inside it. A geometry that is built by hand has no
 * diagram, and its elements no attributes.
 */
export function xdotElementsOf(geo: Layout, drawing: XdotDrawingContext): XdotElement[] {
  return elementsOf(geo.nodes, geo.diagram && modelOf(geo.diagram, drawing));
}

/** The links of a layout. A lone leaf is laid out without a pass, and has none. */
export function xdotLinksOf(geo: Layout, drawing: XdotDrawingContext): XdotLink[] {
  const { lines, diagram } = geo;
  return lines === undefined || diagram === undefined ? [] : linksOf(lines, modelOf(diagram, drawing));
}
