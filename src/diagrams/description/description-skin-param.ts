/**
 * The skin param `DescriptionDiagram` and its commands read (cmde D3): the dispatch skin param state uses
 * (`StateDiagram.ts#createStateDiagram`), plus the three symbol-style members upstream's `ISkinParam` declares and the
 * description commands call while they execute: `actorStyle()` (`DescriptionDiagram.java:73,84`,
 * `USymbols.fromString`), `componentStyle()` (`CommandCreateElementFull.java:282,303`) and `packageStyle()`
 * (`CommandPackageWithUSymbol.java:202`).
 *
 * The three answers come from the block's skinparams through the same key handlers the theme uses
 * (`skinparam-key-handlers-table-a.ts`, `actorstyle`/`componentstyle`/`packagestyle`) and the same resolvers layout
 * calls (`usymbol-resolve.ts#resolveActorStyle`, `mapComponentStyle`, `resolvePackageStyle`), so the model reads the
 * value layout reads: one per diagram, the key's last assignment (D3; upstream reads the value current at the line).
 *
 * Core `ISkinParam` is not widened (D3): wire, board, chart and the skin-param classes implement it.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:839-861,1251-1261
 */
import type { ActorStyle } from '../../core/skin/ActorStyle.js';
import type { ComponentStyle, PackageStyle, SkinParamSymbolStyles } from '../../core/decoration/symbol/USymbols.js';
import {
  mapComponentStyle,
  resolveActorStyle,
  resolvePackageStyle,
} from '../../core/decoration/symbol/usymbol-resolve.js';
import { createSkinparamAccumulator } from '../../core/skinparam-accumulator.js';
import { applyNormalKey } from '../../core/skinparam-key-handlers.js';
import type { ISkinParamWithSimple } from '../../core/abel/ISkinParam.js';
import { DispatchSkinParam, type StyleDispatch } from '../../core/style/style-dispatch.js';

/** The skinparam keys whose handlers set the three symbol styles (`skinparam-key-handlers-table-a.ts`). */
const SYMBOL_STYLE_KEYS: readonly string[] = ['actorstyle', 'componentstyle', 'packagestyle'];

/** What the description model asks of its skin param beyond core `ISkinParam`. */
export interface DescriptionSymbolStyles extends SkinParamSymbolStyles {
  packageStyle(): PackageStyle;
}

/**
 * `componentStyle()` does not apply upstream's `strictUmlStyle()` override (`SkinParam.java:850-852`): layout's
 * `mapComponentStyle(theme.componentStyle)` does not either, and the model must read what layout reads (D3).
 * @see SkinParam.java:839-846 (`packageStyle`), :1251-1261 (`actorStyle`), :849-861 (`componentStyle`)
 */
export class DescriptionSkinParam extends DispatchSkinParam implements DescriptionSymbolStyles {
  private readonly actor: ActorStyle;
  private readonly component: ComponentStyle;
  private readonly packageStyleValue: PackageStyle;

  constructor(skinParam: ISkinParamWithSimple, dispatch: StyleDispatch) {
    super(skinParam, dispatch.style);
    const acc = createSkinparamAccumulator();
    for (const key of SYMBOL_STYLE_KEYS) {
      const value = dispatch.skinparam.get(key);
      if (value !== undefined) applyNormalKey(acc, key, value);
    }
    this.actor = resolveActorStyle(acc.actorStyle);
    this.component = mapComponentStyle(acc.componentStyle);
    this.packageStyleValue = resolvePackageStyle(
      acc.packageStyle === undefined ? {} : { packageStyle: acc.packageStyle },
    );
  }

  /** @see SkinParam.java:1251-1261 */
  actorStyle(): ActorStyle {
    return this.actor;
  }

  /** @see SkinParam.java:849-861 */
  componentStyle(): ComponentStyle {
    return this.component;
  }

  /** @see SkinParam.java:839-846 */
  packageStyle(): PackageStyle {
    return this.packageStyleValue;
  }
}
