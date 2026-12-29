/**
 * A class diagram's description leaf is core's `EntityImageDescription` (cuts #195, csq T10): it reads `styleTitle`,
 * `{root, element, classDiagram, <symbol SNames>, title}` merged with its stereotype on the entity's own builder
 * (`EntityImageDescription.java:142-151`, `Entity.java:760-772`). Expected values from the jar oracles under
 * `tests/fixtures/class-usymbol-title-style/` and `tests/fixtures/usecase-title-style/skin-title-allowmixing.svg`.
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';
import { tagsOf } from '../../helpers/svg-tags.js';

/** `skinparam titleBorderColor red` / `titleBorderThickness 2` (`FromSkinparamToStyle.java:166-169`). */
const TITLE_SKINPARAMS = 'skinparam titleBorderColor red\nskinparam titleBorderThickness 2';

/** `red` and `blue` as the SVG writer shortens them, the oracle's `#F00`. */
const RED_SVG = '#F00';
const BLUE_SVG = '#00F';

/** The default stroke the jar keeps for a description leaf (`style-after.svg`). */
const DEFAULT_LINE = '#181818';
const DEFAULT_THICKNESS = 0.5;

function render(source: string): string {
  return renderSync(source, { measurer: new DeterministicMeasurer() });
}

/** A class diagram of `class K` and `body`, mixing allowed. */
function mixed(...body: string[]): string {
  return render(['@startuml', 'allowmixing', ...body, '@enduml'].join('\n'));
}

/** The `style` attribute of a stroke. */
function stroke(color: string, thickness: number): string {
  return `style="stroke:${color};stroke-width:${thickness};"`;
}

describe('a description leaf reads styleTitle on its own builder (EntityImageDescription.java:115-161)', () => {
  it('an actor, a component and a database take the bare title skinparams (GeneralImageBuilder.java:162-180)', () => {
    for (const usymbol of ['actor', 'component', 'database', 'actor/']) {
      const svg = mixed(TITLE_SKINPARAMS, 'class K', `${usymbol} D`);
      expect([usymbol, svg.includes(stroke(RED_SVG, 2))]).toEqual([usymbol, true]);
    }
  });

  it('a <style> after the leaf does not reach it: the entity builder (Entity.java:760-772)', () => {
    const late = ['<style>', 'title {', 'LineColor blue', 'LineThickness 3', '}', '</style>'];
    const after = mixed('usecase U', ...late);
    expect(after).toMatch(new RegExp(`<ellipse[^>]*${stroke(DEFAULT_LINE, DEFAULT_THICKNESS)}`));
    const before = mixed(...late, 'usecase U');
    expect(before).toMatch(new RegExp(`<ellipse[^>]*${stroke(BLUE_SVG, 3)}`));
  });

  it('a class and an object keep their own stroke', () => {
    for (const line of ['class X', 'object X']) {
      const svg = mixed(TITLE_SKINPARAMS, line);
      expect([line, svg.includes(stroke(RED_SVG, 2))]).toEqual([line, false]);
      const box = tagsOf(svg, 'rect')[0]!;
      expect([line, box['stroke'], box['stroke-width']]).toEqual([line, DEFAULT_LINE, String(DEFAULT_THICKNESS)]);
    }
  });

  it('a multi-line element carries its stereotype and colour (CommandCreateElementMultilines.java:213-235)', () => {
    const tag = ['<style>', '.hot {', 'FontColor blue', '}', '</style>'];
    const svg = mixed(...tag, 'rectangle P <<hot>> #yellow [', 'one', ']');
    expect(svg).toMatch(/<rect [^>]*fill="#FF0"/);
    expect(svg).toMatch(new RegExp(`<text[^>]*fill="${BLUE_SVG}"[^>]*>one</text>`));
  });
});

describe('the class draw strokes description leaves from styleTitle', () => {
  it('skin-title-allowmixing: the usecase ellipse and the actor are #F00 at 2', () => {
    const svg = render(
      `@startuml\nallowmixing\n${TITLE_SKINPARAMS}\nclass K\nusecase U\nactor A\nA --> U\nK --> U\n@enduml`,
    );
    const red = `style="stroke:${RED_SVG};stroke-width:2;"`;
    // The usecase ellipse, the actor's head, and the actor's body path: three, as the oracle has.
    expect(svg.match(new RegExp(`<ellipse[^>]*fill="#F1F1F1" ${red}`, 'g'))?.length).toBe(2);
    expect(svg.match(new RegExp(`<path[^>]*${red} fill="none"`, 'g'))?.length).toBe(1);
  });

  it('title-back: titleBackgroundColor fills the usecase #FF0; inline-back: a bare #pink still wins', () => {
    const back = render('@startuml\nallowmixing\nskinparam titleBackgroundColor yellow\nclass K\nusecase U\n@enduml');
    expect(back).toMatch(/<ellipse[^>]*fill="#FF0"/);
    const pink = render(
      '@startuml\nallowmixing\nskinparam titleBackgroundColor yellow\nclass K\nusecase U #pink\n@enduml',
    );
    expect(pink).toMatch(/<ellipse[^>]*fill="#FFC0CB"/);
  });
});

describe('the class sizer reads the same stroke (EntityImageDescription.java:168,177)', () => {
  const ISSUE = `@startuml\nallowmixing\n${TITLE_SKINPARAMS}\nclass K\nusecase U\nactor A\nA --> U\nK --> U\n@enduml`;

  it('skin-title-allowmixing: the canvas is the jar 126 x 177, the usecase and actor head where the jar puts them', () => {
    const svg = render(ISSUE);
    expect(svg).toContain('viewBox="0 0 126 177"');
    expect(svg).toContain('<ellipse cx="62.675" cy="152.092" rx="13.115" ry="11.092"');
    expect(svg).toContain('<ellipse cx="98.68" cy="14" rx="8" ry="8"');
  });

  it('usecase-border: each leaf sizes with its own thickness (usecase 1, actor 2)', () => {
    const svg = render(
      `@startuml\nallowmixing\n${TITLE_SKINPARAMS}\nclass K\nskinparam usecaseBorderColor green\n` +
        'skinparam usecaseBorderThickness 1\nusecase U\nactor A\nK --> U\nA --> U\n@enduml',
    );
    expect(svg).toContain('viewBox="0 0 126 177"');
    expect(svg).toMatch(/<ellipse cx="62.675" cy="152.092"[^>]*style="stroke:#008000;stroke-width:1;"/);
    expect(svg).toMatch(/<ellipse cx="98.68" cy="14"[^>]*style="stroke:#F00;stroke-width:2;"/);
  });
});

describe('the class usecase sizer measures the stereotype it draws (EntityImageDescription.java:193-202)', () => {
  it('stereo: usecase U <<S>> sizes its DOT node with the «S» block, canvas 126 x 167 as the jar', () => {
    const svg = render(
      `@startuml\nallowmixing\n${TITLE_SKINPARAMS}\nclass K\nskinparam usecaseBorderColor<<S>> blue\n` +
        'usecase U <<S>>\nusecase V\nK --> U\nK --> V\n@enduml',
    );
    expect(svg).toContain('viewBox="0 0 126 167"');
    expect(svg).toContain('<text x="95.332" y="137.499" fill="#000" font-size="14">V</text>');
  });
});
