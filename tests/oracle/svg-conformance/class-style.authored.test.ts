/**
 * Authored `class-style` gate (csq T3, issue #308 and its members #220, #255, #258, #261): every class-diagram element
 * reads the merged style of its upstream query, on the builder upstream uses for it
 * (`plans/class-style-queries/decisions.md#upstream-query-sites`).
 *
 * Rows are exactly the `.puml` files under `tests/fixtures/class-style/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`):
 * - `m220_*` to `m261_*` are the members'. `m258_*` holds `BundledSkinTest`'s object, class and state diagrams under the
 *   three complete bundled skins, with a `map` and a `rich` diagram per skin; `m261_class_*` sets one property under a
 *   later `root`; `m255_*` pairs two overlapping skinparam families, `_rev` in the other order.
 * - `p_*` cover one query site each.
 *
 * - A ZERO row has 0 `compareSvg` diffs and a comment sequence equal to the jar's (`svg-comments.ts`).
 * - An OPEN row's diff count and comment mismatch never rise, and its `reason` names the issue that holds it.
 *
 * Rendered as `scripts/svg-parity-survey.ts` renders a row (the description-style gate's shape).
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import type { ElkBackend } from '../../../src/index.js';
import { combineAssetStores, renderSync } from '../../../src/index.js';
import { CI_RENDER_BUDGET_MS } from '../../helpers/ci-test-budgets.js';
import { buildEmojiAssetsStore } from '../../helpers/emoji-assets-store.js';
import { fixtureIncludeStore } from '../../helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../helpers/sprite-assets-store.js';
import { compareSvg } from './compare.js';
import { prepareElkOnce } from './render-fixture-class.js';
import { commentMismatch, firstCommentDiff, svgComments } from './svg-comments.js';

vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(HERE, '../../fixtures/class-style');

/** Rows with 0 diffs and the jar's comments. */
const ZERO: readonly string[] = [
  // 2026-12-21 csq T3: at the jar before any reader moved; `p_newpage` since T2 (`CommandNewpage.java:80-88`).
  'm255_arrow_name',
  'm255_arrow_name_rev',
  'm255_attr_color',
  'm255_attr_color_rev',
  'm255_attr_name_rev',
  'm255_attr_vs_class_size',
  'm255_corner',
  'm255_corner_rev',
  'm255_font_color',
  'm255_font_color_rev',
  'm255_font_name_rev',
  'm255_package_name_rev',
  'm255_stereo_color',
  'm255_stereo_color_rev',
  'm255_stereo_name',
  'm255_stereo_name_rev',
  'm258_debug_state',
  'm258_rose_class',
  'm258_rose_map',
  'm258_sonyxperiadev_class',
  'm258_sonyxperiadev_map',
  'm258_sonyxperiadev_object',
  'm261_class_backgroundcolor',
  'm261_class_fontcolor',
  'm261_class_fontsize',
  'm261_class_fontstyle',
  'm261_class_hyperlinkcolor',
  'm261_class_linecolor',
  'm261_class_linethickness',
  'm261_class_maximumwidth',
  'm261_class_minimumwidth',
  'm261_class_roundcorner',
  'm261_class_shadowing',
  'p_dark',
  'p_dark_tag',
  'p_json_header',
  'p_link_between_styles',
  'p_member_style',
  'p_mixing_desc',
  'p_mixing_state',
  'p_newpage',
  'p_qualifier',
  'p_spot',
  'p_stereostyle_class',
  'p_stereostyle_class_box',
  'p_style_after_skinparam',
  'p_tag_all_object',
  'p_visibility',
  // csq T6: the box reads `EntityImageClass`'s styles (`EntityImageClass.java:88-104,166-245`).
  'm220_border',
  'm220_skinparam_order',
  'm261_class_linestyle',
  'p_class_dash_dividers',
  'p_class_shadow_minwidth',
  'p_header_like_class',
  'p_header_square',
  'p_header_stereo',
  'p_header_tag',
  'p_style_after',
  // csq T7: the name reads `EntityImageClassHeader`'s style, the members `EntityImageClass`'s (`FontConfiguration.java:212-223`).
  'm255_attr_name',
  'm255_attr_size',
  'm255_attr_size_rev',
  'm255_attr_style',
  'm255_attr_style_rev',
  'm255_attr_vs_class_size_rev',
  'm255_font_name',
  'm255_font_size',
  'm255_font_size_rev',
  'm255_font_style',
  'm255_font_style_rev',
  'm255_stereo_size',
  'm255_stereo_size_rev',
  'm261_class_fontname',
  'p_class_between_styles',
  'p_default_font_style',
  'p_member_atoms_size',
  'p_member_enhanced_atoms',
  'p_member_title',
  'p_member_wrap',
  'p_tag_all_class',
  // csq T8: the stereotype, the generic, the spot and the visibility icons
  'p_generic_tag',
  'p_spot_own_color',
  'p_spot_skinparam_then_style',
  'p_spot_style_then_skinparam',
  'p_stereostyle_header_generic',
  'p_stereotype_text_color',
  'p_visibility_members',
  // csq T9: object, map and json leaves read their own merged styles on the diagram's builder; enhanced bodies wrap.
  'm258_debug_map',
  'm258_rose_object',
  'p_enhanced_wrap_class',
  'p_enhanced_wrap_object',
  'p_map_inline_colors',
  'p_object_header_ink',
  'p_object_order',
  'p_object_padding',
  'p_object_widths',
  // T10 (csq): description, circle, usecase, port and state leaves on their own styles.
  'p_circle_stereotype',
  'p_desc_actor_awesome',
  'p_desc_after_style',
  'p_desc_kinds',
  'p_desc_shadow_dash',
  'p_desc_skinparam',
  'p_desc_tag',
  'p_desc_width_align',
  'p_mixing_roundcorner',
  'p_multiline_desc',
  'p_port_style',
  'p_state_leaf_style',
  'p_state_leaf_tag',
  // T11 (csq): packages, their headers and empty packages on their own styles.
  'm255_package_name',
  'm258_rose_rich',
  'p_package_tag',
  'p_pkg_default_font',
  'p_pkg_empty_tag',
  'p_pkg_group_style',
  'p_pkg_leaf_shadow',
  'p_pkg_minwidth',
  'p_pkg_node_tag',
  'p_pkg_own_colors',
  'p_pkg_rect_diagonal',
  'p_pkg_rect_style',
  'p_pkg_scaled',
  'p_pkg_shadow_mixed',
  'p_pkg_shadow_titled',
  'p_pkg_skin_rose',
  'p_pkg_source_order',
  'p_pkg_stereo_font',
  'p_pkg_stereostyle',
  'p_pkg_strict',
  'p_pkg_title_align',
  // 2026-12-21 csq T12: links, quantifiers and qualifiers on their own merged styles.
  'm258_debug_class',
  'm258_debug_object',
  'p_kal_ends',
  'p_kal_order',
  'p_link_before_skinparam',
  'p_link_cardinality',
  'p_link_constraint',
  'p_link_constraint_style',
  'p_link_dark',
  'p_link_gradient',
  'p_link_grouped',
  'p_link_head_color',
  'p_link_head_none',
  'p_link_implements',
  'p_link_line_kinds',
  'p_link_magic',
  'p_link_max_width',
  'p_link_max_width_skin',
  'p_link_roles',
  'p_link_scaled',
  'p_link_skin_rose',
  'p_link_style_between',
  'p_link_tag',
  'p_link_tag_skinparam',
  'p_link_thickness_skinparam',
  'p_link_transparent',
  'p_link_two_tags',
  'p_link_untagged',
  'p_qualifier_tag',
  'p_stereostyle_qualified',
  // T13: lollipops, association diamonds and points
  'p_assoc_branch',
  'p_assoc_branch_color',
  'p_assoc_elk',
  'p_assoc_hidden',
  'p_assoc_point',
  'p_assoc_point_skin',
  'p_assoc_shadow',
  'p_assoc_stroke',
  'p_lolli_creole',
  'p_lolli_dark',
  'p_lolli_font',
  'p_lolli_gradient',
  'p_lolli_half',
  'p_lolli_half_style',
  'p_lolli_multi',
  'p_lolli_object',
  'p_lolli_only_branch',
  'p_lolli_only_diamond',
  'p_lolli_only_shadow',
  'p_lolli_order',
  'p_lolli_package',
  'p_lolli_scaled',
  'p_lolli_shadow',
  'p_lolli_shadow_off',
  'p_lolli_skin_rose',
  'p_lolli_skinparam_shadow',
  'p_lolli_sprite',
  'p_lolli_strict',
  'p_lolli_wide_label',
  'p_lollipop_assoc',
  'p_shape_relative',
  'p_shape_relative_back',
  'p_shape_relative_dark',
  // T14: a state's font style, and the shadow of every state shape.
  'm258_rose_state',
  'm258_sonyxperiadev_state',
  'p_state_choice_big',
  'p_state_circle_named',
  'p_state_circle_shadow',
  'p_state_font',
  'p_state_font_border',
  'p_state_font_empty',
  'p_state_font_url',
  'p_state_font_zones',
  'p_state_mixing',
  'p_state_pseudo_shadow',
  'p_state_rose_all',
  'p_state_sdl_shadow',
  'p_state_shadow',
  'p_state_shadow_json',
  'p_state_shadow_nested',
  'p_state_shadow_stereo',
  'p_state_sony_all',
  // T15: a colour that depends on what lies behind it comes from the element's own style, and a text resolves it on its fill.
  'p_class_relative_order',
  'p_relative_texts',
  'p_relative_texts_transparent',
  // 2026-12-28 #302 step 3: the ELK groups read the core cluster header and styles (`MyElkCluster.java:82-161`), so a
  // stereotyped package under ELK is drawn and no longer refused.
  'p_elk',
];

interface OpenRow {
  readonly maxDiffs: number;
  readonly maxComments: number;
  readonly reason: string;
}

/** Row -> the counts it may not exceed, and the issue that holds it. */
const OPEN: Readonly<Record<string, OpenRow>> = {
  // 2026-12-22 csd T13: 442 -> 443. Core sizes the link label with `skinparam padding 2` as the jar does, the leaves are
  // still 4 px short (#399), and one path coordinate that matched by chance is now off by those 4.
  // 2026-12-28 #302 step 3: 443 -> 453. The group is now the jar's frame (`Cluster.java:352-405`, #217), where it was
  // a folder that cost 2 element mismatches; the frame's rect and tab are 12 coordinates at the layout offset the
  // short leaves give every other element (#399).
  m255_adaml_example: { maxDiffs: 453, maxComments: 0, reason: '#399 (`skinparam padding`)' },
  m258_debug_rich: { maxDiffs: 36, maxComments: 0, reason: '#304: the note' },
  m258_sonyxperiadev_rich: { maxDiffs: 1, maxComments: 0, reason: '#304: the note' },
  // The jar compares the stroke and the fill unmapped (`DriverPathSvg.java:56`, `HColorSimple.java:84-89`) and maps
  // them to dark in the driver (`ColorMapper.java:68-72`). The port's style builder answers a dark diagram's colours
  // already mapped (`StyleBuilder.ts#getMergedStyle`, `darkSchemeStyle`), so core `Cluster` hands the driver white on
  // white and the stroke is dropped. Listed under #302 until the dark mapping has an issue of its own.
  p_relative_texts_dark: {
    maxDiffs: 2,
    maxComments: 0,
    reason: '#302: a dark diagram`s style colours reach the path driver already mapped (`StyleBuilder.ts`)',
  },
};

const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());
let elk: ElkBackend | undefined;

beforeAll(async () => {
  elk = await prepareElkOnce();
});

function rowsOnDisk(extension: '.puml' | '.svg'): string[] {
  return readdirSync(FIXTURES)
    .filter((f) => f.endsWith(extension))
    .map((f) => f.slice(0, -extension.length))
    .sort();
}

function measure(row: string): { diffs: number; comments: number; firstDiff: string } {
  const ours = renderSync(
    readFileSync(join(FIXTURES, `${row}.puml`), 'utf8'),
    withJarCompatibleStyleInput({
      measurer: new DeterministicMeasurer(),
      assetStore,
      includeStore: fixtureIncludeStore(),
      filename: 'in.puml',
      elk,
    }),
  );
  const jar = readFileSync(join(FIXTURES, `${row}.svg`), 'utf8');
  const { diffs } = compareSvg(ours, jar, 'svg');
  const oursComments = svgComments(ours);
  const jarComments = svgComments(jar);
  return {
    diffs: diffs.length,
    comments: commentMismatch(oursComments, jarComments),
    firstDiff: `${JSON.stringify(diffs[0] ?? null)} | ${firstCommentDiff(oursComments, jarComments)}`,
  };
}

describe('class-style authored fixtures — manifest shape', () => {
  it('rows are exactly the .puml files on disk, each listed once, and exactly the jar .svg files', () => {
    const listed = [...ZERO, ...Object.keys(OPEN)].sort();
    expect(listed).toEqual(rowsOnDisk('.puml'));
    expect(new Set(listed).size).toBe(listed.length);
    expect(rowsOnDisk('.svg')).toEqual(listed);
  });

  it('every open row names its issue', () => {
    expect(Object.entries(OPEN).filter(([, v]) => !/#\d+/.test(v.reason))).toEqual([]);
  });
});

describe('class-style authored fixtures — zero rows', () => {
  for (const row of ZERO) {
    it(`${row}: 0 diffs and the jar's comments`, () => {
      const { diffs, comments, firstDiff } = measure(row);
      expect({ diffs, comments }, `${row}: ${firstDiff}`).toEqual({ diffs: 0, comments: 0 });
    });
  }
});

describe('class-style authored fixtures — open rows never rise', () => {
  for (const [row, { maxDiffs, maxComments, reason }] of Object.entries(OPEN)) {
    it(`${row}: diffs <= ${String(maxDiffs)}, comments <= ${String(maxComments)} (${reason})`, () => {
      const { diffs, comments, firstDiff } = measure(row);
      expect(diffs + comments, `${row}: now 0 diffs and the jar's comments — move it to ZERO`).toBeGreaterThan(0);
      expect(diffs, `${row}: ${firstDiff}`).toBeLessThanOrEqual(maxDiffs);
      expect(comments, `${row}: ${firstDiff}`).toBeLessThanOrEqual(maxComments);
    });
  }
});
