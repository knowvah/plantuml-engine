/**
 * Authored gate for the issues the class move onto the core svek driver closed (csd T17):
 *
 * - #332: a leaf muted to a package keeps its own display, which is the cluster's title: `CucaDiagram#gotoGroup` sets a
 *   display only when the quark holds no entity (`CucaDiagram.java:344-362`).
 * - #254: a class link's label is built in `CreoleMode.SIMPLE_LINE` (`SvekEdge.java:299-300`), so `** `, `* `, `# `, a
 *   table row and `----` at the start of a line are text, and so are a role's.
 * - #329: under `!pragma kermor`, a note on a group goes on the group and makes no leaf and no link
 *   (`CommandFactoryNoteOnEntity.java:337-340`). `Entity#addNote` keeps top and bottom and drops the other sides
 *   (`Entity.java:139-151`). `kermor-package` is the control without a note.
 *
 * Rows are the `.puml` files under `tests/fixtures/class-svek-driver/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`).
 *
 * The second gate is the move itself (csd T12 to T16), `tests/fixtures/class-svek/`: one probe per branch of the driver
 * that class reached for the first time, so that a change to core shows here and not only in the corpus.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describeAuthoredRows } from '../../helpers/authored-rows.js';

const FIXTURE_ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures');

/** Rows with 0 diffs and the jar's comments, all 2026-12-22. */
const ZERO: readonly string[] = [
  // #332
  'muted-note-namespace',
  'muted-note-package',
  // #254
  'label-bold-only',
  'label-line-starts',
  'label-line-starts-roles',
  // #329
  'kermor-package',
  'kermor-note-top',
  'kermor-note-bottom',
  'kermor-note-both',
  'kermor-note-left',
];

/** Rows of the move with 0 diffs and the jar's comments, all 2026-12-22. */
const MOVE: readonly string[] = [
  // T12: the layout.
  'cluster-legend',
  'cluster-legend-style',
  'embedded-class',
  // The jar exports page 1 only, so page 2 is not gated here: class-svek-lines.test.ts compares it with the page alone.
  'newpage-two',
  'lollipop-half',
  // T13: the lines.
  'arrow-font-size',
  'constraints',
  'corner-radius',
  'hidden-link',
  'kal-overlap',
  'line-shadowing',
  'link-url-tooltip',
  'note-link-bottom',
  'note-link-left',
  'note-link-right',
  'note-link-show-stereotype',
  'note-link-show-stereotype-root',
  'note-link-top',
  'roles',
  'roles-long',
  'scale-labelled-link',
  // T14: the opale choice. A hidden link still makes its note opale.
  'opale-hidden-link',
  // T15: the uids.
  'uid-page-two',
  'uid-sequence',
  // What the review of the move found: each drew an error page or other marks than the jar.
  'constraint-hidden-link',
  'gradient-arrow-inheritance',
  'inheritance-edge',
  'inheritance-gradient',
  'inheritance-scaled',
  'kermor-lost-link',
  'kermor-lost-link-package',
  'remove-dotted-class',
  'remove-empties-nested',
  'remove-empties-package',
  'tip-outside-namespace',
  'usecase-business-block',
  // A mixed-in component is refitted onto its port on every walk of the block (`Cluster.java:342`), and a mainframe
  // walks it for its width, its height and its delta before the draw (`BigFrame.java:80, 88`,
  // `DiagramChromeFactory.java:337`). 2026-12-29.
  'mixed-port-refit-mainframe',
];

describeAuthoredRows({
  title: 'class svek driver authored fixtures',
  fixtures: join(FIXTURE_ROOT, 'class-svek-driver'),
  rows: ZERO,
});
describeAuthoredRows({ title: 'class move authored fixtures', fixtures: join(FIXTURE_ROOT, 'class-svek'), rows: MOVE });
