/**
 * Authored gate for a description link label drawn as a node (#236, dsd T18/T19): `skinparam
 * componentDiagramEdgeLabelStyle node`, `-[node]->` and `-[nonode]->` (`CommandLinkElement.java:345-347, 368-464`),
 * the leaf's `EntityImageTransitionLabel`, and the orphan rule (`CucaDiagram.java:814-833`).
 *
 * Rows are the `.puml` files under `tests/fixtures/component-node-label/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`). `node-style-edge-label-*` are upstream's `vega/component/` fixtures and `ortho-*` the
 * two sources of `nonreg/svg/ComponentEdgeLabelOrthoTest.java`, at b066ee08c. Rendered as
 * `scripts/svg-parity-survey.ts` renders a row.
 *
 * No row holds a note on the label entity: the jar overflows its stack there (`CucaDiagram.java:796-831`, `isRemoved`
 * and `isOrphanedTransitionLabel` ask each other), and so do we.
 */
import { beforeAll } from 'vitest';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ElkBackend } from '../../../src/index.js';
import { describeAuthoredRows } from '../../helpers/authored-rows.js';
import { prepareElkOnce } from './render-fixture-class.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/component-node-label');

/** Rows with 0 diffs and the jar's comments, all 2026-12-12. */
const ZERO: readonly string[] = [
  // Upstream's own fixtures.
  'node-style-edge-label-decorations',
  'node-style-edge-label-per-link',
  'node-style-edge-label-skinparam',
  'ortho-per-link',
  'ortho-skinparam',
  // The issue's two repros.
  'issue-skinparam',
  'issue-keyword',
  // The label: no label is one plain link; several creole lines; the arrow style's font, and its stereotype, which the
  // label entity does not carry.
  'no-label',
  'usecase-multiline',
  'arrow-style',
  // The label reads the state diagram's arrow style, so a component one does not reach it
  // (`EntityImageTransitionLabel.java:67-69`).
  'component-arrow-style',
  // Quantifiers, decors, colours, a magic arrow and `up` on both halves; `single` and a note on the second half.
  'quantifiers-looks',
  'single-dup',
  // Where the label entity lives: the current group; a hidden or removed host takes it along.
  'in-group',
  'hidden-host',
  'removed-host',
  // The ELK maker.
  'elk',
];

let elk: ElkBackend | undefined;

beforeAll(async () => {
  elk = await prepareElkOnce();
});

describeAuthoredRows({
  title: 'component node-style label authored fixtures',
  fixtures: FIXTURES,
  rows: ZERO,
  options: () => ({ elk }),
});
