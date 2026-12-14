/**
 * The caller's note look is built for a link that has a note, and for no other: a labelled link without one adds no
 * `callerNoteBuilder` call to the layout (`description-caller-links.ts#labelIn`).
 */
import { describe, expect, it, vi } from 'vitest';

import type { Theme } from '../../../src/core/theme.js';
import * as callerNote from '../../../src/diagrams/description/description-caller-note.js';

vi.mock('../../../src/diagrams/description/description-caller-note.js', async (importOriginal) => {
  const original = await importOriginal<typeof callerNote>();
  return { ...original, callerNoteBuilder: vi.fn(original.callerNoteBuilder) };
});

const { renderSync } = await import('../../../src/index.js');

/** A caller `Partial<Theme>` with one field, as `RenderOptions.theme` deep-merges it. */
const CALLER = { theme: { colors: { graph: { arrowThickness: 2 } } } as unknown as Partial<Theme> };

function noteBuilderCalls(...lines: string[]): number {
  const spy = vi.mocked(callerNote.callerNoteBuilder);
  spy.mockClear();
  renderSync(
    ['@startuml', 'skinparam mode dark', 'component A', 'component B', ...lines, '@enduml'].join('\n'),
    CALLER,
  );
  return spy.mock.calls.length;
}

describe('callerNoteBuilder under a caller theme', () => {
  it('is not asked for labelled links that have no note', () => {
    const none = noteBuilderCalls('A --> B');
    expect(noteBuilderCalls('A --> B : first', 'B --> A : second')).toBe(none);
  });

  it('is asked for a link that has a note', () => {
    const none = noteBuilderCalls('A --> B : first');
    expect(noteBuilderCalls('A --> B : first', 'note on link : noted')).toBeGreaterThan(none);
  });
});
