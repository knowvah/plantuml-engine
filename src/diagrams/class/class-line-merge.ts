/**
 * Standalone-`{` line merging for the class parser's pre-dispatch pass.
 *
 * Split out of `parser.ts` to keep that file within the module line budget
 * when A2s F-A /
 * A3 grew `mergeStandaloneBraces` — no behavior lives here that `parser.ts`
 * did not previously own.
 *
 * Merge a standalone `{` line into the immediately preceding non-blank line.
 *
 * Upstream's `class`/`package`/`namespace`/`interface`/… body-openers
 * (`CommandCreateClassMultilines`, `CommandPackage`, …) all declare
 * `syntaxWithFinalBracket() == true` (SingleLineCommand2.java:65-67):
 * when such a command's own line doesn't end in `{`, the framework peeks at
 * the NEXT line, and if it is EXACTLY `{`, merges the two into one logical
 * line before regex matching (`SingleLineCommand2.java:83-100`). So
 * `package foo <<Node>>` / `{` on its own next line is equivalent to
 * `package foo <<Node>> {` on one line — not a variant syntax our regexes
 * need to special-case individually, but a line-merge that applies before
 * ANY command dispatch (verified against dativu-93-pona469: without the
 * merge, `package foo <<Node>>` fails every command pattern and is
 * silently dropped, so `class A`/`class B` parse with no active namespace
 * and land outside any cluster).
 */
import { EmbeddedDiagram, getEmbeddedType } from '../../core/EmbeddedDiagram.js';
import type { ParseState } from './class-parse-state.js';

/** Where a merged line stands in the block's source (`UmlSource.traceIndexes`). */
export interface LineTrace {
  /** Its own line: where the trace ends when no command takes it. */
  readonly first: number | undefined;
  /** The standalone `{` merged into it, else the line itself: where the trace ends when its command fails, which read
   *  both (`SingleLineCommand2.java:83-100`, `PSystemCommandFactory.java:360-367`). */
  readonly last: number | undefined;
}

export interface MergedLines {
  readonly lines: string[];
  /** G2 N9: parallel to `lines` -- the ORIGINAL (pre-merge) position of
   *  each surviving entry, so `state.currentLine` stays accurate after
   *  brace-merging shrinks the array. A merged `{` line keeps the position
   *  of the line it merged INTO (the opener), matching upstream's own
   *  "peek at the next line" merge (the logical line's source position is
   *  the opener's, per `SingleLineCommand2.java:83-100`). */
  readonly positions: (number | undefined)[];
  /** Parallel to `lines`. */
  readonly traces: LineTrace[];
  /** G2 N42: parallel to `lines` -- the SAME line UNTRIMMED (isw-T2-cls F3:
   *  it used to be `trimEnd`ed, which dropped the trailing space of a note or
   *  legend body line that upstream keeps) -- `lines` itself is
   *  FULLY trimmed (`raw.trim()` below), which destroys the leading
   *  indentation `class-body-enhanced.ts`'s `|_` tree-list level
   *  computation needs (`Classifier.rawBodyLines`'s own doc comment).
   *  Every OTHER consumer of `lines` keeps using the fully-trimmed value
   *  unchanged -- this is an ADDITIVE side channel, read only by
   *  `handlePendingBodyLine`'s `rawBodyLines` capture in `parser.ts`. */
  readonly rawLines: string[];
}

/**
 * Nesting depth for a `{{ ... }}` embedded-diagram region, mirroring
 * `EmbeddedDiagram#createAndSkip`'s own counter (java:97-115): a line that
 * itself opens ANOTHER embed increments it, a bare `}}` line decrements it.
 * Content inside an open embed -- JSON/YAML/sprite markup, including its
 * own literal `{`/`}` lines -- is never a candidate for this file's
 * standalone-bracket merge: upstream's `createAndSkip` consumes every such
 * line into the embed's own block, untouched by `BlocLines
 * #eventuallyMoveBracket` or any other line transform, until the OUTER
 * `}}` closes (jixibu-01-xave465: `{{json` followed by a literal `{` is
 * JSON syntax, not a class-body opener -- `mergeStandaloneBraces` used to
 * merge it into `{{json {}}`, not an embed type upstream recognizes).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/EmbeddedDiagram.java:97-115
 */
function nextEmbedDepth(trimmed: string, depth: number): number {
  if (depth > 0) {
    if (getEmbeddedType(trimmed) !== null) return depth + 1;
    return trimmed === EmbeddedDiagram.EMBEDDED_END ? depth - 1 : depth;
  }
  return getEmbeddedType(trimmed) !== null ? 1 : 0;
}

export function mergeStandaloneBraces(
  lines: readonly string[],
  positions: readonly (number | undefined)[] = [],
  traceIndexes: readonly number[] = [],
): MergedLines {
  const merged: string[] = [];
  const mergedPositions: (number | undefined)[] = [];
  const mergedRaw: string[] = [];
  const traces: LineTrace[] = [];
  let embedDepth = 0;
  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx]!;
    const trimmed = raw.trim();
    const wasInEmbed = embedDepth > 0;
    embedDepth = nextEmbedDepth(trimmed, embedDepth);
    // A2s F-A / A3: blank lines are KEPT (they used to be dropped here) --
    // upstream keeps interior empty lines: a note's `subExtract(1, 1)` cuts
    // only opener/closer (CommandFactoryNoteOnEntity.java:236-238); a brace
    // body feeds EVERY interior line, empty included, to `addFieldOrMethod`
    // (CommandCreateClassMultilines.java:291,303-307). Jar-verified
    // `vivifa-42-mire839` / `pejone-71-tige404`. The main parse loop skips
    // blanks no open note/body claims, so command dispatch never sees one.
    if (!wasInEmbed && trimmed === '{') {
      // Blanks between an opener and its standalone `{` were dropped
      // wholesale pre-A3 -- pop them so the merge still lands on the opener.
      while (merged.length > 0 && merged[merged.length - 1] === '') {
        merged.pop();
        mergedPositions.pop();
        mergedRaw.pop();
        traces.pop();
      }
      if (merged.length > 0 && !merged[merged.length - 1]!.endsWith('{')) {
        merged[merged.length - 1] += ' {';
        mergedRaw[mergedRaw.length - 1] += ' {';
        traces[traces.length - 1] = { first: traces[traces.length - 1]!.first, last: traceIndexes[idx] };
        continue;
      }
    }
    merged.push(trimmed);
    mergedPositions.push(positions[idx]);
    mergedRaw.push(raw);
    traces.push({ first: traceIndexes[idx], last: traceIndexes[idx] });
  }
  return { lines: merged, positions: mergedPositions, traces, rawLines: mergedRaw };
}

/**
 * Whether `line` of an open class brace body sits inside an embedded `{{ ... }}` region, and advances the body's
 * depth past it (dss T3b). `PSystemCommandFactory.addOneSingleLineManageEmbedded2` (`:288-307`) swallows the whole
 * region, opener to matching `}}`, before `CommandCreateClassMultilines` tests the `}` end, so a `}` in it (a
 * `<style> note { ... }` for one) is body text and never the closer. The opener line itself is inside.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/PSystemCommandFactory.java:288-307
 */
export function advanceBodyEmbed(state: ParseState, line: string): boolean {
  const depth = state.pendingBodyEmbedDepth ?? 0;
  state.pendingBodyEmbedDepth = nextEmbedDepth(line, depth);
  return depth > 0;
}
