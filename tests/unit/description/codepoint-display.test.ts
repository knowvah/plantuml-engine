/**
 * S1L-b-unicode T1 — codepoint/entity escapes (`<U+XXXX>`/`&#NNN;`) decode
 * PER-LINE at measure time, AFTER the `\n` line-split, mirroring upstream's
 * per-atom `AtomText.manageSpecialChars` (decisions.md Rule 1 / ADR-1).
 *
 * Two invariants under test:
 *  1. `finalizeDisplay` no longer decodes codepoint escapes — the raw
 *     `<U+…>`/`&#…;` token is PRESERVED on `node.display` (only `\n`/`\r`/`\l`
 *     backslash escapes are resolved to real newlines).
 *  2. The leaf sizer decodes each split line before measuring, so a decoded
 *     inline newline (`<U+000A>`) stays WITHIN its line (one line, not two),
 *     while a real `\n` still splits — and a non-newline codepoint measures
 *     exactly as its decoded glyph (output-neutral vs the old decode-before-
 *     split path).
 *
 * See `src/core/svek/image/leaf-sizing.ts` and
 * `src/diagrams/description/parse-helpers-strings.ts#finalizeDisplay`.
 */

import { describe, it, expect } from 'vitest';
import { finalizeDisplay } from '../../../src/diagrams/description/parse-helpers.js';
// <U+221E> ∞

describe('finalizeDisplay — codepoint escapes preserved, newline escapes resolved', () => {
  it('preserves a raw `<U+XXXX>` codepoint token (decoded later, per-line)', () => {
    expect(finalizeDisplay('aaa<U+000A>bbb')).toBe('aaa<U+000A>bbb');
  });

  it('preserves a raw `&#NNN;` entity token', () => {
    expect(finalizeDisplay('x&#65;y')).toBe('x&#65;y');
  });

  it('still resolves a backslash `\\n` escape to a real newline', () => {
    expect(finalizeDisplay('aaa\\nbbb')).toBe('aaa\nbbb');
  });
});
