/**
 * The merged styles stored on a class AST before it is laid out, so the sizer and the renderer read one answer (csq D3).
 * Each `newpage` page is annotated from its own diagram: upstream's later pages are fresh diagrams
 * (`CommandNewpage.java:80-88`). `skinparam mode dark` documents are annotated like any other: dark mode is only the
 * output `ColorMapper` (`TitledDiagram.java:292-294`), which the parse's builders carry (`markDarkScheme`).
 */
import { annotateClassImageStyles } from './class-image-style.js';
import type { LayoutServices } from '../../core/elk/elk-backend.js';
import type { Theme } from '../../core/theme.js';
import type { ClassDiagramAST } from './ast.js';
import { annotateDescriptionStyles } from './class-description-style.js';
import { annotatePortStyles } from './class-port-style.js';
import { annotateGroupStyles } from './class-group-style.js';
import { annotateArrowStrokes, annotateLinkStyles, annotateQualifierStyles } from './class-link-style.js';
import { annotateMemberIconStyles } from './class-member-icon-style.js';
import { annotateObjectStyles } from './class-object-style.js';
import { annotateShapeLeafStyles } from './class-shape-leaf.js';
import { annotateStateLeafStyles } from './class-state-leaf.js';
import { annotateStereotypeFonts } from './class-stereotype-style.js';
import { linkBuilderOf, pageBuilderOf } from './class-style-builders.js';

type Services = Pick<LayoutServices, 'styleBuilder' | 'styleBuilderAt' | 'laterPageThemes'> | undefined;

function annotatePage(page: ClassDiagramAST, theme: Theme, services: Services): void {
  // A hand-built AST has no core object: its styles come from the document's last builder, as before csq.
  const builder = pageBuilderOf(page) ?? services?.styleBuilder?.();
  if (builder === undefined) return;
  annotateArrowStrokes(page, builder);
  annotateGroupStyles(page);
  annotateClassImageStyles(page.classifiers);
  annotateMemberIconStyles(page.classifiers);
  annotateLinkStyles(page, builder, (rel) => {
    const own = linkBuilderOf(rel);
    if (own !== undefined || rel.sourceLine === undefined) return own;
    return services?.styleBuilderAt?.(rel.sourceLine);
  });
  annotateQualifierStyles(page, builder);
  annotateObjectStyles(page.classifiers, builder);
  annotateStereotypeFonts(page.classifiers, builder);
  annotateStateLeafStyles(page.classifiers);
  annotateDescriptionStyles(page.classifiers, theme);
  annotatePortStyles(page.classifiers);
  annotateShapeLeafStyles(page.classifiers);
}

/** Annotates every page of `ast`, each with its own theme. */
export function annotateStyles(ast: ClassDiagramAST, theme: Theme, services: Services): void {
  (ast.pages ?? [ast]).forEach((page, i) => annotatePage(page, services?.laterPageThemes?.[i - 1] ?? theme, services));
}
