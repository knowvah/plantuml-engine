/**
 * The skin param `ClassDiagram` and its commands read (cmc D3): description's skin param (the dispatch skin param plus
 * the three symbol styles `CommandCreateElementFull2` and `CommandPackageWithUSymbol` read through `USymbols`), plus
 * `classAttributeIconSize()`, which `AbstractClassOrObjectDiagram#insertBetween` reads (`:74,78`), and
 * `strictUmlStyle()`, which `CucaDiagram#showPortion` reads (`CucaDiagram.java:585-587`).
 *
 * The icon size comes from the block's `skinparam classAttributeIconSize` through the handler the theme uses
 * (`skinparam-key-handlers-table-a.ts`, `classattributeiconsize`), so the model reads the value layout reads: one per
 * diagram, the key's last assignment (the D3 boundary `description-skin-param.ts` documents).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:583-585
 */
import type { ClassOrObjectSkinParam } from '../../core/objectdiagram/AbstractClassOrObjectDiagram.js';
import type { ISkinParamWithSimple } from '../../core/abel/ISkinParam.js';
import { CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT } from '../../core/edge-label-box.js';
import { createSkinparamAccumulator } from '../../core/skinparam-accumulator.js';
import { applyNormalKey } from '../../core/skinparam-key-handlers.js';
import type { StyleDispatch } from '../../core/style/style-dispatch.js';
import { DescriptionSkinParam } from '../description/description-skin-param.js';

/** The skinparam key whose handler sets the icon size (`skinparam-key-handlers-table-a.ts`). */
const CLASS_ATTRIBUTE_ICON_SIZE_KEY = 'classattributeiconsize';

/** The skinparam key whose handler sets the strict UML style (`skinparam-key-handlers-table-a.ts`). */
const STYLE_KEY = 'style';

/** @see SkinParam.java:583-585 */
export class ClassSkinParam extends DescriptionSkinParam implements ClassOrObjectSkinParam {
  private readonly iconSize: number;
  private readonly strictUml: boolean;

  constructor(skinParam: ISkinParamWithSimple, dispatch: StyleDispatch) {
    super(skinParam, dispatch);
    const acc = createSkinparamAccumulator();
    const value = dispatch.skinparam.get(CLASS_ATTRIBUTE_ICON_SIZE_KEY);
    if (value !== undefined) applyNormalKey(acc, CLASS_ATTRIBUTE_ICON_SIZE_KEY, value);
    this.iconSize = acc.classAttributeIconSize ?? CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT;
    const style = dispatch.skinparam.get(STYLE_KEY);
    if (style !== undefined) applyNormalKey(acc, STYLE_KEY, style);
    this.strictUml = acc.strictUml === true;
  }

  /** `valueIs("style", "strictuml")`, read through the handler the theme uses. @see SkinParam.java:1007-1009 */
  override strictUmlStyle(): boolean {
    return this.strictUml;
  }

  /** @see SkinParam.java:583-585 */
  classAttributeIconSize(): number {
    return this.iconSize;
  }
}
