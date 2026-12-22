/**
 * The `skinparam`/`<style>` commands the preprocessor pulled out of the source, executed where they occur.
 * Upstream runs each as a command during the parse, muting the diagram's style builder
 * (`CommandSkinParam`, `CommandStyleMultilinesCSS`; `SkinParam.java:164-167`). The core dispatch: list-sprite and
 * state import it (ssq D2). The engine copies (`regex`, `ebnf`, `wire`, `timing`, `cheneer`, `activity-legacy`, and the
 * inline ones in `board`, `mindmap`, `wbs`, …) predate it; `.agent-notes/ssq-T1.md` lists them for a cleanup issue.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommonCommands.java:78-81
 */
import type { UmlSource } from '../block-extractor.js';
import { refuse, type ParseRefusal } from '../parse-refusal.js';
import {
  createMindmapSkinParam,
  executeDeclaration,
  locatedDeclarationsOf,
  positionedDeclarationsOf,
  type PositionedDeclaration,
  type SkinParam as StyleSkinParam,
} from './mindmap-style-builder.js';
import { StyleParsingException } from './parser/StyleParsingException.js';
import type { StyleBuilder } from './StyleBuilder.js';
import type { ISkinParamWithSimple } from '../abel/ISkinParam.js';
import { isDark } from '../document-back-color.js';
import { SkinParamDelegator } from '../skin/SkinParamDelegator.js';

/** A hand-built source's style sources: no skin, no skinparam, no style. */
const EMPTY_STYLE_SOURCE: NonNullable<UmlSource['styleSource']> = {
  skinparam: new Map<string, string>(),
  styles: [],
};

export interface StyleDispatch {
  readonly style: StyleSkinParam;
  readonly skinparam: ReadonlyMap<string, string>;
  /** Source order; the head is the next to execute. */
  readonly pending: PositionedDeclaration[];
}

/**
 * A hand-built source (no `styleSource`) reads as no skin, no skinparam, no style. A caller that hands over
 * `skinparamAssignments` gets each `skinparam` at its own line (csq T2: a link reads the builder current at its command,
 * `SvekEdge.java:1369-1371`), and so does one that passes a whole `UmlSource`, as state does; without them one sits where
 * the `<style>` before it does (`positionedDeclarationsOf`).
 */
export function createStyleDispatch(
  source: Pick<UmlSource, 'styleSource' | 'stylePositions' | 'skinparamAssignments'>,
): StyleDispatch {
  const styleSource = source.styleSource ?? EMPTY_STYLE_SOURCE;
  return {
    style: createMindmapSkinParam(styleSource),
    skinparam: styleSource.skinparam,
    pending:
      source.styleSource === undefined || source.skinparamAssignments === undefined
        ? positionedDeclarationsOf(styleSource, source.stylePositions ?? [])
        : locatedDeclarationsOf(styleSource, source.stylePositions ?? [], source.skinparamAssignments),
  };
}

/**
 * Executes every pending declaration placed before document line `position`. A rejected `<style>` block is
 * `CommandStyleMultilinesCSS`'s command error (java:92-93), reported at line 0 (the preprocessor keeps no line).
 */
export function executeDeclarationsBefore(dispatch: StyleDispatch, position: number): ParseRefusal | null {
  while (dispatch.pending.length > 0 && dispatch.pending[0]!.position < position) {
    const declaration = dispatch.pending.shift()!;
    try {
      executeDeclaration(dispatch.style, declaration, dispatch.skinparam);
    } catch (e) {
      if (!(e instanceof StyleParsingException)) throw e;
      // Code review: no trace index, here or in the engines' copies of this loop. It never reaches a block's page, because
      // the dispatcher cuts the source at a failing sheet (`style-command.ts#styleCutOf`, `#withoutFailingSheets`).
      // Revisit if an engine can parse a block's sheets uncut.
      return refuse('execution', 0, 0, `Error in style definition: ${e.message}`);
    }
  }
  return null;
}

/** Line `i`'s document position; a hand-built source reads as every declaration before its first line. */
export function positionOf(source: UmlSource, i: number): number {
  if (source.linePositions === undefined) return Number.POSITIVE_INFINITY;
  return source.linePositions[i] ?? -1;
}

/**
 * `SkinParam#isDark` from the block's final skinparams (`SkinParam.java:114-116`): upstream paints through
 * `ColorMapper.DARK_MODE` at the drawing step (`TitledDiagram.java:292-294`), so every builder the dispatch's
 * `SkinParam` holds is tagged now and by every `muteStyle` after (the sequence precedent,
 * `sequence-skin-param.ts#createSequenceStyleDispatch`).
 */
export function markDarkScheme(dispatch: StyleDispatch): StyleDispatch {
  dispatch.style.setDarkScheme(isDark(dispatch));
  return dispatch;
}

/**
 * A diagram's `ISkinParam` whose `getCurrentStyleBuilder()` is the dispatch's builder as the declarations executed so
 * far left it. Port-only: upstream's one `SkinParam` holds the params and the builder together
 * (`SkinParam.java:125,156-167`); the port keeps the params in the wrapped skin param and the builder in the
 * dispatch's style `SkinParam`, so only this member is overridden (ssq D2).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:156-167
 */
export class DispatchSkinParam extends SkinParamDelegator {
  private readonly style: StyleSkinParam;

  constructor(skinParam: ISkinParamWithSimple, style: StyleSkinParam) {
    super(skinParam);
    this.style = style;
  }

  /** @see SkinParam.java:156-162 */
  override getCurrentStyleBuilder(): StyleBuilder {
    return this.style.getCurrentStyleBuilder();
  }
}
