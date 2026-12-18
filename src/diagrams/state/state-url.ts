/**
 * The `[[...]]` link of a state or a note, as layout and the renderer carry it.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandCreatePackageState.java:184-189
 */
import type { Url } from '../../core/url/Url.js';
import type { StateUrl } from './state-geo-types.js';

/**
 * What the layout keeps of an entity's `Url`, given by its declaration or a `url of X is` line (`CommandUrl.java:101-105`).
 * Read before the svek driver runs: `Entity#overrideImage` drops a group's url (`Entity.java:403`), after
 * `InnerStateAutonom`'s constructor took it (`InnerStateAutonom.java:101`).
 */
export function linkOf(url: Url | undefined): StateUrl | undefined {
  return url === undefined ? undefined : { url: url.getUrl(), tooltip: url.getTooltip() };
}
