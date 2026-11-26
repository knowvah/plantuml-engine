/**
 * Rewrites `tests/architecture/cuca-fork-pin.json` from the current tree (the
 * re-mirror fitness function, `tests/architecture/cuca-forks.test.ts`).
 *
 * Run it only to remove retired forks, or when a newly ported `src/core/` class
 * exposes forks that already existed; note which in the decision journal.
 *
 *   npx tsx scripts/update-cuca-fork-pin.ts
 */
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findCucaForks } from '../tests/helpers/cuca-forks.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const PIN_PATH = join(REPO, 'tests/architecture/cuca-fork-pin.json');
const JSON_INDENT = 2;

const forks = findCucaForks(REPO);
writeFileSync(PIN_PATH, `${JSON.stringify({ forks }, null, JSON_INDENT)}\n`);
process.stdout.write(`${PIN_PATH}: ${forks.length} forks\n`);
