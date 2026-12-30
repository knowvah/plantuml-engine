/**
 * Class diagram skinparam warnings: `CommandSkinParam#executeArg` adds a `Warning` for some line-form
 * assignments (`ParticipantPadding`, `handwritten`, `padding`), `TitledDiagram#getWarnings` collects them and
 * `DiagramChromeFactory#addWarnings` draws them as a banner above the body, before any title/legend chrome.
 * The warning table and the banner are the shared `core/skinparam-warnings.ts` (description and ten other
 * engines use it); this module only threads them through the class plugin.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandSkinParam.java:88-99
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/TitledDiagram.java:326-334
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/DiagramChromeFactory.java:128
 */
import { firstPageAssignments } from '../../core/preprocessor-first-page.js';
import { skinParamWarnings } from '../../core/skinparam-warnings.js';
import type { UmlSource } from '../../core/block-extractor.js';
import type { ClassDiagramAST } from './ast.js';

/**
 * Adds `CommandSkinParam#executeArg`'s warnings for the first page's line-form `skinparam` assignments (the same page
 * filter description applies, `description/index.ts#parse`) to the diagram of every page: the export draws them above
 * each (`DiagramChromeFactory.java:126`). Upstream adds a warning to the diagram of the page its line stands on; the
 * port has drawn the first page's on every page since `newpage` was built.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandSkinParam.java:92-104
 */
export function addSkinParamWarnings(ast: ClassDiagramAST, block: UmlSource): void {
  const source = block.styleSource;
  const warnings = skinParamWarnings(
    source?.skinparamAssignments === undefined
      ? source
      : {
          ...source,
          skinparamAssignments: firstPageAssignments(source.skinparamAssignments, block.lines, block.linePositions),
        },
  );
  for (const page of ast.pages ?? [ast]) for (const warning of warnings) page.diagram?.addWarning(warning);
}
