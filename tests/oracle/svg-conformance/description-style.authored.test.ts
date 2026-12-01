/**
 * Authored `description-style` gate (dsq T3, issue #307 and its member #250): a description element's style is the
 * merged style of its upstream query, read through the entity (`EntityImageDescription.java:142-177`,
 * `Cluster.java:310-320,387-392`, `ClusterHeader.java:145-165`, `SvekEdge.java:843-846,899-902`); a cluster draws its own
 * style's shadow (`Cluster.java:316-317`).
 *
 * Rows are exactly the `.puml` files under `tests/fixtures/description-style/`: upstream's
 * `vega/stdlib{,2}/{archimate,azure}/` fixtures #250 names (the `stdlib2` twins prefixed `stdlib2_`), front matter
 * kept, and `probe_*` rows for what they do not cover. Each has its jar `.svg` beside it (`scripts/oracle-render.sh`).
 *
 * - A ZERO row has 0 `compareSvg` diffs and a comment sequence equal to the jar's (`svg-comments.ts`).
 * - An OPEN row's diff count and comment mismatch never rise, and its `reason` names the issue that holds it.
 *
 * Rendered as `scripts/svg-parity-survey.ts` renders a row, and as `plans/hidden-note-host/measurements/measure.mts`
 * measures: `renderSync` + `withJarCompatibleStyleInput` + `DeterministicMeasurer` + the survey asset and include
 * stores + `filename: 'in.puml'` + the ELK backend from `prepareElkOnce()` (the hidden-note-host gate's shape).
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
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
import { buildUtilityAssetsStore } from '../../helpers/utility-assets-store.js';
import { compareSvg } from './compare.js';
import { prepareElkOnce } from './render-fixture-class.js';
import { commentMismatch, firstCommentDiff, svgComments } from './svg-comments.js';

vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(HERE, '../../fixtures/description-style');

/** Rows with 0 diffs and the jar's comments. */
const ZERO: readonly string[] = [
  // 2026-12-01 dsq T3: controls already at the jar. A leaf reads its own `<style>` tag's Shadowing
  // (`EntityImageDescription.java:152-160`, `Style.java:116-132`) and RoundCorner; a cluster title its FontStyle
  // (`ClusterHeader.java:145-150`); a tagged link its LineColor, LineThickness and label FontColor
  // (`SvekEdge.java:843-846,899-902`).
  'probe_cluster_title_fontstyle',
  'probe_leaf_roundcorner_tag',
  'probe_link_stereo_style',
  'probe_shadow_false_leaf',
  'probe_shadow_true_leaf',
  // 2026-12-01 dsq T5: a leaf reads its own styles only (`EntityImageDescription.java:149-191`): a tag's MinimumWidth and
  // MaximumWidth, the title's HorizontalAlignment, the stereotype's FontColor; a json leaf's stereotype font is its
  // stereotype style (`EntityImageJson.java:138-141`).
  'probe_json_stereotype_font',
  'probe_leaf_maximum_width',
  'probe_leaf_minimum_width',
  'probe_leaf_stereotype_fontcolor',
  'probe_leaf_title_alignment',
  // 2026-12-01 dsq T6 (#250): a cluster draws its own style's shadow (`Cluster.java:316-317`, `style.getShadowing()` on
  // `getStyle()`, `:387-392`), so the jar's shadow filter `<defs>` appears; a `<style>` tag's `Shadowing false` lifts a
  // `skinparam shadowing true`. Its back colour is `getBackColor(style)` (`:686-695`).
  'archimate_deployment',
  'stdlib2_archimate_deployment',
  'azure_simple',
  'stdlib2_azure_simple',
  'probe_shadow_false_node_cluster',
  'probe_shadow_false_package',
  'probe_shadow_numeric',
  'probe_shadow_true_node_cluster',
  'probe_shadow_true_package',
  // 2026-12-01 dsq T7: a link reads its own arrow and cardinality styles, on dot and ELK: a tag's HeadColor
  // (`Rainbow.java:83-90`), the cardinality FontSize (`GraphvizImageBuilder.java:124-130`), and `arrow { MaximumWidth }`
  // wrapping the label in the DOT reservation and the drawing alike (`SvekEdge.java:289-294`,
  // `CucaDiagramFileMakerElk.java:218-222`).
  'probe_link_cardinality_fontsize',
  'probe_link_cardinality_fontsize_elk',
  'probe_link_headcolor',
  'probe_link_headcolor_elk',
  'probe_link_maximum_width',
  'probe_link_maximum_width_elk',
  'probe_link_stereo_style_elk',
  // 2026-12-01 dsq review: the svek label wraps at the arrow style on the diagram's last builder, so a `<style>` after
  // the link still wraps it on dot (`SvekEdge.java:289-294`); ELK reads the link's own builder
  // (`CucaDiagramFileMakerElk.java:218-221`), which a later `<style>` does not reach.
  'probe_link_maximum_width_after',
  'probe_link_maximum_width_after_elk',
  // 2026-12-01 dsq review: the edges per-element queries meet. A skinparam after a `<style>` overrides it, in source
  // order (`CommonCommands.java:64-66,89-91`); an empty `<style>` block leaves every element at the skin; an entity's
  // `#back;line:;text:` colours override its title and body styles (`EntityImageDescription.java:149-157`,
  // `eventuallyOverride(colors)`); a map's stereotype font is its stereotype style (`EntityImageMap.java:136-140`).
  'probe_leaf_color_override',
  'probe_map_stereotype_font',
  'probe_skinparam_after_style',
  'probe_style_empty_block',
  // 2026-12-01 dsq review: page 1 runs its own declarations in their source order (`CommandNewpage.java:68-73`): a key a
  // later page reassigns keeps its page-1 place, before the `<style>` that overrides it (`preprocessor-first-page.ts`).
  'probe_skinparam_style_newpage',
];

interface OpenRow {
  readonly maxDiffs: number;
  readonly maxComments: number;
  readonly reason: string;
}

const ARCHIMATE_GROUP =
  '#251: `archimate … {` groups are unported (CommandArchimatePackage); #250 part closed by dsq T6';

/** Row -> the counts it may not exceed, and the issue that holds it. */
const OPEN: Readonly<Record<string, OpenRow>> = {
  'Archimate-Elements': { maxDiffs: 862, maxComments: 2, reason: ARCHIMATE_GROUP },
  'stdlib2_Archimate-Elements': { maxDiffs: 862, maxComments: 2, reason: ARCHIMATE_GROUP },
};

const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore(), buildUtilityAssetsStore());
let elk: ElkBackend | undefined;

beforeAll(async () => {
  elk = await prepareElkOnce();
});

function rowsOnDisk(): string[] {
  return readdirSync(FIXTURES)
    .filter((f) => f.endsWith('.puml'))
    .map((f) => f.slice(0, -'.puml'.length))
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

describe('description-style authored fixtures — manifest shape', () => {
  it('rows are exactly the .puml files on disk, each listed once, each with its jar .svg', () => {
    const listed = [...ZERO, ...Object.keys(OPEN)].sort();
    expect(listed).toEqual(rowsOnDisk());
    expect(new Set(listed).size).toBe(listed.length);
    for (const row of listed) expect(existsSync(join(FIXTURES, `${row}.svg`)), `${row}: no jar .svg`).toBe(true);
  });

  it('every open row names its issue', () => {
    expect(Object.entries(OPEN).filter(([, v]) => !/#\d+/.test(v.reason))).toEqual([]);
  });
});

describe('description-style authored fixtures — zero rows', () => {
  for (const row of ZERO) {
    it(`${row}: 0 diffs and the jar's comments`, () => {
      const { diffs, comments, firstDiff } = measure(row);
      expect({ diffs, comments }, `${row}: ${firstDiff}`).toEqual({ diffs: 0, comments: 0 });
    });
  }
});

describe('description-style authored fixtures — open rows never rise', () => {
  for (const [row, { maxDiffs, maxComments, reason }] of Object.entries(OPEN)) {
    it(`${row}: diffs <= ${String(maxDiffs)}, comments <= ${String(maxComments)} (${reason})`, () => {
      const { diffs, comments, firstDiff } = measure(row);
      expect(diffs + comments, `${row}: now 0 diffs and the jar's comments — move it to ZERO`).toBeGreaterThan(0);
      expect(diffs, `${row}: ${firstDiff}`).toBeLessThanOrEqual(maxDiffs);
      expect(comments, `${row}: ${firstDiff}`).toBeLessThanOrEqual(maxComments);
    });
  }
});
