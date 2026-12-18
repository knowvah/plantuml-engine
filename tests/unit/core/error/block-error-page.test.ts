/**
 * The page of a failure inside a block is built from the block's `UmlSource`, the preprocessed lines
 * (`PSystemError.java`, `getTextFullBody`, over the trace the factory iterated), and not from the raw document.
 * Expected values are the jar's (`tests/fixtures/error-trace/`).
 */
import { describe, expect, it } from 'vitest';
import { render, renderAll, renderSync } from '../../../../src/index.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { errorPageText, type ErrorPageText } from '../../../helpers/error-page-text.js';
import { fixtureIncludeStore } from '../../../helpers/fixture-include-store.js';

const options = { measurer: new DeterministicMeasurer(), includeStore: fixtureIncludeStore() };
const SEQUENCE_SYNTAX = 'Syntax Error? (Assumed diagram type: sequence)';

/** The page `renderSync` and `render` both draw for the first block of `lines`. */
async function pageOf(lines: readonly string[]): Promise<ErrorPageText> {
  const source = lines.join('\n');
  const svg = renderSync(source, options);
  expect(await render(source, options)).toBe(svg);
  return errorPageText(svg);
}

describe('the error page of a block', () => {
  it('lists the preprocessed lines: no comment line', async () => {
    const source = ['@startuml', "' c1", "/' block", "comment '/", 'A -> B : one', '', '[bad', 'A -> B : six'];
    expect(await pageOf([...source, '@enduml'])).toEqual({
      from: [7],
      listing: ['@startuml', 'A -> B : one', '[bad'],
      label: SEQUENCE_SYNTAX,
      welcome: false,
    });
  });

  it('counts the preprocessed lines for the Welcome block: 5 raw lines, 3 read', async () => {
    const page = await pageOf(['@startuml', "' c1", "' c2", '[[bad', '@enduml']);
    expect(page.welcome).toBe(true);
    expect(page.from).toEqual([4]);
    expect(page.listing).toEqual(['@startuml', '[[bad']);
  });

  it('draws an empty block from the same list: the end line is the second one read', async () => {
    expect(await pageOf(['@startmindmap', "' only", "' two", "' three", '@endmindmap'])).toEqual({
      from: [5],
      listing: ['@startmindmap', '@endmindmap'],
      label: 'Empty description (Assumed diagram type: mindmap)',
      welcome: true,
    });
  });

  it('draws an include that says nothing from its own first line read, located in the include', async () => {
    expect(await pageOf(['@startuml', '!include <classy/core>', '@enduml'])).toEqual({
      from: [5],
      listing: ['@startuml'],
      label: 'Empty description (Assumed diagram type: sequence)',
      welcome: false,
    });
  });

  it('keeps document line numbers in the second block of a document', async () => {
    const first = ['@startuml', 'A -> B', '@enduml'];
    const second = ['@startuml', "' c", 'A -> B : one', '[bad', 'A -> B : two', 'A -> B : three', '@enduml'];
    const pages = await renderAll([...first, ...second].join('\n'), options);
    expect(errorPageText(pages[1]!)).toEqual({
      from: [7],
      listing: ['@startuml', 'A -> B : one', '[bad'],
      label: SEQUENCE_SYNTAX,
      welcome: false,
    });
  });
});
