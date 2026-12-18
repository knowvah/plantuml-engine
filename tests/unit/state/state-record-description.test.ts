/**
 * The records stand beside the entities until layout reads the entities (clst D4, #303): a state's `description` is
 * the raw body its commands gave the bodier (`CommandAddField.java:87`, `CommandCreateState.java:236-238`).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { BodierJSon } from '../../../src/core/cucadiagram/BodierJSon.js';
import { BodierMap } from '../../../src/core/cucadiagram/BodierMap.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { parseStyledState, stateBlockOf } from '../../helpers/state-style-source.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/command-layer-state');

/** Each recorded state's lines, and its entity's. */
function linesOf(text: string): { id: string; record: readonly string[]; body: readonly string[] }[] {
  const result = parseState(stateBlockOf(text).source);
  if (!('states' in result)) return [];
  return [...result.diagram!.records.stateOf]
    .filter(([entity]) => !(entity.getBodier() instanceof BodierMap || entity.getBodier() instanceof BodierJSon))
    .map(([entity, state]) => ({
      id: state.id,
      record: state.description ?? [],
      body: entity.getBodier().getRawBody(),
    }));
}

describe("a state record's description", () => {
  it('is the raw body of the entity on every authored fixture', () => {
    const rows = readdirSync(FIXTURES)
      .filter((f) => f.endsWith('.puml'))
      .flatMap((f) => linesOf(readFileSync(join(FIXTURES, f), 'utf8')));
    expect(rows.filter((row) => row.body.length > 0).length).toBeGreaterThan(0);
    for (const { id, record, body } of rows) expect(record, id).toEqual(body);
  });

  it('holds the lines of the declaration and of each field command, in order', () => {
    const text = ['@startuml', 'state A : one', 'A : two', 'state C {', '}', 'C : three', '@enduml'].join('\n');
    expect(parseStyledState(text).states.map((s) => s.description)).toEqual([['one', 'two'], ['three']]);
    expect(linesOf(text).map(({ record, body }) => [record, body])).toEqual([
      [
        ['one', 'two'],
        ['one', 'two'],
      ],
      [['three'], ['three']],
    ]);
  });
});
