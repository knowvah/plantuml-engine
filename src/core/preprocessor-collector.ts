/**
 * preprocessor-collector.ts -- the `<style>` / `skinparam` / `skin` line
 * collector `preprocessor.ts#resultOf` runs over the interpreter's finished
 * result list. Moved out of `preprocessor.ts` (line cap, cdd3-T27); see that
 * file's header for why it is not a TIM concept.
 */

import type { SkinDirective, SkinparamAssignment, SkinparamForm } from './preprocessor.js';
import { EmbeddedDiagram, getEmbeddedType } from './EmbeddedDiagram.js';
import type { StringLocated } from './tim/StringLocated.js';
import { getInputStreamForStyle } from './style/StyleLoader.js';
import { ELEMENT_MULTILINE_OPEN_RE } from './element-open-pattern.js';
import { trim2 } from './string-utils-trim.js';

/** `CommandCreateElementMultilines.END1` (java:83-84). */
const RE_ELEMENT_BODY_END = /^([^[\]]*)\]$/;

const RE_STYLE_OPEN = /^<style>$/i;
/** `CommandStyleSingleLineCSS.getRegexConcat` (java:61-67), `%s` being
 *  `\s\u00A0` (`Pattern2.java:57`). Tried before the multi-line opener, as
 *  `CommonCommands.java:91-92` orders them; the caller tests the trimmed line. */
const RE_STYLE_SINGLE_LINE = /^<style>([-#.\w\s\u00A0;:{}]+)<\/style>$/i;
/** `CommandStyleMultilinesCSS.END`, `^[%s]*\<\/?style\>[%s]*$` (java:58): a
 *  second `<style>` closes the open block exactly as `</style>` does. The
 *  caller tests the trimmed line, which absorbs `[%s]*`. */
const RE_STYLE_CLOSE = /^<\/?style>$/i;
/** `CommandStyleImport.getRegexConcat` (java:67-79): `<style` `\w+` `=` an
 *  optional quote (`[%q%g]?`), PATH `[^%q%g]*`, an optional quote, `>`. The
 *  attribute name is not checked (java explainArg comment). */
const RE_STYLE_IMPORT = /^<style\s*\w+\s*=\s*["'`]?([^"'`]*)["'`]?>$/i;
// G2 N51: the key group additionally accepts an optional, directly-
// appended `<<stereotype>>` guillemet suffix with NO space before it
// (`skinparam classBorderThickness<<stereo>> 5`) -- `SkinParam#getThickness
// (LineParam, Stereotype)`'s own stereotype-qualified key lookup
// (`param.name() + "thickness" + stereotype.getLabel(...)`, java:914-915)
// has no space in that concatenation either. Without this, the ORIGINAL
// `(\w+)\s+` alternative failed to match at all (the char right after
// the key word is `<`, not whitespace), silently dropping the entire
// line -- diagnosed G2 N51 (`ragona-89-fadi984`).
// cdd-T28 (`/i`): upstream compiles EVERY command regex through
// `Pattern2.compileInternal`, whose one `Pattern.compile(regex,
// Pattern.CASE_INSENSITIVE)` (`regex/Pattern2.java:114`) covers
// `CommandSkinParam`'s own `(skinparam|skinparamlocked)` leaf
// (`command/CommandSkinParam.java:58`) and `CommandSkinParamMultilines`'s
// `^skinparam[%s]*...\{$` (java:49). So `skinParam CaptionFontSize 10` is
// an ordinary skinparam line upstream, while this port's case-SENSITIVE
// spelling dropped the whole line silently (`repuga-78-xora226`: every
// caption skinparam ignored, `preprocess()` returning an empty map).
// cdd6-T1e: the NAME group is upstream's own, `[\w.]*(?:<<[^<>]*>>)?[\w.]*`
// (`command/CommandSkinParam.java:60`) -- the name may CONTINUE after the
// stereotype. C4's `$defineSkinparams` emits `skinparam
// package<<boundary>>StereotypeFontColor transparent`; while `$bl()` lines
// went unsplit that text was buried in a block blob, but split
// (`Jaws.mutateExpands1`, `uml-source-lines.ts#mutateExpands1`) the former
// `\w+(?:<<[^<>]+>>)?` failed it and it leaked into the diagram body. The
// VALUE group is upstream's too, `([^{}]*)` (`CommandSkinParam.java:62`):
// with an optional-empty NAME, `.+` would read `skinparam <<verb>> {` (a
// block opener no block form here accepts yet) as key `<<verb>>`, value `{`.
const RE_SKINPARAM_LINE = /^skinparam\s+([\w.]*(?:<<[^<>]*>>)?[\w.]*)\s+([^{}]*)$/i;
/** mission skin-file-loading Batch 1: `skin <name>` -- mirrors upstream's
 *  `CommandSkin` grammar (`^skin\\s+([\\w.]+)$`, see `skins-builtin.ts`'s
 *  own doc comment). The `\\s+` after the literal `skin` prefix means this
 *  can never match a `skinparam ...` line (the char right after "skin" in
 *  "skinparam" is "p", not whitespace) -- no negative lookahead needed.
 *  Case-insensitive, matching every other directive-keyword regex here. */
const RE_SKIN_LINE = /^skin\s+([\w.]+)\s*$/i;
const RE_SKINPARAM_BLOCK_OPEN = /^skinparam\s*\{$/i;
/** Selector-scoped block, e.g. `skinparam component {` -- inner entries are
 *  keyed `<selector><name>` (upstream sugar: `component { Style X }` is
 *  `skinparam componentStyle X`).
 *
 *  The selector additionally accepts a directly-appended `<<stereotype>>`
 *  suffix (`skinparam rectangle<<stereo>> {`), for the same reason
 *  RE_SKINPARAM_LINE does: without it the line failed BOTH block-open forms
 *  and fell through to RE_SKINPARAM_LINE, which happily read the key as
 *  `rectangle<<stereo>>` and the VALUE as `{` -- precisely the failure the
 *  `openSkinparam` ordering comment warns about, just never extended to the
 *  scoped form. No block was opened, so the block's BODY leaked into the
 *  diagram as content lines (`BackgroundColor #FFFFFF`, `BorderColor
 *  #FF9900`, `}`). Every awslib/tupadr3 sprite include ends in an
 *  `AWSEntityColoring(x)`-style `!definelong` that expands to exactly this
 *  block, so a stdlib-using diagram accumulated ~3 orphan lines PER SPRITE
 *  -- 53 of them ahead of the real content in kofuca-08-pafi749. That buried
 *  the actual element declarations past `descriptive-keywords.ts`'s
 *  SCAN_LINE_LIMIT, `hasDescriptiveElement` returned false, and
 *  `dispatcher.ts#resolve` fell back to the block's own detected type --
 *  handing an AWS deployment diagram to the CLASS engine, which then
 *  measured each node's raw `<img data:image/png;base64,...>` markup as
 *  label text (19214px wide vs the jar's 142px). Found closing S1L-f.
 *
 *  The name is optional: `CommandSkinParamMultilines.java:50`'s opener
 *  `[\w.]*(?:<<.*>>)?[\w.]*` accepts an EMPTY name, so `skinparam <<Public>> {`
 *  pushes `<<Public>>` (`SkinLoader.java:78-80`), keys `<<public>>arrowcolor`
 *  (`:101`) and `cleanSkinKey` moves the stereotype to the end
 *  (`SkinParam.java:292-297`). */
const RE_SKINPARAM_SELECTOR_BLOCK_OPEN = /^skinparam\s+(\w+)?(<<[^<>]+>>)?\s*\{$/i;
/** A stereotype sub-block inside a selector block: `<<Foo1>> {`. */
/**
 * A nested scope opener inside a `skinparam` block: any name followed by `{`.
 * Upstream's single pattern is
 * `^([\w.]*(?:\<\<.*\>\>)?[\w.]*)[%s]+(?:(\{)|(.*))$|^\}?$`
 * (`SkinLoader.java:50`), whose group 1 is the name and group 2 the brace —
 * so a stereotype scope (`<<Foo1>> {`) and an element scope (`border {`) are
 * the SAME production, not two. Upstream requires whitespace between the name
 * and the brace; `[%s]*` here also allows none, which no fixture exercises
 * either way.
 */
const RE_SKINPARAM_NESTED_OPEN = /^([\w.]*(?:<<[^<>]*>>)?[\w.]*)\s*\{$/;

/**
 * `SkinParam#cleanForKeySlow` (`SkinParam.java:283-300`), the part this port
 * needs: lower-case the key, then move every `<<stereotype>>` out of wherever
 * it sits and re-append it at the END. That is what makes
 * `skinparam object { <<Foo1>> { FontSize 8 } }` key as
 * `objectfontsize<<foo1>>` rather than `object<<foo1>>fontsize`, which the
 * two-level model this replaced had to special-case.
 *
 * The other four substitutions upstream applies (`_`/`.` removal, the
 * `sequence(participant|actor)` and `<type>arrow` collapses, `align$` ->
 * `alignment`) are NOT ported here: this port's lookup side never produced
 * them either, so adding them one-sided would change every existing key.
 */
function cleanSkinKey(key: string): string {
  const lower = key.toLowerCase();
  const stereos = [...lower.matchAll(/<<([^<>]*)>>/g)].map((m) => `<<${m[1]!}>>`);
  return lower.replace(/<<[^<>]*>>/g, '') + stereos.join('');
}

const RE_SKINPARAM_BLOCK_ENTRY = /^\s*(\w+(?:<<[^<>]+>>)?)\s+(.+)$/;
const RE_SKINPARAM_BLOCK_CLOSE = /^\s*\}\s*$/;

/**
 * The `<style>` / `skinparam` / `skin` collector: `preprocessor.ts#resultOf`
 * offers it every line of the FINISHED interpreter result list, in order --
 * the fully-substituted stream upstream's `CommandSkinParam` /
 * `CommandStyleMultilinesCSS` / `CommandSkin` dispatch over -- and it consumes
 * the ones that are not diagram content. No value needs substituting here any
 * more: `TContext#addPlain` already did (`TContext.java:455-466`).
 */
/**
 * The embedded type a line opens: a `{{` line itself, or a `[ ... ]` description opener whose own tail is one
 * (`label a [{{`). `CommandCreateElementMultilines#executeNow` adds the opener's `DESC` (everything after the
 * `[`) as the display's first line (`:200-202`), and `BodyEnhanced2` hands that line to
 * `EmbeddedDiagram#createAndSkip` like any other.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandCreateElementMultilines.java:200-202
 */
export function embeddedOpenerOf(raw: string): string | null {
  const direct = getEmbeddedType(raw);
  if (direct !== null) return direct;
  const open = ELEMENT_MULTILINE_OPEN_RE.exec(raw.trim());
  return open === null ? null : getEmbeddedType(open[4]!);
}

/**
 * True for a line that closes one `{{` level: `}}` itself, or `}}]` when the `]` ends the `[ ... ]` body
 * (`END1`, `^([^\[\]]*)\]$`, whose group 1 `executeNow` appends as the last display line, `:204-205`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandCreateElementMultilines.java:80-84
 */
export function embeddedCloserOf(raw: string): boolean {
  if (trim2(raw) === EmbeddedDiagram.EMBEDDED_END) return true;
  const end = RE_ELEMENT_BODY_END.exec(raw.trim());
  return end !== null && trim2(end[1]!) === EmbeddedDiagram.EMBEDDED_END;
}

/** One interpreted line as the collector reads it. */
export interface DataLine {
  readonly line: StringLocated;
  /** Its place in the DOCUMENT (`document-positions.ts`). */
  readonly position: number | undefined;
  /** The index in `UmlSource#source` of the line that holds it (`uml-source-lines.ts`). */
  readonly traceIndex: number;
}

/** A `<style>` sheet's command in `UmlSource#source`: what the factory's trace ends on when the sheet is refused. */
export interface StyleTrace {
  /** The command's first line. */
  readonly opening: number;
  /** The lines of a multi-line command, `<style>` and `</style>` included; none for a command of one line. */
  readonly block: readonly DataLine[];
  /** The command's last line, where the trace ends for an error at no line. */
  readonly end: number;
}

/**
 * `PSystemCommandFactory#traceUpTo` for an error at line `sheetLine` of the sheet: the trace is cut after its LAST
 * entry at the error's position in the same file, which a loop or a split line can put after the faulty entry itself.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/PSystemCommandFactory.java:239-247
 */
export function traceUpTo({ block, end }: StyleTrace, sheetLine: number): number {
  const error = block[sheetLine + 1]?.line.getLocation();
  if (error === undefined) return end;
  const atError = block.filter(({ line }) => {
    const location = line.getLocation();
    return location?.getPosition() === error.getPosition() && location.getDescription() === error.getDescription();
  });
  return atError.at(-1)?.traceIndex ?? end;
}

export class StyleAndSkinparamCollector {
  readonly styles: string[] = [];
  /** G2 N39: parallel to {@link styles} -- see `PreprocessorResult
   *  .stylePositions`'s doc comment. */
  readonly stylePositions: (number | undefined)[] = [];
  /** sie T15: parallel to {@link styles} -- see `PreprocessorResult.styleLinePositions`'s doc comment. */
  readonly styleLinePositions: ((number | undefined)[] | undefined)[] = [];
  /** Parallel to {@link styles} -- see `PreprocessorResult.styleTraces`. */
  readonly styleTraces: StyleTrace[] = [];
  readonly skinparam = new Map<string, string>();
  /** mission skin-file-loading Batch 1: see `PreprocessorResult.skin`'s
   *  own doc comment. Last `skin <name>` line in the document wins: each
   *  `CommandSkin` replaces the default skin (`TitledDiagram.java:180`). */
  skin: string | undefined;
  /** unwind2-S8: every `skin <name>` line, in document order -- see
   *  `PreprocessorResult.skinDirectives`. */
  readonly skinDirectives: SkinDirective[] = [];
  /**
   * cdd4-T7b: the DECLARATION ORDER of the two streams, which the maps above
   * lose -- each key's last assignment and each `<style>` block's opening, on
   * one counter. Upstream applies both to one `StyleBuilder` in document
   * order (`SkinParam#setParam` converts a skinparam and mutes the style
   * immediately, `SkinParam.java:227-234`; a `<style>` block mutes it where
   * it is dispatched), so a later skinparam beats an earlier `<style>`
   * declaration of the same property -- which matters once `!theme` puts a
   * theme's `<style>` ahead of the document's own skinparams. Read by
   * `style-skinparam-segments.ts`.
   */
  readonly skinparamOrder = new Map<string, number>();
  /** Parallel to {@link styles}: each block's place on the same counter. */
  readonly styleOrder: number[] = [];
  /**
   * T1e: EVERY skinparam assignment in document order -- unlike
   * {@link skinparam}, which keeps a key's last value only -- each with the
   * document line of the command that executes it. See
   * `PreprocessorResult.skinparamAssignments`.
   */
  readonly skinparamAssignments: SkinparamAssignment[] = [];

  private sequence = 0;
  /** The open `<style>` block's lines, its opening line first; empty while none is open. */
  private styleBlock: DataLine[] = [];

  /**
   * `notAnOpening`: a `<style>` line no `</style>` (nor second `<style>`)
   * closes before the end of the block, found by a first pass
   * ({@link unclosedStyleOpening}). Upstream's `CommandStyleMultilinesCSS`
   * never accepts it -- the multi-line command looks for its `END` up to the
   * end of the diagram (`CommandMultilines2`) -- so the line and every line
   * after it stay in the body, where each engine's own commands meet them
   * (`PSystemCommandFactory#getSyntaxErrorMessage`, upstream 96380842043).
   */
  constructor(private readonly notAnOpening?: StringLocated) {}
  /**
   * Upstream's `SkinLoader#context` (`SkinLoader.java:56`): the stack of
   * enclosing `NAME {` scopes inside a `skinparam` block. Non-empty exactly
   * while a block is open, at any depth. An entry's key is the whole stack
   * concatenated plus the entry name (`getFullParam()`, `:70-76`).
   */
  private readonly skinparamStack: string[] = [];
  /**
   * `EmbeddedDiagram#createAndSkip`'s `nested` counter
   * (`EmbeddedDiagram.java:100`): how many `{{` embeds enclose the current
   * line. Upstream never dispatches an embed's lines as outer commands -- the
   * enclosing multiline command (a `[ ... ]` description, a note, a class
   * body) consumes them as display text, and `createAndSkip`
   * (`EmbeddedDiagram.java:97-114`, reached from `BodyEnhanced2.java:91-94`)
   * hands them to the nested diagram's own `BlockUml`. So a `skinparam` or
   * `<style>` inside `{{ }}` styles the nested diagram only; hoisting it made
   * the embed's `BackgroundColor` the OUTER document's (dezobu-62-vuzu421,
   * rozugu-82-pera583).
   */
  private embeddedNested = 0;
  /**
   * The document line of the open `skinparam ... {` block's opening line:
   * `CommandSkinParamMultilines` executes the whole block as ONE command
   * (`CommandSkinParamMultilines.java:90-102`, `SkinLoader#execute`), so
   * every entry of the block sits at the opening line.
   */
  private skinparamBlockPosition: number | undefined;

  /**
   * True when the line was consumed (it is not a diagram-body line).
   * `position` is the line's place in the DOCUMENT (`preprocessor.ts
   * #resultOf`), recorded for a `<style>` opening as its `stylePositions`
   * entry.
   */
  accept(entry: DataLine): boolean {
    const { line, position } = entry;
    const raw = line.getString();
    const trimmed = raw.trim();

    if (this.styleBlock.length > 0) return this.collectStyleLine(entry, trimmed);

    if (this.skinparamStack.length > 0) return this.collectSkinparamBlockEntry(trimmed);

    if (this.embeddedNested > 0 || embeddedOpenerOf(raw) !== null) {
      this.skipEmbedded(raw);
      return false;
    }

    const singleLine = RE_STYLE_SINGLE_LINE.exec(trimmed);
    if (singleLine !== null) {
      this.pushStyle(singleLine[1]!, entry);
      return true;
    }
    if (RE_STYLE_OPEN.test(trimmed) && line !== this.notAnOpening) {
      this.styleBlock = [entry];
      this.stylePositions.push(position);
      this.styleOrder.push(this.sequence++);
      return true;
    }
    if (this.importStyle(trimmed, entry)) return true;
    const skinMatch = RE_SKIN_LINE.exec(trimmed);
    if (skinMatch !== null) {
      this.skin = skinMatch[1]!;
      this.skinDirectives.push({ name: this.skin, position, traceIndex: entry.traceIndex });
      return true;
    }
    return this.openSkinparam(trimmed, position);
  }

  /**
   * `CommandStyleImport#executeArg` (java:99-125): load the sheet `PATH` names
   * and merge it into the styles at this line. Only the internal `/skin/`
   * resource answers here (`getInputStreamForStyle`): a browser-safe library
   * has no file system or fetch for the file and URL forms. An unreadable path
   * is the jar's `Cannot read: <path>` command error (java:116-117); the line
   * is left in the body, where the engine refuses it as an unknown command.
   */
  private importStyle(trimmed: string, entry: DataLine): boolean {
    const match = RE_STYLE_IMPORT.exec(trimmed);
    if (match === null) return false;
    const sheet = getInputStreamForStyle(match[1]!);
    if (sheet === undefined || sheet.length === 0) return false;
    this.pushStyle(sheet, entry);
    return true;
  }

  /** One complete sheet, at this line's place on the declaration counter. */
  private pushStyle(sheet: string, { position, traceIndex }: DataLine): void {
    this.styles.push(sheet);
    this.styleTraces.push({ opening: traceIndex, block: [], end: traceIndex });
    this.styleLinePositions.push(undefined);
    this.stylePositions.push(position);
    this.styleOrder.push(this.sequence++);
  }

  /** Once every line was offered: the opening line of the block still open, if any. */
  unclosedStyleOpening(): StringLocated | undefined {
    return this.styleBlock[0]?.line;
  }

  private collectStyleLine(entry: DataLine, trimmed: string): boolean {
    this.styleBlock.push(entry);
    if (RE_STYLE_CLOSE.test(trimmed)) {
      // `<style>`-block content IS macro/`$variable`-substituted upstream
      // (jar-verified: `!$ACCENT="1a66c2"` + `<style>...BackgroundColor
      // $ACCENT...` renders #1A66C2). CommandStyleMultilinesCSS dispatches over
      // the post-substitution stream, same as skinparam -- NOT verbatim.
      // @see ~/git/plantuml/.../tim/TContext.java#addPlain
      const sheet = this.styleBlock.slice(1, -1);
      this.styles.push(sheet.map(({ line }) => line.getString()).join('\n'));
      this.styleLinePositions.push(sheet.map(({ position }) => position));
      const opening = this.styleBlock[0]!.traceIndex;
      this.styleTraces.push({ opening, block: this.styleBlock, end: entry.traceIndex });
      this.styleBlock = [];
    }
    return true;
  }

  /**
   * One line inside a `skinparam ... { }` block, using upstream's own model:
   * a CONTEXT STACK. `SkinLoader#execute` (`SkinLoader.java:78-110`) pushes
   * `group1` on a `NAME {` line, pops on a bare `}`, and keys every entry as
   * `getFullParam() + NAME` — the whole stack concatenated. Nesting is
   * therefore unbounded and uniform; there is no special case for a
   * stereotype scope.
   *
   * This replaces an ad-hoc TWO-level model (an element selector plus one
   * nested `<<stereo>>` scope). That model had no representation for a third
   * level, so `skinparam database { border { color grey } }` left the block
   * one `}` early and LEAKED `BackgroundColor yellow`, `Font {`, `Color …`
   * and the trailing braces into `source.lines`, where the class parser then
   * refused them (`class/daxeno-00-kasu166`).
   *
   * The stereotype behaviour it did encode is preserved, because upstream
   * encodes it one level down instead: `SkinParam#cleanForKeySlow`
   * (`SkinParam.java:283-300`) strips every `<<x>>` out of the assembled key
   * and re-appends it at the END. So `object` + `<<Foo1>>` + `FontSize` keys
   * as `objectfontsize<<foo1>>`, exactly as before — see {@link cleanSkinKey}.
   */
  private collectSkinparamBlockEntry(trimmed: string): boolean {
    if (RE_SKINPARAM_BLOCK_CLOSE.test(trimmed)) {
      this.skinparamStack.pop();
      return true;
    }
    const opener = RE_SKINPARAM_NESTED_OPEN.exec(trimmed);
    if (opener !== null) {
      this.skinparamStack.push(opener[1]!.trim());
      return true;
    }
    const entry = RE_SKINPARAM_BLOCK_ENTRY.exec(trimmed);
    if (entry !== null) {
      const key = this.skinparamStack.join('') + entry[1]!.trim();
      this.setSkinparam(cleanSkinKey(key), entry[2]!.trim(), this.skinparamBlockPosition, 'block');
    }
    return true;
  }

  /**
   * `EmbeddedDiagram#createAndSkip`'s loop (`EmbeddedDiagram.java:101-110`):
   * any `{{`-typed line opens one more level, a line that `trim2`s to `}}`
   * closes one. The line itself stays diagram content.
   */
  private skipEmbedded(raw: string): void {
    if (embeddedOpenerOf(raw) !== null) this.embeddedNested++;
    else if (embeddedCloserOf(raw)) this.embeddedNested--;
  }

  /** Block-open forms are tested before the single-line form, which would
   *  otherwise capture `{` as the parameter name. */
  private openSkinparam(trimmed: string, position: number | undefined): boolean {
    if (RE_SKINPARAM_BLOCK_OPEN.test(trimmed)) {
      this.skinparamBlockPosition = position;
      this.skinparamStack.push('');
      return true;
    }
    const selectorBlock = RE_SKINPARAM_SELECTOR_BLOCK_OPEN.exec(trimmed);
    if (selectorBlock !== null) {
      this.skinparamBlockPosition = position;
      this.skinparamStack.push((selectorBlock[1] ?? '').trim() + (selectorBlock[2] ?? ''));
      return true;
    }
    const single = RE_SKINPARAM_LINE.exec(trimmed);
    if (single !== null) {
      this.setSkinparam(cleanSkinKey(single[1]!.trim()), single[2]!.trim(), position, 'line');
      return true;
    }
    return false;
  }

  private setSkinparam(key: string, value: string, position: number | undefined, form: SkinparamForm): void {
    this.skinparam.set(key, value);
    const order = this.sequence++;
    this.skinparamOrder.set(key, order);
    this.skinparamAssignments.push({ key, value, position, order, form });
  }
}

/**
 * Offers every line to a collector; the lines it does not consume are the
 * body. An unclosed `<style>` is no style command, so a second pass collects
 * again with that opening left in the body (see the constructor).
 */
export function collectStylesAndSkinparams(data: readonly DataLine[]): {
  readonly collector: StyleAndSkinparamCollector;
  readonly kept: readonly DataLine[];
} {
  const first = new StyleAndSkinparamCollector();
  const kept = data.filter((entry) => !first.accept(entry));
  const unclosed = first.unclosedStyleOpening();
  if (unclosed === undefined) return { collector: first, kept };
  const second = new StyleAndSkinparamCollector(unclosed);
  return { collector: second, kept: data.filter((entry) => !second.accept(entry)) };
}
