/**
 * renderer-color-override.ts -- per-entity inline `#color;line:..` parsing,
 * split out of `renderer-entity.ts` (already at the 500-line cap) so the note
 * renderer (`renderer-note.ts`) can share it without an import cycle. Pure
 * move: the code below is byte-identical to what lived in `renderer-entity.ts`.
 */
import type { Paint } from '../../core/paint.js';
import { colorOrNeutral, HColorSet } from '../../core/klimt/color/HColorSet.js';
import { parseColor } from '../../core/paint.js';

/** Per-entity inline color/style override (`#orange;line:blue`,
 *  `#line.dashed`) — mirrors upstream `Colors` (klimt/color/Colors.java)
 *  token parsing: `;`-separated tokens, a bare no-colon/no-dot token is the
 *  mainType (BACK, `ColorParser.simpleColor(ColorType.BACK)` —
 *  CommandCreateElementFull.java:119) color, `name:value` tokens set
 *  `line`/`text`/`back` (ColorType.getType strips the `.dashed` suffix
 *  before matching, so `line.dashed:x` — never emitted by upstream syntax
 *  — would still key on `line`), and a bare `line.dashed`/`line.dotted`/
 *  `line.bold` token (excluded from the color map since it contains a
 *  `.`) sets the line STYLE (`Colors.java:117-122`). `shadowing:` and
 *  `header`/`arrow` keys have no consumer in this renderer (undocumented
 *  gap — no reachable description fixture exercises them; see
 *  `ColorOverride`'s own doc comment). Named CSS colors (`orange`, `blue`),
 *  bare hex without a leading `#` (stripped by this function's own
 *  `data = raw.toLowerCase().replace(/#/g, '')`), and already-`#RRGGBB`
 *  values all flow as plain `Paint` strings into `back`/`line`/`text` and
 *  are resolved to the jar's canonical uppercase hex at SVG-emission time
 *  by `svg-graphics-core.ts`'s `fixColor`/`createSvgGradient` (G1c: the
 *  ~150-name `klimt/color/ColorTrieNode.ts` table; I2, T19 closed).
 *  `back` (only) is additionally run through `paint.ts#parseColor` (G1 I5h):
 *  a compound two-color token (`red|green`, `yellow\ffffff`) resolves to a
 *  {@link Paint} `Gradient`, which `EntityImageDescriptionPaint.backcolor`
 *  already accepts (the klimt draw path was always Paint-aware — only this
 *  parse site never produced one). `line`/`text` stay plain strings: no
 *  reachable fixture exercises a border or text gradient, and
 *  `FontConfiguration.color` is `string | null`, not `Paint`. */
export interface ColorOverride {
  back?: Paint;
  line?: string;
  text?: string;
  lineStyle?: 'dashed' | 'dotted' | 'bold';
}

/** The `line.<style>` a colour string names, in `Colors.java`'s own order. */
function lineStyleOf(data: string): ColorOverride['lineStyle'] {
  if (data.includes('line.dashed')) return 'dashed';
  if (data.includes('line.dotted')) return 'dotted';
  if (data.includes('line.bold')) return 'bold';
  return undefined;
}

/** One `key:value` token of a colour string, onto `result`. */
function applyKeyedToken(result: ColorOverride, name: string, value: string): void {
  const dotIdx = name.indexOf('.');
  const key = dotIdx === -1 ? name : name.slice(0, dotIdx);
  if (key !== 'line' && key !== 'text' && key !== 'back') return;
  // `map.put(key, set.getColorOrNull(value))` (`Colors.java:111-113`): a null still claims the key, so an
  // unparseable value clears an earlier one and the default draws (ucol T3b).
  if (HColorSet.instance().getColorOrNull(value) === undefined) delete result[key];
  else if (key === 'back') result.back = parseColor(value);
  else result[key] = value;
}

export function parseColorOverride(raw: string): ColorOverride {
  const data = raw.toLowerCase().replaceAll('#', '');
  const result: ColorOverride = {};
  for (const token of data.split(';')) {
    if (token.length === 0) continue;
    const colonIdx = token.indexOf(':');
    if (colonIdx === -1) {
      // G1 I5h: the bare (mainType/BACK) token may be a two-color gradient
      // (`red|green`, `yellow\ffffff`) -- upstream's `Colors.java` feeds
      // this same token straight into `ColorParser.simpleColor`, which
      // resolves through `HColorSet#getColorOrWhite` (gradient-aware,
      // klimt/color/HColorSet.java:107-119) exactly like a skinparam
      // background value already does (`skinparam.ts`'s `parseColor` call).
      // `Colors.java:103` reads it with the throwing `getColor`: `colorOrNeutral`'s doc.
      if (!token.includes('.')) result.back = parseColor(colorOrNeutral(token));
      continue;
    }
    applyKeyedToken(result, token.slice(0, colonIdx), token.slice(colonIdx + 1));
  }
  const lineStyle = lineStyleOf(data);
  if (lineStyle !== undefined) result.lineStyle = lineStyle;
  return result;
}
