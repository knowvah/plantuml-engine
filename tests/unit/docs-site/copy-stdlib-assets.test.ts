/**
 * `docs-site/copy-stdlib-assets.mjs` serves each remote stdlib bundle with its
 * own licence at its root (plans/stdlib-aws-v1/decisions.md D5), and refuses to
 * serve one without it. Runs a copy of the script in a throwaway tree.
 */
import { readFileSync } from 'node:fs';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  AWS_COPY_ASSETS,
  COPY_STDLIB_ASSETS,
  createStdlibCopyFixture,
  type StdlibCopyFixture,
} from '../../helpers/stdlib-copy-fixture.js';

const SERVED = 'docs-site/public/stdlib';

let fixture: StdlibCopyFixture;

beforeEach(() => {
  fixture = createStdlibCopyFixture();
});
afterEach(() => {
  fixture.dispose();
});

const read = (relPath: string): string => readFileSync(fixture.path(relPath), 'utf8');

describe('copy-stdlib-assets.mjs', () => {
  it.each([
    ['awslib14', 'stdlib-aws', 'Creative Commons Attribution-NoDerivs 2.0'],
    ['aws', 'stdlib-aws', 'Copyright (c) 2015 Chris Passarello'],
    ['tupadr3', 'stdlib-tupadr3', 'Copyright (c) 2017 tupadr3'],
  ])('serves %s with its own licence at its root', (folder, pkg, licenceText) => {
    expect(fixture.run(COPY_STDLIB_ASSETS).status).toBe(0);

    expect(read(`${SERVED}/${folder}/Sample.puml`)).toBe(folder);
    expect(read(`${SERVED}/${folder}/LICENSE`)).toContain(licenceText);
    expect(read(`${SERVED}/${folder}/LICENSE`)).toBe(read(`packages/${pkg}/licenses/${folder}/LICENSE`));
    expect(read(`${SERVED}/${folder}/LICENSES.md`)).toBe(read(`packages/${pkg}/LICENSES.md`));
    // LICENSES.md links to `licenses/<bundle>/`, so that tree is served too (D5).
    expect(read(`${SERVED}/${folder}/licenses/${folder}/LICENSE`)).toContain(licenceText);
  });

  it.each([
    ['packages/stdlib-aws/licenses/aws/LICENSE', 'aws'],
    ['packages/stdlib-tupadr3/LICENSES.md', 'tupadr3'],
  ])('refuses to serve a bundle without %s', (missing, folder) => {
    fixture.remove(missing);

    const result = fixture.run(COPY_STDLIB_ASSETS);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      `copy-stdlib-assets: ${missing} is missing; refusing to serve ${folder} without it.`,
    );
  });

  it('runs copy-assets once for a package that backs two bundles', () => {
    fixture.append(AWS_COPY_ASSETS, "\nprocess.stderr.write('aws copy-assets ran\\n');\n");

    const result = fixture.run(COPY_STDLIB_ASSETS);

    expect(result.status).toBe(0);
    expect(result.stderr.match(/aws copy-assets ran/g)).toHaveLength(1);
  });

  it('names the package script that failed', () => {
    fixture.write(AWS_COPY_ASSETS, 'process.exit(3);\n');

    const result = fixture.run(COPY_STDLIB_ASSETS);

    expect(result.status).toBe(1);
    expect(result.stderr).toBe(`copy-stdlib-assets: ${AWS_COPY_ASSETS} failed with exit code 3.\n`);
  });
});
