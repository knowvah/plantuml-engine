// Copies upstream's Python tests, at the oracle pin, into tests/fixtures/python/ (ppp T1, D10).
// Reproducible: a second run rewrites the same bytes, and a file that is not in upstream's tree at the pin is
// removed, so each target tree is an exact copy. Usage: node <this file>
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const PIN = 'b066ee08c';
const UPSTREAM = join(homedir(), 'git/knowvah/plantuml');
const REPO = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const TREES = [
  ['src/test/resources/python/', 'tests/fixtures/python/scripts/'],
  ['src/test/resources/vega/python/', 'tests/fixtures/python/vega/'],
];

const git = (...args) =>
  execFileSync('git', ['-C', UPSTREAM, ...args], { maxBuffer: 64 * 1024 * 1024 });

for (const [from, to] of TREES) {
  const paths = git('ls-tree', '-r', '--name-only', PIN, '--', from).toString('utf8').split('\n').filter(Boolean);
  const wanted = new Set();
  for (const path of paths) {
    // a .py is stored as .py.txt so CodeQL does not extract it (PY_FIXTURE_SUFFIX, tests/helpers/sanskrit-cases.ts)
    const upstreamRel = path.slice(from.length);
    const rel = upstreamRel.endsWith('.py') ? `${upstreamRel}.txt` : upstreamRel;
    wanted.add(rel);
    const target = join(REPO, to, rel);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, git('show', `${PIN}:${path}`));
  }
  const root = join(REPO, to);
  const stale = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => relative(root, join(e.parentPath, e.name)).split(sep).join('/'))
    .filter((rel) => !wanted.has(rel));
  for (const rel of stale) rmSync(join(root, rel));
  console.log(`${from} -> ${to}: ${paths.length} files, ${stale.length} removed`);
}
