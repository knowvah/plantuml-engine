/**
 * swk planning tool: is the linear keyword matcher equal to `CommandSwimlane2`'s own pattern?
 *
 *   node plans/swimlane-keyword/measurements/matcher-equivalence.mjs
 *
 * `REF` is the literal port of `CommandSwimlane2.java:65-80`. Never time it on a long line: 10,000 spaces hang it.
 * `lin` is the prototype T3 ports. Compares both on every string of up to 6 tokens, then times `lin` on long lines.
 * Planning result, 2026-12-13: `cases 299593 bad 0`, every long line under 1 ms.
 * The shipped `matchSwimlane2` is not `lin` (journal rows 8 and 15): its gate is
 * `tests/unit/activity/swk-swimlane-dispatch.test.ts`.
 */
const C = String.raw`#\w+[-\\|/]?\w+`;
const REF = new RegExp(`^swimlane\\s+(?:(${C}))?\\s*([^|]+?)(?:\\s+as\\s+([^|]+))?$`, 'i');
const PIPE = new RegExp(`^\\|(?:(${C})\\|)?([^|]+)\\|([^|]+)?$`);
const HEAD = /^swimlane\s+(\S.*)$/i, COLOR = new RegExp(`^${C}`), FULL = new RegExp(`^${C}$`), AS = /\sas\s/i;
function splitColour(rest) {
  const c = COLOR.exec(rest)?.[0];
  if (c === undefined) return [undefined, rest];
  const tail = rest.slice(c.length).trimStart();
  if (tail !== '') return [c, tail];
  for (let n = c.length - 1; n >= Math.max(3, c.length - 3); n--) if (FULL.test(c.slice(0, n))) return [c.slice(0, n), c.slice(n)];
  return [undefined, rest];
}
function lin(line) {
  const rest = HEAD.exec(line)?.[1]; if (rest === undefined) return null;
  const [color, body] = splitColour(rest);
  if (body.includes('|')) return null;
  const at = body.search(AS);
  return at < 1 ? [color, body, undefined] : [color, body.slice(0, at).trimEnd(), body.slice(at + 4).trimStart()];
}
const ref = (l) => { const m = REF.exec(l); return m && [m[1], m[2], m[3]]; };
// exhaustive over short strings of a token alphabet
const A = ['#', 'a', 'as', ' ', '|', '-', 'b', ';'];
let n = 0, bad = 0; const gen = (s, d) => { const l = ('swimlane ' + s).trim(); n++; const r = JSON.stringify(ref(l)), x = JSON.stringify(lin(l)); if (r !== x && bad++ < 12) console.log(JSON.stringify(l), r, x); if (d) for (const t of A) gen(s + t, d - 1); };
gen('', 6); console.log('cases', n, 'bad', bad);
for (const s of ['swimlane ' + ' '.repeat(10000) + '|', 'swimlane ' + 'a as '.repeat(2500) + '|', 'swimlane #' + 'a'.repeat(10000), 'swimlane a' + ' '.repeat(10000) + '|', 'swimlane #' + 'a'.repeat(10000) + '|']) { const t = performance.now(); lin(s); console.log('lin', s.slice(0, 12), (performance.now() - t).toFixed(1)); }
for (const s of ['|#' + 'a'.repeat(10000), '|#' + 'a'.repeat(10000) + '|', '|' + 'a'.repeat(10000)]) { const t = performance.now(); PIPE.test(s); console.log('pipe', s.slice(0, 6), (performance.now() - t).toFixed(1)); }
