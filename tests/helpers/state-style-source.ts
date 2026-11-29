/**
 * ssq: a state source parsed as `index.ts#umlSourceOfBlock` hands it to the engine, so its `skinparam`/`<style>`
 * declarations reach the parse-time builder (`src/core/style/style-dispatch.ts`).
 */
import { buildBlockUmls } from '../../src/core/BlockUmlBuilder.js';
import type { UmlSource } from '../../src/core/block-extractor.js';
import type { PreprocessorResult } from '../../src/core/preprocessor.js';
import type { StyleBuilder } from '../../src/core/style/StyleBuilder.js';
import type { State, StateDiagramAST } from '../../src/diagrams/state/ast.js';
import { parseState } from '../../src/diagrams/state/parser.js';

/** The first block as an engine receives it, with its preprocessor result. */
export function stateBlockOf(text: string): { source: UmlSource; pre: PreprocessorResult } {
  const [first] = buildBlockUmls(text);
  if (first === undefined || !first.ok) throw new Error('no block');
  return {
    source: {
      ...first.source,
      stylePositions: first.preprocessed.stylePositions,
      skinparamAssignments: first.preprocessed.skinparamAssignments,
      styleSource: first.preprocessed,
    },
    pre: first.preprocessed,
  };
}

/** `parseState` over {@link stateBlockOf}; throws on a refusal. */
export function parseStyledState(text: string): StateDiagramAST {
  const result = parseState(stateBlockOf(text).source);
  if (!('states' in result)) throw new Error(`refused: ${JSON.stringify(result)}`);
  return result;
}

/** The projected state `id`, searched depth-first through composites. */
export function stateById(states: readonly State[], id: string): State | undefined {
  for (const s of states) {
    if (s.id === id) return s;
    const inner = stateById(s.children, id);
    if (inner !== undefined) return inner;
  }
  return undefined;
}

/** The document builder through a projected state's entity (`entity.getSkinParam().getCurrentStyleBuilder()`). */
export function builderOfState(state: State): StyleBuilder {
  return state.entity!.getSkinParam().getCurrentStyleBuilder() as StyleBuilder;
}
