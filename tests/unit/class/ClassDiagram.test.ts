import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../src/core/abel/Entity.js';
import { GroupType } from '../../../src/core/abel/GroupType.js';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import { Link } from '../../../src/core/abel/Link.js';
import { LinkArg } from '../../../src/core/abel/LinkArg.js';
import { LinkDecor } from '../../../src/core/decoration/LinkDecor.js';
import { LinkType } from '../../../src/core/decoration/LinkType.js';
import { ComponentStyle, PackageStyle } from '../../../src/core/decoration/symbol/USymbols.js';
import { Display } from '../../../src/core/klimt/creole/Display.js';
import { ActorStyle } from '../../../src/core/skin/ActorStyle.js';
import { createStyleDispatch } from '../../../src/core/style/style-dispatch.js';
import { PreprocessingArtifact } from '../../../src/core/tim/PreprocessingArtifact.js';
import { type ClassDiagram, createClassDiagram } from '../../../src/diagrams/class/ClassDiagram.js';

/** A diagram whose block carries `skinparams` (lower-cased keys, as the preprocessor stores them). */
function diagramWith(skinparams: Record<string, string> = {}): ClassDiagram {
  const dispatch = createStyleDispatch({
    styleSource: { skinparam: new Map(Object.entries(skinparams)), styles: [] },
  });
  return createClassDiagram({}, new PreprocessingArtifact(), undefined, dispatch);
}

function leaf(d: ClassDiagram, name: string, type: LeafType = LeafType.CLASS): Entity {
  const display = Display.getWithNewlines(d.getPragma(), name);
  return d.reallyCreateLeaf(undefined, d.quarkInContext(true, name), display, type, undefined);
}

function group(d: ClassDiagram, name: string): Entity {
  d.gotoGroup(undefined, d.quarkInContext(true, name), Display.getWithNewlines(d.getPragma(), name), GroupType.PACKAGE);
  return d.getCurrentGroup();
}

function link(d: ClassDiagram, a: Entity, b: Entity, length: number): Link {
  const type = new LinkType(LinkDecor.ARROW, LinkDecor.NONE);
  const l = new Link(undefined, d, d.getSkinParam().getCurrentStyleBuilder(), a, b, type, LinkArg.noDisplay(length));
  d.addLink(l);
  return l;
}

describe('ClassDiagram', () => {
  it('is a CLASS diagram whose separator defaults to "."', () => {
    const d = diagramWith();
    expect(d.getDiagramType()).toBe('CLASS');
    expect(d.getNamespaceSeparator()).toBe('.');
  });

  it('remembers allowmixing', () => {
    const d = diagramWith();
    expect(d.isAllowMixing()).toBe(false);
    d.setAllowMixing(true);
    expect(d.isAllowMixing()).toBe(true);
  });

  it('layoutNewLine raises the raw layout every later entity is created with', () => {
    const d = diagramWith();
    const before = leaf(d, 'A');
    d.layoutNewLine();
    const after = leaf(d, 'B');
    d.layoutNewLine();
    const last = leaf(d, 'C');
    expect([before.getRawLayout(), after.getRawLayout(), last.getRawLayout()]).toEqual([0, 1, 2]);
  });
});

describe('ClassDiagram#checkFinalError', () => {
  it('shortens every link sharing its ends with a length-1 link', () => {
    const d = diagramWith();
    const [a, b, c] = [leaf(d, 'A'), leaf(d, 'B'), leaf(d, 'C')];
    const long = link(d, a, b, 2);
    const short = link(d, b, a, 1);
    const other = link(d, a, c, 2);
    expect(d.checkFinalError()).toBeUndefined();
    expect([long.getLength(), short.getLength(), other.getLength()]).toEqual([1, 1, 2]);
  });

  it('packs a package holding only a package under `useIntermediatePackages false`', () => {
    const d = diagramWith();
    d.getPragma().define('useIntermediatePackages', 'false');
    const a = group(d, 'a');
    group(d, 'b');
    leaf(d, 'X');
    d.endGroup();
    d.endGroup();
    d.checkFinalError();
    expect(a.isPacked()).toBe(true);
  });

  it('does not pack without the pragma', () => {
    const d = diagramWith();
    const a = group(d, 'a');
    group(d, 'b');
    leaf(d, 'X');
    d.endGroup();
    d.endGroup();
    d.checkFinalError();
    expect(a.isPacked()).toBe(false);
  });

  it('applies the single strategy to three standalone leaves', () => {
    const d = diagramWith();
    for (const name of ['A', 'B', 'C']) leaf(d, name);
    d.checkFinalError();
    const shape = d
      .getLinks()
      .map((l) => `${l.getEntity1().getName()}->${l.getEntity2().getName()} {${l.getLength()}}`);
    expect(shape).toEqual(['A->B {1}', 'A->C {2}']);
    expect(d.getLinks().map((l) => l.isInvis())).toEqual([true, true]);
  });
});

describe('ClassDiagram#checkIfPackageHierarchyIsOk', () => {
  it('refuses a class whose quark path runs through a leaf', () => {
    const d = diagramWith();
    leaf(d, 'a');
    const cls = d.reallyCreateLeaf(
      undefined,
      d.getRootGroup().getQuark().child('a.B'),
      Display.getWithNewlines(d.getPragma(), 'B'),
      LeafType.CLASS,
      undefined,
    );
    const result = d.checkIfPackageHierarchyIsOk(cls);
    expect(result.isOk()).toBe(false);
    expect(result.getError()).toBe('Bad hierarchy for class a.B');
  });

  it('accepts a class under packages only', () => {
    const d = diagramWith();
    group(d, 'p');
    const cls = leaf(d, 'B');
    expect(d.checkIfPackageHierarchyIsOk(cls).isOk()).toBe(true);
  });
});

describe('ClassSkinParam', () => {
  it('answers classAttributeIconSize 10 without the skinparam', () => {
    expect(diagramWith().getSkinParam().classAttributeIconSize()).toBe(10);
  });

  it('reads skinparam classAttributeIconSize, 0 included', () => {
    expect(diagramWith({ classattributeiconsize: '0' }).getSkinParam().classAttributeIconSize()).toBe(0);
    expect(diagramWith({ classattributeiconsize: '14' }).getSkinParam().classAttributeIconSize()).toBe(14);
  });

  it('answers the symbol styles as the description skin param does', () => {
    const sp = diagramWith({
      actorstyle: 'awesome',
      componentstyle: 'rectangle',
      packagestyle: 'rectangle',
    }).getSkinParam();
    expect([sp.actorStyle(), sp.componentStyle(), sp.packageStyle()]).toEqual([
      ActorStyle.AWESOME,
      ComponentStyle.RECTANGLE,
      PackageStyle.RECTANGLE,
    ]);
  });
});
