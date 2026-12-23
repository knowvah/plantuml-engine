/**
 * A finished class page (cmc T4, D4/D7): `ClassDiagram#checkFinalError` on the model (T7, D9), the model projected to
 * the `ClassDiagramAST` layout reads with what `checkFinalError` changed, then `getTextBlock`'s closing phantom sweep,
 * then the stereotype-label filter (hide, show, remove and portions are core answers layout reads, cmc T8).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/ClassDiagram.java:73-89
 * Upstream (core, reached through `ClassDiagram`): ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:464
 */
import type { UmlSource } from '../../core/block-extractor.js';
import { PreprocessingArtifact } from '../../core/tim/PreprocessingArtifact.js';
import { DOCUMENT_START } from '../../core/preprocessor-first-page.js';
import { pageStyleDispatch } from '../../core/style/parse-style.js';
import type { StyleDispatch } from '../../core/style/style-dispatch.js';
import { createSpriteRegistry, type SpriteRegistry } from '../../core/sprite-registry.js';
import type { ClassDiagramAST } from './ast.js';
import { classAstFromDiagram, sweepPhantomGroups } from './class-ast-from-diagram.js';
import { applyStereotypeHideShow } from './class-stereotype.js';
import { copyFinalErrorToRecords } from './class-final-error.js';
import type { ParseState } from './class-parse-state.js';
import { createClassDiagram, type ClassDiagram } from './ClassDiagram.js';

/** One page: its diagram, and the `skinparam`/`<style>` declarations its parse executes on that diagram (csq T2). */
export interface ClassPage {
  readonly diagram: ClassDiagram;
  readonly styleDispatch: StyleDispatch;
}

/** Opens the page that starts at `start`, whose skin param reads `sprites`: the registry its `sprite` lines fill. */
export type ClassPageFactory = (start?: number, sprites?: SpriteRegistry) => ClassPage;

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
  return (start = DOCUMENT_START, sprites = createSpriteRegistry()) => {
    const styleDispatch = pageStyleDispatch(block, start);
    const diagram = createClassDiagram(block, new PreprocessingArtifact(), undefined, styleDispatch, sprites);
    return { diagram, styleDispatch };
  };
}

/** A page's empty AST before its diagram exists: the diagram is built over the AST's sprites. */
export type UnboundAST = Omit<ClassDiagramAST, 'diagram'>;

/** Binds `unbound` to `diagram` as the page's parse-time AST over `diagram`'s record lists (`ClassDiagram#shareRecordsWith`). */
export function beginPage(diagram: ClassDiagram, unbound: UnboundAST): ClassDiagramAST {
  const ast = { ...unbound, diagram };
  diagram.shareRecordsWith(ast);
  return ast;
}

/** The finished page: `checkFinalError`, the projection, the closing sweep, the stereotype-label filter. */
export function finishPage(state: ParseState): ClassDiagramAST {
  const diagram = state.diagram;
  diagram.checkFinalError();
  const ast = classAstFromDiagram(diagram, state.ast);
  copyFinalErrorToRecords(diagram);
  sweepPhantomGroups(diagram);
  applyStereotypeHideShow(ast);
  return ast;
}
