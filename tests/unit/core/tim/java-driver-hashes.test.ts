/**
 * The expected JSON of the Java drivers is regenerated from the oracle jar, never edited by hand
 * (`java-driver/make-*-expected.mjs`). Each regeneration records the SHA-256 of the driver source it ran; a
 * driver edited without a regeneration fails here, before its JSON and its source tell different stories.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DRIVERS = [
  ['ChunksDriver.java', 'python-chunks.expected.json'],
  ['RunnerDriver.java', 'python-runner.expected.json'],
] as const;

const read = (path: string): Buffer => readFileSync(new URL(path, import.meta.url));

describe('Java driver expected JSON', () => {
  it.each(DRIVERS)('%s matches the hash recorded with %s', (driver, expected) => {
    const actual = createHash('sha256')
      .update(read(`./java-driver/${driver}`))
      .digest('hex');
    expect(read(`./${expected}.driver.sha256`).toString('utf8').trim()).toBe(actual);
  });
});
