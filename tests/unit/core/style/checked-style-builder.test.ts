import { describe, expect, it } from 'vitest';
import { checkedStyleBuilder } from '../../../../src/core/style/checked-style-builder.js';
import { StyleBuilder } from '../../../../src/core/style/StyleBuilder.js';

describe('checkedStyleBuilder', () => {
  it('answers the builder it is given, and refuses anything else', () => {
    const builder = new StyleBuilder();
    expect(checkedStyleBuilder(builder)).toBe(builder);
    for (const other of [undefined, null, {}])
      expect(() => checkedStyleBuilder(other)).toThrow('ClassCastException: not a style StyleBuilder');
  });
});
