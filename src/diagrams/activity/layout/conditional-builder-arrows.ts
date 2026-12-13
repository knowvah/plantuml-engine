/**
 * How a branch's leading, trailing and parens arrows read as instructions, labels and colours, split out of
 * `conditional-builder.ts` (500-line cap, dss T4a).
 */
import type { ActivityIf, ActivityNode } from '../ast.js';
import { withEmptyBranchInColor, withInLabel } from './tile-layout-inlabel.js';
import type { PendingInLabel } from './tile-layout-inlabel.js';

/**
 * `Branch#isEmpty` is `InstructionList#isEmpty` (`Branch.java:210-212`), and `-> label;` / `-[#color]->` only set the
 * pending link rendering, never an instruction (`CommandArrow3.java:96-110`; `note-dispatch.ts#caseIsEmpty`): a branch
 * holding nothing else is empty.
 */
export function instructionsOf(nodes: readonly ActivityNode[]): readonly ActivityNode[] {
  return nodes.filter((n) => n.kind !== 'arrow-label');
}

/**
 * `Branch#isEmpty`, read off {@link instructionsOf}.
 * @see net/sourceforge/plantuml/activitydiagram3/Branch.java:210-212
 */
export function isEmptyBody(body: readonly ActivityNode[]): boolean {
  return instructionsOf(body).length === 0;
}

/**
 * The last `-> label;` before a branch's first instruction: its pending link rendering's display, which that
 * instruction takes as its in-link (`ActivityDiagram3.java:105-115`, `nextLinkRenderer()`). A branch with no
 * instruction has none: the label is still pending at the next `else`/`elseif`/`case`/`end…`, which makes it the
 * branch's special (`InstructionIf.java:165-167,183,196`; `InstructionSwitch.java:165-166`), not its display.
 */
export function leadingArrowLabel(body: readonly ActivityNode[]): string | undefined {
  if (isEmptyBody(body)) return undefined;
  let label: string | undefined;
  for (const n of body) {
    if (n.kind !== 'arrow-label') break;
    if (n.label !== '') label = n.label;
  }
  return label;
}

/**
 * `Branch#getDisplayPositive` (`Branch.java:231-239`): a branch whose first tile's in-link has a display draws that
 * instead of the `then (y)` / `else (n)` text, so `-> text;` before the first instruction relabels the branch.
 */
export function withBranchArrowLabels(node: ActivityIf): ActivityIf {
  const thenLabel = leadingArrowLabel(node.thenBranch) ?? node.thenLabel;
  const elseLabel = leadingArrowLabel(node.elseBranch) ?? node.elseLabel;
  return {
    ...node,
    ...(thenLabel !== undefined ? { thenLabel } : {}),
    ...(elseLabel !== undefined ? { elseLabel } : {}),
    elseIfBranches: node.elseIfBranches.map((e) => {
      const label = leadingArrowLabel(e.body) ?? e.label;
      return label === undefined ? e : { ...e, label };
    }),
  };
}

/**
 * `Branch#getInColor`, the colour of the connection from the condition to this branch, left on the tile's
 * {@link PendingInLabel} for `applyInColor` to read. In upstream's order: an empty branch answers its out-link, the
 * `trailing` arrow; then `labelColor`, the arrow in the branch's own parens (`labelPositive`); then the first tile's own
 * in-link, which the tile already carries. Mutates `tile` in place and returns it, as `withInLabel` does: pass a tile the
 * caller owns.
 *
 * `trailing` is `undefined` for a branch that `elseif` closes: only `else` and `endif` call `setInlinkRendering`
 * (`InstructionIf.java:172,197`), and `elseIf` sets `special` alone (`:183`).
 * @see net/sourceforge/plantuml/activitydiagram3/Branch.java:163-175
 */
export function withBranchInColor<T extends { inLabel?: PendingInLabel | undefined }>(
  tile: T,
  body: readonly ActivityNode[],
  trailing: PendingInLabel | undefined,
  labelColor: string | undefined,
): T {
  if (isEmptyBody(body)) return withEmptyBranchInColor(tile, trailing);
  if (labelColor === undefined) return tile;
  return withInLabel(tile, { ...(tile.inLabel ?? { label: '' }), color: labelColor });
}
