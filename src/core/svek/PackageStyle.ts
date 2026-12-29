/**
 * PackageStyle — the container "shape family" a group falls back to when
 * it has no explicit `USymbol` (e.g. a plain `package Foo { }` with no
 * stereotype driving a concrete symbol).
 *
 * Upstream: svek/PackageStyle.java (326 ln) — a Java `enum` with 12
 * members, `fromString(String)`, `toUSymbol()`, and a full `drawU`/
 * `drawXxx` family of private shape-drawing methods.
 *
 * Scope reduction (T12 — Cluster.java's drawing half only): grep of
 * `Cluster.java` confirms its only `PackageStyle` call is
 * `ClusterDecoration#guess`'s `style.toUSymbol()` — no caller anywhere
 * in `Cluster.java`/`ClusterDecoration.java` reaches `PackageStyle
 * #drawU()` or any private `drawXxx` method. That shape-drawing family
 * is a separate, older non-`USymbol` drawing path Cluster never
 * exercises: every shape it could draw is already covered by the
 * `USymbolFolder`/`USymbolRectangle`/`USymbolNode`/`USymbolFrame`/
 * `USymbolCloud`/`USymbolDatabase`/`USymbolCard` family (ported earlier
 * in this project). Only the 12-member union and `toUSymbol()`'s exact
 * mapping are ported here, with `fromString` ({@link packageStyleFromString}).
 */
import type { USymbol } from '../decoration/symbol/USymbol.js';
import { USymbolFolder } from '../decoration/symbol/USymbolFolder.js';
import { USymbolRectangle } from '../decoration/symbol/USymbolRectangle.js';
import { USymbolNode } from '../decoration/symbol/USymbolNode.js';
import { USymbolFrame } from '../decoration/symbol/USymbolFrame.js';
import { USymbolCloud } from '../decoration/symbol/USymbolCloud.js';
import { USymbolDatabase } from '../decoration/symbol/USymbolDatabase.js';
import { USymbolCard } from '../decoration/symbol/USymbolCard.js';

/**
 * As-const object, not a TS `enum` (project convention — see
 * code-principles: no `const enum`). Upstream: `PackageStyle`'s 12
 * members, verbatim.
 */
export const PackageStyle = {
  FOLDER: 'FOLDER',
  RECTANGLE: 'RECTANGLE',
  NODE: 'NODE',
  FRAME: 'FRAME',
  CLOUD: 'CLOUD',
  DATABASE: 'DATABASE',
  AGENT: 'AGENT',
  STORAGE: 'STORAGE',
  COMPONENT1: 'COMPONENT1',
  COMPONENT2: 'COMPONENT2',
  ARTIFACT: 'ARTIFACT',
  CARD: 'CARD',
} as const;

export type PackageStyleName = (typeof PackageStyle)[keyof typeof PackageStyle];

/** `rect`, the one name `fromString` takes beside the members'. @see PackageStyle.java:62-64 */
const RECT_ALIAS = 'RECT';

/**
 * `PackageStyle.fromString`: a member's name, whatever its case, or `rect` for RECTANGLE; else `undefined`.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/PackageStyle.java:56-66
 */
export function packageStyleFromString(value: string | null | undefined): PackageStyleName | undefined {
  const upper = value?.toUpperCase();
  const member = Object.values(PackageStyle).find((name) => name === upper);
  if (member !== undefined) return member;
  return upper === RECT_ALIAS ? PackageStyle.RECTANGLE : undefined;
}

/**
 * Upstream: `PackageStyle#toUSymbol()`. Returns `null` for AGENT/
 * STORAGE/COMPONENT1/COMPONENT2/ARTIFACT — matching upstream's own
 * fall-through-to-`null` exactly (those styles are never used as a bare
 * `ClusterDecoration` fallback in practice: components/artifacts/etc.
 * always carry their own explicit `USymbol`, so `ClusterDecoration
 * #guess` never actually needs a mapping for them).
 *
 * Direct `new USymbolXxx()` construction (rather than routing through
 * upstream's `USymbols` registry singleton, decoration/symbol/
 * USymbols.java) is a deliberate adaptation: that registry file is a
 * different task's write-set in this mission batch. Upstream's own
 * `USymbols.NODE`/`CARD`/etc. constants are themselves nothing more than
 * `new USymbolXxx(...)` singletons (see USymbols.java), so direct
 * construction here is behaviorally identical and avoids a cross-task
 * file dependency.
 */
export function packageStyleToUSymbol(style: PackageStyleName): USymbol | null {
  switch (style) {
    case PackageStyle.NODE:
      return new USymbolNode();
    case PackageStyle.CARD:
      return new USymbolCard();
    case PackageStyle.DATABASE:
      return new USymbolDatabase();
    case PackageStyle.CLOUD:
      return new USymbolCloud();
    case PackageStyle.FRAME:
      return new USymbolFrame('frame');
    case PackageStyle.RECTANGLE:
      return new USymbolRectangle('rectangle');
    case PackageStyle.FOLDER:
      return new USymbolFolder('package', true);
    default:
      return null;
  }
}
