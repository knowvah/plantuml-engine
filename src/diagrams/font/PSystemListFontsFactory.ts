/**
 * `PSystemListFontsFactory` — `listfont`/`listfonts`, optionally followed by a
 * space and the sample text: the `@startuml` single-line factory for
 * {@link PSystemListFonts}, registered at `PSystemBuilder.java:148`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/font/PSystemListFontsFactory.java
 */
import type { UmlSource } from '../../core/block-extractor.js';
import { singleLinePlugin } from '../../core/command/PSystemSingleLineFactory.js';
import type { SingleLineGeometry } from '../../core/command/PSystemSingleLineFactory.js';
import type { SyncPlugin } from '../../core/dispatcher.js';
import { getKeywordArgument } from '../../core/string-utils-trim.js';
import type { PreprocessingArtifact } from '../../core/tim/PreprocessingArtifact.js';
import { PSystemListFonts } from './PSystemListFonts.js';

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/font/PSystemListFontsFactory.java:49 */
const LISTFONT = 'listfont';

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/font/PSystemListFontsFactory.java:49 */
const LISTFONTS = 'listfonts';

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/font/PSystemListFontsFactory.java:53 */
const DEFAULT_TEXT = 'This is a test';

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/font/PSystemListFontsFactory.java:44 */
export class PSystemListFontsFactory {
  /** `undefined` is upstream's `null`.
   *  @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/font/PSystemListFontsFactory.java:46-56 */
  executeLine(source: UmlSource, line: string, preprocessing: PreprocessingArtifact): PSystemListFonts | undefined {
    // The line comes trimmed from PSystemSingleLineFactory.
    const lineLower = line.toLowerCase();
    if (lineLower === LISTFONT || lineLower === LISTFONTS)
      return new PSystemListFonts(source, DEFAULT_TEXT, preprocessing);
    const text = getKeywordArgument(line, LISTFONT) ?? getKeywordArgument(line, LISTFONTS);
    return text === undefined ? undefined : new PSystemListFonts(source, text, preprocessing);
  }
}

/** The factory at `PSystemBuilder.java:148`. */
export const listFontsPlugin: SyncPlugin<
  PSystemListFonts,
  SingleLineGeometry<PSystemListFonts>
> = singleLinePlugin<PSystemListFonts>({
  type: 'sequence',
  executeLine: (source, line, preprocessing) => new PSystemListFontsFactory().executeLine(source, line, preprocessing),
  render: (diagram, ctx) => ({ completeSvg: diagram.exportDiagram(0, ctx.measurer) }),
});
