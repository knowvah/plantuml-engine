/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/SourceStringReader.java:265-270 */
import { describe, expect, it } from 'vitest';
import { getNoValidStartMessage } from '../../../../src/core/error/error-diagrams.js';
import { NO_VALID_START_MESSAGE } from '../../../helpers/no-valid-start.js';

describe('getNoValidStartMessage', () => {
  it('asks for the version when no block opened', () => {
    expect(getNoValidStartMessage(undefined)).toBe(NO_VALID_START_MESSAGE);
  });

  it('names the missing end line of the open block', () => {
    expect(getNoValidStartMessage('chart')).toBe('@startchart without @endchart');
  });

  it('keeps the case of the start word', () => {
    expect(getNoValidStartMessage('UML')).toBe('@startUML without @endUML');
  });
});
