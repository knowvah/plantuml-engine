/**
 * Class diagram plugin — wires together parser, layout, and renderer
 * for use with the DiagramRegistry dispatcher.
 */

import type { SyncPlugin } from '../../core/dispatcher.js';
import type { ClassDiagramAST } from './ast.js';
import type { ClassGeometry } from './layout.js';
import { parseClass } from './parser.js';
import { layoutClass, classPageAst, classPageCount } from './layout.js';
import { renderClass, renderClassPage } from './renderer.js';
import { annotateClassStyles, annotateLinkStyles } from './class-cluster-corner.js';
import { annotateObjectStyles } from './class-object-style.js';
import { annotateStereotypeFonts } from './class-stereotype-style.js';
import { annotateStateLeafStyles } from './class-state-leaf.js';
import { annotateUSymbolTitleStyles } from './class-usymbol-title-style.js';
import { layoutClassElk } from './class-elk-layout.js';
import { ELK_RENDER_SYNC_UNSUPPORTED } from '../../core/elk/layout-services.js';
import { withClassWarningBanner, withSkinParamWarnings } from './class-warnings.js';
import { DiagramRefusal } from '../../core/error/error-diagrams.js';
import type { RefusedLine } from '../../core/parse-refusal.js';
import type { RenderFragment } from '../../core/dispatcher.js';

// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------

/**
 * A refused diagram THROWS rather than drawing its own error page — shared
 * by `render` and `renderPage` (cdd-T34) so a `newpage` document's command
 * errors (carried from `ast.errors` by `layoutSync` below) abort exactly
 * the same way regardless of which page is being asked for. See `render`'s
 * own doc comment (below) for the upstream mechanism this mirrors.
 */
function throwIfRefused(geo: ClassGeometry): void {
  const { errors, errorAt } = geo as ClassGeometry & {
    errors?: readonly string[];
    errorAt?: RefusedLine;
  };
  if (errors !== undefined && errors.length > 0) {
    throw new DiagramRefusal(errors.join('; '), errorAt, 'class');
  }
}

export const classPlugin: SyncPlugin<ClassDiagramAST, ClassGeometry> = {
  type: 'class',

  // Class-vs-description routing mirrors upstream's factory-selection outcome
  // (ClassDiagramFactory is tried before DescriptionDiagramFactory; the class
  // factory owns mixed class+descriptive blocks under `allowmixing` and any
  // block of native class constructs). See class-dispatch.ts (mission A3
  // ADR-2, as amended 2026-08-03: a block carrying an unambiguous class
  // construct is CLAIMED even when it also names descriptive elements, so
  // the allowmixing gate can refuse the leaf the way upstream does).

  // C-3 (cdd3-T23): the asset channel (`ParseOptions.assetStore`) reaches
  // the parser here and nowhere else -- same reasoning as
  // `description/index.ts#descriptionPlugin.parse`'s own doc comment:
  // `sprite $N jar:<path>` resolves at COMMAND-execution time
  // (`CommandSpriteFile.java:108-112`), i.e. during this call.
  parse(block, options) {
    const ast = parseClass(block, options);
    // `CommandSkinParam.java:92-99` -> `ast.warnings`.
    return 'refused' in ast ? ast : withSkinParamWarnings(ast, block);
  },

  // Command errors abort the diagram upstream (`CommandExecutionResult.error`
  // -> an error page instead of a rendering), so they are carried from the AST
  // onto the geometry here and drawn by `render` below. Mirrors the chart
  // engine's identical geo-side `errors` thread (`chart/index.ts`), which
  // exists for the same reason: `SyncPlugin.render()` only receives the geo.
  //
  // SI14 T3: the same reasoning applies to `measurer` (and `sprites`, copied
  // unchanged from `ast.sprites`) -- a draw-time consumer (T4: USymbol label
  // placement) needs the measurer that produced this layout, and `render()`
  // has no other seam to get one, so it too is carried from here onto the
  // geometry rather than threaded through the `SyncPlugin` contract (ADR-1,
  // `plans/si14-usymbol-measurement-sharing/decisions.md`).
  // cdd8 T1b: `!pragma layout elk` (CucaDiagram.java:478-479, 950-952).
  requiresElk(ast) {
    return ast.layoutEngine === 'elk';
  },

  // cdd8 T3a: an ELK diagram is laid out by `CucaDiagramFileMakerElk` through
  // `services.elk` (`class-elk-layout.ts`); without a backend it must not
  // silently fall back to dot-engine.
  layoutSync(ast, theme, measurer, services) {
    if (ast.layoutEngine === 'elk' && services?.elk === undefined) throw new Error(ELK_RENDER_SYNC_UNSUPPORTED);
    const builder = services?.styleBuilder?.();
    if (builder !== undefined) {
      annotateClassStyles(ast, builder);
      if (services?.styleBuilderAt !== undefined) annotateLinkStyles(ast, services.styleBuilderAt);
      annotateObjectStyles(ast.classifiers, builder, theme);
      annotateStereotypeFonts(ast.classifiers, builder);
      annotateStateLeafStyles(ast.classifiers, builder);
      // cuts T2: the generation-aware lookup, so each leaf reads its own builder (`Entity.java:760-772`).
      if (services?.styleBuilder !== undefined)
        annotateUSymbolTitleStyles(ast.classifiers, services.styleBuilder, theme);
    }
    const geo =
      ast.layoutEngine === 'elk' && services?.elk !== undefined
        ? layoutClassElk(ast, theme, measurer, services.elk)
        : layoutClass(ast, theme, measurer);
    const errors = ast.errors ?? [];
    const spritesField = ast.sprites !== undefined ? { sprites: ast.sprites } : {};
    const errorsField = errors.length > 0 ? { errors, errorAt: ast.errorAt } : {};
    const warningsField = ast.warnings !== undefined ? { warnings: ast.warnings } : {};
    return { ...geo, measurer, ...spritesField, ...errorsField, ...warningsField };
  },

  render(geo, theme) {
    // A refused diagram THROWS rather than drawing its own error page.
    //
    // Upstream aborts the diagram when a command returns
    // `CommandExecutionResult.error(...)` and builds a `PSystemError` at the
    // TOP level, which renders the full welcome-plus-source-listing page.
    // `renderSync`/`render` already do exactly that in their own `catch` --
    // `blockErrorSvg(block, err, options)` -- and they are the only place with the
    // source text and options that page needs, which `render(geo, theme)` has
    // no access to.
    //
    // This replaced a bespoke 640x80 red box. That box diverged from the jar
    // in shape AND in font: it drew its message with `fontFamily: 'monospace'`
    // where the jar leaves the message in the inherited `sans-serif` -- a
    // difference invisible until `SvgGraphics.java:727-728`'s monospace NBSP
    // rule was ported and started rewriting its spaces.
    throwIfRefused(geo);
    // `DiagramChromeFactory.java:128`: the warning banner is the first chrome step.
    return withClassWarningBanner(renderClass(geo, theme), geo.warnings, geo.measurer, theme);
  },

  // cdd-T34 (E14 `newpage`): the `PaginatedPlugin` trio (`core/dispatcher
  // .ts`) -- `sequencePlugin` is this port's only OTHER implementer today
  // (`sequence/index.ts`'s own doc comment). Upstream's own
  // `NewpagedDiagram` never overrides `getNbImages()` (stays 1, `core/
  // AbstractDiagram.java:129`), so the reference CLI itself only ever
  // exports page 1 of a multi-page CLASS source -- `getNbPages` still
  // reports the REAL count (this library renders every page, a genuine
  // capability gap in the reference CLI is not a reason to under-render;
  // see `class-layout-multipage.ts`'s own doc comments and CHANGELOG.md's
  // amended "class diagram newpage" entry).
  getNbPages(geo) {
    return classPageCount(geo);
  },

  renderPage(geo, theme, pageIndex): RenderFragment {
    throwIfRefused(geo);
    return withClassWarningBanner(renderClassPage(geo, theme, pageIndex), geo.warnings, geo.measurer, theme);
  },

  pageAst(ast, pageIndex) {
    return classPageAst(ast, pageIndex);
  },
};
