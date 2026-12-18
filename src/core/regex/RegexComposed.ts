/**
 * `RegexComposed` -- the base of the composite nodes: it concatenates its children's sources, counts their groups
 * and, as a root, compiles and runs the whole pattern.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/regex/RegexComposed.java:46-120
 */
import { Lazy } from '../Lazy.js';
import type { IRegex } from './IRegex.js';
import { compileInternal, toJsPattern } from './Pattern2.js';
import { RegexResult } from './RegexResult.js';

/**
 * The runs no grammar reads past their first characters. Blanks: none wants more than two in a row (`[%s]+` beside
 * `[%s]+`), and no piece tells one blank from another. Dashes: an arrow body is `-+`, twice in one link
 * (`CommandLinkStateCommon.java`), and a separator is at most `---`. `regex-run-cut.test.ts` holds every grammar to it.
 */
const LONG_RUN = new Lazy<RegExp>(() => new RegExp(toJsPattern('([%s]{8})[%s]+|(-{8})-+'), 'gu'));

/**
 * Whether `s` cannot match, decided on `s` with its long runs cut. Grammars set up to ten optional blank runs side by
 * side (`CommandFactoryNoteOnEntity.java:128-172`), so a run of N blanks before a stray character is tried in about N^7
 * ways: 100 blanks take 20 s. What matches a long run matches the cut one, so only `false` is answered early, as
 * `RegexConcat#match` does with its fox signature (`RegexConcat.java:133-151`). Port-only: Java has the same cost.
 */
function cannotMatch(pattern: RegExp, s: string): boolean {
  const cut = cutLongRuns(s);
  return cut !== s && !pattern.test(cut);
}

/**
 * The last line {@link cutLongRuns} read: a factory tries some 60 patterns on one line in a row.
 *
 * Code review: one entry for the whole module, and it keeps that line alive until the next one is read. It is safe
 * because matching is synchronous and the entry is checked against its line. Revisit if matching ever spans an `await`.
 */
let lastCut = { line: '', cut: '' };

/** `s` with each long run of blanks or dashes cut to eight characters. */
function cutLongRuns(s: string): string {
  if (lastCut.line !== s) lastCut = { line: s, cut: s.replace(LONG_RUN.get(), '$1$2') };
  return lastCut.cut;
}

export abstract class RegexComposed implements IRegex {
  private readonly parts: readonly IRegex[];
  private compiled: RegExp | undefined = undefined;

  /** @see RegexComposed.java:77-79 */
  constructor(...partial: IRegex[]) {
    this.parts = [...partial];
  }

  abstract getPatternAsString(): string;

  /** @see RegexComposed.java:49 */
  protected partials(): readonly IRegex[] {
    return this.parts;
  }

  /** `Pattern2.cmpile`, once. @see RegexComposed.java:54-67 */
  private getPattern(): RegExp {
    this.compiled ??= compileInternal(this.getPatternAsString());
    return this.compiled;
  }

  /** @see RegexComposed.java:80-84 */
  fillPartialMatch(it: Iterator<string | undefined>, result: RegexResult): void {
    for (const r of this.parts) r.fillPartialMatch(it, result);
  }

  /** @see RegexComposed.java:86-92 */
  count(): number {
    let cpt = this.getStartCount();
    for (const r of this.parts) cpt += r.count();

    return cpt;
  }

  /** @see RegexComposed.java:94-96 */
  protected getStartCount(): number {
    return 0;
  }

  /** `Matcher#find`, then the one result every node fills through `fillPartialMatch`. @see RegexComposed.java:98-108 */
  matcher(s: string): RegexResult | undefined {
    const pattern = this.getPattern();
    if (cannotMatch(pattern, s)) return undefined;

    const m = pattern.exec(s);
    if (m === null) return undefined;

    const result = RegexResult.create();
    this.fillPartialMatch(m.slice(1).values(), result);
    return result;
  }

  /** `Pattern2#find`. @see RegexComposed.java:110-112 */
  match(s: string): boolean {
    const pattern = this.getPattern();
    return !cannotMatch(pattern, s) && pattern.test(s);
  }
}
