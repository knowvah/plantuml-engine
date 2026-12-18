/**
 * Authored command-layer-state gate (clst, issue #300): what a state diagram accepts, refuses and draws is decided by
 * the commands `StateDiagramFactory#initCommandsList` registers (`StateDiagramFactory.java:82-119`), one
 * `PSystemCommandFactory` searching them line by line.
 *
 * Rows are the `.puml` files under `tests/fixtures/command-layer-state/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`, pin `1b659af4e`). A row whose jar page is a drawing has 0 `compareSvg` diffs and the
 * jar's comments; a row whose jar page is an error page has the jar's lines, listing and message. `ROWS` pass.
 * `PENDING` maps each row that does not to the mission task that fixes it, and asserts that it still differs, so a row
 * that starts passing must move.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';
import { CI_RENDER_BUDGET_MS } from '../../helpers/ci-test-budgets.js';
import { errorPageText } from '../../helpers/error-page-text.js';
import { compareSvg } from './compare.js';
import { commentMismatch, svgComments } from './svg-comments.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/command-layer-state');

/** Rows that match the jar. */
const ROWS: readonly string[] = [
  'clst-close-brace-at-root',
  'clst-close-brace-balanced-then-extra',
  'clst-ctl-concurrent-refusal',
  'clst-ctl-field-lines',
  'clst-ctl-header-field',
  'clst-ctl-hide-footbox',
  'clst-ctl-hide-members',
  'clst-ctl-note-multi',
  'clst-ctl-separator-none',
  'clst-ctl-state-begin',
  'clst-ctl-state-quoted-display',
  'clst-ctl-state-tags-both-sides',
  'clst-end-state-at-root',
  'clst-end-upper',
  'clst-hide-regex',
  'clst-json-exists',
  'clst-json-unclosed-body',
  'clst-link-empty-label',
  'clst-link-empty-label-node',
  'clst-link-lower-deep-history',
  'clst-link-lower-history',
  'clst-link-qualified-history',
  'clst-link-reverse-empty-label',
  'clst-link-upper-history',
  'clst-map',
  'clst-map-bad-row',
  'clst-map-decorated',
  'clst-map-display',
  'clst-map-empty',
  'clst-map-exists',
  'clst-map-in-composite',
  'clst-map-link',
  'clst-map-row-link',
  'clst-map-unknown-target',
  'clst-minwidth',
  'clst-minwidth-overflow',
  'clst-note-already-created',
  'clst-note-bad-color',
  'clst-note-brace',
  'clst-note-brace-bad-color',
  'clst-note-decorated',
  'clst-note-decorated-hide',
  'clst-note-free-bad-color',
  'clst-note-free-single-bad-color',
  'clst-note-free-tags',
  'clst-note-multi-bad-color',
  'clst-note-multi-decorated',
  'clst-note-on-link-bad-color',
  'clst-note-on-link-empty',
  'clst-note-unknown-host',
  'clst-page',
  'clst-page-overflow',
  'clst-page-zero',
  'clst-pragma-renamed',
  'clst-pragma-unknown',
  'clst-probe-hide-autonom',
  'clst-probe-hide-cluster',
  'clst-probe-hide-cluster-entry',
  'clst-probe-hide-cluster-inner',
  'clst-probe-hide-cluster-node',
  'clst-probe-hide-frame',
  'clst-probe-json-line-display',
  'clst-probe-map-creole',
  'clst-probe-map-hide',
  'clst-probe-map-in-linked',
  'clst-probe-map-noterow',
  'clst-probe-map-regions',
  'clst-probe-map-rowlink',
  'clst-probe-map-shadow',
  'clst-probe-map-skinshadow',
  'clst-probe-map-styleshadow',
  'clst-probe-map-styleshadow2',
  'clst-probe-map-url',
  'clst-probe-note-nl',
  'clst-probe-url-cluster',
  'clst-probe-url-note',
  'clst-probe-url-regions',
  'clst-probe-url-twice',
  'clst-region-all',
  'clst-region-autonom',
  'clst-region-cluster',
  'clst-region-mid',
  'clst-region-noown',
  'clst-region-noownv',
  'clst-region-note',
  'clst-region-pseudo',
  'clst-region-pseudo0',
  'clst-region-v',
  'clst-root-concurrent',
  'clst-root-concurrent-after-composite',
  'clst-root-region-cluster',
  'clst-root-region-empty',
  'clst-root-region-hide',
  'clst-root-region-note',
  'clst-root-region-only',
  'clst-root-region-pseudo',
  'clst-root-region-pseudo2',
  'clst-root-region-pseudo3',
  'clst-root-region-two',
  'clst-rotate',
  'clst-separator-twice-declared',
  'clst-start-upper',
  'clst-state-mixed-decorations',
  'clst-state-stereo-addfield',
  'clst-unicode-composite',
  'clst-unicode-state',
  'clst-url-composite',
  'clst-url-for-is',
  'clst-url-of-is',
  'clst-url-of-no-is',
  'clst-url-over-declared',
  'clst-url-unknown',
];

/** Rows that do not match yet, and what owns each. */
const PENDING: Readonly<Record<string, string>> = {};

/** What one page shows: an error page's text, or a drawing's distance from the jar's. */
interface Outcome {
  readonly ours: unknown;
  readonly jar: unknown;
}

const isErrorPage = (svg: string): boolean => /<text\b[^>]*>(?:PlantUML|plantuml-engine)(?: |&#160;)version/u.test(svg);

/** The release in a crash's "with this log (V…)" (`ProtectedCommand.java:71`): the jar's or ours. */
const LOG_VERSION = /\(V[^)]*\)/u;

/** The lines, the listing and the message; the welcome column and the widths follow from them. */
function errorTextOf(svg: string): unknown {
  if (!isErrorPage(svg)) return 'a drawing';
  const { from, listing, label } = errorPageText(svg);
  return { from, listing, label: label.replace(LOG_VERSION, '(V)') };
}

function outcomeOf(row: string): Outcome {
  const jar = readFileSync(join(FIXTURES, `${row}.svg`), 'utf8');
  const ours = renderSync(
    readFileSync(join(FIXTURES, `${row}.puml`), 'utf8'),
    withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), filename: 'in.puml' }),
  );
  if (isErrorPage(jar) || isErrorPage(ours)) return { ours: errorTextOf(ours), jar: errorTextOf(jar) };
  const { diffs } = compareSvg(ours, jar, 'svg');
  const comments = commentMismatch(svgComments(ours), svgComments(jar));
  return { ours: { diffs: diffs.length, comments }, jar: { diffs: 0, comments: 0 } };
}

vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });

describe('command-layer-state authored rows', () => {
  it('ROWS and PENDING are exactly the .puml files on disk, each with its jar .svg', () => {
    const onDisk = readdirSync(FIXTURES)
      .filter((f) => f.endsWith('.puml'))
      .map((f) => f.slice(0, -'.puml'.length))
      .sort();
    const listed = [...ROWS, ...Object.keys(PENDING)];
    expect([...listed].sort()).toEqual(onDisk);
    expect(listed.filter((row) => !existsSync(join(FIXTURES, `${row}.svg`)))).toEqual([]);
  });

  it.each(ROWS)('%s: the same page as the jar', (row) => {
    const { ours, jar } = outcomeOf(row);
    expect(ours).toEqual(jar);
  });

  it.runIf(Object.keys(PENDING).length > 0).each(Object.entries(PENDING))('%s still differs (%s)', (row) => {
    const { ours, jar } = outcomeOf(row);
    expect(ours, `${row} matches the jar now: move it to ROWS`).not.toEqual(jar);
  });
});
