/**
 * `PSystemListOpenIconicFactory` — the single-line factory for `listopeniconic`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/openiconic/PSystemListOpenIconicFactory.java
 */
import type { UmlSource } from '../../core/block-extractor.js';
import { singleLinePlugin } from '../../core/command/PSystemSingleLineFactory.js';
import type { RenderContext } from '../../core/command/PSystemSingleLineFactory.js';
import type { CompleteSvg } from '../../core/dispatcher.js';
import type { PreprocessingArtifact } from '../../core/tim/PreprocessingArtifact.js';
import { PSystemListOpenIconic } from './PSystemListOpenIconic.js';

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/openiconic/PSystemListOpenIconicFactory.java:50 */
const LISTOPENICONIC = 'listopeniconic';

/**
 * `executeLine`: the trimmed line must be `listopeniconic` alone, in any case. `null`
 * (a "Syntax Error?") otherwise.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/openiconic/PSystemListOpenIconicFactory.java:47-54
 */
export function executeLineListOpenIconic(
  source: UmlSource,
  line: string,
  preprocessing: PreprocessingArtifact,
): PSystemListOpenIconic | undefined {
  if (line.toLowerCase() === LISTOPENICONIC) return new PSystemListOpenIconic(source, preprocessing);

  return undefined;
}

/** `UgDiagram#exportDiagram`'s SVG document, for the single-line helper. */
function render(diagram: PSystemListOpenIconic, ctx: RenderContext): CompleteSvg {
  return { completeSvg: diagram.exportDiagram(0, ctx.measurer) };
}

/** `PSystemListOpenIconicFactory` as a plugin (decisions.md D2; registered by T2a).
 *  @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/openiconic/PSystemListOpenIconicFactory.java:44 */
export const listOpenIconicPlugin = singleLinePlugin<PSystemListOpenIconic>({
  type: 'sequence',
  executeLine: executeLineListOpenIconic,
  render,
});
