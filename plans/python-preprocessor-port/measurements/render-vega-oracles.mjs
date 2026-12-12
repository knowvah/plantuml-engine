// Renders the jar SVG of every vega/python fixture whose front matter `output:` lists svg (ppp T1, D10).
// The front matter is stripped as VegaInputFile.parse does (VegaInputFile.java:100-125: the lines from the first
// trimmed `---` to the second are dropped, the rest joined with "\n"); supporting files (.inc, .txt, .json) are
// copied beside, so `!include` and `puml.read` resolve as upstream's resource tree. Usage: node <this file>
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const VEGA = join(REPO, 'tests/fixtures/python/vega');
const ORACLE = join(REPO, 'tests/fixtures/python/vega-oracle');
const BATCH = 12;
/** The jar's "some diagrams have syntax errors" status: not a batch failure, the error pages are written. @see ExitStatus.java:41 */
const EXIT_DIAGRAM_ERROR = 200;

const walk = (dir) =>
  readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));

/**
 * VegaInputFile.parse: [front matter lines, puml lines]. Not exported (this file renders on import): it repeats
 * `splitFrontMatter` of tests/helpers/python-fixtures.ts, which a plain .mjs cannot import from TypeScript.
 */
function splitFrontMatter(text) {
  const yaml = [];
  const puml = [];
  let inside = false;
  let done = false;
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    if (!done && line.trim() === '---') {
      if (!inside) inside = true;
      else {
        inside = false;
        done = true;
      }
      continue;
    }
    (inside ? yaml : puml).push(line);
  }
  return [yaml, puml];
}

/** VegaInputFile.getOutputs: no header or no `output` key means svg. */
function wantsSvg(yaml) {
  const out = yaml.find((l) => /^output\s*:/.test(l));
  if (out === undefined) return true;
  return out.replace(/^output\s*:/, '').split(',').some((s) => s.trim() === 'svg');
}

const tmp = mkdtempSync(join(tmpdir(), 'ppp-vega-'));
let rendered = 0;
const missing = [];
try {
  const byDir = new Map();
  for (const file of walk(VEGA)) {
    const rel = relative(VEGA, file);
    const target = join(tmp, 'src', rel);
    mkdirSync(dirname(target), { recursive: true });
    if (!file.endsWith('.puml')) {
      if (!/\.(svg|preproc|md)$/.test(file)) copyFileSync(file, target);
      continue;
    }
    const [yaml, puml] = splitFrontMatter(readFileSync(file, 'utf8'));
    writeFileSync(target, puml.join('\n'));
    if (!wantsSvg(yaml)) continue;
    const dir = dirname(rel);
    if (!byDir.has(dir)) byDir.set(dir, []);
    byDir.get(dir).push(rel);
  }

  for (const [dir, rels] of byDir) {
    for (let i = 0; i < rels.length; i += BATCH) {
      const batch = rels.slice(i, i + BATCH);
      const out = join(tmp, 'out', dir);
      const r = spawnSync(join(REPO, 'scripts/oracle-render.sh'), [out, ...batch.map((r) => join(tmp, 'src', r))], {
        cwd: REPO,
        encoding: 'utf8',
      });
      if (r.status !== 0 && r.status !== EXIT_DIAGRAM_ERROR) console.error(`batch ${dir}#${i}: exit ${r.status}\n${r.stderr}`);
      for (const rel of batch) {
        const base = rel.replace(/^.*\//, '').replace(/\.puml$/, '');
        // `@startuml <name>` names the CLI's output file after <name> (BlockUml.getFileOrDirname).
        const named = readFileSync(join(tmp, 'src', rel), 'utf8').match(/^@start\w+[ \t]+([^\n(]+?)\s*$/m);
        const svg = [`${base}.svg`, named ? `${named[1]}.svg` : ''].map((n) => join(out, n)).find((f) => existsSync(f));
        try {
          const dest = join(ORACLE, rel.replace(/\.puml$/, '.svg'));
          mkdirSync(dirname(dest), { recursive: true });
          if (svg === undefined) throw new Error('missing');
          copyFileSync(svg, dest);
          rendered++;
        } catch (e) {
          console.error(`${rel}: no SVG (${e instanceof Error ? e.message : String(e)})`);
          missing.push(rel);
        }
        // a batch the jar refused whole may leave no out dir
        const pages = existsSync(out) ? readdirSync(out) : [];
        const extra = pages.filter((n) => n.startsWith(`${base}_`) && /_\d{3}\.svg$/.test(n));
        if (extra.length > 0) console.error(`${rel}: extra pages ${extra.join(' ')}`);
      }
    }
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
console.log(`rendered ${rendered}; missing ${missing.length}${missing.length ? ': ' + missing.join(' ') : ''}`);
// a missing oracle fails the run, so a caller (or CI) cannot take a partial set for a complete one
if (missing.length > 0) process.exitCode = 1;
