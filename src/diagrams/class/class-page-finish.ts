/**
 * A finished class page (cmc T4, D4/D7): `ClassDiagram#checkFinalError` on the model (T7, D9), the model projected to
 * the `ClassDiagramAST` layout reads with what `checkFinalError` changed, then `getTextBlock`'s closing phantom sweep,
 * then the stereotype-label filter (hide, show, remove and portions are core answers layout reads, cmc T8).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/ClassDiagram.java:73-89
 * Upstream (core, reached through `ClassDiagram`): ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:464
 */
import type { UmlSource } from '../../core/block-extractor.js';
import { preprocessingArtifactOf } from '../../core/command/PSystemBasicFactory.js';
import { DOCUMENT_START } from '../../core/preprocessor-first-page.js';
import { pageStyleDispatch } from '../../core/style/parse-style.js';
import type { StyleDispatch } from '../../core/style/style-dispatch.js';
import { createSpriteRegistry, type SpriteRegistry } from '../../core/sprite-registry.js';
import type { ClassDiagramAST } from './ast.js';
import { classAstFromDiagram, sweepPhantomGroups } from './class-ast-from-diagram.js';
import { copyFinalErrorToRecords } from './class-final-error.js';
import type { ParseState } from './class-parse-state.js';
import { createClassDiagram, type ClassDiagram } from './ClassDiagram.js';

/** One page: its diagram, and the `skinparam`/`<style>` declarations its parse executes on that diagram (csq T2). */
export interface ClassPage {
  readonly diagram: ClassDiagram;
  readonly styleDispatch: StyleDispatch;
}

/** What a page opens with: where it starts, the registry its `sprite` lines fill, and the page before it. */
export interface ClassPageOpening {
  /** The document's start, or the page's `newpage` line. */
  readonly start?: number | undefined;
  readonly sprites?: SpriteRegistry | undefined;
  /** The diagram `newpage` ran on, which hands its `dpi` on (`CommandNewpage.java:84-88`). */
  readonly before?: ClassDiagram | undefined;
}

/** Opens a page, whose skin param reads `sprites`. */
export type ClassPageFactory = (opening?: ClassPageOpening) => ClassPage;

/** `SkinParam#getDpi`'s default, which `newpage` does not hand on. @see CommandNewpage.java:87 */
const DEFAULT_DPI = 96;
const DPI_KEY = 'dpi';

/**
 * `dispatch` after `emptyDiagram.setParam("dpi", "" + dpi)`: the page before hands its `dpi` on unless it is 96, and
 * the page's own `skinparam dpi`, which runs later, replaces it.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandNewpage.java:84-88
 */
function withDpiHandedOn(dispatch: StyleDispatch, before: ClassDiagram | undefined): StyleDispatch {
  const dpi = before?.getSkinParam().getDpi() ?? DEFAULT_DPI;
  if (dpi === DEFAULT_DPI) return dispatch;
  return { ...dispatch, skinparam: new Map([[DPI_KEY, String(dpi)], ...dispatch.skinparam]) };
}

/**
 * The page factory for one block. Each page's `ClassSkinParam` reads its own page's style dispatch, so
 * `classAttributeIconSize` and `style strictuml` reach the core readers (`class-link-entities.ts`'s `LinkArg.build`,
 * `class-lollipop.ts`) as `SkinParam` answers them upstream, and `getCurrentStyleBuilder()` answers the builder the
 * parse has muted so far, and `getSprite` the sprites the page's `sprite` lines define. `start` is where the page opens: the document's start, or its `newpage` line
 * (`CommandNewpage.java:80-88`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:583-585,1007-1009
 */
export function pageDiagramFactory(block: UmlSource): ClassPageFactory {
  return ({ start = DOCUMENT_START, sprites = createSpriteRegistry(), before } = {}) => {
    const styleDispatch = withDpiHandedOn(pageStyleDispatch(block, start), before);
    // Every page gets the block's artifact (`CommandNewpage.java:85-86`), so `!option handwritten` reaches each.
    const diagram = createClassDiagram(block, preprocessingArtifactOf(block), undefined, styleDispatch, sprites);
    return { diagram, styleDispatch };
  };
}

/** A page's empty AST before its diagram exists: the diagram is built over the AST's sprites. */
export type UnboundAST = Omit<ClassDiagramAST, 'diagram'>;

/** Binds `unbound` to `diagram` as the page's parse-time AST over `diagram`'s record lists (`ClassDiagram#shareRecordsWith`). */
export function beginPage(diagram: ClassDiagram, unbound: UnboundAST): ClassDiagramAST {
  const ast = { ...unbound, diagram };
  // The annotation commands write the AST's; the export reads the diagram's (`TitledDiagram.java:91-97`).
  if (unbound.annotations !== undefined) diagram.annotations = unbound.annotations;
  diagram.shareRecordsWith(ast);
  return ast;
}

/** The finished page: `checkFinalError`, the projection, the closing sweep, the stereotype-label filter. */
export function finishPage(state: ParseState): ClassDiagramAST {
  const diagram = state.diagram;
  diagram.checkFinalError();
  const ast = classAstFromDiagram(diagram, state.ast);
  // The `scale` command wrote the AST's; the export reads the diagram's (`AbstractDiagram.java:195-197`).
  diagram.scale = ast.scale;
  copyFinalErrorToRecords(diagram);
  sweepPhantomGroups(diagram);
  return ast;
}
