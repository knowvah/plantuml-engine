/**
 * The `DescriptiveLink` half of `ast.ts`, split out (a pure move) to keep that file under the 500-line cap when
 * dei T2b added `DescriptiveNode.leafType`; `ast.ts` re-exports both names, so every import path is unchanged.
 */
import type { Link } from '../../core/abel/Link.js';
import type { Style } from '../../core/style/Style.js';

// ---------------------------------------------------------------------------
// Link
// ---------------------------------------------------------------------------

export type DescriptiveLinkStyle = 'solid' | 'dashed' | 'dotted' | 'bold';

/**
 * A link as the parse kept it beside its core `Link`. Drawing and layout read the core link (`link`); the written
 * fields (`label`, `firstLabel`, `secondLabel`, `tailDecor`, `headDecor`, `arrowHead`, `thicknessOverride`,
 * `colorOverride`, `stereotypeIsLinkLabel`) are the form the hand-built test ASTs use, which
 * `tests/helpers/description-model.ts` turns back into link-line groups.
 */
export interface DescriptiveLink {
  from: string;
  to: string;
  /**
   * The line of the caller's document that made the link, from 0 (`ParseState.line`). The xdot output reads it
   * (#422). Port-only: upstream gives the link the line's `LineLocation` (`CommandLinkElement.java:351`).
   */
  line?: number;
  label?: string;
  /** Stripped from <<...>> either PRE-colon (`A --> B<<tag>>`, attached
   *  directly to an endpoint token -- style-selector/`remove` input ONLY,
   *  see `stereotypeIsLinkLabel`) or POST-colon-embedded (`A --> B :
   *  <<include>>`) in the link label. */
  stereotype?: string;
  /**
   * G1 I5e: true ONLY when `stereotype` came from the POST-colon-embedded
   * form (`: <<include>>` / `: text <<foo>>`, via `extractLinkStereotype`)
   * -- the ONE shape upstream actually draws as a visible edge `«tag»`
   * guillemet label (jar-verified `usecase/cevuji-49-bile305`). The
   * PRE-colon form (`CommandLinkElement`'s `STEREOTYPE` regex group,
   * attached directly after `ENT2` with no colon) feeds ONLY
   * `link.setStereotype()` for `getDefaultStyleDefinition(stereotype)`
   * (arrow skinparam/style-selector resolution, `svek/SvekEdge.java:289,
   * 817,875` -- unbuilt in this port, I2's ledgered "ArrowFont*" gap) and
   * `Link.isRemoved()`'s stereotype-removal match
   * (`abel/Link.java:492-498`) -- it is NEVER drawn as edge text upstream
   * (`CommandLinkElement.java`'s `Labels` class, which builds the real DOT
   * label, never reads the `STEREOTYPE` regex group at all). Absent
   * (`undefined`) means the pre-colon/style-only case -- `remove
   * <<stereotype>>` (`removeMatchingLinks`, element-grammar.ts) matches on
   * `stereotype` UNCONDITIONALLY regardless of this flag, faithfully
   * mirroring `Link.isRemoved()`'s own syntax-origin-blind match. */
  stereotypeIsLinkLabel?: true;
  /**
   * `remove <<stereotype>>` marker whose pattern matched THIS link's own
   * `stereotype` (exact match; single-label only -- this port's `stereotype`
   * field has no `Stereotype#getMultipleLabels()` composite equivalent).
   * Upstream `Link.isRemoved()` (net/sourceforge/plantuml/abel/Link.java
   * :492-498) checks this INDEPENDENTLY of `cl1.isRemoved() || cl2.isRemoved()`
   * -- a stereotyped link is dropped from DOT emission even when both
   * endpoints survive, and an untagged sibling link between the same two
   * endpoints is unaffected. `isStereotypeRemoved` (net/atmp/CucaDiagram.java
   * :739-745) folds the SAME `removed` HideOrShow list used for entities,
   * matched via `HideOrShow.isApplyable(Stereotype)` (HideOrShow.java:71-75).
   * A lazy marker like `DescriptiveNode.removed` -- set/cleared eagerly by
   * `removeMatchingLinks` at command-execution time (see that function's
   * doc for why eager evaluation is equivalent here); filtered out only at
   * DOT-edge build time (`Link#isRemoved`).
   * @see plans/description-dot-100/decision-journal.md (I3)
   */
  removed?: true;
  /**
   * Upstream `Link.getLength()` — the count of '-'/'.' characters in the
   * arrow token (`->` = 1, `-->` = 2, `->>` = 1, `--` = 2, `..` = 2, `.>` = 1,
   * `..>` = 2). Drives SvekEdge.isHorizontal() (length === 1) and therefore
   * whether a labeled link's dzeta contributes to nodesep or ranksep.
   *
   * CommandLinkElement.executeArg: when the resolved direction is LEFT or
   * RIGHT the upstream "queue" collapses to "-" (length 1, minlen 0);
   * otherwise length is the full BODY1+BODY2 character count.
   */
  length: number;
  /**
   * Upstream CommandLinkElement FIRST_LABEL / SECOND_LABEL — qualifier
   * labels attached to the tail (ENT1-side) / head (ENT2-side) end of the
   * link, e.g. `a "1" --> "0..*" b`. Swapped along with from/to whenever the
   * link is inverted (explicit `left`/`up` direction — see `length` above).
   */
  firstLabel?: string;
  secondLabel?: string;
  /** The pre-colon `<<a>><<b>>` run whole: `Stereotype.build(arg.get("STEREOTYPE"))`, every label signs the arrow style. */
  stereotypeRun?: string;
  /** `<style>` blocks executed before this link's line: its `Link#getStyleBuilder` (`CommandLinkElement.java:351`). */
  styleGeneration?: number;
  /** `getDefaultStyleDefinition(stereotype).getMergedStyle(link.getStyleBuilder())` (`SvekEdge.java:843-846,899-900`). */
  arrowStyle?: Style;
  /** cmde D4: the core link this record projects; set when `addLink` keeps it. */
  link?: Link;
  /** `CucaNote#getColors()` of the `note on link`, the plain `#color` form: the drawn polygon's fill. */
  linkNoteColor?: string;
}
