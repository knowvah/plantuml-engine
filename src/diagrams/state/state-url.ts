/**
 * A state's or note's `[[...]]` link, built with the theme's `topurl` at layout as upstream builds it at the command.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandCreatePackageState.java:181-186
 */
import type { Theme } from '../../core/theme.js';
import { UrlBuilder } from '../../core/url/UrlBuilder.js';
import { UrlMode } from '../../core/url/UrlMode.js';
import type { State } from './ast.js';
import type { StateUrl } from './state-geo-types.js';

/** stdd T3d: `new UrlBuilder(skinParam.getValue("topurl"), UrlMode.STRICT).getUrl(urlString)`
 *  (`CommandCreatePackageState.java:181-186`, `CommandCreateState.java`) over the declaration's raw
 *  `[[...]]` token. `undefined` when the state has none or the token does not parse. */
export function stateUrlOf(state: Pick<State, 'url'>, theme: Pick<Theme, 'topurl'>): StateUrl | undefined {
  if (state.url === undefined) return undefined;
  const url = new UrlBuilder(theme.topurl ?? null, UrlMode.STRICT).getUrl(state.url);
  return url === null ? undefined : { url: url.getUrl(), tooltip: url.getTooltip() };
}
