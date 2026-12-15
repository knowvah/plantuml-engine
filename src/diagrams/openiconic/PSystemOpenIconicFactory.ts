/**
 * `PSystemOpenIconicFactory` — the single-line factory for `openiconic <name>`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/openiconic/PSystemOpenIconicFactory.java
 */
import type { UmlSource } from '../../core/block-extractor.js';
import { singleLinePlugin } from '../../core/command/PSystemSingleLineFactory.js';
import type { RenderContext } from '../../core/command/PSystemSingleLineFactory.js';
import type { CompleteSvg } from '../../core/dispatcher.js';
import type { PreprocessingArtifact } from '../../core/tim/PreprocessingArtifact.js';
import { getKeywordArgument } from '../../core/string-utils-trim.js';
import { PSystemOpenIconic, retrieve } from './PSystemOpenIconic.js';

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/openiconic/PSystemOpenIconicFactory.java:50 */
const OPENICONIC = 'openiconic';

/** `new PSystemOpenIconic(source, ..., 1.0, preprocessing)`.
 *  @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/openiconic/PSystemOpenIconicFactory.java:52 */
const OPENICONIC_FACTOR = 1.0;

/**
 * `executeLine`: everything after the keyword, blanks removed, names the icon
 * in lower case. `null` (a "Syntax Error?") when there is no argument or no
 * such icon.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/openiconic/PSystemOpenIconicFactory.java:47-64
 */
export function executeLineOpenIconic(
  source: UmlSource,
  line: string,
  preprocessing: PreprocessingArtifact,
): PSystemOpenIconic | undefined {
  const argument = getKeywordArgument(line, OPENICONIC);
  if (argument === undefined) return undefined;
  const icon = retrieve(argument.toLowerCase());
  if (icon === undefined) return undefined;
  return new PSystemOpenIconic(source, icon, OPENICONIC_FACTOR, preprocessing);
}

/** `UgDiagram#exportDiagram`'s SVG document, for the single-line helper. */
function render(diagram: PSystemOpenIconic, ctx: RenderContext): CompleteSvg {
  return { completeSvg: diagram.exportDiagram(0, ctx.measurer) };
}

/** `PSystemOpenIconicFactory` as a plugin (decisions.md D2; registered by T2a).
 *  @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/openiconic/PSystemOpenIconicFactory.java:44 */
export const openIconicPlugin = singleLinePlugin<PSystemOpenIconic>({
  type: 'sequence',
  executeLine: executeLineOpenIconic,
  render,
});
