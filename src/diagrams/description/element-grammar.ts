/**
 * Element-declaration helpers split out of parser.ts to stay under 500 lines
 * (CommandCreateElementFull.java, net.sourceforge.plantuml.descdiagram
 * .command) — the bracket-shorthand declaration form and the id/tag-based
 * `remove`/`hide`/`show` (CommandRemoveRestore.java, HideOrShow.java)
 * helpers. Pure logic only; `parser.ts` owns all state mutation (declareNode,
 * containerStack, etc).
 *
 * The keyword-LESS declaration forms (`"quoted"`, `User <<st>>`,
 * `Admin as :Main Admin:`, `CODE as "quoted display"`) moved to
 * `element-grammar-nosymbol.ts` when this file reached the same 500-line cap
 * — they are one upstream regex alternation and must be read together.
 */

import type { DescriptiveLink, DescriptiveNode } from './ast.js';
import {
  cleanId,
  extractColor,
  extractNodeStereotype,
  resolveNewlineEscapes,
  extractUrlToken,
} from './parse-helpers.js';

// ---------------------------------------------------------------------------
// Bracket shorthand: [Name] [as Alias] [<<stereotype>>] [#color]
// ---------------------------------------------------------------------------

/** Alias suffix in bracket shorthand: `as Alias [rest]` */
const RE_BRACKET_ALIAS = /^as\s+(\S+)(.*)?$/i;

export interface BracketDeclaration {
  id: string;
  display: string;
  stereotype?: readonly string[];
  color?: string;
  /** Raw `[[url]]` token (D4); the layout seam builds the Url. */
  url?: string;
}

/** Imperative assignment satisfies exactOptionalPropertyTypes (spreading
 *  `{ stereotype: undefined }` is not allowed for `stereotype?: readonly
 *  string[]`). */
function buildBracketDeclaration(
  id: string,
  display: string,
  stereo: { stereotype?: readonly string[] | undefined },
  color: string | undefined,
  url: string | undefined,
): BracketDeclaration {
  const decl: BracketDeclaration = { id, display };
  if (stereo.stereotype !== undefined) decl.stereotype = stereo.stereotype;
  if (color !== undefined) decl.color = color;
  if (url !== undefined) decl.url = url;
  return decl;
}

/**
 * `[Name]` standalone declaration (CommandCreateElementFull, codeChar `[`
 * branch): `bracketName` is the display default; an `as Alias` suffix
 * overrides the id. `<<stereotype>>`/`#color` may appear on EITHER side of
 * `as alias` -- upstream's "CODE, STEREOTYPE, as, DISPLAY" alternative
 * (getRegexConcat:95-100, the CODE3 branch) places the stereotype BEFORE
 * `as`, while the generic trailing `StereotypePattern.optional("STEREOTYPE")`
 * (:110) accepts one AFTER the alias too. Stripping stereotype/color from
 * the WHOLE `extra` string first (both helpers scan for their pattern
 * wherever it occurs, not just at the start) before matching `as alias`
 * handles both positions uniformly — mirroring parseNameSection's order,
 * which already gets this right for keyword-prefixed declarations. Trying
 * the alias match FIRST (the previous order) required `as` to be the very
 * first token, so a leading `<<stereotype>>` blocked the alias entirely and
 * silently discarded it (zozutu-82-pupa220).
 */
export function parseBracketDeclaration(bracketName: string, rawExtra: string): BracketDeclaration {
  let extra = rawExtra.trim();
  const stereo: { stereotype?: readonly string[] | undefined } = {};
  let color: string | undefined;
  // UrlBuilder.OPTIONAL (CommandCreateElementFull.java:113), captured raw.
  const url = extractUrlToken(extra);
  const sr = extractNodeStereotype(extra);
  if (sr !== undefined) {
    stereo.stereotype = sr.stereotypes;
    extra = sr.remainder.trim();
  }
  const cr = extractColor(extra);
  if (cr !== undefined) {
    color = cr.color;
    extra = cr.remainder.trim();
  }
  let id = bracketName;
  const aliasMatch = RE_BRACKET_ALIAS.exec(extra);
  if (aliasMatch !== null) id = aliasMatch[1]!.trim();
  // G1 I5c: CommandCreateElementFull.executeArg:311/321 runs the
  // quote-strip + `Display.getWithNewlines` unconditionally on `display`
  // regardless of which CODE alternative matched -- `parseNameSection`'s
  // branches all reach this via `finalizeDisplay`, but this bracket-
  // shorthand path never did. `id` stays raw (cleaned only, same as
  // `parseNameSection`'s own "final id... always run through cleanId"
  // discipline) -- upstream's `quark.getName()` never passes through
  // `Display.getWithNewlines` either (see `finalizeDisplay`'s own doc
  // comment).
  //
  // S1L-d: the quote-strip half of `finalizeDisplay` must NOT run here.
  // Upstream's `eventuallyRemoveStartingAndEndingDoubleQuote` (java:311)
  // sees the display with its BRACKETS still attached (`["x"]`), so the
  // first char is `[`, not a quote, and the strip no-ops; the bracket
  // wrapper comes off afterwards, leaving any quotes as literal content.
  // `bracketName` here is ALREADY unbracketed, so passing it through
  // `stripFullWrap` would strip a quote pair upstream keeps. Jar-verified:
  // `[plain]` draws `plain`, `["quoted"]` draws `"quoted"`, while the
  // ordinary quoted forms (`component "cq"`, `component cq2 as "dq"`) do
  // strip. Only the newline-escape half applies.
  return buildBracketDeclaration(cleanId(id), resolveNewlineEscapes(bracketName), stereo, color, url);
}

// ---------------------------------------------------------------------------
// `remove <id>` / `remove $tag` (CommandRemoveRestore.java `WHAT` group)
// ---------------------------------------------------------------------------

/** Splice a single already-resolved node out of its recorded parent array. */
/** Apply `remove`/`restore` to one node — upstream's lazy marker, NOT a
 *  splice (CucaDiagram.isRemoved is evaluated at print time; the entity
 *  stays in the diagram for magma chaining and the degenerate count). */
function setRemoved(node: DescriptiveNode, removed: boolean): void {
  if (removed) node.removed = true;
  else delete node.removed;
}

/**
 * Simple-identifier, Stereotag (`$tag`), wildcard (`*`), and stereotype
 * (`<<...>>`) `WHAT` forms (HideOrShow.java:53-69's `isApplyable(Entity)`
 * dispatch). `@unlinked` is handled separately by the caller (command-
 * table.ts's rule 3b matches it before ever calling this function; see
 * `ast.ts#DescriptionDiagramAST.removeUnlinked`'s doc). A LAZY marker per
 * node (CucaDiagram.isRemoved is evaluated at print time) — every matching
 * node currently in `nodesById` gets its `removed` flag set/cleared, but no
 * node is spliced out of its parent array; empty-container-as-leaf demotion
 * happens later, at layout time, over the removal-FILTERED view (core
 * `GraphvizImageBuilder.ts#printGroups`).
 *
 * `HideOrShow#isApplyableTag` matches a `$`-prefixed `what` against every
 * entity carrying that Stereotag — `remove $a` can remove several entities
 * in one line, same as `*` and `<<stereotype>>`.
 *
 * Stereotype form (HideOrShow.java:60-61,88-97 `isApplyableStereotype`):
 * matches if ANY of the node's stereotype labels equals `pattern` (no `*`
 * wildcard inside the pattern — HideOrShow.match:113-119's wildcard branch
 * is unexercised by this port's corpus and stays unported), mirroring
 * `isApplyableStereotype`'s own `for (String label :
 * stereotype.getMultipleLabels())` loop (G1 I5b — `DescriptiveNode
 * .stereotype` widened to `readonly string[]`). See `removeMatchingLinks`
 * below for the sibling mechanism that applies the SAME stereotype pattern
 * to LINKS (Link.isRemoved, independent of this function, single-label
 * only — `DescriptiveLink.stereotype` stays a single string, no corpus
 * fixture exercises a multi-stereotype link).
 */
export function removeMatching(what: string, nodesById: Map<string, DescriptiveNode>, removed = true): void {
  // #lizard forgives -- pre-existing violation (CCN 11 vs. this repo's 10),
  // unchanged by the S1L-c RE_BARE_QUOTED_DECL edit above; the hook re-flags
  // it on any touch of this file. Each branch is one independent `remove`
  // selector form (`*`, `$tag`, `<<stereo>>`, plain id) with no shared logic
  // to extract.
  if (what === '*') {
    for (const node of nodesById.values()) setRemoved(node, removed);
    return;
  }
  if (what.startsWith('$')) {
    const tag = what.slice(1);
    for (const node of nodesById.values()) {
      if (node.tags?.includes(tag) === true) setRemoved(node, removed);
    }
    return;
  }
  if (what.startsWith('<<') && what.endsWith('>>')) {
    const pattern = what.slice(2, -2).trim();
    for (const node of nodesById.values()) {
      if (node.stereotype?.includes(pattern) === true) setRemoved(node, removed);
    }
    return;
  }
  const node = nodesById.get(what);
  if (node !== undefined) setRemoved(node, removed);
}

/**
 * `Link.isRemoved()` (net/sourceforge/plantuml/abel/Link.java:492-498): a
 * link carrying a `<<stereotype>>` whose pattern is `remove`d is dropped
 * from DOT emission INDEPENDENTLY of its endpoints — `cucaDiagram
 * .isStereotypeRemoved(stereotype)` (CucaDiagram.java:739-745) folds the
 * SAME `removed` HideOrShow list as `removeMatching` above, matched via
 * `HideOrShow.isApplyable(Stereotype)` (HideOrShow.java:71-75), which —
 * unlike `isApplyable(Entity)` — returns `false` for every non-stereotype
 * `what` shape (id / `$tag` / `*` never touch a Link; only the `<<...>>`
 * form does). Exact match only, same scope line as `removeMatching`'s
 * stereotype branch (no `*` wildcard inside the pattern, no composite
 * multi-label match). A lazy per-link marker (`DescriptiveLink.removed`),
 * filtered out only at DOT-edge build time (`Link#isRemoved`) — an
 * untagged sibling link between the same two endpoints is unaffected.
 */
export function removeMatchingLinks(what: string, links: readonly DescriptiveLink[], removed = true): void {
  if (!(what.startsWith('<<') && what.endsWith('>>'))) return;
  const pattern = what.slice(2, -2).trim();
  for (const link of links) {
    if (link.stereotype === pattern) {
      if (removed) link.removed = true;
      else delete link.removed;
    }
  }
}
