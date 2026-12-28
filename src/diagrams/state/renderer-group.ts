/**
 * renderer-group.ts — mission G4 S1, mechanism 2: the per-element `<g
 * class="entity"|"start_entity"|"end_entity"|"link">` wrapper every jar
 * state-diagram fixture stamps around each drawn state/pseudostate/
 * transition (verified against `jocela-05-niba392`, `moleco-69-sida106`,
 * `bajelo-54-dixe684`, `cekolo-21-gini183` — see `plans/g4-state-svg/
 * ledger.md` S1 mechanism 2).
 *
 * A pure-string sibling of `class/renderer-group.ts` (G2 N2's own precedent
 * for this exact wrapper shape) — same reasoning: `state/renderer.ts` draws
 * every shape as a plain SVG string (`core/svg.ts` helpers), never through a
 * `UGraphic`, so this module duplicates only the OBSERVABLE shape
 * (`class`/`id` attribute names/values), not klimt's `UGroup` machinery.
 * `data-qualified-name`/`data-entity-1`/`data-entity-2`/`data-link-type`/
 * `data-source-line` never affect conformance (`tests/oracle/svg-
 * conformance/normalize.ts` strips every `data-*` attribute before
 * comparison) — populated here for upstream fidelity, not because the
 * census requires it. `data-source-line` is OMITTED entirely (this port's
 * state parser has no line-number tracking, same gap `class/renderer-
 * group.ts`'s own doc comment names).
 *
 * NOT wrapped at all — jar-verified via `cekolo-21-gini183` (every
 * pseudostate stereotype in one fixture): fork/join/syncBar bars and
 * history/deepHistory pseudostates draw as bare, unwrapped siblings (no
 * `<g>`, no id, no comment) — a genuinely different convention from
 * initial/final/normal/choice, which all DO wrap. See `renderer.ts
 * #wrapClassFor`'s own doc comment for the per-`StateKind` dispatch table.
 *
 * COMPOSITE class dispatch: a composite drawn as its own image (an autonom
 * composite, `InnerStateAutonom`) wraps `entity` via {@link wrapEntity} --
 * jar-verified `bajelo-54-dixe684`: `Track_FSM` (top-level, 2 children) and
 * `Track_FSM.Run.Do_Sector` (1 child) both wrap `entity`. A composite drawn as
 * a cluster (`Track_FSM.Run`) opens `class="cluster"`, which core's
 * `Cluster#drawU` writes (#302), not this module.
 *
 * @see plans/g4-state-svg/ledger.md (S1, mechanism 2)
 * @see plans/g6-cluster-geometry/decisions.md (D3)
 */
import type { StateUrl } from './state-geo-types.js';
import { group, linkWrap } from '../../core/svg.js';
import { escapeComment } from '../../core/svg-format.js';

/** Wraps a state/pseudostate's rendered body in the jar's `<g
 *  class="entity" data-qualified-name="..." id="...">` group — the
 *  `normal`/`json`/`choice`/composite ('entity'-wrapped, see module doc
 *  comment's composite class dispatch note) case. */
export function wrapEntity(qualifiedName: string, uid: string, inner: string): string {
  // SI-saea T3a/D2: raw -- `group()`'s `attrsFromRecord` now escapes.
  return group(inner, { class: 'entity', 'data-qualified-name': qualifiedName, id: uid });
}

/** Wraps an `initial` pseudostate in the jar's `<g class="start_entity"
 *  data-qualified-name="..." id="...">` group. */
export function wrapStartEntity(qualifiedName: string, uid: string, inner: string): string {
  return group(inner, { class: 'start_entity', 'data-qualified-name': qualifiedName, id: uid });
}

/** Wraps a `final` pseudostate in the jar's `<g class="end_entity"
 *  data-qualified-name="..." id="...">` group. */
export function wrapEndEntity(qualifiedName: string, uid: string, inner: string): string {
  return group(inner, { class: 'end_entity', 'data-qualified-name': qualifiedName, id: uid });
}

/** Parameter bundle for {@link wrapLink} — collapsed from 4 positional args
 *  into one object to stay inside this project's per-function param-count
 *  budget. */
export interface WrapLinkInfo {
  readonly from: string;
  readonly to: string;
  readonly uid: string;
  readonly fromUid: string;
  readonly toUid: string;
  /** `data-link-type`; a transition's is `dependency`, its one decor. */
  readonly linkType?: string;
  /** stdd T2b: `Link#commentForSvg` (`Link.java:117-119`) writes `reverse link` for `looksLikeRevertedForSvg`. */
  readonly reverse?: boolean;
  /** stdd T3d: the enclosing entity's open link -- `UComment` is drawn outside the line's group, so
   *  `SvgGraphics` writes it inside its own `<a>` (`SvgGraphics.java#addTopOpenedLinkIfNeeded`). */
  readonly activeUrl?: StateUrl;
  /** stdd T5a: `SvekResult.java:98` draws a hidden link through `UHidden`: the `UComment` is written
   *  (`AbstractUGraphic.java:128-129`, before the hidden check at `:141`), nothing else. */
  readonly hidden?: boolean;
}

/** Wraps a transition's rendered body in the jar's `<g class="link"
 *  data-entity-1="..." data-entity-2="..." id="..." data-link-type=
 *  "dependency">` group, preceded by `<!--link X to Y-->` — state
 *  transitions always resolve to the plain `ARROW`/`dependency` decor (no
 *  tail decor, no reversal question), unlike class's multi-decor edges. */
export function wrapLink(info: WrapLinkInfo, inner: string): string {
  const { from, to, uid, fromUid, toUid } = info;
  // SI-saea T3c/D8: `escapeComment` defangs `--`, as the jar's `XmlWriter.comment`.
  const word = info.reverse === true ? 'reverse link ' : 'link ';
  const comment = '<!--' + word + escapeComment(from) + ' to ' + escapeComment(to) + '-->';
  const commentMarkup = info.activeUrl === undefined ? comment : linkWrap(comment, info.activeUrl);
  if (info.hidden === true) return commentMarkup;
  return (
    commentMarkup +
    group(inner, {
      class: 'link',
      'data-entity-1': fromUid,
      'data-entity-2': toUid,
      id: uid,
      'data-link-type': info.linkType ?? 'dependency',
    })
  );
}
