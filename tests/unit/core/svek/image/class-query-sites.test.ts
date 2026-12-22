/**
 * csq T4 (D3): the style queries of the class image, in core. Each function answers the merged value upstream reads for its
 * query, and the query itself for the caller tier (`EntityImageClass.java:166-176`, `EntityImageClassHeader.java:82-238`).
 */
import { describe, expect, it } from 'vitest';
import { LeafType } from '../../../../../src/core/abel/LeafType.js';
import { Stereostyles } from '../../../../../src/core/abel/Stereostyles.js';
import { Stereotype } from '../../../../../src/core/stereo/Stereotype.js';
import { styledQueryOf } from '../../../../../src/core/style/StyledQuery.js';
import * as ClassHeaderStyle from '../../../../../src/core/svek/image/EntityImageClassHeaderStyle.js';
import * as ClassStyle from '../../../../../src/core/svek/image/EntityImageClassStyle.js';
import { builderOf, read, styled } from '../../../../helpers/merged-style.js';

const NONE = Stereostyles.NONE;
const FOO = Stereostyles.build('<<<foo>>>');
const T = Stereotype.build('<<t>>');

describe('styledQueryOf', () => {
  it('answers the merged style with the query that asked for it', () => {
    const merged = ClassStyle.getStyle(styled('class { LineColor red }'), T, NONE)!;
    const again = styledQueryOf(styled('.t { LineColor blue }'), merged.query);
    expect([read(merged, 'LineColor'), read(again, 'LineColor')]).toEqual(['red', 'blue']);
  });
});

describe('EntityImageClass (T4)', () => {
  const builder = styled(
    'class { BackGroundColor red; header { BackGroundColor yellow } }',
    '.t { LineColor blue }',
    '.foo { LineThickness 4 }',
  );

  it('getStyle reads class, its stereotype and its stereostyles', () => {
    const merged = ClassStyle.getStyle(builder, T, FOO);
    expect([read(merged, 'BackGroundColor'), read(merged, 'LineColor'), read(merged, 'LineThickness')]).toEqual([
      'red',
      'blue',
      '4',
    ]);
    expect(read(ClassStyle.getStyle(builder, undefined, NONE), 'LineThickness')).toBe('0.5');
  });

  it('getStyleHeader reads class.header', () => {
    expect(read(ClassStyle.getStyleHeader(builder, undefined, NONE), 'BackGroundColor')).toBe('yellow');
  });

  it('of two stereotype skinparams the later wins, in either label order (#220)', () => {
    const both = builderOf('skinparam ClassBackgroundColor<<A>> red', 'skinparam ClassBackgroundColor<<B>> blue');
    const fill = (labels: string): string | null | undefined =>
      read(ClassStyle.getStyle(both, Stereotype.build(labels), NONE), 'BackGroundColor');
    expect([fill('<<A>><<B>>'), fill('<<B>><<A>>'), fill('<<A>>')]).toEqual(['blue', 'blue', 'red']);
  });
});

describe('EntityImageClassHeader (T4)', () => {
  const builder = styled(
    'class { header { FontSize 21 } generic { BackGroundColor red } stereotype { FontColor green } }',
    '.t { generic { LineColor blue } stereotype { FontSize 9 } }',
    '.foo { header { FontColor gold } }',
  );

  it('getStyleHeader takes the stereostyles, getStyleGeneric the stereotype', () => {
    const header = ClassHeaderStyle.getStyleHeader(builder, T, FOO);
    expect([read(header, 'FontSize'), read(header, 'FontColor')]).toEqual(['21', 'gold']);
    const generic = ClassHeaderStyle.getStyleGeneric(builder, T, NONE);
    expect([read(generic, 'BackGroundColor'), read(generic, 'LineColor')]).toEqual(['red', 'blue']);
  });

  it('getStyleStereotype reads the stereotype itself', () => {
    const merged = ClassHeaderStyle.getStyleStereotype(builder, T);
    expect([read(merged, 'FontColor'), read(merged, 'FontSize')]).toEqual(['green', '9']);
    expect(read(ClassHeaderStyle.getStyleStereotype(builder, undefined), 'FontSize')).toBe('12');
  });

  /** `plantuml.skin:265-299`, by leaf type; it names no protocol or struct spot, so those keep `element`'s fill. */
  const SPOTS: ReadonlyArray<readonly [LeafType, string]> = [
    [LeafType.ANNOTATION, '#E3664A'],
    [LeafType.ABSTRACT_CLASS, '#A9DCDF'],
    [LeafType.CLASS, '#ADD1B2'],
    [LeafType.INTERFACE, '#B4A7E5'],
    [LeafType.ENUM, '#EB937F'],
    [LeafType.ENTITY, '#ADD1B2'],
    [LeafType.PROTOCOL, '#f1f1f1'],
    [LeafType.STRUCT, '#f1f1f1'],
    [LeafType.EXCEPTION, '#D94321'],
    [LeafType.METACLASS, '#CCCCCC'],
    [LeafType.STEREOTYPE, '#FF77FF'],
    [LeafType.DATACLASS, '#7E57C2'],
    [LeafType.RECORD, '#FF8F00'],
  ];

  it.each(SPOTS)('getStyleSpot(%s) answers its own fill', (leafType, fill) => {
    expect(read(ClassHeaderStyle.getStyleSpot(builderOf(), leafType), 'BackGroundColor')).toBe(fill);
  });

  it('getStyleSpot throws on any other leaf type, as spotStyleSignature does', () => {
    expect(() => ClassHeaderStyle.getStyleSpot(builderOf(), LeafType.OBJECT)).toThrow('IllegalStateException');
  });
});
