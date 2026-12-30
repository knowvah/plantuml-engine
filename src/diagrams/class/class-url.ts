export interface UrlInfo {
  readonly url: string;
  readonly tooltip: string;
  readonly label: string;
}

/** `Url.java`'s ctor: `tooltip` defaults to `url` when omitted; `label`
 *  defaults to `url` when omitted OR empty. */
function buildUrl(url: string, tooltip: string | undefined, label: string | undefined): UrlInfo {
  return {
    url,
    tooltip: tooltip ?? url,
    label: label !== undefined && label.length > 0 ? label : url,
  };
}

/**
 * cdd-T34 (E14 `topurl`): `UrlBuilder#withTopUrl` (`core/url/UrlBuilder.ts:
 * 190-191`, `UrlBuilder.java:140-146`), applied here rather than imported
 * from that file — this task's own boundary is "only WIRE it in", i.e.
 * `UrlBuilder.ts` itself stays unedited, including not exporting a new
 * surface from it. The rule is one `if`, small enough to cite and apply
 * directly rather than grow that file's public API for a single caller.
 * `topurl === undefined` (no `skinparam topurl` declared) is a no-op,
 * matching upstream's `topurl == null` guard.
 */
export function applyTopUrl(url: string, topurl: string | undefined): string {
  if (topurl === undefined) return url;
  if (url.startsWith('http:') || url.startsWith('https:') || url.startsWith('file:')) return url;
  return topurl + url;
}

// `[[%s]*` / `[%s]*]]` -- START_PART / END_PART.
const START = String.raw`\[\[\s*`;
const END = String.raw`\s*\]\]`;

// 1. `[["quoted link"{tooltip} label]]` -- quoted link, optional tooltip,
//    optional label.
const QUOTED = new RegExp(`^${START}"([^"]+)"(?:\\s*\\{([^{}]*)\\})?(?:\\s([^\\s{}[\\]][^[\\]]*))?${END}$`);
// 2. `[[{tooltip}]]` -- tooltip only, url is empty.
const ONLY_TOOLTIP = new RegExp(`^${START}\\{(.*)\\}${END}$`);
// 3. `[[{tooltip} label]]` -- tooltip + label, url is empty.
const ONLY_TOOLTIP_AND_LABEL = new RegExp(`^${START}\\{([^{}]*)\\}\\s*([^\\s{}[\\]][^[\\]]*)${END}$`);
// 4. `[[link{tooltip}]]` -- bare (unquoted) link, mandatory tooltip, no label.
const LINK_TOOLTIP_NOLABEL = new RegExp(`^${START}([^\\s"{}[\\]]+?)\\s*\\{(.+)\\}${END}$`);
// 5. `[[link{tooltip} label]]` -- bare link, optional tooltip, optional label.
const LINK_WITH_OPTIONAL_TOOLTIP_WITH_OPTIONAL_LABEL = new RegExp(
  `^${START}([^\\s"[\\]]+?)(?:\\s*\\{([^{}]*)\\})?(?:\\s([^\\s{}[\\]][^[\\]]*))?${END}$`,
);

/**
 * Parses a `[[...]]` bracket (the FULL bracket text, including the double
 * brackets) into its `{url, tooltip, label}` triple, trying the 5
 * alternatives in upstream's exact order. Returns `undefined` when `raw`
 * matches none of them (malformed bracket content) -- mirrors `UrlBuilder
 * #getUrl` returning `null`.
 *
 * `topurl` (cdd-T34, optional) applies {@link applyTopUrl} to the url
 * capture group of the three alternatives that carry a real (non-empty)
 * url -- `ONLY_TOOLTIP`/`ONLY_TOOLTIP_AND_LABEL` never call it, matching
 * `UrlBuilder#getUrl`'s own two `new Url('', ...)` branches (java:114-116),
 * which never call `withTopUrl` either. Every EXISTING caller passes no
 * second argument (`topurl` stays `undefined`, a no-op via {@link
 * applyTopUrl}) -- this is a pure widening, zero behavior change for
 * member/note/namespace/relationship urls, which have no topurl available
 * at their own (parse-time) call sites in this port's architecture
 * (`layout.ts` applies it to classifier urls once `theme.topurl` is
 * resolved -- see that file's own call site).
 */
export function parseUrlBracket(raw: string, topurl?: string): UrlInfo | undefined {
  let m = QUOTED.exec(raw);
  if (m !== null) return buildUrl(applyTopUrl(m[1]!, topurl), m[2], m[3]);

  m = ONLY_TOOLTIP.exec(raw);
  if (m !== null) return buildUrl('', m[1], undefined);

  m = ONLY_TOOLTIP_AND_LABEL.exec(raw);
  if (m !== null) return buildUrl('', m[1], m[2]);

  m = LINK_TOOLTIP_NOLABEL.exec(raw);
  if (m !== null) return buildUrl(applyTopUrl(m[1]!, topurl), m[2], undefined);

  m = LINK_WITH_OPTIONAL_TOOLTIP_WITH_OPTIONAL_LABEL.exec(raw);
  if (m !== null) return buildUrl(applyTopUrl(m[1]!, topurl), m[2], m[3]);

  return undefined;
}

/**
 * Matches a single `[[...]]` bracket occurrence anywhere in a string (no
 * nested-bracket awareness, matching this port's existing pre-N15
 * `extractDecorations` convention) -- callers extract the match text and
 * hand it to {@link parseUrlBracket}.
 */
export const URL_BRACKET_RE = /\[\[[^\]]*\]\]/;
