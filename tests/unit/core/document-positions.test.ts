/** Each preprocessed line's place in the document: what `stylePositions` is compared against. */
import { describe, expect, it } from 'vitest';
import { documentPositions } from '../../../src/core/document-positions.js';
import { LineLocationImpl } from '../../../src/core/tim/LineLocationImpl.js';
import { StringLocated } from '../../../src/core/tim/StringLocated.js';
import { locatedLines } from '../../helpers/located-lines.js';

describe('documentPositions', () => {
  it('is empty for no line', () => {
    expect(documentPositions([])).toEqual([]);
  });

  it("is a document line's own position", () => {
    expect(documentPositions(locatedLines(['@startuml', 'A -> B', '@enduml']))).toEqual([0, 1, 2]);
  });

  it("is the root `!include` line's for a line of a nested include", () => {
    const [start, directive, after] = locatedLines(['@startuml', '!include a.iuml', 'A -> B']);
    const outer = new LineLocationImpl('a.iuml', directive!.getLocation()).oneLineRead();
    const inner = new LineLocationImpl('b.iuml', outer).oneLineRead().oneLineRead();
    const lines = [start!, new StringLocated('x', outer), new StringLocated('y', inner), after!];
    expect(documentPositions(lines)).toEqual([0, 1, 1, 2]);
  });

  it("is the last document position for a run with no document root, a `!theme`'s text", () => {
    const [start, , after] = locatedLines(['@startuml', '!theme t', 'A -> B']);
    const theme = locatedLines(['skinparam a 1', 'skinparam b 2'], 'puml-theme-t.puml');
    expect(documentPositions([start!, ...theme, after!])).toEqual([0, 0, 0, 2]);
  });
});
