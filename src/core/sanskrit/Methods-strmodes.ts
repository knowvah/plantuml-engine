/**
 * The int codes Java's `Methods` passes to its str helpers, named. A leaf module (no imports): `Methods-str.ts`
 * reads them while it loads, and `Methods-strutil.ts` sits on an import cycle through `Methods.ts`, so defining
 * them there left them unset when `Methods-strutil.ts` was imported first (module-load-order.test.ts).
 *
 * @see sanskrit/Methods.java:295-362 at b066ee08c
 */

/** The `mode` of `pad` (Java passes the int). @see sanskrit/Methods.java:295-313,657-659 at b066ee08c */
export const PAD_MODE = { LJUST: 0, RJUST: 1, CENTER: 2 } as const;

/** The `kind` of `allChars` (Java passes the int). @see sanskrit/Methods.java:333-362 at b066ee08c */
export const STR_KIND = { DIGIT: 0, ALPHA: 1, ALNUM: 2, SPACE: 3, UPPER: 4, LOWER: 5 } as const;
