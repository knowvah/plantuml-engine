/**
 * usymbol-resolve.ts — shared symbol/style/font resolution for `USymbol`
 * draw paths (SI27 T2: moved from `diagrams/description/renderer-symbol.ts`
 * — upstream keeps this ONE place, `Entity#getUSymbol`, for every factory;
 * core's `leaf-sizing-entity.ts`/
 * `leaf-sizing-text.ts` all resolve their `USymbol` and text paint through
 * these same helpers — upstream's `Entity#getUSymbol` and font-color
 * defaults are shared across every draw path too (a group entity, a leaf
 * entity, and a class-diagram usecase/actor are all `Entity` objects
 * upstream).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/Entity.java#getUSymbol (:408)
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/skin/ISkinParam.java#actorStyle (:196)
 */
import type { Theme, PackageStyleSetting } from '../../theme.js';
import { ActorStyle } from '../../skin/ActorStyle.js';
import { ComponentStyle, PackageStyle, packageStyleToUSymbol } from './USymbols.js';
import { resolveDescriptionUSymbol } from '../../svek/image/EntityImageDescription.js';
import type { USymbol as UpstreamUSymbol } from './USymbol.js';
import type { USymbol } from '../../descriptive-keywords.js';

/**
 * `SkinParam.actorStyle()` (`SkinParam.java:1209-1218`) — resolves
 * `Theme.actorStyle`/`BoxSizingOpts.actorStyle` (both `ActorStyle |
 * undefined`, populated from `skinparam actorStyle` by
 * `skinparam-key-handlers.ts`) to a concrete `ActorStyle`, defaulting to
 * `STICKMAN` when unset — upstream's own default.
 *
 * T7 (description-leaf-sizing-audit): the ONE shared accessor both the
 * RENDERER (`resolveSymbol` below)
 * and the SIZER (`leaf-sizing.ts#buildSizingEntityParams`) call — before
 * this function existed, both independently hardcoded `ActorStyle
 * .STICKMAN`, silently ignoring `skinparam actorStyle awesome|hollow`
 * (the defect this task closes). A second, independently-written resolver
 * at either call site would recreate that exact divergence, so both MUST
 * call this one.
 */
export function resolveActorStyle(actorStyle: ActorStyle | undefined): ActorStyle {
  return actorStyle ?? ActorStyle.STICKMAN;
}

/** Jar default entity/cluster text-fill (`HtmlColorUtils.BLACK`,
 *  `SkinParameter`'s `FontColor` default) — distinct from `theme.colors
 *  .text` (`#181818`, this codebase's generic default used elsewhere for
 *  border/line color roles; see `theme.ts`'s own `resolveElementPaint`
 *  doc comment). Verified against `test-results/dot-cache/component/
 *  sacuso-94-gugi476/in.svg`'s `<text fill="#000000">`. Exported so the text
 *  sizers reuse the SAME jar default rather than duplicating the literal
 *  (`klimt/font/FontParam.java`'s `FontParamConstant.COLOR = "black"`, the
 *  fallback every `FontParam` entry without its own override color resolves
 *  to — `ARROW` included). */
export const JAR_DEFAULT_TEXT_COLOR = '#000000';

/**
 * `DescriptionNodeGeo.symbol` (this port's own simplified keyword union,
 * `core/descriptive-keywords.ts`) → the upstream keyword string
 * `resolveDescriptionUSymbol` expects. Identity for every symbol except
 * the two business variants, which upstream spells with a trailing slash
 * (`actor/`, `usecase/` — `descdiagram/command/CommandCreateElementFull
 * .java`'s own keyword spelling).
 */
export function upstreamKeyword(symbol: USymbol): string {
  if (symbol === 'actor-business') return 'actor/';
  if (symbol === 'usecase-business') return 'usecase/';
  return symbol;
}

/** `Theme.componentStyle` (lowercase union, this codebase's existing
 *  skinparam-facing shape) → `USymbols.ts`'s `ComponentStyle` as-const
 *  (upstream-named, uppercase). Two distinct types for the same concept
 *  already existed pre-T17 (`leaf-sizing.ts` vs `USymbols.ts`); this is
 *  the adapter between them, not a new divergence. */
export function mapComponentStyle(style: Theme['componentStyle']): ComponentStyle {
  if (style === 'uml1') return ComponentStyle.UML1;
  if (style === 'rectangle') return ComponentStyle.RECTANGLE;
  return ComponentStyle.UML2;
}

const PACKAGE_STYLE_BY_SETTING: Readonly<Record<PackageStyleSetting, PackageStyle>> = {
  folder: PackageStyle.FOLDER,
  rect: PackageStyle.RECTANGLE,
  node: PackageStyle.NODE,
  frame: PackageStyle.FRAME,
  cloud: PackageStyle.CLOUD,
  database: PackageStyle.DATABASE,
  agent: PackageStyle.AGENT,
  storage: PackageStyle.STORAGE,
  component1: PackageStyle.COMPONENT1,
  component2: PackageStyle.COMPONENT2,
  artifact: PackageStyle.ARTIFACT,
  card: PackageStyle.CARD,
};

/** `Theme.packageStyle` (lowercase setting) -> `USymbols.ts`'s `PackageStyle` as-const -- `SkinParam#packageStyle`
 *  (`SkinParam.java:820-826`): FOLDER when the skinparam is absent or unknown. */
export function resolvePackageStyle(theme: Pick<Theme, 'packageStyle'>): PackageStyle {
  return PACKAGE_STYLE_BY_SETTING[theme.packageStyle ?? 'folder'];
}

/** Resolves the `USymbol` for a description-diagram node/container symbol,
 *  reusing `EntityImageDescription`'s own `resolveDescriptionUSymbol` seam
 *  (T14) — the same function upstream's `Entity#getUSymbol` fallback chain
 *  exercises for both leaf entities and group entities. Returns `null` only
 *  for `port`/`portin`/`portout` (upstream never resolves a `USymbol` for
 *  ports either — `EntityImagePort` draws them, out of this port's scope;
 *  see `renderer-entity.ts`'s fallback path) and `note` (not in upstream's
 *  `ALL_TYPES` keyword table at all — `EntityImageNote` is a separate,
 *  unported draw class; same fallback path). */
export function resolveSymbol(symbol: USymbol, theme: Theme): UpstreamUSymbol | null {
  if (symbol === 'port' || symbol === 'note') return null;
  // `USymbols.fromString("package", ..., packageStyle)` (`USymbols.java:103-104`, from
  // `CommandPackageWithUSymbol.java:194`): the keyword's symbol IS the skin's package style, and is null for the
  // styles `PackageStyle#toUSymbol` has no symbol for.
  if (symbol === 'package') return packageStyleToUSymbol(resolvePackageStyle(theme));
  return resolveDescriptionUSymbol(
    upstreamKeyword(symbol),
    resolveActorStyle(theme.actorStyle),
    mapComponentStyle(theme.componentStyle),
  );
}
