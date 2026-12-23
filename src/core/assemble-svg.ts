/**
 * The single central document-assembly choke point — extracted from
 * `src/index.ts` (mission A5 / T4), which sits at the repo's 500-line hook cap.
 *
 * `assembleSvg` stays exported from `src/index.ts`, the package's only
 * "exports" subpath, so this move is invisible to consumers.
 *
 * T8 (decisions.md D2): upstream assembles every diagram type through ONE
 * shared exporter, `TextBlockExporter.java` — `exportTo` computes the FINAL
 * (fully chrome-composed) dimension (`:199-203`), draws `maybeDrawBorder`
 * (`:215-232`) against it, then hands the already-decorated `TextBlock` to
 * `createUGraphicSVG`, which stamps `data-diagram-type` (`:292-294`) and
 * nothing else per-engine. Before T8, this port re-derived that ONE exporter
 * FOUR times — four separate boolean/string discriminant fields on
 * `RenderFragment`, each routing to a separate `diagrams/<engine>/renderer-
 * shell.ts` function this module statically imported. T8 collapses the
 * fields to ONE (`RenderFragment.diagramType`) and the per-type body work
 * (background/border-rect splice, single-`<g>` wrap) to the finalize
 * functions below — plain data in, plain string out, no `diagrams/**`
 * import, matching decisions.md D1 (upstream single-place code moves to
 * `core`). `assembleDocumentShell` (`core/klimt/document-shell.ts`) itself
 * is unchanged; only the four static-import call sites collapse into a
 * `diagramType`-keyed dispatch here.
 *
 * The border/background-rect splice in particular CANNOT move into the
 * producing engine's own renderer (`renderClass`/`renderState`): both rects
 * must be sized to the FINAL, post-chrome canvas (`documentBackgroundRect`'s
 * own doc comment, jar-verified `xalaco-64-vuzu312` — a title-bearing,
 * non-default-background class fixture) and drawn as the content `<g>`'s
 * first child, which `renderClass` cannot see or produce — chrome
 * composition (`core/annotations/chrome.ts#applyChrome`) runs strictly
 * AFTER the engine returns its fragment and BEFORE this module is reached.
 * Every producer field these finalize functions read (`documentBackgroundRect`,
 * `diagramBorderColor`, `preChromeWidth`/`preChromeHeight`, `bodyWrapped`,
 * `background`) is already generic on `RenderFragment`; the math needed
 * (`core/diagram-border.ts`, `core/document-margin.ts`, `core/atmp/
 * CucaDiagram.ts`'s margin constants, `core/svg-format.ts#shortenColor` +
 * `core/klimt/color/HColorSet.ts#resolveColorToSvgHex`) was already core,
 * imported by the per-engine shell files only for historical reasons.
 */
import { printedDiagramTypeOf } from './printed-diagram-type.js';
import { formatShiftedCoordinates } from './annotations/coord-shift.js';
import type { AssembledSvg, RenderFragment } from './dispatcher.js';
import { svgRoot, group } from './svg.js';
import { spliceAsFirstChild, spliceIntoContentGroup } from './assemble-svg-splice.js';
import { finalizeSequenceFragment } from './assemble-svg-sequence.js';
import { finalizeActivityFragment } from './assemble-svg-activity.js';
import { finalizeJsonFragment } from './assemble-svg-json.js';
import { backcolorMarkup } from './assemble-svg-backcolor.js';
import { applySeededDefIds } from './svg-defs-seeded.js';
import { seedOf } from './klimt/drawing/svg/svg-seed.js';
import { resolveDocumentColors } from './klimt/color/background-relative-color.js';
import { assembleDocumentShell } from './klimt/document-shell.js';
import { exportTo, finalizeTitledDiagramFragment } from './TextBlockExporter.js';
import { diagramBorderRect } from './diagram-border.js';
import { exportedDimensionOf } from './document-margin.js';

/** `TextBlockExporter.Builder`'s `backcolor` initializer. */
const EXPORTER_WHITE = '#FFFFFF';

/** `DiagramType` values this module dispatches on (`DiagramType.java:45`, every cached jar fixture's
 *  root `data-diagram-type`). Each engine declares its own copy to SET `RenderFragment.diagramType`
 *  (`class/renderer.ts`, `json/index.ts`, `mindmap/index.ts`, ...); these are for DISPATCH only. */
const DIAGRAM_TYPE_CLASS = 'CLASS';
const DIAGRAM_TYPE_DESCRIPTION = 'DESCRIPTION';
const DIAGRAM_TYPE_STATE = 'STATE';
const DIAGRAM_TYPE_JSON = 'JSON';
const DIAGRAM_TYPE_YAML = 'YAML';
const DIAGRAM_TYPE_HCL = 'HCL';
const DIAGRAM_TYPE_SEQUENCE = 'SEQUENCE';
const DIAGRAM_TYPE_ACTIVITY = 'ACTIVITY';
const DIAGRAM_TYPE_MINDMAP = 'MINDMAP';
const DIAGRAM_TYPE_SALT = 'SALT';
const DIAGRAM_TYPE_WBS = 'WBS';
const DIAGRAM_TYPE_GANTT = 'GANTT';
const DIAGRAM_TYPE_BOARD = 'BOARD';
const DIAGRAM_TYPE_FILES = 'FILES';
/** laep D4: legacy activity's routing key (`diagrams/activity-legacy/renderer.ts`); it prints `ACTIVITY`. */
const DIAGRAM_TYPE_ACTIVITY_LEGACY = 'ACTIVITY_LEGACY';
const DIAGRAM_TYPE_PACKET = 'PACKET';
const DIAGRAM_TYPE_NWDIAG = 'NWDIAG';
const DIAGRAM_TYPE_TIMING = 'TIMING';
const DIAGRAM_TYPE_EBNF = 'EBNF';
const DIAGRAM_TYPE_REGEX = 'REGEX';
const DIAGRAM_TYPE_WIRE = 'WIRE';
const DIAGRAM_TYPE_CHART = 'CHART';
/** cmf T3a: `Help` is a `TitledDiagram` (`help/Help.java:58`). */
const DIAGRAM_TYPE_HELP = 'HELP';
const DIAGRAM_TYPE_BPM = 'BPM';
/** flp T3a: `FlowDiagram` is a `TitledDiagram` (`flowdiagram/FlowDiagram.java:71`). */
const DIAGRAM_TYPE_FLOW = 'FLOW';
/** gip T3a: `GitDiagram` is a `TitledDiagram` (`gitlog/GitDiagram.java:50`). */
const DIAGRAM_TYPE_GIT = 'GIT';
/** ceep T2d: `ChenEerDiagram` is a `TitledDiagram` (`cheneer/ChenEerDiagram.java`); it prints `CHEN_EER` (D4). */
const DIAGRAM_TYPE_CHEN_EER = 'CHEN_EER';

// ---------------------------------------------------------------------------
// class finalize (formerly class/renderer-shell.ts#assembleClassShell)
// ---------------------------------------------------------------------------

/**
 * Finalizes a class fragment through the one `TextBlockExporter#exportTo` tail (`core/TextBlockExporter.java:171-178`):
 * the 1x body `class/renderer.ts#renderClass` drew, and the chrome around it.
 *
 * - one top-level content `<g>`: class has no `CompleteSvg` escape hatch, so this guarantees the shape for a body chrome
 *   did not wrap;
 * - the border first (`maybeDrawBorder`, `:282`), at the dimension before `ensureVisible` truncates it;
 * - the canvas is `ensureVisible`'s running maximum: the document's dimension, or a point drawn past it
 *   (`RenderFragment.drawnMaxX/Y`, `SvgGraphics.java:135-141`);
 * - then all of it at `scale * dpi / 96`;
 * - the background is `SvgGraphics`' constructor paint (`SvgGraphics.java:183-199`), so it precedes the border, at the
 *   exported size (`:864-867`). A gradient always paints, whatever `documentBackgroundRect` says; the solid input is the
 *   producer's already colour-mapped one (`class/renderer-document.ts#beginClassDocument`).
 */
function finalizeClassFragment(fragment: RenderFragment): RenderFragment {
  const exportedDimension = exportedDimensionOf(fragment);
  const carrier = {
    ...fragment,
    ...(exportedDimension === undefined ? {} : { exportedDimension }),
    width: Math.max(fragment.width, Math.trunc(fragment.drawnMaxX ?? 0)),
    height: Math.max(fragment.height, Math.trunc(fragment.drawnMaxY ?? 0)),
  };
  const body = fragment.bodyWrapped === true ? fragment.body : group(fragment.body);
  const border = diagramBorderRect(fragment, exportedDimension);
  const exported = exportTo(carrier, border === '' ? body : spliceAsFirstChild(body, border));
  const background = backcolorMarkup(
    fragment.documentBackgroundRect,
    fragment.backgroundGradient,
    exported.width,
    exported.height,
  );
  return background === '' ? exported : { ...exported, body: spliceAsFirstChild(exported.body, background) };
}

// ---------------------------------------------------------------------------
// state finalize (formerly state/renderer-shell.ts#assembleStateShell)
// ---------------------------------------------------------------------------

/**
 * mission G4 S5 / dbp-T2a: the content-level document background, the FIRST
 * child of the content `<g>`, on top of the root `style="...background:...;"`
 * `assembleDocumentShell` already handles -- `SvgGraphics`' constructor paint
 * (`SvgGraphics.java:183-199`, `assemble-svg-backcolor.ts#backcolorMarkup`):
 * a gradient always, a plain colour unless `#00000000`/`#000000`/`#FFFFFF`
 * (`:193-198`; `tests/fixtures/document-background/state-black.svg` draws no
 * rect). Sized to the exported canvas, `format(maxX)` by `format(maxY)`
 * (`SvgGraphics.java:864-867`). The constructor runs before
 * any draw, chrome included (`TextBlockExporter.java:169-177`), so a
 * chrome-wrapped (`bodyWrapped`) body gets the rect spliced ahead of its title
 * too (jar render of a titled state with `skinparam backgroundColor #EEEEEE`:
 * `<rect … fill="#EEE"/>` precedes `<g class="title">`); the former
 * chrome-present carve-out recorded only that the sampled corpus lacked the case.
 */
/**
 * stdd T4a: `TextBlockExporter#exportTo` (`TextBlockExporter.java:160-177`) for state: the scale resolves over
 * the chrome-and-margin dimension and the body (border included, `maybeDrawBorder`, `:171`) is drawn at it;
 * the constructor's paint is at the exported canvas (`SvgGraphics.java:808-811`). Unscaled, `exportTo` hands
 * the body back untouched and this is dss T3f's `finalizeStateBody` byte for byte.
 */
function finalizeStateFragment(fragment: RenderFragment): RenderFragment {
  // `calculateFinalDimension` (`:310-314`) is the svek block plus the margin, before `ensureVisible`'s bump
  // (`SvgGraphics.java:129-135`): the layout folded the margin (`layout.ts#applyStateDocumentMargin`) and kept
  // the block as `preChromeWidth`/`preChromeHeight`; the chromed path already set `exportedDimension`.
  const exportedDimension = exportedDimensionOf(fragment);
  const border = diagramBorderRect(fragment, exportedDimension);
  const content =
    fragment.bodyWrapped === true ? spliceIntoContentGroup(fragment.body, border) : group(border + fragment.body);
  const carrier = exportedDimension === undefined ? fragment : { ...fragment, exportedDimension };
  const exported = exportTo(carrier, content);
  const backgroundRect = backcolorMarkup(
    fragment.background,
    fragment.backgroundGradient,
    exported.width,
    exported.height,
  );
  return { ...exported, body: spliceIntoContentGroup(exported.body, backgroundRect) };
}

// ---------------------------------------------------------------------------
// json/yaml/hcl finalize -- moved to `assemble-svg-json.ts` (dbp-T2a,
// 500-line hook cap).
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// sequence finalize -- moved to `assemble-svg-sequence.ts` (sdd2-T7f, 500-line
// hook cap).
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// activity finalize -- moved to `assemble-svg-activity.ts` (T2d-a pass 2,
// 500-line hook cap, see that file's own header for why it needed its own
// `spliceIntoContentGroup`-equivalent rather than importing this one back).
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Dispatch
// ---------------------------------------------------------------------------

/**
 * codd-T4: description's chrome-composed fragment. Two jobs, both because
 * chrome is composed OUTSIDE klimt here while the jar draws it through the
 * same `UGraphic` as the body:
 *  - the full-canvas background `<rect>` as the content `<g>`'s FIRST child,
 *    drawn at the FINAL size (`UgDiagram.java:123-135`: `addChrome`, then
 *    `TextBlockUtils.addBackcolor`);
 *  - `scale` / `skinparam dpi`, applied to the whole composed block
 *    (`TextBlockExporter.java:159-177`, title included).
 * A fragment with neither falls through unchanged, as before.
 */
function finalizeDescriptionFragment(fragment: RenderFragment): RenderFragment {
  // dbp-T2a: `SvgGraphics`' constructor paint (`SvgGraphics.java:183-199`). The klimt port already painted it
  // (`svg-graphics-core.ts#setupBackcolor`, gradient included: its def rides `extraDefs`), and
  // `description/renderer.ts#splitLeadingBackgroundRect` lifted the rect's fill -- a colour or `url(#…)` -- into
  // `documentBackgroundRect`, re-spliced here at the final size. A `backgroundGradient` is painted only when no
  // klimt rect was lifted, so the document never carries two background rects.
  const background = backcolorMarkup(
    fragment.documentBackgroundRect,
    fragment.documentBackgroundRect === undefined ? fragment.backgroundGradient : undefined,
    Math.trunc(fragment.width),
    Math.trunc(fragment.height),
  );
  // A warning banner with no other chrome reaches here unwrapped: the shared root `<g>` (`SvgGraphics.java:155-158`).
  const wrapped = fragment.bodyWrapped === true ? fragment.body : group(fragment.body);
  // The constructor's paint, then `maybeDrawBorder` (`TextBlockExporter.java:282`).
  const before = background + diagramBorderRect(fragment, exportedDimensionOf(fragment));
  const body = before === '' ? wrapped : spliceAsFirstChild(wrapped, before);
  // `TextBlockExporter#exportTo` (`:159-177`): `computeScaleFactor` reads the chrome-and-margin dimension before
  // `ensureVisible` (`:204-208`); the tail is shared with every other engine.
  return exportTo(fragment, body);
}

/**
 * lad-T1a: board/files/packet. Their jar oracles open the content with the shared root `<g>`
 * (`TextBlockExporter.java:292-294`, `SvgGraphics.java:155-158`) and draw no extra chrome here, so an
 * unwrapped body gets a bare `<g>` for the document shell to decorate (`withRootGroupAttributes`);
 * a `bodyWrapped` body already carries it and passes through. A titled files diagram lifted its klimt
 * background rect (`documentBackgroundRect`): `SvgGraphics`' constructor paints it at the exported canvas,
 * the content's first child (`SvgGraphics.java:183-199`, `UgDiagram.java:174-178`).
 */
function finalizeGenericRootFragment(fragment: RenderFragment): RenderFragment {
  const body = fragment.bodyWrapped === true ? fragment.body : group(fragment.body);
  if (fragment.documentBackgroundRect === undefined)
    return fragment.bodyWrapped === true ? fragment : { ...fragment, body };
  const background = backcolorMarkup(
    fragment.documentBackgroundRect,
    undefined,
    Math.trunc(fragment.width),
    Math.trunc(fragment.height),
  );
  return { ...fragment, body: spliceAsFirstChild(body, background) };
}

/**
 * Per-`diagramType` body finalization -- the work each of the four former
 * `diagrams/<engine>/renderer-shell.ts` files did to `fragment.body` (and,
 * for json, `fragment.background`) before handing off to
 * `assembleDocumentShell`.
 * The description engine has none: `unwrapKlimtSvg`'s only caller path
 * (`applyAnnotationChrome`, `src/index.ts`) already guarantees `bodyWrapped`
 * by construction (every reachable fragment is annotated, so `applyChrome`
 * always decorates), so `DESCRIPTION` -- and any other `diagramType` with no
 * finalize entry -- falls through unchanged (the identity `assembleKlimtShell`
 * used to perform, verbatim).
 */
function finalizeShellFragment(fragment: RenderFragment): RenderFragment {
  switch (fragment.diagramType) {
    case DIAGRAM_TYPE_CLASS:
      return finalizeClassFragment(fragment);
    case DIAGRAM_TYPE_DESCRIPTION:
      return finalizeDescriptionFragment(fragment);
    case DIAGRAM_TYPE_STATE:
      return finalizeStateFragment(fragment);
    case DIAGRAM_TYPE_SEQUENCE:
      return finalizeSequenceFragment(fragment);
    case DIAGRAM_TYPE_ACTIVITY:
      return finalizeActivityFragment(fragment);
    case DIAGRAM_TYPE_JSON:
    case DIAGRAM_TYPE_YAML:
    case DIAGRAM_TYPE_HCL:
      return finalizeJsonFragment(fragment);
    case DIAGRAM_TYPE_MINDMAP:
    case DIAGRAM_TYPE_SALT:
    case DIAGRAM_TYPE_WBS:
    case DIAGRAM_TYPE_GANTT:
    case DIAGRAM_TYPE_CHART:
    case DIAGRAM_TYPE_PACKET:
    case DIAGRAM_TYPE_NWDIAG:
    case DIAGRAM_TYPE_TIMING:
    case DIAGRAM_TYPE_EBNF:
    case DIAGRAM_TYPE_REGEX:
    case DIAGRAM_TYPE_WIRE:
    case DIAGRAM_TYPE_BOARD:
    case DIAGRAM_TYPE_ACTIVITY_LEGACY:
    case DIAGRAM_TYPE_HELP:
    case DIAGRAM_TYPE_BPM:
    case DIAGRAM_TYPE_FLOW:
    case DIAGRAM_TYPE_GIT:
    case DIAGRAM_TYPE_CHEN_EER:
      return finalizeTitledDiagramFragment(fragment);
    case DIAGRAM_TYPE_FILES:
      return finalizeGenericRootFragment(fragment);
    default:
      return fragment;
  }
}

/**
 * The single central `svgRoot` call site (decisions.md D2): every plugin
 * hands back an `AssembledSvg` -- either a `RenderFragment` (the common
 * case) or a `CompleteSvg` escape hatch for engines that already emit a
 * full document themselves (klimt/description's annotation-free path;
 * `@startdot`'s graphviz passthrough) and must not be re-wrapped.
 *
 * A `RenderFragment` carrying `diagramType` is finalized (see
 * {@link finalizeShellFragment}) and reassembled via `core/klimt/document-
 * shell.ts#assembleDocumentShell` -- jar's shared root-attribute/prolog/
 * defs shell (`TextBlockExporter.java:292-294`). Everything else falls
 * through to the generic `svgRoot` (`core/svg.ts`).
 */
export function assembleSvg(fragment: AssembledSvg, seed?: bigint): string {
  const background = ('completeSvg' in fragment ? undefined : fragment.background) ?? EXPORTER_WHITE;
  return withSeededDefIds(resolveDocumentColors(assembleDocument(fragment), background), seed);
}

/** The pre-seed assembly, unchanged -- split out so {@link assembleSvg}'s own
 *  body stays one expression per branch. */
function assembleDocument(fragment: AssembledSvg): string {
  if ('completeSvg' in fragment) return fragment.completeSvg;
  if (fragment.diagramType !== undefined) {
    const finalized = finalizeShellFragment(fragment);
    return assembleDocumentShell(withFormattedBody(finalized), printedDiagramTypeOf(fragment, fragment.diagramType));
  }
  const formatted = withFormattedBody(fragment);
  return svgRoot(formatted.width, formatted.height, [formatted.body], formatted.background, formatted.extraDefs);
}

/** isw-T2b-ca: the chrome/margin translates were baked into the body at
 *  full precision; upstream formats each coordinate once, at emission
 *  (`SvgGraphics.java:468-475`) -- here, after the last translate
 *  ({@link finalizeShellFragment}'s margin), where every fragment's
 *  finished body passes. */
function withFormattedBody(fragment: RenderFragment): RenderFragment {
  return { ...fragment, body: formatShiftedCoordinates(fragment.body) };
}

/**
 * cdd-B7FU-R4: renames every `<linearGradient>`/`<filter>` id to the one
 * upstream's single per-diagram `SvgGraphics` would have minted
 * (`SvgGraphics.java:160-162,285-287,393,766,1076` -- see
 * `svg-defs-seeded.ts#applySeededDefIds`).
 *
 * Here, and not in the two assemblers below it, for one reason: this is
 * already D2's single central assembly point, and it is the ONLY point that
 * also sees the `completeSvg` escape hatch. A document assembled with no
 * seed (a direct `assembleSvg(fragment)` call, every test harness that
 * predates this parameter) keeps the content-hash ids it has always had --
 * the rename is opt-in, so nothing moves until a caller supplies a seed.
 */
function withSeededDefIds(document: string, seed: bigint | undefined): string {
  return seed === undefined ? document : applySeededDefIds(document, seed);
}

/**
 * The diagram seed `assembleSvg`'s `seed` parameter wants, from the block's
 * own `UmlSource` — upstream's `UmlSource#seed()` (`UmlSource.java:222-234`:
 * `h = 31*h + line.hashCode(); h = 31*h + '\n'`, over `this.source`).
 *
 * Mirrors `diagrams/description/index.ts#reconstructSourceForSeed`, fallbacks
 * included. Upstream hashes the PREPROCESSED lines: `PSystemBuilder.java:
 * 232-240` passes `data` as `source` to `UmlSource.createWithRaw`
 * (`UmlSource.java:133-138`), which `seed()` walks -- so `seedSourceLines`
 * (`BlockUmlBuilder.ts#seedSource`) wins; then the raw block lines (equal to
 * it for a directive-free block; cdd3-T27: `popesa-39-sobe866`'s `!define`
 * was the one class fixture they missed); then the wrapped interior of a
 * hand-built source.
 */
export function seedOfUmlSource(umlSource: {
  readonly lines: readonly string[];
  readonly rawSourceLines?: readonly string[] | undefined;
  readonly seedSourceLines?: readonly string[] | undefined;
}): bigint {
  if (umlSource.seedSourceLines !== undefined) return seedOf(umlSource.seedSourceLines.join('\n'));
  const raw = umlSource.rawSourceLines;
  if (raw !== undefined) return seedOf(raw.join('\n'));
  return seedOf(['@startuml', ...umlSource.lines, '@enduml'].join('\n'));
}
