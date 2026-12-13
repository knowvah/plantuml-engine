/**
 * The record a link line keeps beside its core link takes its label and quantifier texts from `Labels` (the one set
 * of rules `CommandLinkElement` has), swapped as the link is for a left or up line (`Link#getInv`).
 * Expected texts: the oracle jar's, for `a --> b : “1” uses “n”` (U+201C/U+201D quotes, `Labels.java:74-76` `[%g]`).
 */
import { describe, expect, it } from 'vitest';

import { labelPlainText } from '../../../src/core/svek/svek-edge-texts.js';
import { parseDescriptionLines } from '../../helpers/description-parse.js';

const OPEN = '“';
const CLOSE = '”';
const curly = (text: string): string => `${OPEN}${text}${CLOSE}`;

function recordOf(line: string) {
  const ast = parseDescriptionLines('component a', 'component b', line);
  const link = ast.diagram!.getLinks()[0]!;
  const record = ast.links[0]!;
  return {
    record: [record.firstLabel, record.label, record.secondLabel],
    core: [link.getQuantifier1(), labelPlainText(link), link.getQuantifier2()],
  };
}

describe('link record texts', () => {
  it('reads curly-quoted quantifiers as the jar does', () => {
    const { record, core } = recordOf(`a --> b : ${curly('1')} uses ${curly('n')}`);
    expect(record).toEqual(['1', 'uses', 'n']);
    expect(core).toEqual(['1', 'uses', 'n']);
  });

  it('keeps record and core link in step for a left line, which swaps the quantifiers', () => {
    const { record, core } = recordOf('a -left-> b : "1" uses "n"');
    expect(record).toEqual(['n', 'uses', '1']);
    expect(core).toEqual(['n', 'uses', '1']);
  });

  it('strips one pair of quotes around a whole label, whatever the written quantifiers', () => {
    expect(recordOf('a "1" --> "n" b : "uses"').record).toEqual(['1', 'uses', 'n']);
  });
});
