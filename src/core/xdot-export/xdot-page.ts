/**
 * The page parts of an xdot picture (#431): title, header, footer, caption, legend and mainframe around the
 * diagram, then the margin and the border of the page. They are drawn on the page and are no nodes.
 *
 * The order is the SVG's (`core/annotations/chrome-export.ts`, `assemble-svg.ts#finalizeDescriptionFragment`):
 * `DiagramChromeFactory.create` around the block (`UgDiagram.java:184-198`), then the exporter's margin and
 * `maybeDrawBorder` (`TextBlockExporter.java:282-288`). The sizes and places are those of the SVG's
 * composition, as drawing calls (`chrome.ts#chromeDrawing`). `scale` is not applied: a viewer zooms.
 *
 * Upstream PlantUML has no such output.
 */
import { chromeDrawing, type AnnotationStyles } from '../annotations/chrome.js';
import { createAnnotations, type DiagramAnnotations } from '../annotations/model.js';
import { drawDiagramBorder } from '../diagram-border.js';
import { marginedDimension } from '../document-margin.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import { UTranslate } from '../klimt/UTranslate.js';
import type { StringMeasurer } from '../measurer.js';
import type { SpriteRegistry } from '../sprite-commands.js';
import type { Theme } from '../theme.js';
import type { XdotBlock, XdotElement, XdotLink, XdotPicture } from './xdot-picture.js';

/** What the page parts of a diagram are made from. */
export interface PageParts {
  /** Undefined for a diagram with none. */
  readonly annotations: DiagramAnnotations | undefined;
  readonly styles: AnnotationStyles;
  readonly sprites: SpriteRegistry | undefined;
  /** The border of the page is read from it. */
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
}

/** `elements` moved by `(dx, dy)`, each with what is inside it. */
export function movedElements(elements: readonly XdotElement[], dx: number, dy: number): XdotElement[] {
  return elements.map((element) => ({
    ...element,
    x: element.x + dx,
    y: element.y + dy,
    children: movedElements(element.children, dx, dy),
  }));
}

/** `links` with each route that one states, its own or that of its connector, moved by `(dx, dy)`. */
export function movedLinks(links: readonly XdotLink[], dx: number, dy: number): XdotLink[] {
  const moved = (points: readonly number[]): number[] =>
    points.map((value, index) => value + (index % 2 === 0 ? dx : dy));
  return links.map(({ route, connector, ...link }) => ({
    ...link,
    ...(route === undefined ? {} : { route: moved(route) }),
    ...(connector === undefined ? {} : { connector: { ...connector, points: moved(connector.points) } }),
  }));
}

/** The picture of the whole page: the page parts around `block`, the block of `picture`. */
export function withPageParts(picture: XdotPicture, block: XdotBlock, parts: PageParts): XdotPicture {
  const { option } = picture;
  const { margin, diagramType } = block;

  const original = {
    width: block.width,
    height: block.height,
    // The picture draws its block inside the margin, which goes around the page parts instead.
    draw: (ug: UGraphic) => picture.draw(ug.apply(new UTranslate(-margin.left, -margin.top))),
    ...(block.ink === undefined ? {} : { ink: block.ink }),
    ...(block.extent === undefined ? {} : { extent: block.extent }),
  };
  const { measurer, sprites } = parts;
  const chromed = chromeDrawing(original, parts.annotations ?? createAnnotations(), parts.styles, {
    measurer,
    sprites,
    diagramType,
  });
  const page = marginedDimension(chromed, margin);

  return {
    ...page,
    option,
    draw(ug: UGraphic): void {
      drawDiagramBorder(ug, parts.theme, page);
      chromed.draw(ug.apply(new UTranslate(margin.left, margin.top)));
    },
    // The margin is on both sides of the move, so the elements move as far as the block did inside its parts.
    elements: movedElements(picture.elements, chromed.originalX, chromed.originalY),
    links: movedLinks(picture.links, chromed.originalX, chromed.originalY),
  };
}
