/**
 * eeb T2 (D5): render every `!pragma layout elk` fixture through both ELK
 * backends with identical options, and compare the SVG strings.
 *
 * Options are `renderFixtureSurveyStyle`'s (`tests/oracle/svg-conformance/
 * render-fixture.ts:50-73`): the jar-compatible style input, the survey's
 * combined sprite/emoji asset store, the fixture include store, plus `elk`.
 * Each fixture is rendered with two measurers (the deterministic one the
 * ratchets use, and production's jar measurer), once per backend.
 *
 * Run: npx jiti plans/elk-engine-backend/measurements/elk-ab.mts
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as ElkEngine from '@knowvah/elk-engine';

import { combineAssetStores } from '../../../src/core/asset-store.js';
import { setErrorPageObserver } from '../../../src/core/error/error-renderer.js';
import { createElkEngineBackend } from '../../../src/core/elk/elk-engine-backend.js';
import { createElkjsBackend } from '../../../src/core/elk/elkjs-backend.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { jarMeasurer } from '../../../src/core/measurer-jar.js';
import type { StringMeasurer } from '../../../src/core/measurer.js';
import { renderSync, type ElkBackend } from '../../../src/index.js';
import { buildEmojiAssetsStore } from '../../../scripts/emoji-assets-store.js';
import { buildSpriteAssetsStore } from '../../../scripts/sprite-assets-store.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..', '..');
const ASSET_STORE = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());

type Verdict = 'identical' | 'differs' | 'error';

interface Outcome {
  readonly svg?: string;
  readonly errorPage: boolean;
  readonly thrown?: string;
  readonly ms: number;
}

interface Row {
  readonly path: string;
  readonly verdict: Verdict;
  readonly measurers: Record<string, Verdict>;
  readonly firstDifference?: string;
  readonly error?: string;
  readonly errorPage?: { elkjs: boolean; elkEngine: boolean };
  elkjsDiffs?: number;
  elkEngineDiffs?: number;
  attribution?: string;
}

function enumerate(): string[] {
  const out = execFileSync('git', ['grep', '-l', '-i', 'pragma layout elk', '--', 'oracle/goldens', 'tests/fixtures'], {
    cwd: REPO,
    encoding: 'utf-8',
  });
  return out
    .split('\n')
    .filter((p) => p.endsWith('.puml'))
    .sort();
}

function render(markup: string, measurer: StringMeasurer, elk: ElkBackend): Outcome {
  let errorPage = false;
  setErrorPageObserver(() => {
    errorPage = true;
  });
  const start = performance.now();
  try {
    const svg = renderSync(
      markup,
      withJarCompatibleStyleInput({ measurer, assetStore: ASSET_STORE, includeStore: fixtureIncludeStore(), elk }),
    );
    return { svg, errorPage, ms: performance.now() - start };
  } catch (err) {
    return { errorPage, thrown: err instanceof Error ? err.message : String(err), ms: performance.now() - start };
  } finally {
    setErrorPageObserver(undefined);
  }
}

/** The first differing attribute or text: the tag and attribute around the first differing character. */
function firstDifference(a: string, b: string): string {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const tagStart = a.lastIndexOf('<', i);
  const attrStart = a.lastIndexOf(' ', i);
  const tag = a.slice(tagStart, a.indexOf(' ', tagStart));
  const attrA = a.slice(attrStart + 1, a.indexOf(' ', i + 1));
  const attrB = b.slice(b.lastIndexOf(' ', i) + 1, b.indexOf(' ', i + 1));
  return `${tag} ${attrA} → ${attrB} (offset ${i})`;
}

function compare(a: Outcome, b: Outcome): { verdict: Verdict; detail?: string } {
  if (a.thrown !== undefined || b.thrown !== undefined) {
    return { verdict: 'error', detail: `elkjs: ${a.thrown ?? 'ok'}; elk-engine: ${b.thrown ?? 'ok'}` };
  }
  if (a.svg === b.svg) return { verdict: 'identical' };
  return { verdict: 'differs', detail: firstDifference(a.svg!, b.svg!) };
}

async function main(): Promise<void> {
  const workerModule: unknown = await import('elkjs/lib/elk-worker.min.js');
  const elkjs = createElkjsBackend(workerModule);
  const elkEngine = createElkEngineBackend(ElkEngine);
  const measurers: Record<string, StringMeasurer> = { deterministic: new DeterministicMeasurer(), jar: jarMeasurer };
  const paths = enumerate();
  const rows: Row[] = [];
  let elkjsMs = 0;
  let elkEngineMs = 0;
  for (const path of paths) {
    const markup = readFileSync(join(REPO, path), 'utf-8');
    const verdicts: Record<string, Verdict> = {};
    let worst: { verdict: Verdict; detail?: string; a: Outcome; b: Outcome } | undefined;
    for (const [name, measurer] of Object.entries(measurers)) {
      const a = render(markup, measurer, elkjs);
      const b = render(markup, measurer, elkEngine);
      elkjsMs += a.ms;
      elkEngineMs += b.ms;
      const result = compare(a, b);
      verdicts[name] = result.verdict;
      if (worst === undefined || result.verdict !== 'identical') worst = { ...result, a, b };
    }
    const w = worst!;
    rows.push({
      path,
      verdict: w.verdict,
      measurers: verdicts,
      ...(w.verdict === 'differs' ? { firstDifference: w.detail } : {}),
      ...(w.verdict === 'error' ? { error: w.detail } : {}),
      ...(w.a.errorPage || w.b.errorPage ? { errorPage: { elkjs: w.a.errorPage, elkEngine: w.b.errorPage } } : {}),
    });
  }
  const report = { rows, elkjsMs: Math.round(elkjsMs), elkEngineMs: Math.round(elkEngineMs) };
  writeFileSync(join(HERE, 'ab-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  const count = (v: Verdict): number => rows.filter((r) => r.verdict === v).length;
  console.log(
    JSON.stringify({
      total: rows.length,
      identical: count('identical'),
      differs: count('differs'),
      error: count('error'),
      errorPages: rows.filter((r) => r.errorPage !== undefined).map((r) => r.path),
      elkjsMs: report.elkjsMs,
      elkEngineMs: report.elkEngineMs,
    }),
  );
  for (const r of rows.filter((x) => x.verdict !== 'identical')) console.log(r.verdict, r.path, r.firstDifference ?? r.error);
}

await main();
