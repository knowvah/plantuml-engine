/**
 * The link-filtering half of upstream's `SecurityUtils`.
 *
 * Upstream reads its one input, `PLANTUML_ALLOW_JAVASCRIPT_IN_LINK`, from the
 * process environment on every call (`SecurityUtils.java:197-200`). `src/`
 * cannot read `process.env`, so the value arrives as
 * `RenderOptions.allowJavascriptInLink` and is installed for the duration of
 * one synchronous SVG emission by {@link withAllowJavascriptInLink}.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/security/SecurityUtils.java
 */

/**
 * Whether `javascript:` links are emitted as written. Upstream default: false
 * (the env var is unset).
 *
 * Concurrency contract: module-level, but only ever changed inside
 * {@link withAllowJavascriptInLink}'s synchronous try/finally, and SVG
 * emission (`plugin.render` through `assembleSvg`) never awaits -- so two
 * renders cannot interleave between the set and the restore.
 */
let allowJavascript = false;

// Maintainer ruling 2026-12-07 (#334 review): mirror the jar. Only the javascript: scheme is neutralised in links
// (SecurityUtils.java:85-89,224-226); data: and vbscript: hrefs pass through to the SVG as they do on the jar, with no
// scheme allowlist and no RenderOptions field. Browsers block top-level navigation to data: URLs and vbscript: ran only
// in Internet Explorer, so this is not a live injection like the comment breakout (#311). Revisit only if untrusted
// diagram source is rendered into a context that honours those schemes.
/** @see ~/git/plantuml/.../security/SecurityUtils.java:224-226 */
function isJavascriptLink(url: string): boolean {
  return url
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .startsWith('javascript');
}

/** @see ~/git/plantuml/.../security/SecurityUtils.java:228-230 */
function allowJavascriptInLink(): boolean {
  return allowJavascript;
}

/**
 * True when `url` must not be emitted as a link target: a `javascript:` url
 * while the opt-in is off. The caller (`svg.ts#linkWrap`, upstream's
 * `SvgGraphics.LinkData` constructor) then emits `""` in its place.
 * @see ~/git/plantuml/.../security/SecurityUtils.java:85-89
 */
export function ignoreThisLink(url: string): boolean {
  if (!allowJavascriptInLink() && isJavascriptLink(url)) return true;
  return false;
}

/**
 * Run `emit` (a synchronous SVG emission) with the javascript-link opt-in set
 * to `allow`, restoring the previous value afterwards.
 */
export function withAllowJavascriptInLink<T>(allow: boolean, emit: () => T): T {
  const previous = allowJavascript;
  allowJavascript = allow;
  try {
    return emit();
  } finally {
    allowJavascript = previous;
  }
}
