/**
 * The core edge-label pipeline (`svek-edge-texts.ts`) on an engine that is not state: a legacy activity link whose
 * label starts with a visibility character (`LinkArg.build` takes it off, `SvekEdge#addVisibilityModifier` draws its
 * icon left of the label, `SvekEdge.java:389-400`) and a `note on link` merged onto the label (`SvekEdge.java:307-326`).
 * The dimensions are the render's current ones.
 */
import { describe, expect, it } from 'vitest';
import { renderLegacy } from '../../helpers/legacy-activity-render.js';

const HEAD = '@startuml\n(*) --> "A"\n';
const NOTE = 'note on link : linknote\n';

/** The document's size from its root `style`. */
function sizeOf(svg: string): [number, number] {
  const m = /style="width:(\d+)px;height:(\d+)px/.exec(svg)!;
  return [Number(m[1]), Number(m[2])];
}

const countOf = (svg: string, text: string): number => svg.split(`>${text}<`).length - 1;
const iconsOf = (svg: string): number => svg.split('data-visibility-modifier="PUBLIC_METHOD"').length - 1;

describe('a link label with a visibility character and a note on link', () => {
  it('draws the label once without its character, behind an icon', () => {
    const svg = renderLegacy(`${HEAD}"A" --> [+shared] "B"\n@enduml`);
    expect([countOf(svg, 'shared'), countOf(svg, '+shared'), iconsOf(svg)]).toEqual([1, 0, 1]);
    expect(sizeOf(svg)).toEqual([83, 200]);
  });

  it('the icon is the character: the same label without it is narrower and has none', () => {
    const svg = renderLegacy(`${HEAD}"A" --> [shared] "B"\n@enduml`);
    expect([countOf(svg, 'shared'), iconsOf(svg)]).toEqual([1, 0]);
    expect(sizeOf(svg)).toEqual([71, 198]);
  });

  it('draws the note beside the label, both once, and the page grows for the merged block', () => {
    const svg = renderLegacy(`${HEAD}"A" --> [+shared] "B"\n${NOTE}@enduml`);
    expect([countOf(svg, 'shared'), countOf(svg, 'linknote'), iconsOf(svg)]).toEqual([1, 1, 1]);
    expect(sizeOf(svg)).toEqual([106, 233]);
  });

  it('a note on a link with no label reserves the note alone', () => {
    const svg = renderLegacy(`${HEAD}"A" --> "B"\n${NOTE}@enduml`);
    expect([countOf(svg, 'linknote'), iconsOf(svg)]).toEqual([1, 0]);
    expect(sizeOf(svg)).toEqual([106, 218]);
  });

  it('a bottom note merges the same pair, below the label, to the same size', () => {
    const svg = renderLegacy(`${HEAD}"A" --> [+shared] "B"\nnote bottom on link : linknote\n@enduml`);
    expect([countOf(svg, 'shared'), countOf(svg, 'linknote')]).toEqual([1, 1]);
    expect(sizeOf(svg)).toEqual([106, 233]);
  });
});
