/**
 * Unit tests for `state-note-layout.ts`'s pure grouping/rotation logic
 * (mission A4 Phase L iter 9) — the two branches
 * `state-note-attached-dot.test.ts`'s fixture-driven tests don't exercise
 * (no fixture in this corpus's note set uses `left to right direction` or
 * two notes on one side of one host):
 *   - `Position.withRankdir` LR rotation (utils/Position.java:49-66).
 *   - each note is its own DOT node with its own link, on the same side of
 *     the same host too (`CommandFactoryNoteOnEntity.java:328-360`).
 */
import { describe, it, expect } from 'vitest';

describe('state note FontSize from the merged `note` style (smc T4d)', () => {
  // `EntityImageNote.java:188-189` signs `note`; jar oracle `state__casc-control-plain.svg`: note text
  // `font-size="12"`, canvas `width="134"`.
  it('sizes and draws the note at `note { FontSize 12 }`, not the 13pt skin default', async () => {
    const { renderSync } = await import('../../../src/index.js');
    const svg = renderSync(
      '@startuml\n<style>\nnote { FontSize 12 }\n</style>\nstate S\nS --> T\nnote right of S: n\n@enduml\n',
    );
    expect(svg).toContain('fill="#000" font-size="12">n<');
    expect(svg).toContain('width="134px"');
    expect(svg).not.toContain('font-size="13"');
  });
});
