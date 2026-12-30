/**
 * Mechanism A (unknown-bucket-routing-repair, T7): `CommandCreateElementMultilines`
 * ported into the class engine — a multi-line descriptive-leaf declaration,
 * UNGATED by `allowmixing` (unlike the single-line `CommandCreateElementFull2`
 * this port's `class-descriptive-leaf-command.ts` already has), closed either
 * by a line ending in a quote (TYPE0, `<kw> <code> ... as "multi-line
 * display"`) or by a line ending in `]` (TYPE1, `<kw> <code> ... [ multi-line
 * description ]`). Registered AFTER `CommandCreateElementFull2` upstream
 * (`ClassDiagramFactory.java:166-167`, vs. `:133-134`), but this port's own
 * rule 7 (classifier declarations, entity/circle) and rule 9
 * (DESCRIPTIVE_LEAF_COMMANDS)'s dispatch-gating patterns are UNANCHORED
 * (`\s+\S`/prefix-only) and would otherwise steal or silently swallow either
 * shape before a later-registered command ever saw it — so, unlike upstream's
 * precise per-command grammar (where `CommandCreateElementFull2`'s own regex
 * simply fails to match a TYPE0/TYPE1 opener and the factory naturally tries
 * the next command), this port tries the TYPE0/TYPE1 openers explicitly
 * BEFORE `dispatchCommand`, mirroring how `handlePendingNoteLine`/
 * `handlePendingBodyLine` already pre-empt the general dispatch table for
 * their own multi-line constructs.
 *
 * The TYPE0/TYPE1 grammar (open/end regexes) and the STEREO/COLOR decoration
 * extractors are REUSED from the description engine's own port of the same
 * upstream command (`../description/parse-helpers.js`) rather than
 * re-derived — same upstream `Command`, same regex, cross-engine import
 * precedent already established by `sequence/sequence-arrow-regex.ts`
 * importing `../description/link-grammar-regex.js`.
 *
 * @see ~/git/plantuml/.../descdiagram/command/CommandCreateElementMultilines.java:80-84,96-122,169-220
 * @see ~/git/plantuml/.../classdiagram/ClassDiagramFactory.java:166-167
 */
import {
  ELEMENT_MULTILINE_END0_RE,
  ELEMENT_MULTILINE_END1_RE,
  ELEMENT_MULTILINE_OPEN_RE,
  ELEMENT_MULTILINE_OPEN_TYPE0_RE,
  extractColor,
  extractNodeStereotype,
} from '../description/parse-helpers.js';
import type { Entity } from '../../core/abel/Entity.js';
import type { USymbol } from '../../core/decoration/symbol/USymbol.js';
import { fromString } from '../../core/decoration/symbol/USymbols.js';
import { BlocLines } from '../../core/utils/BlocLines.js';
import { boundEntityOf, leafAt, quarkAt } from './class-ensure-classifier.js';
import { STEREOTYPE_RUN_RE } from '../../core/element-open-pattern.js';
import { getEmbeddedType } from '../../core/EmbeddedDiagram.js';
import { addUrl, classColorsOf, classStereotypeOf, colorAccepted, refuseBadColor } from './class-entity-attributes.js';
import { parseUrlBracket, URL_BRACKET_RE } from './class-url.js';
import { scanEmbeddedElementBlock } from './class-embedded-block.js';
import { recordById, refuseSyntax, type ParseState, type PendingMultilineElement } from './class-parse-state.js';

/**
 * TYPE keywords this port's rule 7 (`class-command-declarations.ts`'s
 * native classifier-declaration dispatch pattern, `class-declaration-parser
 * .ts`'s `DECL_KIND_RE`) already owns COMPLETELY on a single line, INCLUDING
 * a trailing `##[style]color` LINECOLOR spec rule 7's own grammar already
 * parses in full (`class-declaration-extractors.ts`) -- upstream's real
 * `CommandCreateClass`/`CommandCreateClassMultilines` are registered BEFORE
 * `CommandCreateElementMultilines` (`ClassDiagramFactory.java`: the native
 * declaration commands sit near the TOP of `initCommandsList`, `:166-167`
 * is CommandCreateElementMultilines near the BOTTOM), so upstream never
 * even tries CommandCreateElementMultilines on a line the native command
 * fully matches. `entity`/`circle` are DELIBERATELY excluded from this set
 * (present in BOTH rule 7's TYPE alternation AND description's shared
 * `ALL_TYPES`) -- rule 7's own grammar has no trailing-`[`-body form for
 * either (verified: `class-declaration-extractors.ts#extractBody` only
 * recognises an empty `{ }` or a trailing `{`), so upstream's CommandCreateClass DECLINES an
 * `entity ABC [`/`circle A [` line and CommandCreateElementMultilines is
 * the real owner (T4 Mechanism A's own diagnosis, `gogisu-39-bepa573`/
 * `felixe-38-dilu011`). `interface` is the one keyword this port discovered
 * NEEDS the exclusion: rule 7's grammar DOES fully match `interface X
 * ##[style]color` (murotu-83-cebo380-style fixtures), so letting Mechanism
 * A's wider `ALL_KW_ALT` (reused from the description engine, which treats
 * `interface` as an ordinary USymbol keyword) claim it first would steal a
 * line rule 7 already owns.
 */
const NATIVE_DECL_KEYWORDS = new Set(['interface']);

/**
 * In the shared alternation, not in `CommandCreateElementFull.ALL_TYPES` (`:78`): the class factory has no archimate
 * command, so `archimate x [` is the description engine's alone, and a syntax error beside a class.
 */
const DESCRIPTION_ONLY_KEYWORDS = new Set(['archimate']);

/** True when `usymbol` opens a multi-line element block in a class diagram. */
function opensBlock(usymbol: string): boolean {
  return !NATIVE_DECL_KEYWORDS.has(usymbol) && !DESCRIPTION_ONLY_KEYWORDS.has(usymbol);
}

/** The block's record, and its entity when the block creates it: an entity that exists keeps its display (`CommandCreateElementMultilines.java:212-214`). */
type MultilineLeaf = Pick<PendingMultilineElement, 'classifierId' | 'created'>;

/**
 * The leaf an opener creates: `usecase` is `LeafType.USECASE` and `usecase/`
 * is `LeafType.USECASE_BUSINESS`; every other keyword is a
 * `LeafType.DESCRIPTION` with that USymbol. Kinds follow the single-line
 * declaration's own mapping (`class-declaration-parser.ts#resolveDeclKind`):
 * a plain usecase carries no `usymbol`, a business one keeps its raw keyword.
 * cogr T1b: both openers used to make every keyword `descriptive`, so a
 * multiline usecase's svek node was `shape=rect` (fosufo-93-kozi113's oracle
 * DOT is `shape=ellipse`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandCreateElementMultilines.java:173-187
 *   "if (symbol.equalsIgnoreCase("usecase")) { type = LeafType.USECASE; ...
 *   } else if (symbol.equalsIgnoreCase("usecase/")) { type = LeafType.USECASE_BUSINESS;"
 */
function ensureMultilineLeaf(state: ParseState, code: string, usymbol: string): MultilineLeaf {
  const quark = quarkAt(state, code, false); // `quarkInContext(true, cleanId(idShort))`, `:211`
  const isNew = quark.getData() === undefined;
  const kind = usymbol.startsWith('usecase') ? 'usecase' : 'descriptive';
  const symbol = kind === 'descriptive' ? multilineSymbolOf(state, usymbol) : undefined;
  const classifier = leafAt(state, quark, code, { kind, display: code, usymbol });
  if (!isNew) return { classifierId: classifier.id };
  const created = boundEntityOf(classifier);
  if (symbol !== undefined) created.setUSymbol(symbol);
  return { classifierId: classifier.id, created };
}

/**
 * The `fromString` of four arguments, which knows `circle` where the single-line command's (`leafAt`) does not. None is
 * `if (usymbol == null) throw new IllegalStateException();`: `port`, `portin` and `portout`.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandCreateElementMultilines.java:190-193
 */
function multilineSymbolOf(state: ParseState, usymbol: string): USymbol {
  const skin = state.diagram.getSkinParam();
  const symbol = fromString(usymbol, skin.actorStyle(), skin.componentStyle(), skin.packageStyle());
  if (symbol === null) throw new Error('IllegalStateException');
  return symbol;
}

/**
 * The opener's STEREO, URL and COLOR on its entity, in the Java's order; the colours are set even when none is written.
 * False when the colour refuses.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandCreateElementMultilines.java:213-235
 */
function applyEntityDecorations(state: ParseState, entity: Entity, run: string, color: string | undefined): boolean {
  const stereotype = STEREOTYPE_RUN_RE.exec(run)?.[0].trimEnd();
  if (stereotype !== undefined) entity.setStereotype(classStereotypeOf(stereotype));
  addUrl(state.diagram, entity, URL_BRACKET_RE.exec(run)?.[0]);
  return colorAccepted(() => entity.setColors(classColorsOf(color)));
}

/** Apply the opener's captured STEREO/COLOR run, mirroring the description
 *  engine's `applyElementDecorations`. BOTH types parse COLOR: TYPE0 before
 *  `as`, TYPE1 before `[` -- `ColorParser.exp1()` sits in both concats
 *  (`CommandCreateElementMultilines.java:98-122`) and `executeNow` sets the
 *  colors unconditionally (:233-234); cdd6 T3f, dezobu-62-vuzu421's
 *  `#Motivation`. False when the colour refuses. */
function applyDecorations(state: ParseState, classifierId: string, run: string): boolean {
  const classifier = recordById(state, classifierId);
  if (classifier === undefined) return true;
  const sr = extractNodeStereotype(run);
  const cr = extractColor(sr === undefined ? run : sr.remainder);
  // `UrlBuilder.OPTIONAL` sits in both concats (`:100`, `:115`) and
  // `executeNow` does `result.addUrl(urlBuilder.getUrl(urlString))` (`:216-220`).
  const urlMatch = URL_BRACKET_RE.exec(run);
  const url = urlMatch === null ? undefined : parseUrlBracket(urlMatch[0]);
  if (url !== undefined) classifier.url = url;
  const { entity } = classifier;
  return entity === undefined || applyEntityDecorations(state, entity, run, cr?.color);
}

/** A display row from the opener's own tail or the closer's pre-terminator
 *  prefix — pushed only when non-empty, mirroring `pushElementEdgeText`.
 *  Never quote/bracket-unwrapped: `display.addFirst(descStart)` /
 *  `display.add(lineLast.get(0))` take the regex groups as-is
 *  (`CommandCreateElementMultilines.java:194-199`; cdd6 T3f). */
function pushEdgeText(pending: PendingMultilineElement, text: string): void {
  const t = pending.terminator === 'quote' ? text : text.trim();
  if (t.trim() !== '') pending.lines.push(t);
}

/** `BlocLines#nbStartingSpace` — count of leading space/tab chars. */
function nbStartingSpace(s: string): number {
  let nb = 0;
  while (nb < s.length && (s[nb] === ' ' || s[nb] === '\t')) nb++;
  return nb;
}

/** `BlocLines#removeStartingSpaces` — strips AT MOST `nb` leading space/tab
 *  chars, so a line indented LESS than the reference line keeps what it has. */
function removeStartingSpaces(s: string, nb: number): string {
  let i = 0;
  while (i < nb && i < s.length && (s[i] === ' ' || s[i] === '\t')) i++;
  return i === 0 ? s : s.slice(i);
}

/** TYPE1's dedent-relative-to-first-body-line step (`BlocLines#trimSmart(1)`).
 *  Every interior line is kept, blank ones included — mirrors
 *  `executeNow`'s `lines.subExtract(1, 1); Display display = lines.toDisplay();`
 *  (`CommandCreateElementMultilines.java:192-193`), which builds `display`
 *  from EVERY line `BlocLines` handed it; only the block's own opener/closer
 *  lines are dropped (`subExtract`), never a blank interior one
 *  (`MultilinesStrategy.REMOVE_STARTING_QUOTE` only strips a leading `'`
 *  line, an unrelated case). A blank line un-conditionally survives
 *  `removeStartingSpaces` too (`BlocLines.java:330-332`: a zero-length
 *  `StringLocated` is returned as-is). */
function pushDedentedBodyLine(pending: PendingMultilineElement, raw: string): void {
  if (pending.baseIndent === undefined) pending.baseIndent = nbStartingSpace(raw);
  // cdd6 T3f: verbatim -- `Display.createFoo` -> `Display.create` never
  // unwraps (jar probe: `"q"`, `(p)`, `:c:` body lines draw as written).
  pending.lines.push(removeStartingSpaces(raw, pending.baseIndent));
}

/** One raw body line of an open block -- BOTH TYPE0 and TYPE1 dedent relative
 *  to their own first body line: `executeNow` starts with
 *  `lines = lines.trimSmart(1).expandsNewline(false)` before it tells the two
 *  apart (`CommandCreateElementMultilines.java:169`; `BlocLines.java:305-316`).
 *  isw-T2-cls F7: TYPE0 used to keep its raw indent ("no dedent upstream
 *  either"), which only showed once a space has width (gejuvu-17: the jar
 *  draws `test 15` / `multiline with alias`). Every line is kept, blank ones
 *  included -- see {@link pushDedentedBodyLine}'s citation.
 *  @see ~/git/plantuml/.../descdiagram/command/CommandCreateElementMultilines.java:169,192-193 */
function pushBodyLine(pending: PendingMultilineElement, raw: string): void {
  pushDedentedBodyLine(pending, raw);
}

/** Close the pending block: the accumulated body IS the classifier's
 *  display, unconditionally (even when empty) — mirrors `finishElementBlock`.
 *  A colour the opener refused lands here, on the block's last line, after the
 *  display is set (`CommandMultilines2.java:119-122`). */
function finishBlock(state: ParseState, pending: PendingMultilineElement): void {
  if (pending.thrown !== undefined) throw pending.thrown;
  const classifier = recordById(state, pending.classifierId);
  if (classifier !== undefined) classifier.display = pending.lines.join('\n');
  pending.created?.setDisplay(BlocLines.fromArray(pending.lines).toDisplay());
  state.pendingMultilineElement = undefined;
  if (pending.badColor) refuseBadColor(state, false);
}

/**
 * Consume one (or, for an embedded `{{ … }}` region, several) line(s) of an
 * already-open TYPE0/TYPE1 block, starting at `lines[i]`. Returns how many
 * lines were consumed, or `0` if no block was open (the line was not
 * consumed at all).
 *
 * A line that OPENS an embedded diagram is handled FIRST, before either END
 * test: the whole embedded region (see {@link scanEmbeddedElementBlock}'s
 * doc) is swallowed as raw body lines in one step, so none of ITS lines —
 * including a nested element's own closing `]` — are ever tested against
 * this block's END regex (T3.md M6, rozugu-82-pera583).
 */
export function continueMultilineElement(
  state: ParseState,
  lines: readonly string[],
  rawLines: readonly string[],
  i: number,
): number {
  const pending = state.pendingMultilineElement;
  if (pending === undefined) return 0;
  const trimmed = lines[i]!;
  if (getEmbeddedType(trimmed) !== null) {
    const embedded = scanEmbeddedElementBlock(rawLines, i);
    for (const l of embedded.block) pushBodyLine(pending, l);
    return embedded.consumed;
  }
  const end =
    pending.terminator === 'quote' ? ELEMENT_MULTILINE_END0_RE.exec(trimmed) : ELEMENT_MULTILINE_END1_RE.exec(trimmed);
  if (end === null) {
    pushBodyLine(pending, rawLines[i]!);
    return 1;
  }
  pushEdgeText(pending, end[1]!);
  finishBlock(state, pending);
  return 1;
}

/**
 * Whether a line after `lines[i]` closes the block that opens there. The closing line is never the opening one, so
 * `rectangle A [ desc ]` opens no block and is a syntax error, as a block that nothing closes is
 * (`command/PSystemCommandFactory.java:391-430`).
 */
function closesLater(lines: readonly string[], i: number, end: RegExp): boolean {
  let j = i + 1;
  while (j < lines.length) {
    const trimmed = lines[j]!.trim();
    if (getEmbeddedType(trimmed) !== null) j += scanEmbeddedElementBlock(lines, j).consumed;
    else if (end.test(trimmed)) return true;
    else j++;
  }
  return false;
}

/** Opens the block of an opener's groups: type, code, decorations and the text after the bracket or the quote. */
function openBlock(state: ParseState, open: RegExpExecArray, terminator: 'quote' | 'bracket'): void {
  const code = open[2]!;
  const block = { terminator, lines: [] };
  let pending: PendingMultilineElement;
  try {
    const leaf = ensureMultilineLeaf(state, code, open[1]!.toLowerCase());
    pending = { ...leaf, ...block, badColor: !applyDecorations(state, leaf.classifierId, open[3]!) };
  } catch (thrown) {
    if (!(thrown instanceof Error)) throw thrown;
    pending = { classifierId: code, ...block, badColor: false, thrown };
  }
  state.pendingMultilineElement = pending;
  pushEdgeText(pending, open[4]!);
}

/**
 * TYPE1: `<kw> <code> [ ... ]`. The opener's own tail after `[` is the display's first row. A line of this shape is no
 * other command's, so one that nothing closes is a syntax error here: the declaration rules below take a wider shape.
 */
function tryType1(state: ParseState, lines: readonly string[], i: number, line: string): boolean {
  const open = ELEMENT_MULTILINE_OPEN_RE.exec(line);
  if (open === null || !opensBlock(open[1]!.toLowerCase())) return false;
  if (closesLater(lines, i, ELEMENT_MULTILINE_END1_RE)) openBlock(state, open, 'bracket');
  else refuseSyntax(state);
  return true;
}

/** TYPE0: `<kw> <code> [#color] as "text`. Only opens when a closing line
 *  (ending in a quote char) exists FURTHER DOWN in the block — mirrors
 *  upstream's `isMultilineCommandOk` returning `null` (no candidate close
 *  found) and the factory moving on to the next command, which this port
 *  reproduces by falling through to `dispatchCommand` (rule 9's allowmixing
 *  gate) when no closer is found, rather than swallowing the rest of the
 *  diagram as body text. */
function tryType0(state: ParseState, lines: readonly string[], i: number, line: string): boolean {
  const open = ELEMENT_MULTILINE_OPEN_TYPE0_RE.exec(line);
  if (open === null || !opensBlock(open[1]!.toLowerCase())) return false;
  if (!closesLater(lines, i, ELEMENT_MULTILINE_END0_RE)) return false;
  openBlock(state, open, 'quote');
  return true;
}

/** Try to open a TYPE1 then TYPE0 block on `line` — the two openers are
 *  mutually exclusive (one ends `[`, the other opens an UNCLOSED quote), so
 *  order is immaterial, mirroring the description engine's own
 *  `tryElementBlock`. */
export function tryOpenMultilineElement(state: ParseState, lines: readonly string[], i: number, line: string): boolean {
  return tryType1(state, lines, i, line) || tryType0(state, lines, i, line);
}
