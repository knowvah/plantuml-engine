/**
 * A sametail link is drawn as an undecorated one (`Link#getType`, Link.java:238-239), but its comment and path id
 * read the raw `type` field (Link.java:106-121). The expected values are the jar's, in `dsd-group-inheritance.svg`.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/abel/Link.java:106-121, 234-239
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { withJarCompatibleStyleInput } from '../../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../../src/index.js';

const FIXTURE = join(__dirname, '../../../fixtures/description-svek-driver/dsd-group-inheritance');

const read = (ext: string): string => readFileSync(`${FIXTURE}.${ext}`, 'utf8');
const commentsOf = (svg: string): string[] => [...svg.matchAll(/<!--([\s\S]*?)-->/g)].map((m) => m[1]!);
const idsOf = (svg: string): string[] => [...svg.matchAll(/<path [^>]*id="([^"]*)"/g)].map((m) => m[1]!);

describe('groupInheritance 2 on two extends links', () => {
  const ours = renderSync(
    read('puml'),
    withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), filename: 'in.puml' }),
  );

  it("reads the link's path ids off the raw type, as the jar", () => {
    expect(idsOf(ours)).toEqual(['A-backto-B', 'A-backto-C']);
    expect(idsOf(ours)).toEqual(idsOf(read('svg')));
  });

  it("reads the link's comments off the raw type, as the jar", () => {
    expect(commentsOf(ours).filter((c) => c.includes('link'))).toEqual(['reverse link A to B', 'reverse link A to C']);
    expect(commentsOf(ours)).toEqual(commentsOf(read('svg')));
  });
});
