/**
 * A hidden entity still counts towards the document extent. `SvekResult#drawU` draws a hidden node and line through
 * `UHidden.HIDDEN` (`SvekResult.java:84,97`), and the ink walk's `LimitFinder` accepts `UHidden` in `apply` and measures
 * the shapes regardless (`LimitFinder.java:75-85`), so the page keeps the room of what it does not draw.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekResult.java:82-97
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/drawing/LimitFinder.java:75-85
 */
import { describe, expect, it } from 'vitest';
import { renderLegacy } from '../../helpers/legacy-activity-render.js';

const CHAIN = '@startuml\n(*) --> "Alpha"\n"Alpha" --> "Beta wide label here"\n"Beta wide label here" --> "Gamma"\n';
const WITHOUT_GAMMA = '@startuml\n(*) --> "Alpha"\n"Alpha" --> "Beta wide label here"\n@enduml';

/** The document's size from its root `style`. */
function sizeOf(svg: string): [number, number] {
  const m = /style="width:(\d+)px;height:(\d+)px/.exec(svg)!;
  return [Number(m[1]), Number(m[2])];
}

const textCount = (svg: string): number => (svg.match(/<text/g) ?? []).length;

describe('a hidden entity in the ink walk', () => {
  it('keeps the document extent it has when drawn', () => {
    const drawn = renderLegacy(`${CHAIN}@enduml`);
    const hidden = renderLegacy(`${CHAIN}hide Gamma\n@enduml`);
    expect(sizeOf(drawn)).toEqual([149, 256]);
    expect(sizeOf(hidden)).toEqual([149, 256]);
  });

  it('draws no text for it, yet leaves its room: the diagram without it is shorter', () => {
    const hidden = renderLegacy(`${CHAIN}hide Gamma\n@enduml`);
    const absent = renderLegacy(WITHOUT_GAMMA);
    expect(textCount(renderLegacy(`${CHAIN}@enduml`))).toBe(3);
    expect(textCount(hidden)).toBe(2);
    expect(textCount(absent)).toBe(2);
    expect(sizeOf(absent)).toEqual([149, 184]);
  });
});
