/**
 * Authored `state-style` gate (ssq T3, issue #306 and its members #292, #238, #244, #243): a state image's style is the
 * merged style of its upstream query, read through the entity (`EntityImageStateCommon.java:63,91-108`,
 * `EntityImagePseudoState.java:72-94`, `EntityImageDeepHistory.java:48`, `Cluster.java:288-298`,
 * `SvekEdge.java:816-821`, `EntityImageTransitionLabel.java:65-70`), and a state command reads its `<<…>>` groups
 * whole through the core `Stereogroup` (`CommandCreateState.java:230`, `Stereogroup.java:76-79,163-213`).
 * Rows are exactly the `.puml` files under `tests/fixtures/state-style/`: upstream's six
 * `vega/nonreg/group2681/*.puml` under their own names, the issue repros (`m<issue>_*`), and `probe_*` rows for what
 * they do not cover. Each has its jar `.svg` beside it (`scripts/oracle-render.sh`).
 *
 * - A ZERO row renders at 0 diffs, or is an error pair (error-page geometry is never compared).
 * - An OPEN row's diff count never rises, and its `reason` names the member issue and mechanism that hold it.
 *
 * Measured by `style-error-pair.ts` (the survey's render options, the fixture's file name as `filename`).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { measureStyleRow } from './style-error-pair.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/state-style');

/** Rows at 0 diffs, or an error pair. */
const ZERO: readonly string[] = [
  'probe_composite_description',
  // 2026-11-28 ssq T4 (#243): `<<deepHistory>>` names no leaf type (Stereogroup.java:113-138), a plain state.
  'probe_deephistory_label',
  // 2026-11-28 ssq T4 (#243): a second group no longer refuses; the first label makes the choice
  // (Stereogroup.java:76-79,113-138) and the diamond takes its inner colours.
  'probe_inner_colors_choice',
  // 2026-11-28 ssq T4: a border point at the root is the command's error (CommandCreateState.java:236-238); an
  // error pair.
  'probe_border_point_at_root',
  // 2026-11-28 ssq T6 (#238): the history circles read `DIAMOND.add(stateDiagram)` with the entity's stereotype, the
  // implicit `history`/`deepHistory` ones and the entity's colours (EntityImagePseudoState.java:84-132,
  // EntityImageDeepHistory.java:46-49).
  'history_deep_class',
  'history_in_composite',
  'history_inline_color',
  'history_style_all_forms',
  'm238_history_inline',
  'm238_history_style',
  'probe_deep_history_only',
  'probe_history_deep',
  'probe_history_shallow',
  'probe_history_stereo',
  // 2026-11-28 ssq T7 (#244): a leaf box paints and sizes from its own `state`/`name`/`description` styles and the
  // entity's Colors (EntityImageState.java:75-96,138-150, EntityImageStateCommon.java:75-82,131-151).
  'probe_description_zone',
  'probe_inner_colors_plain',
  'probe_name_zone',
  // EntityImageStateEmptyDescription.java:72, EntityImageStateCommon.java:113-116: the name zone's back colour.
  'probe_name_zone_hide_empty',
  'probe_two_groups',
  // 2026-11-28 ssq T8 (#244/#243): a composite paints and sizes from its own styles and the entity's Colors: the zone
  // back colours and outline (InnerStateAutonom.java:76-118, Cluster.java:450-484), the title font
  // (InnerStateAutonom.java:76,92-93; ClusterHeader.java:113-146), the description font (Entity.java:614-625).
  'inline_stereotype_style',
  'name_description_body',
  'probe_inner_colors_composite',
  // A `frame` reads the group style (`Cluster.java:353-376,387-393`): LineColor, LineThickness, RoundCorner, the back colour.
  'probe_frame_group_style',
  // 2026-11-28 ssq T9 (#292): the label's font is the link's `{stateDiagram, arrow}` style, bold and red here
  // (GraphvizImageBuilder.java:234-235).
  'm292_arrow_font_style',
  // 2026-11-28 ssq T9 (#292): the node-style label takes the same style over its leaf's skin param
  // (EntityImageTransitionLabel.java:65-70).
  'probe_arrow_font_node_label',
  // 2026-11-28 ssq T9 (#292): the link's `<<tag>>` is the query's stereotype, so its label colour is the tag's
  // (SvekEdge.java:816-821); the link's own `-[#red]->` still wins over the tag's LineColor (SvekEdge.java:906-915).
  'probe_arrow_stereo_tag',
  // 2026-12-22 stf T2 (#313): the history circle's `DIAMOND.add(getStyleName())` (EntityImagePseudoState.java:72-73,
  // 92-96, StyleQueries.java:160) holds no `state`, so `stateFontSize<<history>>` leaves the `H` where it is.
  'probe_history_font_size_stereo',
  // stf T2 (#313): the label's `ARROW.add(SName.stateDiagram)` (EntityImageTransitionLabel.java:67-68,
  // StyleQueries.java:88) holds neither `state` nor `name`, so their HyperLinkColor never reaches its link.
  'probe_transition_label_link',
  // stf review (#313): that same style gives the link its HyperLinkColor and its underline, off `root`, `element`,
  // `stateDiagram` and `arrow` (EntityImageTransitionLabel.java:67-69, Style.java:271-283).
  'probe_label_link_root',
  'probe_label_link_element',
  'probe_label_link_diagram',
  'probe_label_link_arrow',
  'probe_label_link_underline',
  // stf review (#313): a box's name and description links read their own zone's style, the underline included
  // (EntityImageStateCommon.java:72-74, Entity.java:626, FontConfiguration.java:213-224).
  'probe_box_link_zones',
  'probe_box_link_description_underline',
  // 2026-12-28 #303: core `GeneralImageBuilder` builds every state leaf image (GeneralImageBuilder.java:130-143,
  // 188-192,213-220) and each draws itself. The json leaf draws its `«foo»` line (EntityImageJson.java:84-125); it
  // merges `OBJECTDIAG_JSON.withStereotype` (:145-151), which holds no `state`.
  'probe_json_border_stereo',
  'probe_json_font_size_stereo',
  'probe_json_map_leaves',
  // EntityImageStateBorder.java:70-116 and EntityPosition.java:82-141: each border point's symbol, its label above or
  // below by the parent's rectangle, under both rank directions, with the state style's colours.
  'probe_border_points',
  'probe_border_points_lr',
  'probe_border_point_style',
  // EntityImageStateEmptyDescription.java:62-86: the name alone, its link, the entity's Colors.
  'probe_hide_empty_link',
  // EntityImageState2.java:58-110: `<<sdlreceive>>` is a `USymbols.FRAME` small symbol with the state style's stroke,
  // shadow and corner.
  'probe_sdl_receive',
  'probe_sdl_receive_style',
  // EntityImageState.java:75-77,152-156,174-181: the `<<O-O>>` symbol and its height.
  'probe_oo_symbol',
  // EntityImageState.java:138-150: a gradient is never `equals` to another (only HColorSimple.java:84-90 defines
  // it), so the box is a `RoundedContainer`; so is one whose name and description back colours differ.
  'probe_zone_gradient',
  'probe_zone_container_shadow',
  // EntityImagePseudoState.java:113-132, EntityImageCircleStart/End, EntityImageBranch, EntityImageSynchroBar: each
  // pseudo-state's own shadow; a shadowed choice grows the canvas (SvgGraphics.java:135-142,710-712).
  'probe_pseudo_shadow',
  'probe_choice_shadow_edge',
  'probe_history_colors',
  // GroupMakerState.java:113-114: a region with nothing in it is an `EntityImageState`, stacked by
  // ConcurrentStates.java:122-133.
  'probe_empty_regions',
  // SvekResult.java:85: a hidden leaf draws through `UHidden`.
  'probe_hidden_leaves',
  // 2026-12-28: the SVG drivers run for a hidden shape, and `SvgGraphics` defines its shadow filter before it skips the element
  // (`UGraphicSvg.java:103-116`, `SvgGraphics.java:654-668`).
  'hidden_shadow_skinparam',
  'hidden_shadow_style',
  // 2026-12-28 (#259, #303): the start and end circles take the style's shadow (`CircleStart.java:90-92`,
  // `CircleEnd.java:83-85`): upstream's `BundledSkinTest` rose state, `skinparam shadowing true`, a `<style>` Shadowing.
  'm259_rose_state',
  'm259_shadow_skinparam',
  'm259_shadow_style',
];

/** Row -> the diff count it may not exceed, and the mechanism that holds it. */
const OPEN: Readonly<Record<string, { readonly maxDiffs: number; readonly reason: string }>> = {};

function rowsOnDisk(): string[] {
  return readdirSync(FIXTURES)
    .filter((f) => f.endsWith('.puml'))
    .map((f) => f.slice(0, -'.puml'.length))
    .sort();
}

function measure(row: string): { readonly diffs: number } {
  return measureStyleRow(FIXTURES, row);
}

describe('state-style authored fixtures — manifest shape', () => {
  it('rows are exactly the .puml files on disk, each listed once, each with its jar .svg', () => {
    const listed = [...ZERO, ...Object.keys(OPEN)].sort();
    expect(listed).toEqual(rowsOnDisk());
    expect(new Set(listed).size).toBe(listed.length);
    for (const row of listed) expect(readFileSync(join(FIXTURES, `${row}.svg`), 'utf8')).toContain('<svg');
  });

  it('every open row states its member issue (#292, #238, #244, #243) or residual', () => {
    expect(Object.entries(OPEN).filter(([, v]) => !/#292|#238|#244|#243|\bresidual\b/.test(v.reason))).toEqual([]);
  });
});

describe('state-style authored fixtures — zero rows', () => {
  for (const row of ZERO) {
    it(`${row}: 0 diffs or an error pair`, () => {
      expect(measure(row).diffs).toBe(0);
    });
  }
});

describe('state-style authored fixtures — open rows never rise', () => {
  for (const [row, { maxDiffs, reason }] of Object.entries(OPEN)) {
    it(`${row}: at most ${String(maxDiffs)} (${reason})`, () => {
      expect(measure(row).diffs).toBeLessThanOrEqual(maxDiffs);
    });
  }
});
