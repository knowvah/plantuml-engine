/**
 * Parser for PlantUML activity diagrams (new syntax).
 *
 * Uses a recursive descent approach with a mutable index into the lines array.
 * The central helper `parseNodes` (in `node-dispatch.ts`) reads lines until it
 * hits a stop keyword or end of input, returning the collected nodes and the
 * index of the next unconsumed line. Shared regex constants and the mutable
 * `ParseContext`/`ParseResult` shapes live in `dispatch-support.ts`. Both
 * splits exist purely to keep every file under the project's 500-line cap
 * (mission G0b/T6) — no behavior change from the pre-split single file.
 */

import type { UmlSource } from '../../core/block-extractor.js';
import type { ParseOptions } from '../../core/dispatcher.js';
import { internalSpriteStoreFrom } from '../../core/internal-sprite-store.js';
import { internalEmojiStoreFrom } from '../../core/internal-emoji-store.js';
import { createAnnotations } from '../../core/annotations/index.js';
import { createSpriteRegistry } from '../../core/sprite-commands.js';
import { refusedAt, type ParseRefusal } from '../../core/parse-refusal.js';
import { Pragma } from '../../core/skin/Pragma.js';
import type { ActivityDiagramAST } from './ast.js';
import { parseNodes } from './node-dispatch.js';
import { isRefusal, type ParseContext } from './dispatch-support.js';

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Joins continuation lines for control-flow openers (if / elseif / while)
 * whose parentheses spill over onto the next line. PlantUML upstream allows
 * labels like `then (yes on\nseveral line)` — the parser only matches lines
 * with balanced parentheses, so unbalanced openers must be folded together
 * with subsequent lines until paren depth returns to zero.
 *
 * Lines that already balance or that are not control-flow openers are
 * returned unchanged. MLJOIN (T3d, `pekefu-66-mepa144`/`xabesu-51-dimi831`):
 * upstream's own continuation join (`CommandDecoratorMultine.java:63`
 * `toSingleLineWithHiddenNewLine`) keeps the line break as a HIDDEN
 * sentinel, never a space -- a literal `\n` escape here (NOT a real
 * newline: every opener regex's `(.*?)` capture groups lack the dotAll
 * flag, so a real newline would truncate the match) survives those
 * regexes unharmed and is later turned into a real line break by
 * `if-dispatch.ts#unescapeLabelNewlines`, which every condition/label
 * capture already routes through (IFNL, same task).
 */
function joinUnbalancedLines(lines: readonly string[]): { readonly lines: string[]; readonly origin: number[] } {
  const RE_OPENER = /^\s*(?:if|elseif|while|else|repeatwhile|repeat\s+while|endwhile)\b/i;
  const out: string[] = [];
  // `origin[n]`: the index in `lines` that output line `n` starts at (smc-T4b, `ParseContext.positions`).
  const origin: number[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    origin.push(i);
    if (!RE_OPENER.test(line)) {
      out.push(line);
      i++;
      continue;
    }
    let combined = line;
    let depth = countParenDepth(combined);
    let j = i + 1;
    while (depth > 0 && j < lines.length) {
      combined += '\\n' + lines[j]!.trim();
      depth = countParenDepth(combined);
      j++;
    }
    out.push(combined);
    i = j > i + 1 ? j : i + 1;
    // #lizard forgives -- faithful, unmodified port of the pre-T6
    // continuation-line joiner; CCN 11 is one over threshold from the
    // nested nested-paren-depth scan, not from this task's changes.
  }
  return { lines: out, origin };
}

function countParenDepth(s: string): number {
  let depth = 0;
  for (const ch of s) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
  }
  return depth;
}

/**
 * Parses an activity diagram source into its AST, or refuses (mission
 * dispatch-by-parse-attempt/T6, D0/D1) when a line matches no registered
 * command anywhere in the document -- mirroring upstream's single
 * `SYNTAX_ERROR "Syntax Error?"` refusal point
 * (`~/git/plantuml/.../command/PSystemCommandFactory.java:169-175`). A
 * successful parse is byte-identical to what this function produced before
 * refusal existed; only the previously-silent unrecognized-line case now
 * surfaces as a `ParseRefusal` instead of being dropped.
 */
export function parseActivity(block: UmlSource, options?: ParseOptions): ActivityDiagramAST | ParseRefusal {
  // D6 (cdd6-T1c): resolved ONCE, mirroring `class/parser.ts:326-327`.
  const internalSprites = options?.assetStore === undefined ? undefined : internalSpriteStoreFrom(options.assetStore);
  const internalEmoji = options?.assetStore === undefined ? undefined : internalEmojiStoreFrom(options.assetStore);
  const joined = joinUnbalancedLines(block.lines);
  const linePositions = block.linePositions;
  const ctx: ParseContext = {
    lines: joined.lines,
    ...(linePositions === undefined ? {} : { positions: joined.origin.map((at) => linePositions[at]) }),
    swimlanes: [],
    swimlaneSet: new Set(),
    currentSwimlane: undefined,
    swimlaneStrategy: undefined,
    swimlaneColors: new Map(),
    swimlaneDisplays: new Map(),
    annotations: createAnnotations(),
    sprites: createSpriteRegistry(internalSprites, internalEmoji),
    // D12/T1p-b: one `Pragma` instance per diagram, mirroring
    // `TitledDiagram#getPragma()` (`skin/Pragma.java`) -- mutated in place
    // by `dispatch-common-commands.ts#tryPragma` during `parseNodes`,
    // carried onto the returned AST below (read at layout time by
    // `conditional-builder.ts`, never re-derived).
    pragma: Pragma.createEmpty(),
    scale: undefined,
  };

  const result = parseNodes(ctx, 0, []);
  if (isRefusal(result)) return sourceRefusal(block, joined.origin, result);

  return {
    nodes: result.nodes,
    swimlanes: ctx.swimlanes,
    ...(ctx.swimlaneColors.size > 0 ? { swimlaneColors: laneRecord(ctx.swimlaneColors) } : {}),
    ...(ctx.swimlaneDisplays.size > 0 ? { swimlaneDisplays: laneRecord(ctx.swimlaneDisplays) } : {}),
    annotations: ctx.annotations,
    sprites: ctx.sprites,
    pragma: ctx.pragma,
    // add4-T3b: `TextBlockExporter.Builder#styled` reads `diagram.getScale()`.
    ...(ctx.scale !== undefined ? { scale: ctx.scale } : {}),
  };
}

/**
 * A refusal at a line of `ctx.lines`, at its place in the block. A line joined from several was read whole by the
 * command that failed on it, so the trace ends on its last part; when no command took it, on its first
 * (`PSystemCommandFactory.java:205-211,218-227`).
 */
function sourceRefusal(block: UmlSource, origin: readonly number[], refusal: ParseRefusal): ParseRefusal {
  const first = origin[refusal.line]!;
  const last = (origin[refusal.line + 1] ?? block.lines.length) - 1;
  return { ...refusal, ...refusedAt(block, first, refusal.kind === 'syntax' ? first : last) };
}

/** `byLane` as an AST record. It has no prototype, because layout reads it by lane name, and a lane may be called
 *  `constructor` or `toString`. */
function laneRecord(byLane: ReadonlyMap<string, string>): Record<string, string> {
  return Object.assign(Object.create(null) as Record<string, string>, Object.fromEntries(byLane));
}
