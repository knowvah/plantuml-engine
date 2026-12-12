// ppp progress: scripts passing, vega preproc and svg matching, and both ratchet list sizes.
// The ratchets keep each expected-failure list exact (a listed case must fail, an unlisted one pass),
// so the counts are read off the lists. Usage: npx tsx plans/python-preprocessor-port/measurements/py-status.mts
import { readFileSync } from 'node:fs';
import { listScripts, listVega } from '../../../tests/helpers/python-fixtures.js';

const list = (path: string): string[] => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as string[];
const scriptFails = new Set(list('../../../tests/unit/core/sanskrit/scripts.ratchet.expected-failures.json'));
// T18a: the PyUncaughtTest and PyCasesTest ratchets are sibling lists of the scripts family; their sizes join the scripts ratchet line.
const familyFails = ['uncaught', 'cases'].flatMap((n) => list(`../../../tests/unit/core/sanskrit/${n}.ratchet.expected-failures.json`));
const vegaFails = new Set(list('../../../tests/unit/core/tim/python-vega.ratchet.expected-failures.json'));

const scripts = listScripts()
  .map((s) => s.name)
  .filter((n) => !n.includes('deviations') && !n.includes('uncaught'));
const vega = listVega();
const preproc = vega.filter((f) => f.preproc !== undefined && f.outputs.includes('preproc')).map((f) => `${f.name}#preproc`);
const svg = vega.filter((f) => f.oracleSvg !== undefined).map((f) => `${f.name}#svg`);
const passing = (keys: string[], fails: Set<string>): string => `${keys.filter((k) => !fails.has(k)).length}/${keys.length}`;

console.log(`scripts ${passing(scripts, scriptFails)}`);
console.log(`vega preproc ${passing(preproc, vegaFails)}`);
console.log(`vega svg ${passing(svg, vegaFails)}`);
console.log(`scripts ratchet list ${scriptFails.size + familyFails.length}`);
console.log(`vega ratchet list ${vegaFails.size}`);
