/**
 * `class-description-style.ts` (cuts #195, csq T10): a class diagram's description leaf reads `styleTitle`,
 * `{root, element, classDiagram, <symbol SNames>, title}` merged with its stereotype on the entity's own builder
 * (`EntityImageDescription.java:142-151`, `Entity.java:760-772`). Expected values from the jar oracles under
 * `tests/fixtures/class-usymbol-title-style/` and `tests/fixtures/usecase-title-style/skin-title-allowmixing.svg`.
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { stylePaint } from '../../../src/core/style/style-reads.js';
import { ColorType } from '../../../src/core/abel/ColorType.js';
import { HColorSet } from '../../../src/core/klimt/color/HColorSet.js';
import { defaultTheme } from '../../../src/core/theme.js';
import type { ClassDescriptionStyles } from '../../../src/diagrams/class/class-description-style.js';
import { annotateStyles } from '../../../src/diagrams/class/class-style-annotate.js';
import { renderSync } from '../../../src/index.js';
import { classifierOf, parseClassLines } from '../../helpers/class-parse.js';

/** `skinparam titleBorderColor red` / `titleBorderThickness 2` (`FromSkinparamToStyle.java:166-169`). */
const TITLE_SKINPARAMS = 'skinparam titleBorderColor red\nskinparam titleBorderThickness 2';

/** `red` as `stylePaint` answers it; the SVG writer shortens it to the oracle's `#F00`. */
const RED = '#FF0000';
const RED_SVG = '#F00';

/** The default stroke the jar keeps for a description leaf (`style-after.svg`). */
const DEFAULT_LINE = '#181818';
const DEFAULT_THICKNESS = 0.5;

/** `body` parsed and annotated as the engine does, with the resolved styles of the classifier `id`. */
function stylesOf(id: string, ...body: string[]): ClassDescriptionStyles | undefined {
  const ast = parseClassLines('allowmixing', ...body);
  annotateStyles(ast, defaultTheme, undefined);
  return classifierOf(ast, id).descriptionStyles;
}

function render(source: string): string {
  return renderSync(source, { measurer: new DeterministicMeasurer() });
}

describe('annotateDescriptionStyles (EntityImageDescription.java:115-161)', () => {
  it('a usecase takes the bare title skinparams: LineColor red, stroke 2', () => {
    const style = stylesOf('U', ...TITLE_SKINPARAMS.split('\n'), 'usecase U')!.styleTitle.style;
    expect(stylePaint(style, 'LineColor')).toBe(RED);
    expect(style.getStroke().getThickness()).toBe(2);
  });

  it('an actor and a component take them too (GeneralImageBuilder.java:162-180)', () => {
    for (const usymbol of ['actor', 'component', 'database', 'actor/']) {
      const style = stylesOf('D', ...TITLE_SKINPARAMS.split('\n'), `${usymbol} D`)!.styleTitle.style;
      expect([usymbol, stylePaint(style, 'LineColor')]).toEqual([usymbol, RED]);
      expect([usymbol, style.getStroke().getThickness()]).toEqual([usymbol, 2]);
    }
  });

  it('a <style> after the leaf does not reach it: the entity builder (Entity.java:760-772)', () => {
    const late = ['<style>', 'title {', 'LineColor blue', 'LineThickness 3', '}', '</style>'];
    const after = stylesOf('U', 'usecase U', ...late)!.styleTitle.style;
    expect(stylePaint(after, 'LineColor')).toBe(DEFAULT_LINE);
    expect(after.getStroke().getThickness()).toBe(DEFAULT_THICKNESS);
    const before = stylesOf('U', ...late, 'usecase U')!.styleTitle.style;
    expect(stylePaint(before, 'LineColor')).toBe('#0000FF');
    expect(before.getStroke().getThickness()).toBe(3);
  });

  it('a class and an object carry no description styles', () => {
    for (const line of ['class X', 'object X'])
      expect(stylesOf('X', ...TITLE_SKINPARAMS.split('\n'), line)).toBeUndefined();
  });

  it('a multi-line element carries its stereotype and colour (CommandCreateElementMultilines.java:213-235)', () => {
    const tag = ['<style>', '.hot {', 'FontColor blue', '}', '</style>'];
    const ast = parseClassLines('allowmixing', ...tag, 'rectangle P <<hot>> #yellow [', 'one', ']');
    annotateStyles(ast, defaultTheme, undefined);
    const leaf = classifierOf(ast, 'P');
    expect(stylePaint(leaf.descriptionStyles!.styleTitle.style, 'FontColor')).toBe('#0000FF');
    expect(leaf.entity!.getColors().getColor(ColorType.BACK)).toEqual(HColorSet.instance().getColor('yellow'));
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
