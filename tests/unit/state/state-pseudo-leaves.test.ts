/**
 * The pseudo-state leaves of a state diagram, drawn by their core images through the real pipeline.
 *
 * mission G4 S11: jar's `CircleStart`/`CircleEnd` apply a `#color` override (`Colors#getColor(BackGroundColor)`) to
 * FILL only -- the stroke stays the pseudostate's own `#222222` default regardless of any override. jar-verified
 * against `ceruzi-77-give569`'s raw SVG: `state start1 <<start>> #Red` renders `fill="#F00"` but
 * `style="stroke:#222222;..."` (unchanged); `state end2 <<end>> #Green` renders the inner dot `fill="#008000"` with
 * BOTH ellipses' stroke staying `#222222`.
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

/** The state source's SVG through the real pipeline (parse, entity styles, layout, render). */
function render(...lines: string[]): string {
  return renderSync(['@startuml', ...lines, '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() });
}

describe('the start circle', () => {
  it('defaults fill and stroke to the SAME #222222 with no #color override', () => {
    const svg = render('state s <<start>>');
    // `CircleStart.java:52`: a 20 px circle.
    expect(svg).toMatch(/<ellipse [^>]*rx="10" ry="10" fill="#222" style="stroke:#222;stroke-width:1;"\/>/);
  });

  // ssq T6: the inline colour is the entity's (`CircleStart.java:80-94`, `colors.getColor(style, …)`), read through the
  // parse; `#Red` sets BACK only, so the stroke keeps the style's `#222222`.
  it('applies a #color override to fill ONLY, stroke stays #222222', () => {
    const svg = render('state s <<start>> #Red');
    expect(svg).toMatch(/<ellipse[^>]*fill="#F00"[^>]*stroke:#222;/);
    expect(svg).not.toContain('stroke:#F00;');
  });
});

describe('the end circle', () => {
  it('defaults both ellipses to #222222 stroke with no #color override', () => {
    const svg = render('state e <<end>>');
    expect(svg).toContain('fill="none"');
    expect(svg).toContain('fill="#222"');
    const strokeCount = svg.split('stroke:#222;').length - 1;
    expect(strokeCount).toBe(2);
  });

  it('applies a #color override to the inner dot fill ONLY, both strokes stay #222222', () => {
    const svg = render('state e <<end>> #Green');
    expect(svg).toMatch(/<ellipse[^>]*fill="#008000"[^>]*stroke:#222;/);
    expect(svg.split('stroke:#222;').length - 1).toBe(2);
    expect(svg).not.toContain('stroke:#008000;');
  });
});

/** dss T3c sites 1-4, ssq T6: `EntityImageCircleStart.java:56-69`, `EntityImageCircleEnd.java:57-64` read the
 *  `circle.start|end` style's BackGroundColor and LineColor (oracle rows `state__cascade-bg-*`,
 *  `state__cascade-line-*`). */
describe('start/end read their own circle style', () => {
  it('start: style fill and stroke, inline #color still wins the fill only', () => {
    const style = '<style>\nstart { BackGroundColor #AAAAAA; LineColor #BB0000 }\n</style>';
    expect(render(style, 'state s <<start>>')).toMatch(/<ellipse[^>]*fill="#AAA"[^>]*stroke:#B00;/);
    expect(render(style, 'state s <<start>> #Red')).toMatch(/<ellipse[^>]*fill="#F00"[^>]*stroke:#B00;/);
  });

  it('end: ring and dot take the end style, the start style is not read', () => {
    const style =
      '<style>\nend { BackGroundColor #AAAAAA; LineColor #BB0000 }\nstart { BackGroundColor #00FF00 }\n</style>';
    const svg = render(style, 'state e <<end>>');
    expect(svg).toContain('fill="#AAA"');
    expect(svg.split('stroke:#B00;').length - 1).toBe(2);
    expect(svg).not.toContain('#0F0');
  });
});

/** Site 5, ssq T6: `EntityImageBranch.java:64-66,77-99` merges `activityDiagram, activity, diamond` and reads no
 *  inline colour (jar oracle: `state C <<choice>> #red` draws `#F1F1F1`). */
describe('choice reads its own diamond style', () => {
  it('defaults to the box colours', () => {
    const svg = render('state C <<choice>>');
    expect(svg).toMatch(/<polygon[^>]*fill="#F1F1F1"[^>]*stroke:#181818;/);
  });
  it('takes the diamond fill and stroke, ignores the state style and the inline colour', () => {
    const style =
      '<style>\ndiamond { BackGroundColor #AAAAAA; LineColor #BB0000 }\nstate { BackGroundColor #00FF00 }\n</style>';
    expect(render(style, 'state C <<choice>> #Red')).toMatch(/<polygon[^>]*fill="#AAA"[^>]*stroke:#B00;/);
  });
});
