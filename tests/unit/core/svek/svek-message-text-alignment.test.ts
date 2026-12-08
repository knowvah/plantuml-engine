/**
 * `svek-edge-texts.ts#getMessageTextAlignment`: a state link's label reads `skinparam stateMessageAlignment` through
 * `SkinParam#getHorizontalAlignment(stateMessageAlignment, null, false, null)` (`SkinParam.java:691-747`). With no
 * arrow direction `first` is LEFT (`:704-715`); `direction` and `reversedirection` match no arm (`:716-735`) and
 * `fromString` does not know them, so they answer `getDefaultTextAlignment(CENTER)` (`:740-741`). Every other diagram
 * type reads the default text alignment (`SvekEdge.java:402-407`).
 */
import { describe, expect, it } from 'vitest';

import { DiagramType } from '../../../../src/core/diagram-type-set.js';
import { HorizontalAlignment } from '../../../../src/core/klimt/geom/HorizontalAlignment.js';
import { getMessageTextAlignment } from '../../../../src/core/svek/svek-edge-texts.js';
import type { SvekSkinParam } from '../../../../src/core/svek/svek-skin-param.js';
import { captureStateLayout } from '../../../helpers/state-layout-capture.js';

function skinParamWith(value: string | undefined): SvekSkinParam {
  const skin = value === undefined ? [] : [`skinparam stateMessageAlignment ${value}`];
  const source = ['@startuml', ...skin, 'state A', 'A --> B : go', '@enduml'].join('\n');
  return captureStateLayout(source)!.ast.diagram!.getSkinParam();
}

describe('getMessageTextAlignment', () => {
  it.each([
    ['first', HorizontalAlignment.LEFT],
    ['FIRST', HorizontalAlignment.LEFT],
    ['direction', HorizontalAlignment.CENTER],
    ['reversedirection', HorizontalAlignment.CENTER],
    ['right', HorizontalAlignment.RIGHT],
    [undefined, HorizontalAlignment.CENTER],
  ])('reads stateMessageAlignment %s as %s for a state link', (value, expected) => {
    expect(getMessageTextAlignment(DiagramType.STATE, skinParamWith(value))).toBe(expected);
  });

  it('reads the default text alignment, not stateMessageAlignment, for another diagram type', () => {
    expect(getMessageTextAlignment(DiagramType.DESCRIPTION, skinParamWith('first'))).toBe(HorizontalAlignment.CENTER);
  });
});
