/**
 * StyleQueries — generated from the Java, not hand-typed: every member line of
 * upstream `StyleQueries.java` (vendored verbatim in
 * `fixtures/style-queries-java.txt`, since CI has no upstream checkout) is
 * parsed and expanded here, and each port constant must carry exactly those
 * atoms and no level constraint.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQueries.java
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { SName } from '../../../../src/core/style/SName.js';
import { StyleQueries } from '../../../../src/core/style/StyleQueries.js';
import { StyleQuery } from '../../../../src/core/style/StyleQuery.js';

const JAVA_MEMBER_COUNT = 170;
const LINE =
  /^\d+:public static final StyleQuery (\w+) = (?:StyleQuery\.of3|(\w+)\.add)\((SName\.\w+(?:, SName\.\w+)*)\);$/;

interface JavaMember {
  readonly name: string;
  readonly parent: string | undefined;
  readonly snames: readonly SName[];
}

function javaMembers(): { members: JavaMember[]; unread: string[] } {
  const text = readFileSync(fileURLToPath(new URL('fixtures/style-queries-java.txt', import.meta.url)), 'utf8');
  const members: JavaMember[] = [];
  const unread: string[] = [];
  for (const line of text.split('\n')) {
    if (line === '' || line.startsWith('#')) continue;
    const m = LINE.exec(line);
    if (m === null) unread.push(line);
    else members.push({ name: m[1]!, parent: m[2], snames: m[3]!.split(', ').map((s) => s.slice(6) as SName) });
  }
  return { members, unread };
}

describe('StyleQueries (StyleQueries.java)', () => {
  const { members, unread } = javaMembers();
  const port = StyleQueries as Readonly<Record<string, StyleQuery>>;

  it('reads every Java member, and the counts match', () => {
    expect(unread).toEqual([]);
    expect(members).toHaveLength(JAVA_MEMBER_COUNT);
    expect(Object.keys(StyleQueries)).toEqual(members.map((m) => m.name));
  });

  it('every member carries the Java expansion (parent atoms + added names, no level)', () => {
    const expanded = new Map<string, StyleQuery>();
    for (const m of members) {
      const parent = m.parent === undefined ? StyleQuery.empty() : expanded.get(m.parent);
      expect(parent, `${m.name}: parent ${String(m.parent)} declared later`).toBeDefined();
      const expected = (parent as StyleQuery).addSNames(...m.snames);
      expanded.set(m.name, expected);
      expect(port[m.name]?.toString(), m.name).toBe(expected.toString());
      expect(port[m.name]?.equals(expected), m.name).toBe(true);
    }
  });

  it('spot checks against the Java text', () => {
    expect(StyleQueries.ROOT.toString()).toBe('[root] ');
    expect(StyleQueries.ACTIVITYDIAG_ACTIVITY_ARROW.toString()).toBe(
      '[activity, activityDiagram, arrow, element, root] ',
    );
    expect(Object.isFrozen(StyleQueries)).toBe(true);
  });
});
