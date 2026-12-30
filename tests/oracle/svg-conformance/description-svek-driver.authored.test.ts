/**
 * Authored description-svek-driver gate (dsd, issue #335): what a description diagram draws once the core driver lays
 * it out (`CucaDiagramFileMakerSvek.java:59-116`) and core `SvekEdge` draws its lines (`SvekResult.java:69-102`).
 *
 * Rows are the `.puml` files under `tests/fixtures/description-svek-driver/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`). A ZERO row has 0 `compareSvg` diffs and the jar's comments (`svg-comments.ts`).
 * Rendered as `scripts/svg-parity-survey.ts` renders a row.
 */
import { beforeAll } from 'vitest';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ElkBackend } from '../../../src/index.js';
import { describeAuthoredRows } from '../../helpers/authored-rows.js';
import { prepareElkOnce } from './render-fixture-class.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/description-svek-driver');

/** Rows with 0 diffs and the jar's comments, all 2026-12-12. */
const ZERO: readonly string[] = [
  // T12: `printGroup` writes a group's leaves before its sub-groups (`GraphvizImageBuilder.java:440-442`, #278).
  'dsd-leaf-before-group',
  // T12: a link and a note on an empty package, which the driver mutes to a leaf (`GraphvizImageBuilder.java:425-427`).
  'dsd-link-empty-package',
  // T12: a component that embeds a class diagram: each layout has its own `Bibliotekon`.
  'dsd-embedded-class',
  // T13: every head, tail and middle decor reaches `SvekEdge` from the link's own `LinkType` (`LinkDecor.java:72-102`,
  // `LinkMiddleDecor.java`).
  'dsd-decors',
  // T13: supplementary colours, the thickness, and the trailing colours (`SvekEdge.java:260-263, 1147-1151`).
  'dsd-link-looks',
  // T13: a hidden link draws only its comment, and the document still counts it (`LimitFinder.java:79`).
  'dsd-hidden-link',
  // T13: a self-link on a group moves by the half of its width (`SvekEdge.java:888-894`).
  'dsd-group-self-link',
  // T14: a group with ports takes its box from `FrontierCalculator` (`Cluster.java:412-430`), also as a link's end.
  'dsd-ports-group-link',
  // T14: `!pragma kermor on` notes sit on the group's own table (`DotStringFactory.java:362-460`).
  'dsd-kermor-note',
  // Their stereotype's `skinparam note...Color<<x>>` paints them, under a written colour (`Colors.java:188-208`).
  'dsd-kermor-note-stereotype',
  // T15: the magma links of `checkFinalError` tick the uid counter before the phantom groups take theirs
  // (`DescriptionDiagram.java:90-98`, `CucaDiagram.java:464`).
  'dsd-phantom-magma',
  'dsd-phantom-link',
  // T16: the ELK adapter reads the core model: an empty package is a leaf after its siblings
  // (`CucaDiagramFileMakerElk.java:320-322, 352-353`).
  'dsd-elk-empty-package',
  // The group opener and the leaf take the written display whole, `(x)` and `[y]` included
  // (`CommandCreateDomain.java:136,168,173`).
  'dsd-domain-display',
  // `skinparam groupInheritance 2` draws no neighborhood in a component diagram (`DotData.java:140-151`).
  'dsd-group-inheritance',
];

let elk: ElkBackend | undefined;

beforeAll(async () => {
  elk = await prepareElkOnce();
});

describeAuthoredRows({
  title: 'description-svek-driver authored fixtures',
  fixtures: FIXTURES,
  rows: ZERO,
  options: () => ({ elk }),
});

// A group is refitted onto its port on every walk of the block and each refit moves it (`Cluster.java:342`,
// `FrontierCalculator.java:154-167`): one draw under the stacked parts, and under a mainframe three walks first, for
// its width, its height and its delta (`BigFrame.java:80, 88`, `DiagramChromeFactory.java:337`). 2026-12-29. In a
// folder of their own: the xdot sweep of `description-svek-driver` compares pictures without page parts.
describeAuthoredRows({
  title: 'a group that its port moves, under page parts',
  fixtures: join(FIXTURES, '../description-port-refit'),
  rows: ['page-parts', 'mainframe', 'mainframe-page-parts'],
});
