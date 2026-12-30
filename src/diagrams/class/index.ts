/**
 * Class diagram plugin — wires together parser, layout, and renderer
 * for use with the DiagramRegistry dispatcher.
 */

import type { SyncPlugin } from '../../core/dispatcher.js';
import type { RenderFragment } from '../../core/dispatcher.js';
import { DiagramRefusal } from '../../core/error/error-diagrams.js';
import type { Theme } from '../../core/theme.js';
import { exportTitledTextBlock } from '../../core/titled-text-block-export.js';
import type { ClassDiagramAST } from './ast.js';
import { CLASS_ROUTE, classPageAst, layoutClassDocument, type ClassLayout } from './class-text-block.js';
import { addSkinParamWarnings } from './class-warnings.js';
import { parseClass } from './parser.js';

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
function throwIfRefused({ errors, errorAt }: ClassLayout): void {
  if (errors !== undefined && errors.length > 0) throw new DiagramRefusal(errors.join('; '), errorAt, 'class');
}

/** Page `pageIndex` of the document, drawn by core's export of its text block; the index is clamped into range. */
function exportPage(layout: ClassLayout, theme: Theme, pageIndex: number): RenderFragment {
  throwIfRefused(layout);
  const index = Math.min(Math.max(pageIndex, 0), layout.pages.length - 1);
  return exportTitledTextBlock(layout.pages[index]!, CLASS_ROUTE, theme);
}

export const classPlugin: SyncPlugin<ClassDiagramAST, ClassLayout> = {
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
    // `CommandSkinParam.java:92-104` adds its warnings to the diagram.
    if (!('refused' in ast)) addSkinParamWarnings(ast, block);
    return ast;
  },

  // Command errors abort the diagram upstream (`CommandExecutionResult.error`
  // -> an error page instead of a rendering), so they are carried from the AST
  // onto the geometry here and drawn by `render` below. Mirrors the chart
  // engine's identical geo-side `errors` thread (`chart/index.ts`), which
  // exists for the same reason: `SyncPlugin.render()` only receives the geo.
  //
  // SI14 T3: the same reasoning applies to `sprites`, copied unchanged from `ast.sprites` (ADR-1,
  // `plans/si14-usymbol-measurement-sharing/decisions.md`). The layout puts its own measurer on the geometry.
  // cdd8 T1b: `!pragma layout elk` (CucaDiagram.java:478-479, 950-952).
  requiresElk(ast) {
    return ast.layoutEngine === 'elk';
  },

  // cdd8 T3a: an ELK diagram is laid out by `CucaDiagramFileMakerElk` through
  // `services.elk` (`class-elk-layout.ts`); without a backend it must not
  // silently fall back to dot-engine.
  layoutSync(ast, theme, measurer, services) {
    return layoutClassDocument(ast, theme, measurer, services);
  },

  render(layout, theme) {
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
    return exportPage(layout, theme, 0);
  },

  // cdd-T34 (E14 `newpage`): the `PaginatedPlugin` trio (`core/dispatcher
  // .ts`) -- `sequencePlugin` is this port's only OTHER implementer today
  // (`sequence/index.ts`'s own doc comment). Upstream's own
  // `NewpagedDiagram` never overrides `getNbImages()` (stays 1, `core/
  // AbstractDiagram.java:129`), so the reference CLI itself only ever
  // exports page 1 of a multi-page CLASS source -- `getNbPages` still
  // reports the REAL count (this library renders every page, a genuine
  // capability gap in the reference CLI is not a reason to under-render;
  // see CHANGELOG.md's amended "class diagram newpage" entry).
  getNbPages(layout) {
    return layout.pages.length;
  },

  renderPage(layout, theme, pageIndex): RenderFragment {
    return exportPage(layout, theme, pageIndex);
  },

  pageAst(ast, pageIndex) {
    return classPageAst(ast, pageIndex);
  },
};
