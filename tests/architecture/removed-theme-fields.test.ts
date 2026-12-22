/**
 * Fitness test: no module of `src` names a state or description style field #313 deleted from `Theme`, comments
 * included. Upstream has no such field; `tests/helpers/removed-theme-fields.ts` gives the Java.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { REMOVED_STATE_STYLE_FIELDS } from '../helpers/removed-theme-fields.js';

const REMOVED_FIELD = new RegExp(String.raw`\b(?:${REMOVED_STATE_STYLE_FIELDS.join('|')})\b`);

function namesOne(path: string): boolean {
  return REMOVED_FIELD.test(readFileSync(path, 'utf8'));
}

describe('the state and description style fields (#313)', () => {
  it('are named by no module of src', () => {
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.ts'));
    expect(files).toContain(join('core', 'theme.ts'));
    expect(files.filter((name) => namesOne(join('src', name)))).toEqual([]);
  });

  it('are found where they are named', () => {
    expect(namesOne('tests/helpers/removed-theme-fields.ts')).toBe(true);
  });
});
