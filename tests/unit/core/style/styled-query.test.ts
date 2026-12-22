import { describe, expect, it } from 'vitest';
import { StyleBuilder } from '../../../../src/core/style/StyleBuilder.js';
import { styledQueryOf } from '../../../../src/core/style/StyledQuery.js';
import { StyleQueries } from '../../../../src/core/style/StyleQueries.js';
import { builderOf } from '../../../helpers/merged-style.js';

describe('styledQueryOf', () => {
  it('pairs the merged style with the query that asked', () => {
    const styled = styledQueryOf(builderOf('skinparam arrowColor red'), StyleQueries.ARROW);
    expect(styled?.query).toBe(StyleQueries.ARROW);
    expect(styled?.style.value('LineColor').asString()).toBe('red');
  });

  it('answers undefined for a builder that holds no rule', () => {
    expect(styledQueryOf(new StyleBuilder(), StyleQueries.ARROW)).toBeUndefined();
  });
});
