/**
 * `Ports` production for the class engine's `RECTANGLE_HTML_FOR_PORTS` leaves —
 * the DOT-input half of `SvekNode#appendLabelHtmlSpecialForLink`'s
 * `((WithPorts) image).getPorts(stringBounder)` call
 * (svek/SvekNode.java:269).
 *
 * Upstream reaches the bands through the live `TextBlock` tree: `TextBlockMap`
 * reports one band per data row (`cucadiagram/TextBlockMap.java:93-105`) and
 * the enclosing `TextBlockVertical`/`TextBlockMarged` wrappers translate them
 * down by the title height (`klimt/shape/TextBlockMarged.java#getPorts`).
 *
 * The `Ports` model itself is NOT re-implemented here: ids come from the
 * ported `Ports#encodePortNameToId` (`core/svek/Ports.ts`), whose md5 output is
 * jar-verified against the oracle DOT for `method3`, `__method1__`, `method2`,
 * `USA` and `3`.
 *
 * A `map`'s and a `json`'s bands are core's (`TextBlockMap#getPorts`, `TextBlockCucaJSon#getPorts`).
 */

import type { ClassifierKind, Member } from './ast.js';
import { formatMemberText, type MeasuredClassifier } from './class-layout-helpers.js';
import { formatObjectMemberText } from './class-object-fields.js';
import { Ports } from '../../core/svek/Ports.js';
import { MethodsOrFieldsArea } from '../../core/cucadiagram/MethodsOrFieldsArea.js';
import type { Elected } from '../../core/cucadiagram/Elected.js';
import { enhancedBodyPorts } from './class-body-enhanced-ports.js';

/**
 * T2 (SI17): adapts the publish-only `MeasuredClassifier.portMemberSections`
 * (`class-layout-generic-classifier.ts#buildNormalClassifierResult`, and for
 * an object leaf `class-object-sizing.ts#buildFieldBasedObjectGeo`) into
 * `classPorts`' own `PortRowCompartmentInput[]` shape, fields compartment
 * first then methods (`classPorts`' own doc comment / `BodierLikeClassOr
 * Object#getBody`'s `mergeTB` order). A `undefined` compartment (SUPPRESSED,
 * see `portMemberSections`'s doc comment) is OMITTED entirely, not passed as
 * an empty one -- an omitted compartment contributes no `SECTION_MARGIN*2`
 * floor at all, matching `fieldsH`/`methodsH` being 0 rather than 8.
 *
 * ADR-5, load-bearing: `text` is ALWAYS recomputed fresh from the member
 * object by {@link electionTextFor} -- NEVER `FlatMemberRows.texts`, which
 * carries the visibility char whenever the caller measured with `noIcon`
 * (`classAttributeIconSize 0`, `computeMemberSectionsGeo`'s own
 * `formatMemberText(m, noIcon)` call). The election's input text and the
 * member's RENDERED row text are two independently-resolved upstream calls
 * (`MethodsOrFieldsArea.java`'s `convert` vs. `createTextBlock`), and only
 * the former may reach `classPorts`.
 */
function toPortCompartments(
  sections: NonNullable<MeasuredClassifier['portMemberSections']>,
  electionText: (member: Member) => string,
): PortRowCompartmentInput[] {
  const compartments: PortRowCompartmentInput[] = [];
  for (const section of [sections.fields, sections.methods]) {
    if (section === undefined) continue;
    compartments.push({
      members: section.members.map((member, i) => ({
        text: electionText(member),
        height: section.builds[i]!.height,
      })),
    });
  }
  return compartments;
}

/** SI20 ADR-2: the election's input is upstream's `Member.getDisplay(false)`,
 *  and this port reconstructs that from the PARSED member with a different
 *  function per parser -- `formatMemberText` for the class family
 *  (`name: type`, `class-member-parser.ts`) and `formatObjectMemberText` for
 *  an object leaf (`name = type`, plus G3/O4's `\t` unescape,
 *  `class-object-commands.ts#parseObjectField`). Upstream needs only one
 *  because it never re-splits the line -- `Member#getDisplay` returns the
 *  stored display verbatim (`cucadiagram/Member.java:146-155`) -- so the
 *  reconstructor here must match the parser that ran. T0 jar-verified the
 *  object one against `getDisplay(false)` on a visibility-char control.
 *  Picking the wrong one does NOT fail loudly: it silently elects a different
 *  row, which is why `class-object-row-ports.test.ts` carries a purpose-built
 *  `\t` control (rozuxo's bare-word members cannot tell the two apart).
 *
 *  Its caller (`class-leaf-image.ts`) asks for the `LIKE_CLASS_KINDS` and `object` only: a kind added there
 *  without a branch here would silently take the class reconstructor, the defect SI20's T2 shipped and caught. */
function electionTextFor(kind: ClassifierKind): (member: Member) => string {
  return kind === 'object' ? formatObjectMemberText : (member) => formatMemberText(member, false);
}

/** ADR-4 continued: `classPorts` returns `[]` when every member loses its
 *  election (`bicabi-42-coto932`'s zero-election control) -- `[]` is still
 *  PRESENT, so the emitter still draws the one-trailer-row table. */
export function classFamilyPorts(
  measured: MeasuredClassifier,
  portShortNames: ReadonlySet<string>,
  kind: ClassifierKind,
): Ports {
  // CDD B7FU-R2 item (a): `classPorts`'s compartment formula does not
  // apply to an enhanced body (`class-body-enhanced-ports.ts`'s doc).
  if (measured.enhancedPortRows !== undefined) {
    return enhancedBodyPorts(measured.enhancedPortRows, portShortNames);
  }
  const compartments =
    measured.portMemberSections !== undefined
      ? toPortCompartments(measured.portMemberSections, electionTextFor(kind))
      : [];
  return classPorts(compartments, portShortNames, measured.portMemberSections?.headerHeight ?? 0);
}

// ---------------------------------------------------------------------------
// T1 (SI17): class port-band PRODUCER. ADR-1 (`plans/si17-class-row-ports/decision-journal.md`'s
// T0 entry): a class's bands come off the upstream `EntityImageClass
// #getPorts` -> `MethodsOrFieldsArea#getPorts` BLOCK-TREE composition, not
// `mapPorts`' flat `dividerYs` recipe above -- `MeasuredClassifier
// .dividerYs` is the COMPARTMENT separator list for a class (`[32,68]` for a
// 5-row class), not one entry per row as it is for a `map`, so that recipe
// drops or misplaces every class band it touches (T0's measured table).
//
// `classPorts` below takes the per-member heights as an EXPLICIT parameter
// (`PortRowCompartmentInput`), read off `MeasuredClassifier.portMemberSections`.
// ---------------------------------------------------------------------------

/**
 * One member row's producer-facing input -- the per-member terms the
 * block-tree frame needs.
 */
export interface PortRowMemberInput {
  /**
   * ADR-5: the election's input text is upstream's `Member.getDisplay(false)`
   * -- the display form WITHOUT the visibility character, even when the row
   * itself RENDERS with one. T2 must supply `formatMemberText(member, false)`
   * (`class-layout-helpers.ts:145`'s `keepVisibilityChar` default), NEVER
   * `ClassifierGeo.rows[i].text` (`class-member-rows.ts:180,203`), which
   * carries the char whenever `member.visibilityExplicit` is true. Drift
   * here does not fail loudly -- it silently elects a DIFFERENT row.
   * @see ~/git/plantuml/.../cucadiagram/MethodsOrFieldsArea.java:213-217 (convert)
   */
  readonly text: string;
  /**
   * This member's own measured content height -- T2 must supply the SAME
   * `MemberRowBuild.height` value `class-member-rows.ts:182,201` already
   * reads into its `rowTop` accumulator and then discards.
   * @see ~/git/plantuml/.../cucadiagram/MethodsOrFieldsArea.java:201-208 (dim.getHeight())
   */
  readonly height: number;
}

/**
 * One fields-or-methods compartment, in `BodierLikeClassOrObject#getBody`'s
 * `mergeTB(fields, methods)` order (fields first, methods second) --
 * `~/git/plantuml/.../cucadiagram/BodierLikeClassOrObject.java:237-249`.
 * `classPorts` composes however many compartments it is given the SAME
 * way `TextBlockVertical#getPorts`'s child loop does
 * (`~/git/plantuml/.../klimt/shape/TextBlockVertical.java:107-118`), so a
 * caller with one compartment or more than two is handled identically.
 */
export interface PortRowCompartmentInput {
  readonly members: readonly PortRowMemberInput[];
}

/**
 * `TextBlockUtils.withMargin(area, 6, 4)`'s top/bottom margin term (4) --
 * `TextBlockMarged#getPorts`'s `translateY(top)` (`~/git/plantuml/.../
 * klimt/shape/TextBlockMarged.java:100-102`), fed by `withMargin`'s own
 * `top = marginY` assignment (`~/git/plantuml/.../klimt/shape/
 * TextBlockUtils.java:64-69`). The SAME upstream value `class-member-
 * rows.ts`'s (unexported) `SECTION_MARGIN_TOP`/half of `EMPTY_SECTION_
 * HEIGHT` (8 = 4+4) already establishes for that file's own margin-only
 * empty-compartment floor -- redeclared locally rather than imported
 * because this task's write-set may not touch `class-member-rows.ts`.
 */
const SECTION_MARGIN = 4;

/**
 * `MethodsOrFieldsArea#getElected`/`#sortBySize` (java:180-192,219-236;
 * ported in full at `core/cucadiagram/MethodsOrFieldsArea.ts:219-274`) are
 * this producer's REQUIRED election mechanism -- never reimplemented here.
 * Constructing a real `MethodsOrFieldsArea` instance needs a `Display`/
 * `Entity`/`StringBounder` this seam does not have (see the plumbing-
 * constraint note above), so both ported methods are invoked directly
 * against the class's OWN `.prototype` object as the method receiver.
 * This is sound because BOTH methods are pure over their own parameters --
 * confirmed by reading the bodies, not assumed: `sortBySize` sorts a COPY
 * of its input and touches no field; `getElected` calls only
 * `this.getScore(cs, shortName)`, and `getScore` reads only its own two
 * parameters. Supplying `MethodsOrFieldsArea.prototype` as `this` gives
 * `getElected`'s internal `this.getScore` call exactly what it dereferences
 * (the sibling method itself, found directly ON that prototype object) --
 * no different from a real instance for this call, since no instance field
 * is ever read. `getElected` is invoked through its normal PUBLIC method
 * syntax; `sortBySize` is private (upstream and here), so its call site
 * narrows the prototype to that one method's own signature rather than
 * casting to `any`.
 */
function electedFor(memberText: string, sortedShortNames: readonly string[]): Elected | null {
  return MethodsOrFieldsArea.prototype.getElected(memberText, sortedShortNames);
}

/** @see {@link electedFor}'s doc comment -- same reuse rationale, for the
 *  private `sortBySize` half of the election. */
function sortShortNamesBySize(shortNames: Iterable<string>): string[] {
  const proto = MethodsOrFieldsArea.prototype as unknown as {
    sortBySize(all: Iterable<string>): string[];
  };
  return proto.sortBySize(shortNames);
}

/**
 * The port bands of a class/interface/enum/... leaf's body (ADR-1, block
 * tree) -- `EntityImageClass#getPorts` -> `MethodsOrFieldsArea#getPorts`,
 * composed exactly as T0 measured it:
 *
 * `position = headerHeight + Σ(prior compartments' FULL margined height) +
 * SECTION_MARGIN + Σ(prior members' own height, SAME compartment)`
 *
 * | Layer | behavior | `file:line` |
 * |---|---|---|
 * | `EntityImageClass` | `body.getPorts().translateY(dimHeader.getHeight())` | `svek/image/EntityImageClass.java:247-253` |
 * | `TextBlockVertical` | per-child `translateY(y)`, `y += child's OWN full height` | `klimt/shape/TextBlockVertical.java:107-118` |
 * | `TextBlockLineBefore` | pass-through, no translate | `klimt/shape/TextBlockLineBefore.java:103-107` |
 * | `TextBlockMarged` | `translateY(top)`, `top = SECTION_MARGIN` | `klimt/shape/TextBlockMarged.java:100-102` |
 * | `MethodsOrFieldsArea` | `y` accumulates each member's own height | `cucadiagram/MethodsOrFieldsArea.java:194-211` |
 *
 * A compartment's FULL margined height is `SECTION_MARGIN * 2 +
 * Σ(member heights)` -- the same margin-only floor `class-member-rows.ts`'s
 * `EMPTY_SECTION_HEIGHT` (8 = 4+4) already establishes for an EMPTY
 * compartment, so an empty leading compartment still pushes the next one
 * down by 8, matching `BodierLikeClassOrObject#getBody` always building
 * BOTH compartments even when one has zero members.
 *
 * ADR-4: the shape flip is on `portShortNames.size > 0`, NOT on this
 * function's return -- a classifier with declared port names whose every
 * member loses its election still returns `[]` here, and the CALLER (not
 * this function) must still flip the node to `RECTANGLE_HTML_FOR_PORTS`.
 *
 * Jar-verified against T0's three oracle controls (`plans/si17-class-row-
 * ports/decision-journal.md`): `dekaba-54-fafi485` (single compartment, one
 * elected member: 36/14), the authored `fm-both` fixture (fields `field2`
 * 50/14, methods `method1` 72/14 -- the methods compartment correctly
 * carries the whole fields compartment's height), and `xefeme-77-fagu709`
 * (two elected members in one compartment: 36/14, 50/14).
 */
export function classPorts(
  compartments: readonly PortRowCompartmentInput[],
  portShortNames: Iterable<string>,
  headerHeight: number,
): Ports {
  const sortedShortNames = sortShortNamesBySize(portShortNames);
  const ports = new Ports();
  if (sortedShortNames.length === 0) return ports;

  let compartmentTop = headerHeight;
  for (const compartment of compartments) {
    let memberTop = compartmentTop + SECTION_MARGIN;
    let contentHeight = 0;
    for (const member of compartment.members) {
      const elected = electedFor(member.text, sortedShortNames);
      if (elected !== null) {
        ports.add(elected.getShortName(), elected.getScore(), memberTop, member.height);
      }
      memberTop += member.height;
      contentHeight += member.height;
    }
    compartmentTop += SECTION_MARGIN * 2 + contentHeight;
  }

  return ports;
}
