/**
 * The messages of the parser that more than one of its part files raises. A leaf module: the grammar parts
 * import it, and it imports none of them (review A5: it sat in `PyParser-simple.ts`, which
 * `PyParser-expressions.ts` imports and which imports it back).
 *
 * Written inline at each `throw` in sanskrit/PyParser.java at b066ee08c: :192 and :1189, :304 and :311,
 * :1069 to :1166, :1125 and :1144.
 */
export const MSG_STARRED = 'starred expressions are not supported';
export const MSG_DICT_UNPACKING = 'dictionary unpacking is not supported';
export const MSG_ASYNC = notSupported('async');
export const MSG_FINALLY = notSupported('finally');
export const MSG_WALRUS = 'the walrus operator is not supported';

/** The `'<word>' is not supported` error text (PyParser.java writes it inline per keyword). */
export function notSupported(word: string): string {
  return `'${word}' is not supported`;
}
