import { describe, expect, it } from 'vitest';

import { measureLatex, renderLatexMathML } from '../../src/core/latex.js';
import { foreignObject } from '../../src/core/svg.js';

// ---------------------------------------------------------------------------
// foreignObject (svg primitive)
// ---------------------------------------------------------------------------

describe('foreignObject', () => {
  it('embeds content with correct x, y, width, height attributes', () => {
    const result = foreignObject(10, 20, 100, 50, '<math/>');
    expect(result).toContain('x="10"');
    expect(result).toContain('y="20"');
    expect(result).toContain('width="100"');
    expect(result).toContain('height="50"');
  });

  it('includes the inner content verbatim', () => {
    const result = foreignObject(0, 0, 200, 80, '<math/>');
    expect(result).toContain('<math/>');
  });

  it('wraps content in <foreignObject> tags', () => {
    const result = foreignObject(5, 5, 50, 50, 'inner');
    expect(result).toMatch(/^<foreignObject /);
    expect(result).toContain('</foreignObject>');
  });
});

// ---------------------------------------------------------------------------
// measureLatex
// ---------------------------------------------------------------------------

describe('measureLatex', () => {
  // JLaTeXMath 1.0.7 TeXIcon sizes, read from the oracle jar; the full
  // table and its provenance live in tests/unit/core/latex-metrics.test.ts.
  it('sizes a lone symbol as JLaTeXMath does', () => {
    expect(measureLatex('x')).toEqual({ width: 20, height: 17 });
  });

  it('sizes a fraction by its box, not by counting markers', () => {
    expect(measureLatex('\\frac{a}{b}')).toEqual({ width: 24, height: 45 });
  });

  it('grows with the formula width', () => {
    expect(measureLatex('x'.repeat(30))).toEqual({ width: 351, height: 17 });
  });

  it('sizes radicals and big operators by their glyph boxes', () => {
    expect(measureLatex('\\sqrt{2}')).toEqual({ width: 36, height: 30 });
    expect(measureLatex('\\prod_{i=1}^{n}')).toEqual({ width: 34, height: 68 });
  });
});

// ---------------------------------------------------------------------------
// renderLatexMathML
// ---------------------------------------------------------------------------

describe('renderLatexMathML', () => {
  it('returns a string containing <foreignObject', () => {
    const result = renderLatexMathML('x^2', 0, 0, 120, 40, '#000');
    expect(result).toContain('<foreignObject');
  });

  it('includes width and height attributes on the foreignObject', () => {
    const result = renderLatexMathML('x^2', 10, 20, 150, 60, '#000');
    expect(result).toContain('width="150"');
    expect(result).toContain('height="60"');
  });

  it('includes x and y attributes on the foreignObject', () => {
    const result = renderLatexMathML('x^2', 10, 20, 150, 60, '#000');
    expect(result).toContain('x="10"');
    expect(result).toContain('y="20"');
  });

  it('returns a string containing <math (KaTeX MathML output)', () => {
    const result = renderLatexMathML('\\frac{a}{b}', 0, 0, 120, 60, '#000');
    expect(result).toContain('<math');
  });

  it('does not throw for malformed LaTeX (throwOnError: false)', () => {
    // \badcommand is not a valid LaTeX command
    expect(() => renderLatexMathML('\\badcommand{x}', 0, 0, 120, 40, '#000')).not.toThrow();
  });

  it('still returns a valid foreignObject for malformed LaTeX', () => {
    const result = renderLatexMathML('\\badcommand{x}', 0, 0, 120, 40, '#red');
    expect(result).toContain('<foreignObject');
    expect(result).toContain('</foreignObject>');
  });

  it('strips <latex>…</latex> wrapper tags from the expression', () => {
    // Both wrapped and unwrapped should produce equivalent MathML output
    const wrapped = renderLatexMathML('<latex>x^2</latex>', 0, 0, 120, 40, '#000');
    const plain = renderLatexMathML('x^2', 0, 0, 120, 40, '#000');
    expect(wrapped).toBe(plain);
  });

  it('includes the XHTML namespace wrapper div', () => {
    const result = renderLatexMathML('x', 0, 0, 120, 40, '#000');
    expect(result).toContain('xmlns="http://www.w3.org/1999/xhtml"');
  });
});
