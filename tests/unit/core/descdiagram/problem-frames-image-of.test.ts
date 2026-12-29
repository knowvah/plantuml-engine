/**
 * `GeneralImageBuilder`'s `DOMAIN`/`REQUIREMENT` chain: which image each stereotype picks, and what each reads off the
 * skin param. Drawn values against the jar are the `problem-frames-*` rows of
 * `description-entity-images.authored.test.ts`.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GeneralImageBuilder.java:242-262
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../../src/core/abel/Entity.js';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import { boxedGlyphPath } from '../../../../src/core/descdiagram/boxed-glyph-data.js';
import { EntityImageDesignedDomain } from '../../../../src/core/descdiagram/EntityImageDesignedDomain.js';
import { EntityImageDomain } from '../../../../src/core/descdiagram/EntityImageDomain.js';
import { EntityImageMachine } from '../../../../src/core/descdiagram/EntityImageMachine.js';
import { EntityImageRequirement } from '../../../../src/core/descdiagram/EntityImageRequirement.js';
import { problemFramesImageOf } from '../../../../src/core/descdiagram/problem-frames-image-of.js';
import { UnsupportedOperationException } from '../../../../src/core/real/AbstractReal.js';
import type { DescriptionDiagram } from '../../../../src/diagrams/description/DescriptionDiagram.js';
import { parseDescriptionLines } from '../../../helpers/description-parse.js';
import { drawnAt } from '../../../helpers/legacy-leaf-images.js';

function leafOf(...lines: string[]): { leaf: Entity; diagram: DescriptionDiagram } {
  const ast = parseDescriptionLines(...lines);
  const diagram = ast.nodes[0]!.entity!.getDiagram() as DescriptionDiagram;
  return { leaf: diagram.leafs().find((e) => e.getName() === 'E')!, diagram };
}

function imageOf(...lines: string[]): ReturnType<typeof problemFramesImageOf> {
  const { leaf, diagram } = leafOf(...lines);
  return problemFramesImageOf(leaf, diagram.getSkinParam());
}

/** The numbers of the path `d`, each less the first of its axis: a glyph's outline wherever it is drawn. */
function outlineOf(d: string): number[] {
  const numbers = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  return numbers.map((value, i) => value - numbers[i % 2]!);
}

/** The texts `image` draws, in order. */
function textsOf(image: ReturnType<typeof problemFramesImageOf>): string[] {
  const body = drawnAt(0, 0, (ug) => image.drawU(ug));
  return [...body.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]!);
}

describe('problemFramesImageOf (GeneralImageBuilder.java:242-262)', () => {
  it.each([
    ['<<Machine>>', EntityImageMachine],
    ['<<Specification>>', EntityImageMachine],
    ['<<Designed>>', EntityImageDesignedDomain],
    ['<<Solved>>', EntityImageDesignedDomain],
    ['<<Lexical>>', EntityImageDomain],
    ['<<Causal>>', EntityImageDomain],
    ['<<Biddable>>', EntityImageDomain],
    ['<<Other>>', EntityImageDomain],
  ])('a domain %s is drawn by its own image', (stereotype, image) => {
    expect(imageOf(`domain "D" as E ${stereotype}`)).toBeInstanceOf(image);
  });

  it.each([
    ['<<Lexical>>', 'X'],
    ['<<Given>>', 'X'],
    ['<<Causal>>', 'C'],
    ['<<Biddable>>', 'B'],
    ['<<Uncertain>>', 'B'],
    ['<<Other>>', 'P'],
  ])("a plain domain %s is tagged '%s' (GeneralImageBuilder.java:249-260)", (stereotype, letter) => {
    const body = drawnAt(0, 0, (ug) => imageOf(`domain "D" as E ${stereotype}`).drawU(ug));
    const glyph = [...body.matchAll(/<path d="([^"]+)"/g)].at(-1)?.[1] ?? '';
    const drawn = outlineOf(glyph);
    const expected = outlineOf(boxedGlyphPath(letter, 0, 0)!);
    expect(drawn.length).toBe(expected.length);
    drawn.forEach((value, i) => expect(value).toBeCloseTo(expected[i]!, 2));
  });

  it('a requirement is an EntityImageRequirement whatever its stereotype', () => {
    expect(imageOf('requirement "R" as E')).toBeInstanceOf(EntityImageRequirement);
    expect(imageOf('requirement "R" as E <<FR>>')).toBeInstanceOf(EntityImageRequirement);
  });

  it("a requirement's stereotype is cut with the skin param's guillemet (EntityImageRequirement.java:86-90)", () => {
    expect(textsOf(imageOf('requirement "Need" as E <<FR>>'))).toEqual(['«FR»', 'Need']);
    expect(textsOf(imageOf('skinparam guillemet false', 'requirement "Need" as E <<FR>>'))).toEqual([
      '&lt;&lt;FR>>',
      'Need',
    ]);
    expect(textsOf(imageOf('requirement "Need" as E'))).toEqual(['Need']);
  });

  it("a box image sizes its stereotype with the skin param's guillemet and draws its name only", () => {
    const widthOf = (...lines: string[]): number => {
      const body = drawnAt(0, 0, (ug) => imageOf(...lines).drawU(ug));
      return Number(/<rect[^>]*\bwidth="([\d.]+)"/.exec(body)?.[1]);
    };
    const machine = 'domain "M" as E <<Machine>>';
    expect(textsOf(imageOf(machine))).toEqual(['M']);
    // `<<Machine>>` is wider than `«Machine»` (EntityImageMachine.java:76-81).
    expect(widthOf('skinparam guillemet false', machine)).toBeGreaterThan(widthOf(machine));
  });

  it('reads its fonts off the skin param (FontParam.MACHINE, EntityImageMachine.java:72-74)', () => {
    const body = drawnAt(0, 0, (ug) =>
      imageOf('skinparam machineFontSize 20', 'domain "M" as E <<Machine>>').drawU(ug),
    );
    expect(body).toContain('font-size="20"');
  });

  it('crashes as the jar does on a plain domain with no stereotype (EntityImageDomain.java:83)', () => {
    const { leaf, diagram } = leafOf('domain "D" as E <<Other>>');
    leaf.setStereotype(undefined);
    expect(() => problemFramesImageOf(leaf, diagram.getSkinParam())).toThrow(
      'NullPointerException: Cannot invoke "Stereotype.getHtmlColor()" because "stereotype" is null',
    );
  });

  it('refuses any other leaf type (GeneralImageBuilder.java:262)', () => {
    const { leaf, diagram } = leafOf('domain "D" as E <<Other>>');
    leaf.muteToType(LeafType.DESCRIPTION);
    expect(() => problemFramesImageOf(leaf, diagram.getSkinParam())).toThrow(UnsupportedOperationException);
    expect(() => problemFramesImageOf(leaf, diagram.getSkinParam())).toThrow('DESCRIPTION');
  });
});
