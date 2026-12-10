/**
 * The str half of `Fmt`: `repr(str)` and the `ascii` escapes.
 *
 * @see sanskrit/Fmt.java:249-326 at b066ee08c
 */
import { SPACE } from './Fmt-spec.js';
import { PyStr } from './PyStr.js';

/** The chars Fmt.java:260-268 tests: backslash, `\n`, `\r`, `\t`, DEL. */
const BACKSLASH = 0x5c;
const LF = 0x0a;
const CR = 0x0d;
const TAB = 0x09;
const DEL = 0x7f;
/** The first code point past ASCII (Fmt.java:285 `cp < 0x80`). */
const ASCII_END = 0x80;
const LATIN1_END = 0x100;
const BMP_END = 0x10000;

/**
 * The general categories `Fmt.printable` refuses (Cc, Cf, Cs, Co, Cn, Zl, Zp, Zs: `Character.getType`'s CONTROL,
 * FORMAT, SURROGATE, PRIVATE_USE, UNASSIGNED, LINE_SEPARATOR, PARAGRAPH_SEPARATOR, SPACE_SEPARATOR). The JS
 * engine's Unicode data is newer than the JDK's (.agent-notes/ppp-T15.md).
 */
const NOT_PRINTABLE = /^[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}\p{Zl}\p{Zp}\p{Zs}]$/u;

/**
 * @see sanskrit/Fmt.java:293-310 at b066ee08c
 */
export function hexEscape(cp: number): string {
  const h = cp.toString(16);
  if (cp < LATIN1_END) return '\\x' + h.padStart(2, '0');
  if (cp < BMP_END) return '\\u' + h.padStart(4, '0');
  return '\\U' + h.padStart(8, '0');
}

/**
 * @see sanskrit/Fmt.java:312-326 at b066ee08c
 */
export function printable(cp: number): boolean {
  return cp === SPACE || !NOT_PRINTABLE.test(String.fromCodePoint(cp));
}

/** The escape of the code point `cp` inside a repr quoted by `quote` (Fmt.java:260-274). */
function reprChar(cp: number, quote: number): string {
  if (cp === quote || cp === BACKSLASH) return '\\' + PyStr.ofCp(cp);
  if (cp === LF) return '\\n';
  if (cp === CR) return '\\r';
  if (cp === TAB) return '\\t';
  if (cp < SPACE || cp === DEL) return hexEscape(cp);
  if (cp < DEL || printable(cp)) return PyStr.ofCp(cp);
  return hexEscape(cp);
}

/**
 * The repr of a str: quoted, with escapes.
 *
 * @see sanskrit/Fmt.java:251-277 at b066ee08c
 */
export function reprStr(s: string): string {
  const sq = s.includes("'");
  const dq = s.includes('"');
  const quote = sq && !dq ? '"' : "'";
  const sb: string[] = [quote];
  for (let i = 0; i < s.length;) {
    const cp = PyStr.cpAt(s, i);
    i += PyStr.cpSize(cp);
    sb.push(reprChar(cp, quote.charCodeAt(0)));
  }
  sb.push(quote);
  return sb.join('');
}

/**
 * The non-ASCII characters of `r`, which is already a repr, as escapes.
 *
 * @see sanskrit/Fmt.java:279-291 at b066ee08c
 */
export function asciiStr(r: string): string {
  const sb: string[] = [];
  for (let i = 0; i < r.length;) {
    const cp = PyStr.cpAt(r, i);
    i += PyStr.cpSize(cp);
    sb.push(cp < ASCII_END ? String.fromCharCode(cp) : hexEscape(cp));
  }
  return sb.join('');
}
