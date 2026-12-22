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
import type { ClassDiagramAST } from './ast.js';
import { classAstFromDiagram, stampPhantomGroups } from './class-ast-from-diagram.js';
import { applyStereotypeHideShow } from './class-stereotype.js';
import { copyFinalErrorToRecords } from './class-final-error.js';
import type { ParseState } from './class-parse-state.js';
import { createClassDiagram, type ClassDiagram } from './ClassDiagram.js';

/** One page: its diagram, and the `skinparam`/`<style>` declarations its parse executes on that diagram (csq T2). */
export interface ClassPage {
  readonly diagram: ClassDiagram;
  readonly styleDispatch: StyleDispatch;
}

/**
 * The page factory for one block. Each page's `ClassSkinParam` reads its own page's style dispatch, so
 * `classAttributeIconSize` and `style strictuml` reach the core readers (`class-link-entities.ts`'s `LinkArg.build`,
 * `class-lollipop.ts`) as `SkinParam` answers them upstream, and `getCurrentStyleBuilder()` answers the builder the
 * parse has muted so far. `start` is where the page opens: the document's start, or its `newpage` line
 * (`CommandNewpage.java:80-88`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:583-585,1007-1009
 */
export function pageDiagramFactory(block: UmlSource): (start?: number) => ClassPage {
  return (start = DOCUMENT_START) => {
    const styleDispatch = pageStyleDispatch(block, start);
    return { diagram: createClassDiagram(block, new PreprocessingArtifact(), undefined, styleDispatch), styleDispatch };
  };
}

/** Starts `ast` as the page's parse-time AST over `diagram`'s record lists (`ClassDiagram#shareRecordsWith`). */
export function beginPage(diagram: ClassDiagram, ast: ClassDiagramAST): ClassDiagramAST {
  diagram.shareRecordsWith(ast);
  return ast;
}

/** The finished page: `checkFinalError`, the projection, the closing sweep, the stereotype-label filter. */
export function finishPage(state: ParseState): ClassDiagramAST {
  const diagram = state.diagram;
  diagram.checkFinalError();
  const ast = classAstFromDiagram(diagram, state.ast);
  copyFinalErrorToRecords(diagram);
  stampPhantomGroups(diagram, ast);
  applyStereotypeHideShow(ast);
  return ast;
}
