/**
 * The keywords of an arrow's `[...]` style that ask for the label as a node, split out of `CommandLinkStateCommon` as
 * pure functions.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandLinkStateCommon.java:292-324, 369-379
 */

/** Draws the label as a node; also the skin parameter's one value that does. @see CommandLinkStateCommon.java:303, 308 */
export const NODE = 'node';
/** The per-transition opt-out. @see CommandLinkStateCommon.java:299 */
const NONODE = 'nonode';

/** An exact token match, so `node` never matches inside `nonode`. @see CommandLinkStateCommon.java:315-324 */
export function containsStyleKeyword(arrowStyle: string | undefined, keyword: string): boolean {
  if (arrowStyle === undefined) return false;
  return arrowStyle.split(/[,;]/).some((part) => part.trim().toLowerCase() === keyword);
}

/** `globalSetting` is the `statediagramedgelabelstyle` skin parameter. @see CommandLinkStateCommon.java:292-313 */
export function shouldUseNodeStyle(arrowStyle: string | undefined, globalSetting: string | undefined): boolean {
  if (containsStyleKeyword(arrowStyle, NONODE)) return false;

  if (containsStyleKeyword(arrowStyle, NODE)) return true;

  return globalSetting?.toLowerCase() === NODE;
}

/** The style without `node`, by upstream's three replacements. @see CommandLinkStateCommon.java:373-374 */
export function filterNodeKeyword(arrowStyle: string): string {
  return arrowStyle
    .replaceAll(/,?node,?/gi, '')
    .replaceAll(',,', ',')
    .replaceAll(/^,|,$/g, '');
}
