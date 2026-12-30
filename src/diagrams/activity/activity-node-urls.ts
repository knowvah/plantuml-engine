/**
 * `FtileWithUrl#drawU` over the activity node stream: `ug.startUrl(url)`, the
 * wrapped tile's own drawing, `ug.closeUrl()` -- every node a walker marked with
 * the same `url` (`layout/tile-coordinates.ts#markUrl`) lands inside ONE `<a>`.
 * The raw `[[...]]` is resolved here, where the theme's `topurl` is known
 * (`UrlBuilder(skinParam.getValue("topurl"), STRICT)`, `CommandIf2.java:139-145`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/activitydiagram3/ftile/FtileWithUrl.java:56-60
 */
import type { UGraphic, UGraphicWithUrl } from '../../core/klimt/UGraphic.js';
import type { Theme } from '../../core/theme.js';
import { UrlBuilder } from '../../core/url/UrlBuilder.js';
import { UrlMode } from '../../core/url/UrlMode.js';
import type { ActivityNodeGeo } from './activity-geometry.types.js';

/** A link as `UGraphicSvg#startUrl` takes it. */
export interface DrawnUrl {
  readonly url: string;
  readonly tooltip: string;
}

export function drawnUrlOf(raw: string | undefined, theme: Theme): DrawnUrl | undefined {
  if (raw === undefined) return undefined;
  const url = new UrlBuilder(theme.topurl ?? null, UrlMode.STRICT).getUrl(raw);
  return url === null ? undefined : { url: url.getUrl(), tooltip: url.getTooltip() };
}

/** `drawOne` for every node in order; consecutive nodes sharing a `url` are drawn inside one link. */
export function drawUrlRuns(
  ug: UGraphic,
  nodes: readonly ActivityNodeGeo[],
  theme: Theme,
  drawOne: (node: ActivityNodeGeo) => void,
): void {
  const linked = ug as UGraphicWithUrl<DrawnUrl>;
  let i = 0;
  while (i < nodes.length) {
    const raw = nodes[i]!.url;
    let j = i + 1;
    if (raw !== undefined) while (j < nodes.length && nodes[j]!.url === raw) j++;
    const url = drawnUrlOf(raw, theme);
    if (url !== undefined) linked.startUrl?.(url);
    for (const node of nodes.slice(i, j)) drawOne(node);
    if (url !== undefined) linked.closeUrl?.();
    i = j;
  }
}
