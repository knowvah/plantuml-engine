/**
 * Render `<doc>.<theme>.svg` for every row of a caller-theme fixture directory with the pinned jar: `--theme <name>` where
 * `themes.json` gives a `jarTheme`, else `-config` with its `config` lines. One JVM per theme, side by side.
 *
 *   node plans/caller-theme-config/measurements/render-oracles.mjs <fixtures-dir> <out-dir> [substring of a doc name]
 */
import { execFile } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RENDER = fileURLToPath(new URL('../../../scripts/oracle-render.sh', import.meta.url));
/** What the jar exits with when one of its pages is an error page; every SVG is still written. */
const ERROR_PAGE_EXIT = 200;

function refuse(why) {
  console.error(why);
  process.exit(2);
}

const [dir, out, only = ''] = process.argv.slice(2);
if (out === undefined) refuse('usage: render-oracles.mjs <fixtures-dir> <out-dir> [substring of a doc name]');
const read = (name) => JSON.parse(readFileSync(join(dir, name), 'utf8'));
const themes = read('themes.json');
const rows = read('rows.json');
const unknown = [...new Set(Object.values(rows).flat())].filter((name) => !Object.hasOwn(themes, name));
if (unknown.length > 0) refuse(`rows.json names themes that themes.json does not have: ${unknown.join(', ')}`);
if (!Object.keys(rows).some((doc) => doc.includes(only))) refuse(`no row of rows.json has '${only}' in its name`);

function run(args) {
  return new Promise((done, fail) => {
    execFile(RENDER, args, (error, _stdout, stderr) => {
      if (error !== null && error.code !== ERROR_PAGE_EXIT) fail(new Error(`${error.message}\n${stderr}`));
      else done();
    });
  });
}

async function renderTheme([name, { jarTheme, config }]) {
  const docs = Object.keys(rows).filter((doc) => rows[doc].includes(name) && doc.includes(only));
  if (docs.length === 0) return 0;
  const tmp = mkdtempSync(join(tmpdir(), 'ctc-'));
  const cfg = join(tmp, 'config.cfg');
  if (config !== undefined) writeFileSync(cfg, `${config.join('\n')}\n`);
  const flags = jarTheme === undefined ? ['-config', cfg] : ['--theme', jarTheme];
  await run([tmp, ...flags, ...docs.map((doc) => resolve(dir, `${doc}.puml`))]);
  for (const doc of docs) copyFileSync(join(tmp, `${doc}.svg`), join(out, `${doc}.${name}.svg`));
  rmSync(tmp, { recursive: true });
  return docs.length;
}

mkdirSync(out, { recursive: true });
const counts = await Promise.all(Object.entries(themes).map(renderTheme));
console.log(`rendered ${counts.reduce((a, b) => a + b, 0)}`);
