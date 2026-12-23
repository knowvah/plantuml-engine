// (Re)generate oracle/goldens/svg-activity-legacy/authored-baseline.json from a fresh measurement of
// tests/fixtures/activity-legacy/*.puml (laep T4), board's builder with named open rows. A nonzero row is a jar error page
// where we also error (ruling 2026-10-10), or one of OPEN_ROWS, each with the issue or divergence that ends it (D8);
// any other nonzero row throws. Prints each nonzero row. With --write, replaces the file.
// Usage: npx jiti plans/legacy-activity-engine-port/measurements/build-authored-baseline.mts <commit> [--write]
import { writeFileSync } from 'node:fs';

import { compareSvg, weightedScore } from '../../../tests/oracle/svg-conformance/compare.js';
import {
  listAuthoredActivityLegacySlugs,
  prepareElkOnce,
  readAuthoredActivityLegacyFixture,
  renderFixtureActivityLegacy,
} from '../../../tests/oracle/svg-conformance/render-fixture-activity-legacy.js';

const OUT = 'oracle/goldens/svg-activity-legacy/authored-baseline.json';
const ERROR_REASON = 'jar error page and we error: conformant by the 2026-10-10 ruling, the page itself is not a target';
/** D8 ends of the authored rows the jar draws and we do not match (decision-journal rows 19, 20). lae T3a took the
 * `pragma-elk*` and `elk-*` rows to 0 (#158). */
const OPEN_ROWS: Readonly<Record<string, string>> = {
  'pragma-smetana':
    'library-forced: dot-engine instead of Smetana (CLAUDE.md ruling 2026-08-09, DIVERGENCES.md "!pragma layout ' +
    'smetana"). Its links draw through core SmetanaEdge since class-svek-driver, so every shape pairs with the ' +
    "jar's and each coordinate counts: 48 diffs of weight 1, where 16 diffs weighed 62",
};

const [commit, ...flags] = process.argv.slice(2);
if (commit === undefined) throw new Error('usage: build-authored-baseline.mts <commit> [--write]');
const today = new Date().toISOString().slice(0, 10);

/** The oracle's error: the crash line, else the last red line after its `[From ... (line N) ]` echo. */
function jarErrorOf(golden: string): { line: number | null; message: string } {
  const texts = [...golden.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]!.replaceAll('\u00A0', ' '));
  const crash = texts.find((t) => t.startsWith('An error has occurred : '));
  if (crash !== undefined) return { line: null, message: crash.slice('An error has occurred : '.length) };
  const from = /\(line (\d+)\)/.exec(golden);
  const red = [...golden.matchAll(/<text[^>]*fill="#F00"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]!);
  const message = (red[red.length - 1] ?? texts.find((t) => t.includes('Welcome')) ?? '').trim();
  return { line: from === null ? null : Number(from[1]), message: message.replaceAll('&lt;', '<') };
}

// D5: render the ELK rows with the survey's backend, never through the no-backend path.
await prepareElkOnce();
const fixtures = listAuthoredActivityLegacySlugs().map((slug) => {
  const { markup, golden } = readAuthoredActivityLegacyFixture(slug);
  const { diffs } = compareSvg(renderFixtureActivityLegacy(markup), golden!, 'deterministic');
  const jarErrored = !/^<svg[^>]*\sdata-diagram-type="/.test(golden!);
  const open = OPEN_ROWS[slug];
  if (jarErrored) console.log(`${slug} ${diffs.length} ${JSON.stringify(jarErrorOf(golden!))}`);
  else if (open !== undefined) console.log(`${slug} ${diffs.length} open: ${open}`);
  else if (diffs.length > 0) throw new Error(`${slug}: jar draws with ${diffs.length} diffs: name its mechanism first`);
  return {
    type: 'activity',
    slug,
    status: 'baseline',
    weightedScore: weightedScore(diffs),
    diffCount: diffs.length,
    ...(jarErrored ? { reason: ERROR_REASON, jarError: jarErrorOf(golden!) } : {}),
    ...(open !== undefined && !jarErrored ? { reason: open } : {}),
    measuredAt: today,
    measuredAgainstCommit: commit,
  };
});
console.log(`rows ${fixtures.length} zero ${fixtures.filter((f) => f.diffCount === 0).length}`);
if (flags.includes('--write')) writeFileSync(OUT, `${JSON.stringify({ fixtures }, null, 2)}\n`);
