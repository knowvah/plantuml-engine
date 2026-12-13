/**
 * `Colors#applyStereotypeForNote` (`Colors.java:188-208`) on a kermor group note
 * (`CommandFactoryNoteOnEntity.java:327-340`), and the `SkinParam` members it reads (`SkinParam.java:429-442,
 * 782-817`).
 * The fills are the jar's, from `tests/fixtures/description-svek-driver/dsd-kermor-note-stereotype.svg`.
 */
import { describe, expect, it } from 'vitest';

import { ColorType } from '../../../src/core/abel/ColorType.js';
import { Position } from '../../../src/core/abel/Position.js';
import { NoteColorParam } from '../../../src/core/skin/ColorParam.js';
import { Colors } from '../../../src/core/abel/Colors.js';
import { Stereotype } from '../../../src/core/stereo/Stereotype.js';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import { createStyleDispatch } from '../../../src/core/style/style-dispatch.js';
import { CucaSkinParam } from '../../../src/core/skin/CucaSkinParam.js';
import { createSpriteRegistry } from '../../../src/core/sprite-registry.js';
import { descriptionSourceOf } from '../../helpers/description-parse.js';

const FOO = Stereotype.build('<<foo>>', true);
const { noteBackground, noteBorder } = NoteColorParam;
const RED = { color: { r: 255, g: 0, b: 0 } };
const BLUE = { color: { r: 0, g: 0, b: 255 } };

const skinOf = (entries: readonly (readonly [string, string])[]): CucaSkinParam =>
  new CucaSkinParam({
    style: createStyleDispatch({}).style,
    skinparam: new Map(entries),
    sprites: createSpriteRegistry(),
  });

describe('CucaSkinParam note colours', () => {
  it('reads the stereotyped key first, then the plain one, then nothing', () => {
    const skin = skinOf([
      ['noteBackgroundColor<<foo>>', 'red'],
      ['noteBackgroundColor', 'blue'],
    ]);
    expect(skin.getColors(noteBackground, FOO).getColor(ColorType.BACK)).toMatchObject(RED);
    expect(skin.getColors(noteBackground, undefined).getColor(ColorType.BACK)).toMatchObject(BLUE);
    expect(skin.getColors(noteBorder, FOO).isEmpty()).toBe(true);
  });

  it.each([
    [[], true],
    [[['shadowing', 'false']], false],
    [[['shadowing', 'true']], true],
    [[['style', 'strictuml']], false],
    [[['shadowing<<foo>>', 'false']], false],
    [
      [
        ['shadowing', 'false'],
        ['noteShadowing', 'true'],
      ],
      true,
    ],
    [
      [
        ['noteShadowing', 'true'],
        ['noteShadowing<<foo>>', 'false'],
      ],
      false,
    ],
  ] as const)('shadowingForNote under %j is %s', (entries, expected) => {
    expect(skinOf(entries).shadowingForNote(FOO)).toBe(expected);
  });
});

describe('Colors#applyStereotypeForNote', () => {
  it('keeps a written colour, takes the missing slot from the skinparam and sets the shadowing', () => {
    const skin = skinOf([
      ['noteBackgroundColor<<foo>>', 'red'],
      ['noteBorderColor<<foo>>', 'blue'],
    ]);
    const written = Colors.empty().add(ColorType.BACK, BLUE);
    const result = written.applyStereotypeForNote(FOO, skin, noteBackground, noteBorder);
    expect(result.getColor(ColorType.BACK)).toBe(BLUE);
    expect(result.getColor(ColorType.LINE)).toMatchObject(BLUE);
    expect(result.getShadowing()).toBe(true);
  });
});

describe('a kermor group note with a stereotype', () => {
  const parse = (color: string) =>
    parseDescription(
      descriptionSourceOf(
        '!pragma kermor on',
        `skinparam noteBackgroundColor<<foo>> ${color}`,
        'package P {',
        'component A',
        '}',
        'note top of P <<foo>> : hello',
      ),
    );

  it('carries the skinparam colour of its stereotype', () => {
    const result = parse('red');
    if (!('nodes' in result)) throw new Error(`refused: ${JSON.stringify(result)}`);
    const note = result.nodes[0]!.entity!.getNotes(Position.TOP)[0]!;
    expect(note.getColors().getColor(ColorType.BACK)).toMatchObject(RED);
  });

  it('refuses the note when that colour is unknown (`SingleLineCommand2.java:178-180`)', () => {
    expect(parse('notacolour')).toMatchObject({ kind: 'execution', message: 'No such color' });
  });
});
