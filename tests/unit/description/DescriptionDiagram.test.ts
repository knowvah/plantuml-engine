import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../src/core/abel/Entity.js';
import { GroupType } from '../../../src/core/abel/GroupType.js';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import {
  ACTOR_AWESOME,
  ACTOR_STICKMAN,
  ComponentStyle,
  INTERFACE,
  PackageStyle,
} from '../../../src/core/decoration/symbol/USymbols.js';
import { Display } from '../../../src/core/klimt/creole/Display.js';
import { ActorStyle } from '../../../src/core/skin/ActorStyle.js';
import { createStyleDispatch } from '../../../src/core/style/style-dispatch.js';
import { PreprocessingArtifact } from '../../../src/core/tim/PreprocessingArtifact.js';
import {
  createDescriptionDiagram,
  type DescriptionDiagram,
} from '../../../src/diagrams/description/DescriptionDiagram.js';

/** A diagram whose block carries `skinparams` (lower-cased keys, as the preprocessor stores them). */
function diagramWith(skinparams: Record<string, string> = {}): DescriptionDiagram {
  const dispatch = createStyleDispatch({
    styleSource: { skinparam: new Map(Object.entries(skinparams)), styles: [] },
  });
  return createDescriptionDiagram({}, new PreprocessingArtifact(), undefined, dispatch);
}

function leaf(d: DescriptionDiagram, name: string, type: LeafType): Entity {
  const display = Display.getWithNewlines(d.getPragma(), name);
  return d.reallyCreateLeaf(undefined, d.quarkInContext(true, name), display, type, undefined);
}

function group(d: DescriptionDiagram, name: string): Entity {
  d.gotoGroup(undefined, d.quarkInContext(true, name), Display.getWithNewlines(d.getPragma(), name), GroupType.PACKAGE);
  return d.getCurrentGroup();
}

describe('DescriptionDiagram#cleanId', () => {
  it('trims the use-case prefix and unwraps the business forms', () => {
    const d = diagramWith();
    expect(d.cleanId('() foo')).toBe('foo');
    expect(d.cleanId(':Actor:/')).toBe('Actor');
    expect(d.cleanId('(Use)/')).toBe('Use');
  });

  it("falls back to core's quote stripping", () => {
    const d = diagramWith();
    expect(d.cleanId('x')).toBe('x');
    expect(d.cleanId('"quoted"')).toBe('quoted');
    expect(d.cleanId(undefined)).toBeUndefined();
  });
});

describe('DescriptionDiagram#makeDiagramReady', () => {
  it('mutes a still-unknown leaf to the actor symbol in a use-case diagram', () => {
    const d = diagramWith();
    const unknown = leaf(d, 'u', LeafType.STILL_UNKNOWN);
    leaf(d, 'uc', LeafType.USECASE);
    d.makeDiagramReady();
    expect(unknown.getLeafType()).toBe(LeafType.DESCRIPTION);
    expect(unknown.getUSymbol()).toBe(ACTOR_STICKMAN);
  });

  it('mutes a still-unknown leaf to INTERFACE otherwise', () => {
    const d = diagramWith();
    const unknown = leaf(d, 'u', LeafType.STILL_UNKNOWN);
    leaf(d, 'c', LeafType.DESCRIPTION);
    d.makeDiagramReady();
    expect(unknown.getLeafType()).toBe(LeafType.DESCRIPTION);
    expect(unknown.getUSymbol()).toBe(INTERFACE);
  });

  it('reads skinparam actorStyle', () => {
    const d = diagramWith({ actorstyle: 'awesome' });
    expect(d.getSkinParam().actorStyle()).toBe(ActorStyle.AWESOME);
    const unknown = leaf(d, 'u', LeafType.STILL_UNKNOWN);
    leaf(d, 'uc', LeafType.USECASE);
    d.makeDiagramReady();
    expect(unknown.getUSymbol()).toBe(ACTOR_AWESOME);
  });
});

describe('DescriptionSkinParam symbol styles', () => {
  it('answers the defaults without skinparams', () => {
    const sp = diagramWith().getSkinParam();
    expect([sp.actorStyle(), sp.componentStyle(), sp.packageStyle()]).toEqual([
      ActorStyle.STICKMAN,
      ComponentStyle.UML2,
      PackageStyle.FOLDER,
    ]);
  });

  it('answers componentStyle and packageStyle from the skinparams', () => {
    const sp = diagramWith({ componentstyle: 'uml1', packagestyle: 'rect' }).getSkinParam();
    expect([sp.componentStyle(), sp.packageStyle()]).toEqual([ComponentStyle.UML1, PackageStyle.RECTANGLE]);
  });
});

describe('DescriptionDiagram#checkFinalError', () => {
  function nested(d: DescriptionDiagram): Entity {
    const a = group(d, 'A');
    group(d, 'B');
    leaf(d, 'c', LeafType.DESCRIPTION);
    d.endGroup();
    d.endGroup();
    return a;
  }

  it('packs intermediate packages under useIntermediatePackages false', () => {
    const d = diagramWith();
    d.getPragma().define('useIntermediatePackages', 'false');
    const a = nested(d);
    expect(d.checkFinalError()).toBeUndefined();
    expect(a.isPacked()).toBe(true);
  });

  it('packs nothing without the pragma', () => {
    const d = diagramWith();
    const a = nested(d);
    expect(d.checkFinalError()).toBeUndefined();
    expect(a.isPacked()).toBe(false);
  });
});
