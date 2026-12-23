/**
 * `note on link` + `constraint on links` — split out of `class-notes.ts`
 * (500-line file cap, cdd5-T3c) to make room for the namespace-qualification
 * fix in that file; re-exported from `class-notes.ts`. cmc T7: both act on the
 * diagram's core links (`getLastLink`, `getTwoLastLinks`).
 */

import { Colors } from '../../core/abel/Colors.js';
import { ColorType } from '../../core/abel/ColorType.js';
import { CucaNote } from '../../core/abel/CucaNote.js';
import { fromString } from '../../core/abel/Position.js';
import { HColorSet } from '../../core/klimt/color/HColorSet.js';
import { NoSuchColorException } from '../../core/klimt/color/NoSuchColorException.js';
import type { Display } from '../../core/klimt/creole/Display.js';
import { BlocLines } from '../../core/utils/BlocLines.js';
import type { NotePosition } from './ast.js';
import { refuseExecution, type ParseState } from './class-parse-state.js';

// T14 (dispatch-by-parse-attempt): `note on link`'s color group cannot reuse
// the shared `NOTE_COLOR` approximation below -- that charset admits a bare
// `:` anywhere, so on a multi-attribute color (`#blue;line:yellow;text:purple`,
// nuvake-96-gofe203) the single-line rule's trailing `\s*:\s*(.+)$` backtracks
// INTO the color, splitting off "purple" as fake note text and leaving
// `NOTE_ON_LINK_MULTI_RE` (the line's real match) never tried -- the
// multi-line note body then dispatches as an ordinary line and refuses.
// Upstream never has this ambiguity: `CommandFactoryNoteOnLink`'s color group
// is `ColorParser.simpleColor(ColorType.BACK).getRegex()`
// (CommandFactoryNoteOnLink.java:106-108), whose grammar is bounded to a
// fixed attribute-keyword vocabulary, so a color string fully consumes every
// `keyword:value` pair it contains and leaves no interior `:` for the
// single-line rule to find. Ported verbatim (COLOR_REGEXP/PART2/
// COLORS_REGEXP), scoped to these two regexes only -- the shared `NOTE_COLOR`
// constant has 5 other call sites (class-command-notes.ts,
// class-container.ts) with no fixture evidence of the same ambiguity, and
// CLAUDE.md's "do not refactor while porting" counsels against widening it
// speculatively.
// @see ~/git/plantuml/.../klimt/color/ColorParser.java:43-46
const NOTE_ON_LINK_COLOR_REGEXP = String.raw`#\w+[-\\|/]?\w+`;
const NOTE_ON_LINK_COLOR_PART2 =
  String.raw`#(?:\w+[-\\|/]?\w+;)?(?:(?:text|back|header|line|line\.dashed|line\.dotted|line\.bold|shadowing)` +
  String.raw`(?::\w+[-\\|/]?\w+)?(?:;|(?![\w;:.])))+`;
const NOTE_ON_LINK_COLOR =
  String.raw`(?:\s*(` + `(?:${NOTE_ON_LINK_COLOR_PART2})|(?:${NOTE_ON_LINK_COLOR_REGEXP})` + String.raw`))?`;

/**
 * `note [pos] on|of link [#color] : text` (CommandFactoryNoteOnLink,
 * single-line form) — a note attached to the LAST relationship parsed, not
 * to an entity. Matched BEFORE the attached-note commands (class-commands.ts
 * rules 6b/6c), which require an explicit `left|right|top|bottom` position
 * and would otherwise treat a position-less `note on link:` as a bare
 * `note <pos>` targeting `lastEntity`, or read `link` as a literal entity
 * id. T10: position is now CAPTURED (group 1, optional) rather than
 * discarded; the color group's own capture (group 2)
 * and the text group (group 3) shift accordingly.
 * @see ~/git/plantuml/.../command/note/CommandFactoryNoteOnLink.java:76-91
 */
export const NOTE_ON_LINK_RE = new RegExp(
  String.raw`^note\s+(left|right|top|bottom)?\s*(?:on|of)\s+link` + NOTE_ON_LINK_COLOR + String.raw`\s*:\s*(.+)$`,
  'i',
);

/**
 * `note [pos] on|of link [#color]` (CommandFactoryNoteOnLink, multi-line
 * form) — same target/position rule as {@link NOTE_ON_LINK_RE}, opens a
 * block closed by `end note` (no bracket variant upstream). Anchored at `$`
 * with no colon so it never overlaps the single-line form
 * (`lozego-15-coci435`'s `note on link #aqua/aliceblue` / `<$test>Note on rel`
 * / `end note`).
 * @see ~/git/plantuml/.../command/note/CommandFactoryNoteOnLink.java:93-102
 */
export const NOTE_ON_LINK_MULTI_RE = new RegExp(
  String.raw`^note\s+(left|right|top|bottom)?\s*(?:on|of)\s+link` + NOTE_ON_LINK_COLOR + String.raw`\s*$`,
  'i',
);

/** Parse an optional `left|right|top|bottom` capture, defaulting to BOTTOM
 *  (`CommandFactoryNoteOnLink.java:203`, `abel/CucaNote.java:76-78`) --
 *  shared by the single- and multi-line `note on link` rules
 *  (class-command-containers.ts). */
export function resolveLinkNotePosition(raw: string | undefined): NotePosition {
  return (raw?.toLowerCase() as NotePosition | undefined) ?? 'bottom';
}

/** `color().getColor(arg, set)`, neutral where the set knows no colour (class notes keep the 2026-11-04 ruling). */
export function noteColorsOf(spec: string | undefined): Colors {
  if (spec === undefined) return Colors.empty();
  try {
    return Colors.parse(spec, HColorSet.instance(), ColorType.BACK);
  } catch (error) {
    if (!(error instanceof NoSuchColorException)) throw error;
    return Colors.empty();
  }
}

/**
 * `note [pos] on link`: `getLastLink()` (the last link with no NOTE end; refused `No link defined` without one), then
 * `link.addNote(CucaNote.build(display, position, colors))`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnLink.java:194-221
 */
export function applyNoteOnLink(state: ParseState, position: NotePosition, display: Display, colorSpec?: string): void {
  const link = state.diagram.getLastLink();
  if (link === undefined) {
    refuseExecution(state, 'No link defined');
    return;
  }
  link.addNote(CucaNote.build(display, fromString(position), noteColorsOf(colorSpec)));
}

/** `constraint on links [#color] : text` — upstream `CommandConstraintOnLinks`: group 1 is the display text, handed
 *  to `CucaDiagram#constraintOnLinks` for the two most recent links with no NOTE end
 *  (`net/atmp/CucaDiagram.java:702-715,754-759`). */
export const CONSTRAINT_ON_LINKS_RE = /^constraint\s*on\s+links\s*(?:#\w+\s*)?:\s*(.*)$/i;

/**
 * `getTwoLastLinks()` (refused `Cannot put constraint on two last links` without two), then `constraintOnLinks`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandConstraintOnLinks.java:92-100
 */
export function applyConstraintOnLinks(state: ParseState, text: string): void {
  const d = state.diagram;
  const links = d.getTwoLastLinks();
  if (links === undefined) {
    refuseExecution(state, 'Cannot put constraint on two last links');
    return;
  }
  d.constraintOnLinks(links[0], links[1], BlocLines.getWithNewlines(text).toDisplay());
}
