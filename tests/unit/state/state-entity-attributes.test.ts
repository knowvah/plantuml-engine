/**
 * cms T7a: a declaration's display, stereotype, colours, url and tags land on its core entity as the commands set
 * them (`command/state-declaration.ts`), and the projection reads the stereotags and the frame container back.
 */
import { describe, expect, it } from 'vitest';
import { ColorType } from '../../../src/core/abel/ColorType.js';
import { GroupType } from '../../../src/core/abel/GroupType.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { hcolorToPaint } from '../../../src/diagrams/state/state-colors.js';

function parse(...lines: string[]): StateDiagramAST {
  const result = parseState({ lines } as unknown as Parameters<typeof parseState>[0]);
  if (!('states' in result)) throw new Error(`refused: ${JSON.stringify(result)}`);
  return result;
}

describe('state entity attributes (cms T7a)', () => {
  it('sets what CommandCreateState sets: display, stereotype, colours, url, tags', () => {
    const [a] = parse('state A $t1<<S>> [[http://x]] #pink;line:blue;line.dashed').states;
    const entity = a!.entity!;

    expect(entity.getDisplay().asList().map(String)).toEqual(['A']);
    expect(entity.getStereotype()?.getMultipleLabels()).toEqual(['S']);
    expect(hcolorToPaint(entity.getColors().getColor(ColorType.BACK))).toBe('#FFC0CB');
    expect(hcolorToPaint(entity.getColors().getColor(ColorType.LINE))).toBe('#0000FF');
    expect(entity.getColors().getLineStyle()).toMatchObject({ type: 'DASHED' });
    expect(entity.getUrl99()?.getUrl()).toBe('http://x');
    expect(a!.tags).toEqual(['t1']);
  });

  it('is last-write-wins on a second pass-ONE declaration (stereotype cleared, colour replaced)', () => {
    const [a] = parse('state A <<S>> #pink', 'state A #red').states;

    expect(a!.entity!.getStereotype()).toBeUndefined();
    expect(hcolorToPaint(a!.entity!.getColors().getColor(ColorType.BACK))).toBe('#FF0000');
    expect(a!.color).toBe('#red');
  });

  it('makes a frame a PACKAGE group drawn as a frame, with its written stereotype', () => {
    const [f] = parse('frame F <<Q>> {', 'state X', '}').states;

    expect(f!.container).toBe('frame');
    expect(f!.entity!.getGroupType()).toBe(GroupType.PACKAGE);
    expect(f!.entity!.getStereotype()?.getMultipleLabels()).toEqual(['Q']);
  });

  it("accumulates a composite's tags across declarations as the entity's stereotag set", () => {
    const [c] = parse('state C $a {', '}', 'state C $b $a {', '}').states;

    expect(c!.tags).toEqual(['a', 'b']);
  });

  it('refuses an unknown colour as SingleLineCommand2 does ("No such color", score 10)', () => {
    const result = parseState({ lines: ['state A #notacolourname'] } as unknown as Parameters<typeof parseState>[0]);

    expect(result).toMatchObject({ refused: true, message: 'No such color', commandScore: 10 });
  });
});
