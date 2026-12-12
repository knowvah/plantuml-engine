import { describe, expect, it } from 'vitest';
import { PyFloat } from '../../../../src/core/sanskrit/PyFloat.js';
import { PyLexer } from '../../../../src/core/sanskrit/PyLexer.js';
import { PySyntaxError } from '../../../../src/core/sanskrit/PySyntaxError.js';
import { StringLit, Token } from '../../../../src/core/sanskrit/Token.js';
import { DECIMAL_DIGIT, isDecimalDigit, isLetter, LETTER } from '../../../../src/core/sanskrit/PyLexer-chars.js';
import { LEXER_CASES } from './PyLexer.expected.js';

/** Escapes as upstream's harness did: backslash, newline, and every unit outside printable ASCII. */
function esc(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0x20 && c < 0x7f && c !== 0x5c) out += s.charAt(i);
    else if (c === 0x5c) out += '\\\\';
    else if (c === 0x0a) out += '\\n';
    else out += `\\u${c.toString(16).padStart(4, '0')}`;
  }
  return out;
}

function doubleBits(d: number): string {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, d);
  return view.getBigUint64(0).toString(16);
}

function render(source: string, firstLine: number): string {
  try {
    return PyLexer.tokenize(source, firstLine)
      .map((t) => {
        let v = '';
        if (typeof t.value === 'bigint') v = ` L${t.value}`;
        else if (t.value instanceof PyFloat) v = ` D${doubleBits(t.value.v)}`;
        else if (t.value instanceof StringLit) v = ` S[${esc(t.value.body)}] raw=${t.value.raw} f=${t.value.fstring}`;
        return `${t.kind} [${esc(t.text)}] ${t.line}:${t.col}${v}`;
      })
      .join('\n');
  } catch (e) {
    if (!(e instanceof PySyntaxError)) throw e;
    return `ERR ${esc(e.message)} | ${e.line}:${e.col}`;
  }
}

describe('PyLexer against the upstream lexer', () => {
  it('has the cases', () => {
    expect(LEXER_CASES.length).toBe(99);
  });

  it.each(LEXER_CASES.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    expect(render(c.source, c.firstLine)).toBe(c.expected);
  });
});

describe('PyLexer acceptance', () => {
  const shape = (src: string): string[] => PyLexer.tokenize(src).map((t) => `${t.kind}:${t.text}:${t.line}:${t.col}`);

  it('lexes x = 1', () => {
    expect(shape('x = 1\n')).toEqual(['1:x:1:0', '5:=:1:2', '3:1:1:4', '6::1:5', '9::2:0']);
    expect(PyLexer.tokenize('x = 1\n')[2]?.value).toBe(1n);
  });

  it('rejects a tab with the upstream message at the tab', () => {
    expect(() => PyLexer.tokenize('if x:\n\ta\n')).toThrowError(
      new PySyntaxError('tabs are not allowed; indent with spaces', 2, 0),
    );
  });

  it('rejects $ as an invalid character', () => {
    expect(() => PyLexer.tokenize('$myjson.root\n')).toThrowError("invalid character '$' (line 1, column 1)");
  });

  it('closes every open level with one DEDENT each', () => {
    const kinds = PyLexer.tokenize('if x:\n  if y:\n    if z:\n      a\nb\n').map((t) => t.kind);
    expect(kinds.filter((k) => k === Token.INDENT)).toHaveLength(3);
    expect(kinds.filter((k) => k === Token.DEDENT)).toHaveLength(3);
  });

  it('tokenizes from a first line', () => {
    expect(PyLexer.tokenize('x\n', 7)[0]?.line).toBe(7);
  });
});

describe('Token', () => {
  it('prints the text of a name and the kind of a layout token', () => {
    expect(new Token(Token.NAME, 'x', 1, 0).toString()).toBe('x');
    expect(new Token(Token.NEWLINE, '', 1, 0).toString()).toBe('NEWLINE');
    expect(new Token(Token.INDENT, '', 1, 0).toString()).toBe('INDENT');
    expect(new Token(Token.DEDENT, '', 1, 0).toString()).toBe('DEDENT');
    expect(new Token(Token.END, '', 1, 0).toString()).toBe('END');
  });

  it('tells operators and keywords by kind and text', () => {
    const op = new Token(Token.OP, '=', 1, 0);
    const kw = new Token(Token.KEYWORD, 'if', 1, 0);
    expect([op.isOp('='), op.isOp('+'), op.isKeyword('=')]).toEqual([true, false, false]);
    expect([kw.isKeyword('if'), kw.isKeyword('else'), kw.isOp('if')]).toEqual([true, false, false]);
  });

  it('holds the keyword set the lexer reads', () => {
    expect(PyLexer.KEYWORDS.size).toBe(35);
    expect(PyLexer.KEYWORDS.has('lambda')).toBe(true);
  });
});

describe('the ASCII fast path of the identifier tests', () => {
  const units = Array.from({ length: 128 }, (_, code) => String.fromCharCode(code));

  it('isLetter agrees with \\p{L} on all 128 ASCII units', () => {
    expect(units.filter((c) => isLetter(c))).toEqual(units.filter((c) => LETTER.test(c)));
    expect(units.filter((c) => isLetter(c))).toHaveLength(52);
  });
  it('isDecimalDigit agrees with \\p{Nd} on all 128 ASCII units', () => {
    expect(units.filter((c) => isDecimalDigit(c))).toEqual(units.filter((c) => DECIMAL_DIGIT.test(c)));
    expect(units.filter((c) => isDecimalDigit(c))).toHaveLength(10);
  });
  it('agrees with the regexes beyond ASCII, on the empty string and on a lone surrogate', () => {
    for (const c of ['', 'é', '٣', '\u00aa', '\ud800', '\u2160', 'ab', '12']) {
      expect([c, isLetter(c), isDecimalDigit(c)]).toEqual([c, LETTER.test(c), DECIMAL_DIGIT.test(c)]);
    }
  });
});
