/**
 * `packages/stdlib-aws/scripts/copy-assets.mjs` runs as `prepack`, so whatever
 * it leaves in `assets/` is what npm publishes. The package promises unmodified
 * files (`packages/stdlib-aws/LICENSES.md`). Runs a copy in a throwaway tree.
 */
import { readFileSync } from 'node:fs';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AWS_COPY_ASSETS, createStdlibCopyFixture, type StdlibCopyFixture } from '../helpers/stdlib-copy-fixture.js';

const VENDORED = 'assets/stdlib/awslib14';
const SHIPPED = 'packages/stdlib-aws/assets/awslib14';

let fixture: StdlibCopyFixture;

beforeEach(() => {
  fixture = createStdlibCopyFixture();
  expect(fixture.run(AWS_COPY_ASSETS)).toEqual({ status: 0, stderr: '' });
});
afterEach(() => {
  fixture.dispose();
});

const shipped = (name: string): string => readFileSync(fixture.path(`${SHIPPED}/${name}`), 'utf8');

describe('stdlib-aws copy-assets.mjs', () => {
  it('replaces a stale copy that has the same number of files', () => {
    fixture.write(`${VENDORED}/Sample.puml`, 'changed');

    expect(fixture.run(AWS_COPY_ASSETS).status).toBe(0);

    expect(shipped('Sample.puml')).toBe('changed');
  });

  it('follows a rename that keeps the number of files', () => {
    fixture.remove(`${VENDORED}/Sample.puml`);
    fixture.write(`${VENDORED}/Renamed.puml`, 'awslib14');

    expect(fixture.run(AWS_COPY_ASSETS).status).toBe(0);

    expect(shipped('Renamed.puml')).toBe('awslib14');
    expect(() => shipped('Sample.puml')).toThrow('ENOENT');
  });

  // A second `npm pack` must not delete the tree the first one is reading.
  it('leaves a current copy in place', () => {
    // The script counts only `.puml` files, and a rebuild would delete this one.
    fixture.write(`${SHIPPED}/marker.txt`, 'kept');

    expect(fixture.run(AWS_COPY_ASSETS).status).toBe(0);

    expect(shipped('marker.txt')).toBe('kept');
  });
});
