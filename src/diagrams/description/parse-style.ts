/**
 * dsq T1: upstream's `skinparam`/`<style>` commands mute the diagram's builder where they stand
 * (`CommonCommands.java:64-66,89-91`), so an entity captures the builder current at its creation (`Entity.java:167`) and a
 * link the one current at its command (`CommandLinkElement.java:351`), as state's parse does (ssq D2).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandSkinParam.java:110
 */
import type { UmlSource } from '../../core/block-extractor.js';
import type { ParseRefusal } from '../../core/parse-refusal.js';
import { firstPageOf } from '../../core/preprocessor-first-page.js';
import { styleBlockCounter } from '../../core/style-generation.js';
import {
  createStyleDispatch,
  executeDeclarationsBefore,
  markDarkScheme,
  type StyleDispatch,
} from '../../core/style/style-dispatch.js';
import type { DescriptionDiagram } from './DescriptionDiagram.js';

/**
 * Executes the declarations placed before `position` on the page's diagram. A `skinparam` sets
 * `TitledDiagram#setSkinParamUsed(true)` as it executes (`CommandSkinParam.java:110`,
 * `CommandSkinParamMultilines.java:106`), the flag `Entity#getCurrentStyleBuilder` reads (`Entity.java:766`).
 */
export function executeStyleBefore(
  diagram: DescriptionDiagram,
  dispatch: StyleDispatch,
  position: number,
): ParseRefusal | null {
  for (const declaration of dispatch.pending) {
    if (declaration.position >= position) break;
    if ('key' in declaration) diagram.setSkinParamUsed(true);
  }
  return executeDeclarationsBefore(dispatch, position);
}

/**
 * The reader the parse calls before it runs line `i`: the `<style>` count before it (the entity-less fallback's
 * generation), then the declarations before it, in source order. Answers the line's source position, or the refusal
 * that aborts the parse. The block's `<style>` positions are sorted once here, not rescanned per line.
 */
export function styleLineReader(
  block: UmlSource,
  dispatch: StyleDispatch,
): (state: { styleGeneration: number; readonly diagram: DescriptionDiagram }, i: number) => number | ParseRefusal {
  const styleBlocksBefore = styleBlockCounter(block.stylePositions ?? []);
  return (state, i) => {
    const rawLine = block.linePositions?.[i] ?? i;
    state.styleGeneration = styleBlocksBefore(rawLine);
    return executeStyleBefore(state.diagram, dispatch, rawLine) ?? rawLine;
  };
}

/**
 * The parse's dispatch over the first page's declarations. `CommandNewpage` starts a fresh, empty diagram
 * (`CommandNewpage.java:68-73`, `NewpagedDiagram.java:60-73`), so a `skinparam` or `<style>` after it never reaches the
 * first page's `SkinParam`; the port draws only the first page and scopes its theme the same way
 * (`index.ts`, ddd-T5a, `preprocessor-first-page.ts`).
 */
export function firstPageStyleDispatch(block: UmlSource): StyleDispatch {
  const styleSource = block.styleSource;
  if (styleSource === undefined) return markDarkScheme(createStyleDispatch(block));
  const page = firstPageOf({
    ...styleSource,
    lines: block.lines,
    linePositions: block.linePositions ?? [],
    stylePositions: block.stylePositions ?? [],
  });
  return markDarkScheme(createStyleDispatch({ styleSource: page, stylePositions: page.stylePositions }));
}
