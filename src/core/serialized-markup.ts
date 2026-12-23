/**
 * serialized-markup.ts -- edits the attributes of an already serialized SVG body, and nothing else of it.
 *
 * Upstream formats a number and maps a colour as it draws them (`klimt/drawing/svg/SvgGraphics.java:540-542`,
 * `klimt/drawing/svg/DriverRectangleSvg.java:90-104`), so a text or a tooltip that reads `x="10"` is never a coordinate.
 * Every pass over a finished body goes through {@link editAttributes}.
 */

/** What ends a start tag, or opens an attribute value. */
const TAG_BREAK_RE = /[">]/g;
const TAG_NAME_START_RE = /[A-Za-z]/;
const COMMENT_OPEN = '<!--';
const COMMENT_CLOSE = '-->';

/** Where the start tag that opens at `at` ends, `>` included, or -1. An attribute value may hold `>`, never `"`. */
function startTagEnd(markup: string, at: number): number {
  TAG_BREAK_RE.lastIndex = at;
  for (let found = TAG_BREAK_RE.exec(markup); found !== null; found = TAG_BREAK_RE.exec(markup)) {
    if (found[0] === '>') return TAG_BREAK_RE.lastIndex;
    const valueEnd = markup.indexOf('"', TAG_BREAK_RE.lastIndex);
    if (valueEnd === -1) return -1;
    TAG_BREAK_RE.lastIndex = valueEnd + 1;
  }
  return -1;
}

/** Where the scan resumes after the `<` at `at`, which opens no start tag: past a comment, else past the `<`. */
function afterNonTag(markup: string, at: number): number {
  if (!markup.startsWith(COMMENT_OPEN, at)) return at + 1;
  const close = markup.indexOf(COMMENT_CLOSE, at);
  return close === -1 ? markup.length : close + COMMENT_CLOSE.length;
}

/**
 * Applies `edit` to every start tag of `markup`, and leaves text, end tags and comments alone.
 *
 * One left-to-right scan, linear in `markup`: an unclosed tag ends it.
 */
export function inTags(markup: string, edit: (tag: string) => string): string {
  // Code review: CDATA, single-quoted values and unterminated tags are not handled; no serialized body holds one.
  // Revisit if a producer emits raw markup.
  // Code review: this scan also runs on unscaled documents, at up to twice the cost of a bare replace. Revisit if
  // profiling shows it on large bodies.
  const out: string[] = [];
  let copied = 0;
  for (let at = markup.indexOf('<'); at !== -1; at = markup.indexOf('<', at)) {
    if (!TAG_NAME_START_RE.test(markup.charAt(at + 1))) {
      at = afterNonTag(markup, at);
      continue;
    }
    const end = startTagEnd(markup, at);
    if (end === -1) break;
    out.push(markup.substring(copied, at), edit(markup.substring(at, end)));
    copied = end;
    at = end;
  }
  out.push(markup.substring(copied));
  return out.join('');
}

/** One whole attribute. The match consumes the value, so what a value holds is never read as an attribute. */
const ATTRIBUTE_RE = /\s([\w:-]+)="([^"]*)"/g;

/**
 * Hands every attribute of every start tag of `markup` to `edit`, which answers its new value or `undefined` to leave
 * it. Both values are as serialized: already escaped, and not escaped again. `next` is the rest of the tag after it.
 */
export function editAttributes(
  markup: string,
  edit: (name: string, value: string, next: string) => string | undefined,
): string {
  return inTags(markup, (tag) =>
    tag.replace(ATTRIBUTE_RE, (match: string, name: string, value: string, at: number) => {
      const edited = edit(name, value, tag.slice(at + match.length));
      return edited === undefined ? match : match.slice(0, -(value.length + 1)) + edited + '"';
    }),
  );
}
