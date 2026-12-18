/**
 * tosp planning tool: the `describeAuthoredRows` measurement for every `.puml` + jar `.svg` pair in a directory, one
 * line per row: name, diff count, both viewBox widths, the first diff.
 *
 *   npx tsx plans/teoz-over-several-push/measurements/row-diffs.mts <dir>
 *
 * Same render as `tests/helpers/authored-rows.ts` (`withJarCompatibleStyleInput`, `DeterministicMeasurer`,
 * `filename: 'in.puml'`, `compareSvg(…, 'svg')`); it does not compare SVG comments, the gate does.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { compareSvg } from '../../../tests/oracle/svg-conformance/compare.js';

const DIR = process.argv[2];
if (DIR === undefined) throw new Error('usage: row-diffs.mts <dir>');
const widthOf = (svg: string): string | undefined => /width:(\d+(?:\.\d+)?)px/.exec(svg)?.[1];
for (const f of readdirSync(DIR).filter((n) => n.endsWith('.puml')).sort()) {
  const name = f.slice(0, -'.puml'.length);
  const ours = renderSync(
    readFileSync(join(DIR, f), 'utf8'),
    withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), filename: 'in.puml' }),
  );
  const jar = readFileSync(join(DIR, `${name}.svg`), 'utf8');
  const { diffs } = compareSvg(ours, jar, 'svg');
  const first = diffs[0] === undefined ? '' : `\t${JSON.stringify(diffs[0]).slice(0, 160)}`;
  console.log(`${name}\t${String(diffs.length)}\tjar=${String(widthOf(jar))} ours=${String(widthOf(ours))}${first}`);
}
