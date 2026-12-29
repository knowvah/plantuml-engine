/**
 * LaTeX label parsing, sizing, and rendering utilities.
 *
 * Labels in PlantUML can embed LaTeX math expressions inside
 * `<latex>…</latex>` tags.  These helpers parse such labels into spans,
 * size expressions by JLaTeXMath's `TeXIcon` rule (`latex-metrics.ts`), and
 * render them to SVG `<foreignObject>` containing KaTeX MathML.
 */

import katex from 'katex';
import { attrs, foreignObject } from './svg.js';
import { toBase64 } from './klimt/sprite/png-encoder.js';
import { measureTeXIcon } from './latex-metrics.js';
import { KATEX_MACROS } from './latex-metrics/katex-glyphs.js';

// ---------------------------------------------------------------------------
// measureLatex
// ---------------------------------------------------------------------------

/** The commands whose braced argument is parsed in text mode (`ignoreWhiteSpace` false) by JLaTeXMath. */
const TEXT_MODE_COMMANDS = /^\\(?:text|textrm|textit|textbf|textsf|texttt|textnormal|mbox)\s*\{/;

/**
 * JLaTeXMath's `TeXParser#parse`, `'$'` arm (1.0.7, bytecode `TeXParser.parse`, the `bipush 36` case): the character
 * is consumed, and `getDollarGroup` runs only `if (!ignoreWhiteSpace)`, i.e. in a text-mode argument. A formula
 * starts in math mode, where `ignoreWhiteSpace` is true, so a `$` is skipped there: `set $x$ and $i$` is `set x and
 * i`. KaTeX instead rejects it ("Can't use function '$' in math mode"). Escaped `\$` and a `$` inside a text-mode
 * command's braces are kept, which KaTeX reads as JLaTeXMath does.
 */
export function stripMathModeDollars(expr: string): string {
  if (!expr.includes('$')) return expr;
  let out = '';
  let textDepth = 0; // brace depth of the innermost open text-mode group, 0 when none
  let depth = 0;
  const textOpen: number[] = [];
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i]!;
    if (ch === '\\') {
      const command = TEXT_MODE_COMMANDS.exec(expr.slice(i));
      if (command !== null) {
        out += command[0];
        i += command[0].length - 1;
        depth++;
        textOpen.push(depth);
        textDepth = depth;
      } else {
        out += ch + (expr[i + 1] ?? '');
        i++;
      }
      continue;
    }
    if (ch === '{') depth++;
    if (ch === '}') {
      if (textOpen.at(-1) === depth) {
        textOpen.pop();
        textDepth = textOpen.at(-1) ?? 0;
      }
      depth--;
    }
    if (ch === '$' && textDepth === 0) continue;
    out += ch;
  }
  return out;
}

/**
 * The size of the image upstream draws for a LaTeX expression: JLaTeXMath's
 * `TeXIcon` dimensions for display style at size 20 with unit insets
 * (`math/TeXIconBuilder.java:52-73`), which `AtomMath#calculateDimensionSlow`
 * (`klimt/creole/atom/AtomMath.java:64-71`) reports at scale 1. The box is
 * typeset by JLaTeXMath's rules over KaTeX's parse tree and glyph metrics
 * (`latex-metrics.ts`). A `<latex>…</latex>` wrapper is stripped first.
 */
export function measureLatex(raw: string): { width: number; height: number } {
  // Not trimmed: JLaTeXMath ignores math-mode white space itself, and a
  // trailing `\ ` (a control space, `AsciiMath` of a lone `\ `) is a glyph-less
  // 0.333 em box that `trim()` would turn into a bare `\`.
  const expr = stripMathModeDollars(raw.replace(/^<latex>([\s\S]*?)<\/latex>$/i, '$1'));
  const { width, height } = measureTeXIcon(expr);
  return { width, height };
}

// ---------------------------------------------------------------------------
// renderLatexMathML
// ---------------------------------------------------------------------------

/**
 * Render a LaTeX expression to an SVG `<foreignObject>` containing KaTeX
 * MathML output.
 *
 * @param expr   - LaTeX expression string.  `<latex>` / `</latex>` wrapper
 *                 tags are stripped automatically if present.
 * @param x      - Top-left x coordinate of the foreignObject.
 * @param y      - Top-left y coordinate of the foreignObject.
 * @param w      - Width of the foreignObject.
 * @param h      - Height of the foreignObject.
 * @param color  - Text fill color (applied as CSS `color` on the wrapper div).
 * @returns SVG string containing `<foreignObject …>…</foreignObject>`.
 */
export function renderLatexMathML(expr: string, x: number, y: number, w: number, h: number, color: string): string {
  // Strip <latex>…</latex> wrapper if present.
  const stripped = stripMathModeDollars(expr.replace(/^<latex>([\s\S]*?)<\/latex>$/i, '$1').trim());

  const mathml = katex.renderToString(stripped, {
    output: 'mathml',
    throwOnError: false,
    displayMode: true,
    macros: KATEX_MACROS,
  });

  // The foreignObject must contain an XHTML namespace wrapper for MathML to
  // render correctly in browsers.
  const divAttrs = attrs([
    ['xmlns', 'http://www.w3.org/1999/xhtml'],
    ['style', `display:flex;align-items:center;justify-content:center;width:100%;height:100%;color:${color}`],
  ] as const);
  const inner = '<div' + divAttrs + '>' + mathml + '</div>';

  return foreignObject(x, y, w, h, inner);
}

/**
 * Render a single `<latex>…</latex>` expression to a standalone, self-
 * contained `data:image/svg+xml;base64,...` image -- the drawable form
 * E2r/L2's creole `<latex>` atom needs (mirrors how `<img>`/`<$sprite>`
 * atoms already resolve to `{href, width, height}`, `creole-atoms.ts
 * #AtomImageResolver`; the jar's own `CommandCreoleLatex` similarly
 * rasterizes/vectorizes each expression to an embedded image rather than
 * emitting live `<text>` -- see `plans/e2r-creole/ledger.md`'s `<latex>`
 * entry for why this can never be BYTE-conformant against the jar's own
 * JLaTeXMath-rendered image bytes, only structurally present). Wraps
 * `renderLatexMathML`'s `<foreignObject>` (positioned at the origin, since
 * this builds its OWN standalone SVG document) in a plain `<svg>` root,
 * then base64-encodes the UTF-8 bytes via the same RFC 4648 encoder
 * `sprite-raster.ts` already uses for PNG data URIs (browser-safe, no
 * `Buffer`/`btoa`).
 */
export function renderLatexAsImage(expr: string, color: string): { href: string; width: number; height: number } {
  const { width, height } = measureLatex(expr);
  const body = renderLatexMathML(expr, 0, 0, width, height, color);
  const svgDoc = `<svg${attrs([
    ['xmlns', 'http://www.w3.org/2000/svg'],
    ['width', String(width)],
    ['height', String(height)],
  ])}>${body}</svg>`;
  const bytes = new TextEncoder().encode(svgDoc);
  return { href: `data:image/svg+xml;base64,${toBase64(bytes)}`, width, height };
}
