/**
 * `npm pack --dry-run --json` changed shape between npm 11 (an array of results) and npm 12 (an object keyed by
 * package name). semantic-release 26 hoists npm 12 into `node_modules/.bin`, so the pack tests must read both.
 */
import { describe, expect, it } from 'vitest';
import { packResultOf } from '../helpers/npm-pack-result.js';

const RESULT = { name: '@knowvah/plantuml-stdlib', size: 614511, files: [{ path: 'LICENSE' }] };

describe('packResultOf', () => {
  it("reads npm 11's array", () => {
    expect(packResultOf(JSON.stringify([RESULT]), 'stdlib')).toEqual(RESULT);
  });

  it("reads npm 12's object keyed by package name", () => {
    expect(packResultOf(JSON.stringify({ [RESULT.name]: RESULT }), 'stdlib')).toEqual(RESULT);
  });

  it.each([
    ['an empty array', '[]'],
    ['an empty object', '{}'],
  ])('names the package when npm answers %s', (_shape, stdout) => {
    expect(() => packResultOf(stdout, 'stdlib')).toThrow('npm pack --dry-run produced no output for packages/stdlib');
  });
});
