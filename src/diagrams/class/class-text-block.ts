/**
 * A class document as upstream draws it: each page is a diagram of its own (`NewpagedDiagram.java:87-162`), laid out
 * by the maker `CucaDiagram#getTextBlock` picks (`net/atmp/CucaDiagram.java:461-481`) into one text block, which core's
 * export draws (`core/titled-text-block-export.ts`).
 */
import type { LayoutServices } from '../../core/elk/elk-backend.js';
import { ELK_RENDER_SYNC_UNSUPPORTED } from '../../core/elk/layout-services.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { RefusedLine } from '../../core/parse-refusal.js';
import { CucaDiagramFileMakerSvek } from '../../core/svek/CucaDiagramFileMakerSvek.js';
import { svekDriverSeamsOf } from '../../core/svek/svek-driver-seams.js';
import type { Theme } from '../../core/theme.js';
import type { TitledExportInput, TitledExportRoute } from '../../core/titled-text-block-export.js';
import type { ClassDiagramAST } from './ast.js';
import { elkTextBlock, type ClassElkServices } from './class-elk-layout.js';
import type { ClassDiagram } from './ClassDiagram.js';

/** One page: the maker's text block, the diagram it was laid out from and the measurer. */
export type ClassPageLayout = TitledExportInput<ClassDiagram>;

/** What `layoutSync` hands `render`: the pages of the document, and the refusal of a command that drew nothing. */
export interface ClassLayout {
  readonly pages: readonly ClassPageLayout[];
  readonly errors?: readonly string[];
  readonly errorAt?: RefusedLine | undefined;
}

/** `DiagramType.CLASS.name()`: the printed `data-diagram-type` and the routing key. @see TextBlockExporter.java:404-406 */
export const CLASS_ROUTE: TitledExportRoute = { route: 'CLASS', printed: 'CLASS' };

/** The diagram a page was parsed into. */
function diagramOf(page: ClassDiagramAST): ClassDiagram {
  if (page.diagram === undefined) throw new Error('a class layout without its parsed ClassDiagram');
  return page.diagram;
}

/** The page's text block through the svek maker. The driver consumes the diagram, so a parsed page is laid out once. */
function svekPage(page: ClassDiagramAST, measurer: StringMeasurer): ClassPageLayout {
  const diagram = diagramOf(page);
  // `CucaDiagram#getTextBlock` builds the phantom groups before it picks a maker (`CucaDiagram.java:463`).
  diagram.eventuallyBuildPhantomGroups(undefined);
  const textBlock: TextBlock = new CucaDiagramFileMakerSvek(diagram).getTextBlock(svekDriverSeamsOf(measurer));
  return { textBlock, diagram, measurer };
}

/** The document under `!pragma layout elk`: the ELK maker's drawing of its first page (`CucaDiagram.java:476-477`). */
function elkDocument(ast: ClassDiagramAST, measurer: StringMeasurer, services: ClassElkServices): ClassPageLayout[] {
  return [{ textBlock: elkTextBlock(ast, measurer, services), diagram: diagramOf(ast), measurer }];
}

/**
 * Lays the document out, a page at a time. Without a backend an ELK document is refused: it must not fall back to
 * dot.
 */
export function layoutClassDocument(
  ast: ClassDiagramAST,
  theme: Theme,
  measurer: StringMeasurer,
  services: LayoutServices | undefined,
): ClassLayout {
  const backend = services?.elk;
  if (ast.layoutEngine === 'elk' && backend === undefined) throw new Error(ELK_RENDER_SYNC_UNSUPPORTED);
  const pages =
    ast.layoutEngine === 'elk' && backend !== undefined
      ? elkDocument(ast, measurer, { theme, backend })
      : (ast.pages ?? [ast]).map((page) => svekPage(page, measurer));
  const errors = ast.errors ?? [];
  return errors.length > 0 ? { pages, errors, errorAt: ast.errorAt } : { pages };
}

/**
 * The AST of page `pageIndex`, whose chrome is its own: each page is a whole diagram
 * (`NewpagedDiagram.java:87-162`), and `pages[0]` is the document's AST itself.
 */
export function classPageAst(ast: ClassDiagramAST, pageIndex: number): ClassDiagramAST {
  return ast.pages?.[pageIndex] ?? ast;
}
