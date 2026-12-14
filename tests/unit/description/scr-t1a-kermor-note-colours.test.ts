/**
 * scr-T1a -- the `!pragma kermor on` group note is an `EntityImageNoteLink` built from the note's own `Colors`
 * (`Cluster.java:393-399`), signed `ComponentType.NOTE` = `{root, element, sequenceDiagram, note}`
 * (`EntityImageNoteLink.java:61-65`, `ComponentType.java:98-99`). Expected fills are the jar's, from the
 * `component__kgn-*` oracles in `tests/fixtures/diagram-style-scope/`.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

const DIR = 'tests/fixtures/diagram-style-scope';
const NOTE_FILL = /<path d="M[\d.]+,[\d.]+ L[^"]*" style="stroke:#181818;stroke-width:0\.5;" fill="(#[0-9A-F]+)"\/>/;

function noteFill(row: string): string | undefined {
  const src = readFileSync(`${DIR}/${row}.puml`, 'utf8');
  return NOTE_FILL.exec(renderSync(src, { measurer: new DeterministicMeasurer() }))?.[1];
}

describe('kermor group note colours (ComponentType.NOTE + the note Colors)', () => {
  it.each([
    ['component__kgn-style-comp', '#FEFFDD'],
    ['component__kgn-style-seq', '#AAA'],
    ['component__kgn-stereo-style', '#AAA'],
    ['component__kgn-bottom-colour', '#FFC0CB'],
  ])('%s fills the note %s', (row, fill) => {
    expect(noteFill(row)).toBe(fill);
  });
});

describe('kermor group note colour slot', () => {
  const noteOf = (...notes: string[]): string =>
    renderSync(['@startuml', '!pragma kermor on', 'component C {', '[x]', '}', ...notes, '@enduml'].join('\n'), {
      measurer: new DeterministicMeasurer(),
    });

  it('keeps the first note and its colours: getNotes(position).get(0) (Cluster.java:394-397)', () => {
    const svg = noteOf('note bottom of C : first', 'note bottom of C #pink : second');
    expect(svg).toContain('>first</text>');
    expect(svg).not.toContain('>second</text>');
    expect(NOTE_FILL.exec(svg)?.[1]).toBe('#FEFFDD');
  });
});
