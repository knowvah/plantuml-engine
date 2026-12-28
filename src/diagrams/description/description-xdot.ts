/**
 * What description hands the xdot export of its layout (ADR-004, decision 1): the boxes and names of its
 * elements. Upstream PlantUML has no such output.
 */
import type { XdotElement } from '../../core/xdot-export/xdot-picture.js';
import type { DescriptionNodeGeo } from './layout-helpers-types.js';

/**
 * The elements of a layout. A hidden element is laid out and not drawn (`SvekResult.java:82-91`,
 * `Cluster.java:300-302`), so it is left out, with what is inside it.
 */
export function xdotElementsOf(nodes: readonly DescriptionNodeGeo[]): XdotElement[] {
  return nodes
    .filter((node) => node.hidden !== true)
    .map(({ uid, path, x, y, width, height, children }) => ({
      uid,
      path,
      x,
      y,
      width,
      height,
      children: xdotElementsOf(children),
    }));
}
