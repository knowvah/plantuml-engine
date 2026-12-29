/**
 * csq T5 (D3): the style queries of the class engine's other images, in core (`EntityImageObject.java:122-141` and its map
 * and json twins, `AbstractEntityImageBorder.java:61-64`, `Kal.java:93-95`, `EntityImageEmptyPackage.java:87-92`). The
 * lollipop's, the association diamond's and the association point's are their images' (`class-shape-leaf-images.test.ts`).
 */
import { describe, expect, it } from 'vitest';
import { Stereostyles } from '../../../../../src/core/abel/Stereostyles.js';
import { Stereotype } from '../../../../../src/core/stereo/Stereotype.js';
import * as State2Style from '../../../../../src/core/svek/image/EntityImageState2Style.js';
import * as KalStyle from '../../../../../src/core/svek/KalStyle.js';
import { read, styled } from '../../../../helpers/merged-style.js';

const FOO = Stereostyles.build('<<<foo>>>');
const T = Stereotype.build('<<t>>');

describe('the other leaves (T5)', () => {
  const builder = styled(
    'circle { LineColor red }',
    'diamond { LineColor green }',
    'arrow { LineColor purple }',
    'class { qualified { FontColor gold } }',
    '.t { LineThickness 3 }',
    '.foo { BackGroundColor pink }',
  );

  it('a qualifier reads class.qualified with the stereostyles', () => {
    const kal = KalStyle.getStyle(builder, T, FOO);
    expect([read(kal, 'FontColor'), read(kal, 'BackGroundColor')]).toEqual(['gold', 'pink']);
  });
});

describe('sdlreceive states (T16)', () => {
  const builder = styled('state { LineColor navy }');

  it("an sdlreceive state reads its diagram's state", () => {
    const state = State2Style.getStyle(builder, 'classDiagram');
    expect([read(state, 'LineColor'), read(state, 'LineThickness')]).toEqual(['navy', '0.5']);
  });
});
