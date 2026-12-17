/**
 * What upstream's `Reflect` resolves before ELK sees a property (eeb D1, D2):
 * the `CoreOptions` field behind an `IProperty`, and the true ELK object behind
 * each value `ElkWithProperty#setProperty` passes on. Every value comes from
 * the elk-engine module the backend was built over; this file imports types
 * only (D3).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/Reflect.java
 */
import type { IProperty as EngineIProperty } from '@knowvah/elk-engine';

import { ElkBackendError } from './elk-backend.js';
import type { ElkEngineModule } from './elk-engine-backend.js';
import type { ElkEnumObject, ElkPropertyValue, ElkProxyEnumSetObject, IProperty } from './elk-object.js';
import { CoreOptions } from './proxy/core/options/CoreOptions.js';

/** An elk-engine `IProperty`, as `CoreOptions` declares each. */
export type EngineProperty = EngineIProperty<unknown>;

/** Any value elk-engine's `setProperty` receives from this seam. */
export type EngineValue = object | boolean | number | string | null;

type EngineEnumClass = { valueOf(name: string): object };

/**
 * The real ELK set that behaves exactly as a set of PROXY enums does, per
 * option. Upstream's `ElkWithProperty.java:30-39`:
 *
 *     result = EnumSet.noneOf((Class) elk.getClass());   // the PROXY class
 *     result.add(elk);                                    // never getTrueObject()
 *
 * so ELK holds a non-empty set whose `contains(...)` is false for every real
 * constant. elk-engine cannot hold proxy objects in its `EnumSet`, and that
 * class is not public API. For `nodeLabels.placement` every reader in ELK sees
 * `[OUTSIDE]` exactly as it sees the proxy set:
 *  - `isEmpty()` is false for both: `ElkGraphLayoutTransferrer` writes the
 *    label's location back (`:196-199`, `:619-622`), and
 *    `GraphTransformer#transposeNodeLabelPlacement` (`:683-728`) does not
 *    return early.
 *  - That transposition adds `OUTSIDE` when `INSIDE` is absent and tests no
 *    other member either set holds, so both become `{OUTSIDE, H_PRIORITY}`;
 *    the H/V mirrors (`GraphTransformer.java:310-323`, `:509-522`) test only
 *    H_LEFT/H_RIGHT/V_TOP/V_BOTTOM, absent from both.
 *  - `NodeLabelLocation#fromNodeLabelPlacement` (`:371-378`) needs an exact
 *    three-member match, so both resolve to `UNDEFINED` and the label is
 *    left where it is (`NodeLabelCellCreator#handleNodeLabel`, `:74-82`).
 * Lines are at ELK `8bca22f4`, the commit elk-engine ports
 * (`git -C ~/git/knowvah/elk show 8bca22f4:plugins/<path>`); paths, under `plugins/`:
 * `org.eclipse.elk.alg.layered/src/org/eclipse/elk/alg/layered/graph/transform/ElkGraphLayoutTransferrer.java`,
 * `org.eclipse.elk.alg.layered/src/org/eclipse/elk/alg/layered/intermediate/GraphTransformer.java`,
 * `org.eclipse.elk.alg.common/src/org/eclipse/elk/alg/common/nodespacing/internal/NodeLabelLocation.java`,
 * `org.eclipse.elk.alg.common/src/org/eclipse/elk/alg/common/nodespacing/internal/algorithm/NodeLabelCellCreator.java`.
 * The contract suite pins the result against the jar: label at (0, 0), where
 * the intended set gives (0, 5).
 */
const PROXY_ENUM_SET_EQUIVALENT: ReadonlyMap<string, (module: ElkEngineModule) => object> = new Map([
  [
    CoreOptions.NODE_LABELS_PLACEMENT.id,
    (module: ElkEngineModule): object => {
      const placement = module.NodeLabelPlacement;
      const set = placement.outsideTopLeft();
      set.clear();
      set.add(placement.OUTSIDE);
      return set;
    },
  ],
]);

/** `Reflect.field("org.eclipse.elk.core.options.CoreOptions", field)` (`CoreOptions.java:7-21`). */
export function engineProperty(module: ElkEngineModule, property: IProperty): EngineProperty {
  const options: object = module.CoreOptions;
  const candidate: unknown = Object.hasOwn(options, property.field) ? Reflect.get(options, property.field) : undefined;
  if (typeof candidate !== 'object' || candidate === null || !('getId' in candidate)) {
    throw new ElkBackendError(`CoreOptions.${property.field} is not an elk-engine option`);
  }
  return candidate as EngineProperty;
}

/** `Reflect.field(className, name)` / `Reflect.getEnum(className, name)`: the class picked by its simple name. */
function engineEnum(module: ElkEngineModule, value: ElkEnumObject): object {
  const simpleName = value.className.slice(value.className.lastIndexOf('.') + 1);
  const candidate: unknown = Object.hasOwn(module, simpleName) ? Reflect.get(module, simpleName) : undefined;
  if (typeof candidate !== 'function' || !Object.hasOwn(candidate, 'valueOf') || !Object.hasOwn(candidate, 'values')) {
    throw new ElkBackendError(`${value.className} is not an elk-engine enum`);
  }
  // Code review: valueOf throws elk-engine's raw IllegalArgumentException for an
  // unknown constant name, not ElkBackendError like the other mapping errors.
  // Revisit if a proxy enum gains a constant absent from the installed elk-engine.
  return (candidate as EngineEnumClass).valueOf(value.name);
}

function engineEnumSet(module: ElkEngineModule, property: IProperty, value: ElkProxyEnumSetObject): object {
  const equivalent = PROXY_ENUM_SET_EQUIVALENT.get(property.id);
  if (equivalent === undefined) {
    throw new ElkBackendError(
      `${property.id}: no effective value is known for an EnumSet of proxy enums ` +
        `(${value.proxyClassName} [${value.names.join(', ')}]); upstream never sets it`,
    );
  }
  return equivalent(module);
}

/**
 * The true ELK object for `value`, the third argument of upstream's
 * `Reflect.call2(obj, "setProperty", key, value)` (`ElkWithProperty.java:30-45`).
 * `null` stays `null`: ELK then removes the property.
 */
export function engineValue(module: ElkEngineModule, property: IProperty, value: ElkPropertyValue | null): EngineValue {
  if (typeof value !== 'object' || value === null) return value;
  switch (value.kind) {
    case 'enum':
      return engineEnum(module, value);
    case 'ElkPadding':
      // `new org.eclipse.elk.core.math.ElkPadding(top, right, bottom, left)` (proxy `ElkPadding.java:11-13`).
      return new module.ElkPadding(value.top, value.right, value.bottom, value.left);
    case 'proxyEnumSet':
      return engineEnumSet(module, property, value);
  }
}
