/**
 * The `UmlSource` a diagram engine parses for one block: its preprocessed interior plus the style sources the
 * interpreter pulled out of THAT block. Its own module so the render entry (`index.ts`) and the tests that parse a
 * block the same way share one builder.
 */
import type { BlockUmlOk } from './BlockUmlBuilder.js';
import type { UmlSource } from './block-extractor.js';

export function umlSourceOfBlock(block: BlockUmlOk): UmlSource {
  return {
    ...block.source,
    rawStyles: block.preprocessed.styles,
    stylePositions: block.preprocessed.stylePositions,
    skinparamAssignments: block.preprocessed.skinparamAssignments,
    styleSource: block.preprocessed,
    // The seed inputs -- see `UmlSource.seedSourceLines`/`rawSourceLines`.
    rawSourceLines: block.rawSource.map((s) => s.getString()),
    seedSourceLines: block.seedSource,
  };
}
