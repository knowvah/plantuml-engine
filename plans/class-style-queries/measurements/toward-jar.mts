/**
 * csq D5: for every survey-mode input whose render today differs from `<snapshot-dir>/survey/` (svg-snapshot.mts's
 * capture), the diff count and weighted score of the captured render and of today's render against the jar oracle.
 *
 * Usage: npx tsx plans/class-style-queries/measurements/toward-jar.mts <snapshot-dir>
 * Prints `row base(diffs/score) -> now(diffs/score) verdict` per moved row and the totals; exits 1 when one moved away, 2
 * when nothing was compared and 3 when a shard died. A render that throws now counts as away. `no-baseline` counts inputs
 * the engine takes that the snapshot lacks.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadElk } from '../../../src/index.js';
import { compareSvg, weightedScore } from '../../../tests/oracle/svg-conformance/compare.js';
import {
  currentShard,
  firstPage,
  isThrow,
  oracleOf,
  printCounts,
  refuse,
  render,
  routed,
  runShards,
  shardOf,
} from './render-inputs.mjs';

const VERDICTS = ['toward', 'flat', 'away', 'no-oracle', 'no-baseline', 'compared'] as const;

async function runShard(dir: string, index: number, count: number): Promise<void> {
  const elk = await loadElk();
  const counts = new Map<string, number>(VERDICTS.map((v) => [v, 0]));
  const add = (v: (typeof VERDICTS)[number]): void => void counts.set(v, counts.get(v)! + 1);
  for (const input of shardOf(index, count)) {
    const file = join(dir, 'survey', input.kind, `${input.slug}.svg`);
    if (!existsSync(file)) {
      if (routed(input.path) !== undefined) add('no-baseline');
      continue;
    }
    add('compared');
    const before = firstPage(readFileSync(file, 'utf8'));
    const now = firstPage(render(input, undefined, elk));
    if (now === before) continue;
    const row = `${input.kind}/${input.slug}`;
    const jar = oracleOf(input);
    if (jar === undefined) {
      add('no-oracle');
      console.log(`${row} no-oracle`);
      continue;
    }
    if (isThrow(now)) {
      add('away');
      console.log(`${row} AWAY ${now.slice(0, 200)}`);
      continue;
    }
    // A captured throw has no SVG to score: any render since is nearer the jar.
    if (isThrow(before)) {
      add('toward');
      console.log(`${row} threw before TOWARD`);
      continue;
    }
    const b = compareSvg(before, jar, 'svg').diffs;
    const n = compareSvg(now, jar, 'svg').diffs;
    const [bs, ns] = [weightedScore(b), weightedScore(n)];
    const verdict = ns < bs ? 'toward' : ns > bs ? 'away' : 'flat';
    add(verdict);
    const first = verdict === 'away' ? ` ${JSON.stringify(n[0]).slice(0, 200)}` : '';
    console.log(`${row} ${b.length}/${bs} -> ${n.length}/${ns} ${verdict.toUpperCase()}${first}`);
  }
  printCounts(counts);
}

const [dir] = process.argv.slice(2);
if (dir === undefined) {
  refuse('usage: toward-jar.mts <snapshot-dir>');
}
if (!existsSync(join(dir, 'survey'))) refuse(`no capture in ${dir}`);
const shard = currentShard();
if (shard !== undefined) {
  await runShard(dir, shard.index, shard.count);
} else {
  const totals = await runShards(fileURLToPath(import.meta.url), [dir]);
  console.log(VERDICTS.map((v) => `${v} ${totals.get(v) ?? 0}`).join(' '));
  if ((totals.get('compared') ?? 0) === 0) refuse('no input was compared');
  process.exit((totals.get('away') ?? 0) === 0 ? 0 : 1);
}
