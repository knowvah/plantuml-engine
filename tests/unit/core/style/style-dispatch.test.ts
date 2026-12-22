/** Where `createStyleDispatch` places a declaration: `CommandSkinParam` runs at its own line (`SkinParam.java:164-167`). */
import { describe, expect, it } from 'vitest';
import type { UmlSource } from '../../../../src/core/block-extractor.js';
import { createStyleDispatch, executeDeclarationsBefore } from '../../../../src/core/style/style-dispatch.js';
import { StyleQueries } from '../../../../src/core/style/StyleQueries.js';

const KEY = 'arrowcolor';
const styleSource = { skinparam: new Map([[KEY, 'red']]), styles: [] };
const skinparamAssignments: UmlSource['skinparamAssignments'] = [{ key: KEY, value: 'red', position: 5, order: 0 }];

type Source = Parameters<typeof createStyleDispatch>[0];

/** The arrow's `LineColor` once the declarations before `position` ran. */
function arrowColorAt(source: Source, position: number): string | undefined {
  const dispatch = createStyleDispatch(source);
  expect(executeDeclarationsBefore(dispatch, position)).toBeNull();
  const merged = dispatch.style.getCurrentStyleBuilder().getMergedStyle(StyleQueries.ARROW);
  return merged?.value('LineColor').asString() ?? undefined;
}

describe('createStyleDispatch', () => {
  it('runs a skinparam at its own line when the source locates it, as a whole UmlSource does', () => {
    const source = { styleSource, skinparamAssignments };
    expect(createStyleDispatch(source).pending.map((d) => d.position)).toEqual([5]);
    expect(arrowColorAt(source, 5)).not.toBe('red');
    expect(arrowColorAt(source, 6)).toBe('red');
  });

  it('runs a skinparam before every line when the source does not', () => {
    expect(arrowColorAt({ styleSource }, 0)).toBe('red');
  });

  it('a source with no styleSource has nothing to run', () => {
    expect(createStyleDispatch({ skinparamAssignments }).pending).toEqual([]);
  });
});
