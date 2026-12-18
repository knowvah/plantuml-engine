/**
 * Upstream's `UmlSource#source` -- `BlockUml#data` as
 * `PSystemBuilder#createPSystem` turns it into a `UmlSource`: the list every
 * factory iterates, `seed()` hashes and the error page prints.
 *
 * Upstream builds it in three steps, each ported below as its own method:
 *
 * 1. `BlockUml`'s constructor (`BlockUml.java:150-155`): the TIM result list,
 *    then `Jaws.mutateExpands1(tmp)` -- {@link mutateExpands1}
 *    (`PARSE_NEW_MULTILINE_TRIPLE_MARKS` is `false`, `JawsFlags.java:41`, so
 *    `mergeTripleMarkBlocks` never runs).
 * 2. `PSystemBuilder#createPSystem` (`PSystemBuilder.java:225-229`):
 *    `UmlSource.createWithRaw(source, types.contains(SEQUENCE), rawSource)`
 *    -- {@link loadInternal}.
 * 3. the same method's `umlSource.patchBase64()` (`UmlSource.java:309-319`)
 *    -- {@link patchBase64Line} over every line; `seed()`'s cache is
 *    invalidated there, so the seed sees the patched lines.
 *
 * This port parses from its own `PreprocessorResult.lines` (skinparam and
 * `<style>` hoisted out); this list keeps every line, each with its location,
 * and {@link TracedLines.indexes} says where each parsed line stands in it.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/UmlSource.java
 */

import { DiagramType, findStartTypes } from './diagram-type-set.js';
import { BLOCK_E1_BREAKLINE } from './tim/builtin/jaws-constants.js';
import { endsWithBackslash } from './tim/ReadFilterMergeLines.js';
import { foldStdlibSprites, type TracedLines } from './tim/stdlib-sprite-compile.js';
import { StringLocated } from './tim/StringLocated.js';
import { SignatureUtils } from './utils/SignatureUtils.js';

/** `AtomImg.DATA_IMAGE_PNG_BASE64` (`AtomImg.java:75`), as
 *  `UmlSource.BASE64_TAG_START` (`UmlSource.java:305`). */
const BASE64_TAG_START = 'data:image/png;base64,';
/** `UmlSource.BASE64_TAG_REPLACEMENT` (`UmlSource.java:306`). */
const BASE64_TAG_REPLACEMENT = 'data:image/png;md5,';
/** `UmlSource#isBase64Char` (`UmlSource.java:370-373`). */
const RE_BASE64_CHAR = /[A-Za-z0-9+/=]/;

/**
 * Split each line at every `BLOCK_E1_BREAKLINE` that is not inside a `{{...}}`
 * embedded block; the tail piece is always emitted, even when empty.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/jaws/Jaws.java:65-120
 */
export function mutateExpandsBreakline(lines: readonly string[]): string[] {
  const result: string[] = [];
  for (const s of lines) {
    if (!s.includes(BLOCK_E1_BREAKLINE)) result.push(s);
    // One push per piece: a macro can build a line of more pieces than a call takes arguments.
    else for (const piece of splitBreaklines(s)) result.push(piece);
  }
  return result;
}

/**
 * `BlockUml`'s constructor runs `Jaws.mutateExpands1(tmp)` on the TIM result
 * list (`BlockUml.java:153`) before any command sees it: every
 * `BLOCK_E1_BREAKLINE` (`%breakline()`, C4's `$bl()`) outside a `{{...}}`
 * embed splits the line, each piece keeping the line's location and
 * preprocessor error (`jaws/Jaws.java:65-120`). Collecting before this split
 * read C4's `$defineSkinparams` output -- several `skinparam X { }` blocks on
 * one line -- as ONE single-line skinparam whose value was the whole blob
 * (cdd6 verify.md, "C4 `>>` head + `$bl()` split"). The per-line split is
 * {@link mutateExpandsBreakline}'s; this re-wraps its pieces as located lines.
 * `mergeTripleMarkBlocks` is not run: `JawsFlags.PARSE_NEW_MULTILINE_TRIPLE_MARKS`
 * is `false` (`JawsFlags.java:41`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/jaws/Jaws.java:59-63
 */
export function mutateExpands1(lines: readonly StringLocated[]): StringLocated[] {
  return lines.flatMap((sl) => {
    const s = sl.getString();
    if (!s.includes(BLOCK_E1_BREAKLINE)) return [sl];
    return mutateExpandsBreakline([s]).map(
      (piece) => new StringLocated(piece, sl.getLocation(), undefined, sl.getPreprocessorError()),
    );
  });
}

/** The per-line body of {@link mutateExpandsBreakline} (`Jaws.java:84-112`). */
function splitBreaklines(s: string): string[] {
  const pieces: string[] = [];
  let pending = '';
  let level = 0;
  for (let j = 0; j < s.length; j++) {
    const ch = s.charAt(j);
    if (ch === '{' && s.charAt(j + 1) === '{') level++;
    else if (ch === '}' && s.charAt(j + 1) === '}') level--;

    if (level <= 0 && ch === BLOCK_E1_BREAKLINE) {
      pieces.push(pending);
      pending = '';
    } else pending += ch;
  }
  pieces.push(pending);
  return pieces;
}

/**
 * With `checkEndingBackslash`, a line ending in a single `\` is joined to the
 * next one (the backslash dropped), and the joined line takes the location of
 * its LAST part; a trailing pending run with no closing line is discarded, as
 * upstream's loop discards it (its lines then index the last line).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/UmlSource.java:140-156
 */
export function loadInternal(source: readonly StringLocated[], checkEndingBackslash: boolean): TracedLines {
  if (!checkEndingBackslash) return { lines: source, indexes: source.map((_, i) => i) };
  const lines: StringLocated[] = [];
  const indexes: number[] = [];
  let pending = '';
  for (const cs of source) {
    const s = cs.getString();
    indexes.push(lines.length);
    if (endsWithBackslash(s)) {
      pending += s.substring(0, s.length - 1);
    } else {
      lines.push(new StringLocated(pending + s, cs.getLocation()));
      pending = '';
    }
  }
  return { lines, indexes: indexes.map((i) => Math.min(i, lines.length - 1)) };
}

/**
 * Replace each inline `data:image/png;base64,XXXX` run with
 * `data:image/png;md5,<md5 hex of XXXX>`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/UmlSource.java:332-368
 */
export function patchBase64Line(line: string): string {
  let from = 0;
  let sb: string | undefined;
  for (let start = line.indexOf(BASE64_TAG_START, from); start !== -1; start = line.indexOf(BASE64_TAG_START, from)) {
    const dataStart = start + BASE64_TAG_START.length;
    let base64End = dataStart;
    while (base64End < line.length && RE_BASE64_CHAR.test(line.charAt(base64End))) base64End++;

    const md5 = SignatureUtils.getMD5Hex(line.substring(dataStart, base64End));
    sb = (sb ?? '') + line.substring(from, start) + BASE64_TAG_REPLACEMENT + md5;
    from = base64End;
  }
  return sb === undefined ? line : sb + line.substring(from);
}

/** {@link patchBase64Line} over a located line. @see UmlSource.java:309-319 */
function patchBase64(original: StringLocated): StringLocated {
  const line = original.getString();
  const patched = patchBase64Line(line);
  if (patched === line) return original;
  return new StringLocated(patched, original.getLocation(), undefined, original.getPreprocessorError());
}

/**
 * Whether `lines` starts a block a sequence diagram can own, which is when `UmlSource` joins ending-backslash lines:
 * `types.contains(DiagramType.SEQUENCE)`, read off the first line.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/PSystemBuilder.java:225-227
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/error/PSystemErrorPreprocessor.java:50-51
 */
export function startsSequence(lines: readonly StringLocated[]): boolean {
  const first = lines[0]?.getString();
  return first !== undefined && findStartTypes(first).has(DiagramType.SEQUENCE);
}

/**
 * `UmlSource#source`, from the block's TIM result list (`@start`/`@end`
 * included). `indexes` is parallel to `mutateExpands1(timResult)`, the lines
 * `preprocessor.ts` parses from: a compiled sprite's lines share its one index,
 * and a joined line's parts theirs.
 */
export function umlSourceLines(timResult: readonly StringLocated[]): TracedLines {
  const folded = foldStdlibSprites(timResult);
  const pieces = folded.lines.map((line) => mutateExpands1([line]));
  const firstPiece: number[] = [];
  let count = 0;
  for (const own of pieces) {
    firstPiece.push(count);
    count += own.length;
  }
  const data = pieces.flat();
  const loaded = loadInternal(data, startsSequence(data));
  const indexes = timResult.flatMap((line, i) => {
    const at = folded.indexes[i]!;
    const held = pieces[at]!;
    const own = folded.lines[at] === line ? held : mutateExpands1([line]);
    return own.map((_, piece) => loaded.indexes[firstPiece[at]! + Math.min(piece, held.length - 1)]!);
  });
  return { lines: loaded.lines.map(patchBase64), indexes };
}
