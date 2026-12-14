/**
 * Compares the port with the jar on every probe of `make-probes.py`.
 *
 *   npx tsx plans/include-resolution/measurements/measure.mts <repo> <probes> <jar-out> [part-of-name]
 *
 * `sync`: renderSync with a store that holds every file of the case. `hosted`: render() with that store and a fetcher
 * that always fails. `async`: render() with no store and a fetcher that serves the files by normalised path. `asked`:
 * what that fetcher was asked for. Each prints `ok`/`ERR` (our error page drew) and the `compareSvg` count.
 *
 * A way agrees with the jar when both draw at 0 diffs, or both draw an error page. The last line counts that for each
 * way. Exit 1 when a case has no svg of the jar (`NO-ORACLE`), or when the port throws.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';

const [repo, probes, jar, only] = process.argv.slice(2);
if (repo === undefined || probes === undefined || jar === undefined) {
  console.error('usage: measure.mts <repo> <probes> <jar-out> [part-of-name]');
  process.exit(2);
}
const { renderSync, render } = await import(`${repo}/src/index.ts`);
const { MapIncludeStore } = await import(`${repo}/src/core/tim/IncludeStore.ts`);
const { DeterministicMeasurer } = await import(`${repo}/src/core/measurer-deterministic.ts`);
const { setErrorPageObserver } = await import(`${repo}/src/core/error/error-renderer.ts`);
const { compareSvg } = await import(`${repo}/tests/oracle/svg-conformance/compare.ts`);

type Files = Record<string, string>;

function tree(dir: string, pre = '', out: Files = {}): Files {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) tree(p, `${pre}${f.replace(/\.zip\.d$/, '.zip')}/`, out);
    else if (!f.endsWith('.zip') && f !== 'diagram.puml') out[pre + f] = readFileSync(p, 'utf8');
  }
  return out;
}

let errorPage = false;
setErrorPageObserver(() => {
  errorPage = true;
});
const texts = (s: string): string[] =>
  [...s.matchAll(/<text[^>]*>([^<]*)/g)].map((m) => m[1]!.replace(/&#160;| /g, ' '));
const measurer = new DeterministicMeasurer();

const WAYS = {
  sync: (src: string, files: Files) => renderSync(src, { measurer, includeStore: new MapIncludeStore(files) }),
  hosted: (src: string, files: Files) =>
    render(src, {
      measurer,
      includeStore: new MapIncludeStore(files),
      fetcher: async (u: string) => Promise.reject(new Error(`404 ${u}`)),
    }),
  async: (src: string, files: Files, asked: string[]) =>
    render(src, {
      measurer,
      fetcher: async (u: string) => {
        asked.push(u);
        const text = files[posix.normalize(u)];
        if (text === undefined) throw new Error(`404 ${u}`);
        return text;
      },
    }),
};
type Way = keyof typeof WAYS;

const tally: Record<Way, number> = { sync: 0, hosted: 0, async: 0 };
let cases = 0;
let faults = 0;

async function measured(way: Way, src: string, files: Files, jarSvg: string, asked: string[]): Promise<string> {
  errorPage = false;
  try {
    const svg: string = await WAYS[way](src, files, asked);
    const diffs = compareSvg(svg, jarSvg, 'deterministic').diffs.length;
    const agrees = jarSvg.includes('[From') ? errorPage : diffs === 0 && !errorPage;
    if (agrees) tally[way]++;
    return errorPage ? `ERR ${diffs} ${(texts(svg).at(-1) ?? '').slice(0, 50)}` : `ok  ${diffs}`;
  } catch (e) {
    faults++;
    return `THROW ${(e as Error).message}`;
  }
}

for (const c of readdirSync(probes).sort()) {
  if (!statSync(join(probes, c)).isDirectory() || (only !== undefined && !c.includes(only))) continue;

  cases++;
  const jarPath = join(jar, c, 'diagram.svg');
  if (!existsSync(jarPath)) {
    faults++;
    console.log(`${c.padEnd(22)} NO-ORACLE ${jarPath}`);
    continue;
  }
  const src = readFileSync(join(probes, c, 'diagram.puml'), 'utf8');
  const files = tree(join(probes, c));
  const jarSvg = readFileSync(jarPath, 'utf8');
  const jarTexts = texts(jarSvg);
  const jarSays = jarSvg.includes('[From')
    ? `ERR ${(jarTexts.at(-1) ?? '').slice(0, 60)}`
    : `draws ${[...new Set(jarTexts)].join(',').slice(0, 60)}`;
  const asked: string[] = [];
  const results: string[] = [];
  for (const way of Object.keys(WAYS) as Way[])
    results.push(`${way} ${await measured(way, src, files, jarSvg, asked)}`);
  console.log(`${c.padEnd(22)} jar ${jarSays} | ${results.join(' | ')} | asked ${asked.join(' ')}`);
}
const counts = Object.entries(tally).map(([way, n]) => `${way} ${n}`);
console.log(`agree, of ${cases} cases: ${counts.join(', ')}`);
process.exitCode = faults === 0 && cases > 0 ? 0 : 1;
