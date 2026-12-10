/**
 * The character predicates and case mappings `Methods` uses for `str`
 * (`upper`, `lower`, `title`, `capitalize`, `swapcase`, `isalpha`, ...), split
 * from `Methods.ts` (D1, D4).
 *
 * The JDK predicates `Character.isUpperCase` etc. are the Unicode properties
 * of the same names, so they are `\p{...}` classes here; `Character.getType`
 * tests are general categories. A JS engine ships its own Unicode version
 * (Node 26: 17.0) and JDK 21 ships 15.0, so a character assigned after 15.0
 * is classified by the engine in use: no library can pin this, and the Java
 * result moves with the JDK the jar runs on in the same way.
 *
 * `String.toUpperCase(Locale.ROOT)` and `toLowerCase(Locale.ROOT)` are
 * `String.prototype.toUpperCase`/`toLowerCase` (both full SpecialCasing
 * mappings, locale-independent).
 *
 * @see sanskrit/Methods.java:429-490 at b066ee08c
 */
import { PyStr } from './PyStr.js';

const UPPERCASE = /^\p{Uppercase}$/u;
const LOWERCASE = /^\p{Lowercase}$/u;
const TITLECASE = /^\p{Lt}$/u;
const LETTER = /^\p{L}$/u;
const DIGIT = /^\p{Nd}$/u;
/** The code points below this are answered from a table. */
const ASCII_LIMIT = 128;

/** The answer of `re` for each code point below {@link ASCII_LIMIT}, computed with `re` itself. */
function asciiTable(re: RegExp): readonly boolean[] {
  return Array.from({ length: ASCII_LIMIT }, (_, cp) => re.test(String.fromCodePoint(cp)));
}

/** `re` on `cp`, from `table` (built by {@link asciiTable} from the same `re`) for an ASCII code point. */
function classify(re: RegExp, table: readonly boolean[], cp: number): boolean {
  return cp >= 0 && cp < ASCII_LIMIT ? table[cp] === true : re.test(String.fromCodePoint(cp));
}

const UPPERCASE_ASCII = asciiTable(UPPERCASE);
const LOWERCASE_ASCII = asciiTable(LOWERCASE);
const TITLECASE_ASCII = asciiTable(TITLECASE);
const LETTER_ASCII = asciiTable(LETTER);
const DIGIT_ASCII = asciiTable(DIGIT);

/** `Character.getType` is NON_SPACING_MARK, ENCLOSING_MARK, FORMAT, MODIFIER_LETTER or MODIFIER_SYMBOL. */
const CASE_IGNORABLE_TYPE = /^[\p{Mn}\p{Me}\p{Cf}\p{Lm}\p{Sk}]$/u;

/**
 * `Character.toTitleCase(cp)` where it differs from the upper case: the
 * digraphs DŽ, LJ, NJ, DZ (three code points each, all titled to the
 * capital-small form) and the Georgian Mkhedruli letters, which are their own
 * title case although their upper case is Mtavruli. Measured on JDK 21.0.1
 * over every code point whose upper case is one code point; a code point not
 * listed titles to its upper case.
 *
 * Each entry is `[first, last, title of first, step]`: the titles of
 * `first..last` are `title` for the digraph triples (step 0) and `cp` itself
 * for the Georgian ranges (step 1).
 *
 * @see sanskrit/Methods.java:473-476 at b066ee08c
 */
const TITLE_EXCEPTIONS: readonly (readonly [number, number, number, number])[] = [
  [0x1c4, 0x1c6, 0x1c5, 0],
  [0x1c7, 0x1c9, 0x1c8, 0],
  [0x1ca, 0x1cc, 0x1cb, 0],
  [0x1f1, 0x1f3, 0x1f2, 0],
  [0x10d0, 0x10fa, 0x10d0, 1],
  [0x10fd, 0x10ff, 0x10fd, 1],
];

/** Java `Character.isDigit(int)`. */
export function isDigit(cp: number): boolean {
  return classify(DIGIT, DIGIT_ASCII, cp);
}

/** Java `Character.isLetter(int)`. */
export function isLetter(cp: number): boolean {
  return classify(LETTER, LETTER_ASCII, cp);
}

/** Java `Character.isLetterOrDigit(int)`. */
export function isLetterOrDigit(cp: number): boolean {
  return isLetter(cp) || isDigit(cp);
}

/** Java `Character.isUpperCase(int)`. */
export function isUpperCase(cp: number): boolean {
  return classify(UPPERCASE, UPPERCASE_ASCII, cp);
}

/** Java `Character.isLowerCase(int)`. */
export function isLowerCase(cp: number): boolean {
  return classify(LOWERCASE, LOWERCASE_ASCII, cp);
}

/** Java `Character.isTitleCase(int)`. */
export function isTitleCase(cp: number): boolean {
  return classify(TITLECASE, TITLECASE_ASCII, cp);
}

/**
 * Java `Character.toTitleCase(int)` for a code point whose upper case is
 * `upper`.
 */
function simpleTitle(cp: number, upper: number): number {
  for (const [first, last, title, step] of TITLE_EXCEPTIONS) {
    if (cp >= first && cp <= last) return step === 0 ? title : cp;
  }
  return upper;
}

/**
 * @see sanskrit/Methods.java:429-431 at b066ee08c
 */
export function isCased(cp: number): boolean {
  return isUpperCase(cp) || isLowerCase(cp) || isTitleCase(cp);
}

/**
 * @see sanskrit/Methods.java:433-444 at b066ee08c
 */
export function isCaseIgnorable(cp: number): boolean {
  if (CASE_IGNORABLE_TYPE.test(String.fromCodePoint(cp))) return true;
  return cp === 0x27 || cp === 0x2e || cp === 0x3a || cp === 0xb7 || cp === 0x2019;
}

/** The cased-ness of the first character before `i` that is not case-ignorable (Methods.java:451-459). */
function casedBefore(s: string, i: number): boolean {
  for (let j = i; j > 0;) {
    const p = PyStr.cpBefore(s, j);
    j -= PyStr.cpSize(p);
    if (isCaseIgnorable(p)) continue;
    return isCased(p);
  }
  return false;
}

/** The cased-ness of the first character after `i` that is not case-ignorable (Methods.java:460-468). */
function casedAfter(s: string, i: number): boolean {
  for (let j = i + 1; j < s.length;) {
    const q = PyStr.cpAt(s, j);
    j += PyStr.cpSize(q);
    if (isCaseIgnorable(q)) continue;
    return isCased(q);
  }
  return false;
}

/**
 * The lower case of the character at `i`, with the final sigma rule, which
 * looks at the characters around.
 *
 * @see sanskrit/Methods.java:446-470 at b066ee08c
 */
export function lowerAt(s: string, i: number): string {
  const cp = PyStr.cpAt(s, i);
  if (cp !== 0x3a3) return PyStr.ofCp(cp).toLowerCase();
  return casedBefore(s, i) && !casedAfter(s, i) ? 'ς' : 'σ';
}

/**
 * The title case of a character: the full mapping, whose upper case that
 * changes the length is only capital in its first cased letter.
 *
 * @see sanskrit/Methods.java:472-490 at b066ee08c
 */
export function titleOf(cp: number): string {
  const up = PyStr.ofCp(cp).toUpperCase();
  if (PyStr.cpCount(up) === 1) return PyStr.ofCp(simpleTitle(cp, PyStr.cpAt(up, 0)));
  const sb: string[] = [];
  let seen = false;
  for (let i = 0; i < up.length;) {
    const c = PyStr.cpAt(up, i);
    i += PyStr.cpSize(c);
    if (seen) sb.push(PyStr.ofCp(c).toLowerCase());
    else PyStr.appendCp(sb, c);
    if (isCased(c)) seen = true;
  }
  return sb.join('');
}
