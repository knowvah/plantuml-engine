/**
 * csq: every `.puml` in a directory against the jar `.svg` beside it (or in its `jar/`), one line per row: the
 * `compareSvg` diff count, the weighted score, whether the comment sequence differs, and the first diff. Report only: it
 * exits 0 whatever the rows say, for a prefix that matches nothing too.
 *
 * Usage: npx tsx plans/class-style-queries/measurements/measure.mts <dir> [name-prefix]
 */
// Code review: plans/ measurement scripts are neither format- nor lint-checked. Revisit if this script outlives the
// mission or moves to scripts/.
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadElk } from '../../../src/index.js';
import { compareSvg, weightedScore } from '../../../tests/oracle/svg-conformance/compare.js';
import { commentMismatch, svgComments } from '../../../tests/oracle/svg-conformance/svg-comments.js';
import { firstPage, oracleOf, render, type Input } from './render-inputs.mjs';

const [dir, prefix = ''] = process.argv.slice(2);
if (dir === undefined) {
  console.error('usage: measure.mts <dir> [name-prefix]');
  process.exit(2);
}
const elk = await loadElk();
const rows = readdirSync(dir).filter((name) => name.endsWith('.puml') && name.startsWith(prefix)).sort();
let zero = 0;
for (const name of rows) {
  const input: Input = { kind: 'fixture', slug: name.replace(/\.puml$/, ''), path: join(resolve(dir), name) };
  const jar = oracleOf(input);
  if (jar === undefined) {
    console.log(`${input.slug} NO-ORACLE`);
    continue;
  }
  const svg = firstPage(render(input, undefined, elk));
  if (svg.startsWith('THROW ')) {
    console.log(`${input.slug} ${svg.slice(0, 200)}`);
    continue;
  }
  const diffs = compareSvg(svg, jar, 'svg').diffs;
  const comments = commentMismatch(svgComments(svg), svgComments(jar));
  if (diffs.length === 0 && Number(comments) === 0) zero++;
  const first = diffs.length === 0 ? '' : ` ${JSON.stringify(diffs[0]).slice(0, 200)}`;
  console.log(`${input.slug} diffs ${diffs.length} score ${weightedScore(diffs)} comments ${comments}${first}`);
}
console.log(`rows ${rows.length} zero ${zero}`);
