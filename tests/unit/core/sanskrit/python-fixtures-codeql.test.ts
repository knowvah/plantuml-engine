/**
 * Fitness check: no file under `tests/fixtures/python/` ends in `.py`. GitHub's CodeQL extracts every `.py` it
 * finds, and the fixtures are upstream's deliberately wrong scripts (#214: 620 Code Quality results), so they
 * live on disk as `NAME.py.txt` (`PY_FIXTURE_SUFFIX`).
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isPyFixtureFile, PYTHON_FIXTURES } from '../../../helpers/sanskrit-cases.js';

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );

describe('Python fixtures stay out of CodeQL', () => {
  const files = walk(PYTHON_FIXTURES);

  it('has no .py file', () => {
    expect(files.filter((f) => f.endsWith('.py'))).toEqual([]);
  });

  it('keeps the 169 upstream scripts as NAME.py.txt', () => {
    expect(files.filter(isPyFixtureFile)).toHaveLength(169);
  });
});
