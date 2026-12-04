/**
 * Relationship-endpoint identifier grammar (`CLASS_ID`) plus the two small
 * endpoint-string helpers built on it (`stripQuotes`, `splitEndpointPort`),
 * split out of class-relationship-parser.ts to keep that file under the
 * repo's 500-line-per-file cap (T4 Mechanism C, unknown-bucket-routing-repair)
 * — pure move for the helpers, no behavior change beyond the T4 fix itself
 * (see CLASS_ID's own doc comment below).
 */

// Atom charset is upstream getClassIdentifier()'s `[%pLN_$]+` — Unicode
// letter/number plus underscore and dollar (regex/Pattern2.java:56), NOT
// ASCII \w. Every regex built from this fragment needs the u flag.
const ID_ATOM = String.raw`[\p{L}\p{N}_$]+`;
// T4 Mechanism C (unknown-bucket-routing-repair): the inter-segment
// separator is a GENERIC character class upstream, not templated from the
// diagram's configured `namespaceSeparator` value at regex-build time --
// `CommandLinkClass.getSeparator()` = `SEPARATOR_CHAR_SINGLE` (`[^%pLN%s
// _$#\:{}<>%g]`, ANY single char that isn't an identifier char or a
// syntactically-reserved one) OR `SEPARATOR_CHAR_DOUBLE` (`\\{2}|::`)
// (`CommandLinkClass.java:81-95`), assembled into `getClassIdentifier()` =
// `SEP?ATOM(?:SEP ATOM)*` (`:177-178`). The diagram's ACTUAL configured
// separator only matters at SPLIT time (core
// `quarkInContext`, via `class-parse-entities.ts`/`class-ensure-classifier.ts`) -- the MATCHING grammar
// accepts whatever separator character the source actually used,
// generically, subsuming the previous `\.?` leading-root-marker special
// case (a bare `.` is just one instance of SEPARATOR_CHAR_SINGLE now, not a
// bespoke prefix).
const SEPARATOR_CHAR_SINGLE = String.raw`[^\p{L}\p{N}\s_$#:{}<>"']`;
const SEPARATOR_CHAR_DOUBLE = String.raw`\\\\|::`;
const ID_SEP = String.raw`(?:${SEPARATOR_CHAR_DOUBLE}|${SEPARATOR_CHAR_SINGLE})`;

/**
 * A relationship/lollipop endpoint identifier: a run of separator-joined
 * atoms, or a quoted display string. Exported so class-lollipop.ts
 * (CommandLinkLollipop's ENT1/ENT2) reuses the exact same identifier
 * grammar rather than a second, drifting copy. Every regex built from this
 * fragment needs the `u` flag (ID_ATOM/SEPARATOR_CHAR_SINGLE use `\p{}`).
 */
export const CLASS_ID = String.raw`${ID_SEP}?${ID_ATOM}(?:${ID_SEP}${ID_ATOM})*|"[^"]+"`;

/** Strip a single pair of surrounding double quotes, if present. */
export function stripQuotes(s: string): string {
  if (s.startsWith('"') && s.endsWith('"')) {
    return s.slice(1, -1);
  }
  return s;
}

/**
 * What a link endpoint's `::` port split asks of the diagram (`CommandLinkClass.java:316-321`): the quark already
 * named by the whole endpoint, and the core port split. The parser passes its `ClassDiagram` (cmc T10).
 */
export interface QuarkNames {
  firstWithName(name: string): unknown;
  getPortId(id: string): string | undefined;
  removePortId(id: string): string;
}

/**
 * A link endpoint with its `::port` split off as `CommandLinkClass#executeArg` does (`:303-321`): `cleanId` strips
 * the quotes, and only an endpoint containing `::` that names no existing quark is split, by the diagram's
 * `getPortId`/`removePortId` (which keep the whole id under `set separator ::`).
 * @see ~/git/plantuml/.../classdiagram/command/CommandLinkClass.java:303-321
 */
export function splitLinkEndpoint(endpoint: string, quarks: QuarkNames): { id: string; port?: string } {
  const raw = endpoint.startsWith('"') ? stripQuotes(endpoint) : endpoint;
  if (!raw.includes('::') || quarks.firstWithName(raw) !== undefined) return { id: raw };
  const port = quarks.getPortId(raw);
  return { id: quarks.removePortId(raw), ...(port !== undefined ? { port } : {}) };
}

/**
 * A note target with its `::member` split off: `note <pos> of Class::member` is a member tip
 * (`NameAndCodeParser.codeWithMemberForClass`, `CommandFactoryTipOnEntity`), split at the first `::`; the quotes
 * are stripped first.
 * @see ~/git/plantuml/.../command/note/CommandFactoryTipOnEntity.java:85-106
 */
export function splitEndpointPort(endpoint: string): { id: string; port?: string } {
  const raw = endpoint.startsWith('"') ? stripQuotes(endpoint) : endpoint;
  const sepIdx = raw.indexOf('::');
  if (sepIdx === -1) return { id: raw };
  return { id: raw.slice(0, sepIdx), port: raw.slice(sepIdx + 2) };
}
