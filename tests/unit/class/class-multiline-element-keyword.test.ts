/**
 * The leaf type and the symbol a multi-line element takes from its keyword
 * (`CommandCreateElementMultilines.java:183-197`), and the keywords its command does not take.
 */
import { describe, expect, it } from 'vitest';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';
import { parseClassLines } from '../../helpers/class-parse.js';

const block = (keyword: string): string[] => ['class A', `${keyword} U [`, 'x', 'y', ']'];

describe('the keyword of a multi-line element', () => {
  it.each([
    ['usecase', LeafType.USECASE, 'USymbolUsecase'],
    ['usecase/', LeafType.USECASE_BUSINESS, 'USymbolUsecase'],
    ['node', LeafType.DESCRIPTION, 'USymbolNode'],
    // The four-argument `USymbols.fromString` knows it, the single-line command's does not (`:190`).
    ['circle', LeafType.DESCRIPTION, 'USymbolInterface'],
  ])('%s', (keyword, leafType, symbol) => {
    const entity = parseClassLines(...block(keyword)).classifiers.find((c) => c.id === 'U')!.entity!;
    expect([entity.getLeafType(), entity.getUSymbol()!.constructor.name]).toEqual([leafType, symbol]);
  });

  it.each(['port', 'portin', 'portout'])(
    '%s has no symbol: the command throws (:192-193), which refuses the block',
    (kw) => {
      expect(() => parseClassLines(...block(kw))).toThrow('java.lang.IllegalStateException');
    },
  );

  // `archimate` is not in `CommandCreateElementFull.ALL_TYPES` (`:78`).
  it('archimate opens no block beside a class: a syntax error on its line, as the jar', () => {
    const svg = renderSync(['@startuml', ...block('archimate'), '@enduml'].join('\n'), {
      measurer: new DeterministicMeasurer(),
    });
    expect(svg).toMatch(/\(line 3\) \]<.*>[^<]*Syntax Error/s);
  });
});
