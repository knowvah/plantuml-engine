/**
 * `parseState`: a state source through `StateDiagramFactory`, then projected onto the AST layout reads.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/StateDiagramFactory.java:71-81
 */
import type { UmlSource } from '../../core/block-extractor.js';
import { preprocessingArtifactOf } from '../../core/command/PSystemBasicFactory.js';
import type { ParseOptions } from '../../core/dispatcher.js';
import { internalEmojiStoreFrom } from '../../core/internal-emoji-store.js';
import { internalSpriteStoreFrom } from '../../core/internal-sprite-store.js';
import { Rankdir } from '../../core/klimt/geom/Rankdir.js';
import type { ParseRefusal } from '../../core/parse-refusal.js';
import { skinParamWarning } from '../../core/skinparam-warnings.js';
import { createSpriteRegistry } from '../../core/sprite-commands.js';
import { createStyleDispatch, markDarkScheme } from '../../core/style/style-dispatch.js';
import type { StateDiagramAST } from './ast.js';
import { stateAstFromDiagram } from './state-ast-from-diagram.js';
import { createStateDiagram, type StateDiagram } from './StateDiagram.js';
import { StateDiagramFactory } from './StateDiagramFactory.js';

/** `createEmptyDiagram` over the block's styles, skinparams and the caller's asset store. @see StateDiagramFactory.java:77-81 */
function createEmptyDiagram(
  block: UmlSource,
  dispatch: ReturnType<typeof createStyleDispatch>,
  options: ParseOptions | undefined,
): StateDiagram {
  const store = options?.assetStore;
  const sprites =
    store === undefined
      ? createSpriteRegistry()
      : createSpriteRegistry(internalSpriteStoreFrom(store), internalEmojiStoreFrom(store));
  // The artifact carries the `!option` directives and the preprocessor's warnings (EaterOption.java:61-70).
  const diagram = createStateDiagram(block, preprocessingArtifactOf(block), undefined, dispatch, sprites);
  if (options?.clock !== undefined) diagram.records.clock = options.clock;
  // `CommandSkinParam#executeArg`'s deprecation warnings (CommandSkinParam.java:94-103).
  for (const [name, value] of dispatch.skinparam) {
    const warning = skinParamWarning(name, value);
    if (warning !== undefined) diagram.addWarning(warning);
  }
  return diagram;
}

/** The directives the diagram holds and the AST repeats. */
function baseAstOf(diagram: StateDiagram): StateDiagramAST {
  return {
    states: [],
    transitions: [],
    notes: [],
    annotations: diagram.annotations,
    sprites: diagram.sprites,
    ...(diagram.scale === undefined ? {} : { scale: diagram.scale }),
    ...(diagram.getSkinParam().getRankdir() === Rankdir.LEFT_TO_RIGHT ? { rankdir: 'left-to-right' as const } : {}),
  };
}

/** One factory for every parse, as `PSystemBuilder` keeps one of each: the commands hold no diagram (`PSystemBuilder.java:122-133`). */
const FACTORY = new StateDiagramFactory();

/** The AST layout reads, or the refusal: `createEmptyDiagram`, `createSystem`, then the projection (cms D3). */
export function parseState(block: UmlSource, options?: ParseOptions): StateDiagramAST | ParseRefusal {
  // ssq D2: the factory mutes the builder on pass ONE, where each `skinparam` or `<style>` stood.
  const dispatch = markDarkScheme(createStyleDispatch(block));
  const system = FACTORY.createSystem(block, createEmptyDiagram(block, dispatch, options), dispatch);
  if ('refused' in system) return system;
  const ast = stateAstFromDiagram(system, baseAstOf(system), system.records);
  ast.diagram = system;
  return ast;
}
