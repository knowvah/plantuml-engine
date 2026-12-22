/** Which `newpage` lines run as `CommandNewpage`: none inside a multi-line command (`CommandMultilines2.java:81-112`). */
import { describe, expect, it } from 'vitest';
import { newpageLines } from '../../../src/core/newpage-lines.js';

describe('newpageLines', () => {
  it('finds each newpage line, whatever its case and margins', () => {
    expect(newpageLines(['a', 'newpage', ' NewPage ', 'newpage title', 'b'])).toEqual([1, 2]);
  });

  it.each([
    ['a note', ['note as N', 'newpage', 'end note']],
    ['a note in braces', ['note left of A {', 'newpage', '}']],
    ['a note whose url holds a colon', ['note left of A [[http://x]]', 'newpage', 'endnote']],
    ['a legend', ['legend', 'newpage', 'end legend']],
    ['a class body', ['class A {', 'newpage', '}']],
    ['a class body whose brace stands alone', ['class A', '{', 'newpage', '}']],
    ['a [ ] description', ['component c [', 'newpage', ']']],
    ['a quoted description', ['usecase U as "', 'newpage', 'end"']],
    ['an embed', ['{{', 'newpage', '}}']],
    ['an embed that holds one', ['{{', '{{', 'newpage', '}}', 'newpage', '}}']],
  ])('skips one inside %s, and finds the one after it', (_name, block) => {
    expect(newpageLines([...block, 'newpage'])).toEqual([block.length]);
  });

  it.each([
    ['a one-line note', ['note left of A : text', 'newpage', 'end note']],
    ['a named note on one line', ['note "text" as N', 'newpage', 'end note']],
    ['a note nothing closes', ['note as N', 'newpage']],
    ['an embed nothing closes', ['{{', 'newpage']],
    ['a stray embed closer', ['}}', 'newpage']],
    ['a class with no body', ['class A', 'newpage']],
    ['a class on the last line', ['newpage', 'class A']],
    ['a package, whose braces are two commands', ['package p {', 'newpage', '}']],
  ])('finds one after %s', (_name, lines) => {
    expect(newpageLines(lines)).toEqual([lines.indexOf('newpage')]);
  });

  // Each opener once looked for its closer to the end of the block: 20 s for the embed's 20,000 lines.
  it.each(['note as N', '{{', 'class A {', 'component c ['])('reads many `%s` nothing closes in time', (opener) => {
    const lines = [...Array<string>(20_000).fill(opener), 'newpage'];
    const start = performance.now();
    expect(newpageLines(lines)).toEqual([20_000]);
    expect(performance.now() - start).toBeLessThan(1_000);
  });

  it('answers a block it has read from memory', () => {
    const lines = ['a', 'newpage'];
    expect(newpageLines(lines)).toBe(newpageLines(lines));
  });
});
