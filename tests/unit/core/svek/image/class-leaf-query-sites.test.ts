/**
 * csq T5 (D3): the style queries of the class engine's other images, in core (`EntityImageObject.java:122-141` and its map
 * and json twins, `EntityImageLollipopInterface.java:69-71`, `EntityImageAssociation.java:66-73`,
 * `EntityImageAssociationPoint.java:67-74`, `AbstractEntityImageBorder.java:61-64`, `Kal.java:93-95`,
 * `EntityImageEmptyPackage.java:87-92`).
 */
import { describe, expect, it } from 'vitest';
import { Stereostyles } from '../../../../../src/core/abel/Stereostyles.js';
import { Stereotype } from '../../../../../src/core/stereo/Stereotype.js';
import type { PName } from '../../../../../src/core/style/PName.js';
import type { StyledQuery } from '../../../../../src/core/style/StyledQuery.js';
import * as AssociationPointStyle from '../../../../../src/core/svek/image/EntityImageAssociationPointStyle.js';
import * as AssociationStyle from '../../../../../src/core/svek/image/EntityImageAssociationStyle.js';
import * as BranchStyle from '../../../../../src/core/svek/image/EntityImageBranchStyle.js';
import { getEmptyPackageStyle } from '../../../../../src/core/svek/image/EntityImageEmptyPackage.js';
import * as LollipopStyle from '../../../../../src/core/svek/image/EntityImageLollipopInterfaceStyle.js';
import * as ObjectStyle from '../../../../../src/core/svek/image/EntityImageObjectStyle.js';
import * as PortStyle from '../../../../../src/core/svek/image/EntityImagePortStyle.js';
import * as State2Style from '../../../../../src/core/svek/image/EntityImageState2Style.js';
import * as KalStyle from '../../../../../src/core/svek/KalStyle.js';
import { getArrowStyle, getCardinalityStyle } from '../../../../../src/core/svek/SvekEdgeStyle.js';
import { read, styled } from '../../../../helpers/merged-style.js';

const FOO = Stereostyles.build('<<<foo>>>');
const T = Stereotype.build('<<t>>');

describe('the object family (T5)', () => {
  const builder = styled(
    'object { LineColor red; header { FontColor blue } stereotype { FontSize 9 } }',
    'map { LineColor green; header { FontColor gold } stereotype { FontSize 8 } }',
    'json { LineColor pink; header { FontColor navy } stereotype { FontSize 7 } }',
    '.t { LineThickness 3 }',
  );

  it.each([
    ['object', 'red', 'blue', '9'],
    ['map', 'green', 'gold', '8'],
    ['json', 'pink', 'navy', '7'],
  ] as const)('%s reads its own box, header and stereotype', (image, line, font, size) => {
    const box = ObjectStyle.getStyle(image, builder, T);
    expect([read(box, 'LineColor'), read(box, 'LineThickness')]).toEqual([line, '3']);
    expect(read(ObjectStyle.getStyleHeader(image, builder, T), 'FontColor')).toBe(font);
    expect(read(ObjectStyle.getStyleStereotype(image, builder, T), 'FontSize')).toBe(size);
  });
});

describe('the other leaves (T5)', () => {
  const builder = styled(
    'circle { LineColor red }',
    'diamond { LineColor green }',
    'arrow { LineColor purple }',
    'port { LineColor orange }',
    'class { qualified { FontColor gold } }',
    'package { title { RoundCorner 9 } }',
    '.t { LineThickness 3 }',
    '.foo { BackGroundColor pink }',
  );

  it('a lollipop, a port and an association dot take the stereotype, a diamond does not', () => {
    const row = (merged: StyledQuery | undefined): unknown[] => [
      read(merged, 'LineColor'),
      read(merged, 'LineThickness'),
    ];
    expect(row(LollipopStyle.getStyle(builder, 'classDiagram', T))).toEqual(['red', '3']);
    expect(row(PortStyle.getStyle(builder, 'classDiagram', T))).toEqual(['orange', '3']);
    expect(row(AssociationPointStyle.getStyle(builder, T))).toEqual(['purple', '3']);
    expect(row(AssociationStyle.getStyle(builder, 'classDiagram'))).toEqual(['green', '0.5']);
  });

  it('a qualifier reads class.qualified with the stereostyles, an empty package its title style', () => {
    const kal = KalStyle.getStyle(builder, T, FOO);
    expect([read(kal, 'FontColor'), read(kal, 'BackGroundColor')]).toEqual(['gold', 'pink']);
    const empty = getEmptyPackageStyle(builder, 'classDiagram', T);
    expect([read(empty, 'RoundCorner'), read(empty, 'LineThickness')]).toEqual(['9', '3']);
  });
});

describe('links, branches and sdlreceive states (T16)', () => {
  const builder = styled(
    'arrow { LineColor red; FontSize 9; cardinality { FontSize 7 } }',
    'classDiagram { arrow { LineStyle 3 } }',
    'activityDiagram { activity { diamond { LineColor gold } } }',
    'state { LineColor navy }',
    '.t { LineThickness 3 }',
  );

  it('a link reads the arrow of its diagram with its stereotype, a quantifier the cardinality below it', () => {
    const arrow = getArrowStyle(builder, 'classDiagram', T);
    expect(['LineColor', 'FontSize', 'LineStyle', 'LineThickness'].map((name) => read(arrow, name as PName))).toEqual([
      'red',
      '9',
      '3',
      '3',
    ]);
    expect(read(getArrowStyle(builder, 'classDiagram', undefined), 'LineThickness')).toBe('1.0');
    expect(read(getArrowStyle(builder, 'stateDiagram', T), 'LineStyle')).toBe('');
    expect(read(getCardinalityStyle(builder, 'classDiagram', T), 'FontSize')).toBe('7');
  });

  it("a branch reads the activity diamond in every diagram, an sdlreceive state its diagram's state", () => {
    expect(read(BranchStyle.getStyle(builder), 'LineColor')).toBe('gold');
    const state = State2Style.getStyle(builder, 'classDiagram');
    expect([read(state, 'LineColor'), read(state, 'LineThickness')]).toEqual(['navy', '0.5']);
  });
});
