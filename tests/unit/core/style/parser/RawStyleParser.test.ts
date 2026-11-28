/**
 * RawStyleParser (RawStyleParser.java as of 96380842043): the literal rule
 * tree, the tolerated shapes, and every error message with its 0-based
 * statement line. The `style_error_*` / `style_tolerated_*` bodies are the
 * `<style>` contents of upstream's `vega/nonreg/group2997/*.puml`; each
 * expected line is that fixture's `expected-error-line` (1-based, file
 * counted from `@start…`) minus the `<style>` line (line 2) — the parser
 * counts from the first body line.
 */
import { describe, expect, it } from 'vitest';
import { BlocLines } from '../../../../../src/core/utils/BlocLines.js';
import { RawStyleParser } from '../../../../../src/core/style/parser/RawStyleParser.js';
import { StyleParsingException } from '../../../../../src/core/style/parser/StyleParsingException.js';

const parse = (lines: readonly string[]): ReturnType<typeof RawStyleParser.parse> =>
  RawStyleParser.parse(BlocLines.fromArray(lines));

function errorOf(lines: readonly string[]): { message: string; line: number } {
  try {
    parse(lines);
  } catch (e) {
    if (e instanceof StyleParsingException) return { message: e.message, line: e.getLine() };
    throw e;
  }
  throw new Error('no StyleParsingException');
}

describe('RawStyleParser errors (group2997 style_error_*)', () => {
  const table: readonly [string, readonly string[], string, number][] = [
    ['style_error_brace_without_selector', ['{', '  LineColor red', '}'], "Unexpected character '{'", 0],
    [
      'style_error_deep_in_block',
      [
        'root {',
        '  LineColor red',
        '',
        '  // a comment',
        '  LineThickness abc',
        '  RoundCorner 5',
        '}',
        'node {',
        '  LineColor blue',
        '}',
      ],
      "Invalid value 'abc' for LineThickness: a number is expected",
      4,
    ],
    [
      'style_error_linethickness_abc',
      ['root {', '  LineThickness abc', '}'],
      "Invalid value 'abc' for LineThickness: a number is expected",
      1,
    ],
    ['style_error_missing_value', ['root {', '  LineThickness', '}'], 'Missing value for LineThickness', 1],
    ['style_error_property_outside_block', ['LineColor red'], "Property 'LineColor' declared outside of any block", 0],
    [
      'style_error_roundcorner_true',
      ['root {', '  RoundCorner true', '}'],
      "Invalid value 'true' for RoundCorner: a number is expected",
      1,
    ],
    [
      'style_error_shadowing_two_dots',
      ['root {', '  Shadowing 1.2.3', '}'],
      "Invalid value '1.2.3' for Shadowing: a number is expected",
      1,
    ],
  ];

  it.each(table)('%s', (_name, body, message, line) => {
    expect(errorOf(body)).toEqual({ message, line });
  });

  it('cov-err-style: foo { { } is Unexpected character at line 0 (java:144-145)', () => {
    expect(errorOf(['foo { { }'])).toEqual({ message: "Unexpected character '{'", line: 0 });
  });

  it("selector list without '{' (java:183-184)", () => {
    expect(errorOf(['a, b *', 'c'])).toEqual({ message: "Expected '{' after selector [a, b]", line: 0 });
  });

  it('unterminated @ rule (java:196-197)', () => {
    expect(errorOf(['root {}', '@media x;'])).toEqual({ message: "Unterminated @ rule: '@media x'", line: 1 });
  });
});

describe('RawStyleParser accepted numeric values (java:259-283)', () => {
  it.each(['10px', '1.5', '.5', 'true', 'FALSE', 'Yes', 'no'])('Shadowing %s', (value) => {
    const rule = parse(['root {', `  Shadowing ${value}`, '}']).getRules()[0]!;
    expect(rule.getProperties().get('Shadowing')).toBe(value);
  });

  it('FontSize is not checked; RoundCorner true is', () => {
    expect(parse(['root {', 'FontSize big', '}']).getRules()[0]!.getProperties().get('FontSize')).toBe('big');
    expect(() => parse(['root {', 'LineThickness yes', '}'])).toThrow('a number is expected');
  });
});

describe('RawStyleParser tolerated shapes (group2997 style_tolerated_*)', () => {
  it('extra brace back at top level is ignored', () => {
    const sheet = parse(['root {', '  LineColor red', '}', '}']);
    expect(sheet.toString()).toBe('variables={}\n[root] {\n  LineColor = red\n}\n');
  });

  it('unclosed block at end of text is closed', () => {
    const sheet = parse(['root {', '  LineColor red']);
    expect(sheet.toString()).toBe('variables={}\n[root] {\n  LineColor = red\n}\n');
  });

  it('unknown property is dropped', () => {
    expect(parse(['root {', '  Bogus 1', '}']).toString()).toBe('variables={}\n[root] {\n}\n');
  });

  it('unknown selector is kept as UNKNOWN', () => {
    const sheet = parse(['nosuchelement {', '  LineColor red', '}']);
    expect(sheet.getRules()[0]!.getSelectors()[0]!.getKind()).toBe('UNKNOWN');
    expect(sheet.toString()).toBe('variables={}\n[nosuchelement] {\n  LineColor = red\n}\n');
  });

  it('nested unclosed parent keeps its closed child (StyleLoaderParseStyleTextTest:264-282)', () => {
    const sheet = parse(['activityDiagram {', '  arrow  {', '    LineColor green', '    LineThickness 2']);
    expect(sheet.toString()).toBe(
      'variables={}\n[activityDiagram] {\n  [arrow] {\n    LineColor = green\n    LineThickness = 2\n  }\n}\n',
    );
  });
});

describe('RawStyleParser grammar', () => {
  it('empty input is an empty sheet (java:97-99)', () => {
    expect(parse([]).toString()).toBe('variables={}\n');
  });

  it('variables, var() substitution, unknown var kept (java:207-210,451-466)', () => {
    const sheet = parse([
      '--bg: #fff;',
      '-- x: 1',
      'root {',
      '  BackGroundColor var(--bg)',
      '  LineColor var( -bg )',
      '  FontColor var(--nope)',
      '}',
    ]);
    // a bare `--` names the empty variable (java:146-148,209)
    expect([...sheet.getVariables()]).toEqual([
      ['bg', '#fff'],
      ['', 'x: 1'],
    ]);
    expect([...sheet.getRules()[0]!.getProperties()]).toEqual([
      ['BackGroundColor', '#fff'],
      ['LineColor', '#fff'],
      ['FontColor', 'var(--nope)'],
    ]);
  });

  it('a variable may reference an earlier one', () => {
    expect(parse(['--a: red', '--b: var(--a)']).getVariables().get('b')).toBe('red');
  });

  it('comments of three kinds, colons, semicolons and leading colon selectors', () => {
    const sheet = parse([
      '// line comment',
      '/* block',
      "comment */ :root /' plantuml comment '/ {",
      '  FontName: "Cascadia Code PL"; FontColor red',
      '}',
    ]);
    expect(sheet.toString()).toBe('variables={}\n[root] {\n  FontName = Cascadia Code PL\n  FontColor = red\n}\n');
  });

  it('comma lists, trailing star, depth(n)*, stereotype with embedded space', () => {
    const sheet = parse([
      'composite, package * {',
      '  depth(2)* {',
      '    .static lib {',
      '      FontStyle bold',
      '    }',
      '  }',
      '}',
    ]);
    expect(sheet.toString()).toBe(
      'variables={}\n[composite, package] * {\n  [depth(2)] * {\n    [.static lib] {\n      FontStyle = bold\n    }\n  }\n}\n',
    );
    const depth = sheet.getRules()[0]!.getChildren()[0]!;
    expect(depth.getSelectors()[0]!.getKind()).toBe('DEPTH');
  });

  it('@media blocks keep their condition and children (java:191-205)', () => {
    const sheet = parse(['@media (prefers-color-scheme:dark) {', '  root { FontColor white }', '}']);
    expect(sheet.toString()).toBe(
      'variables={}\n@media (prefers-color-scheme:dark) {\n  [root] {\n    FontColor = white\n  }\n}\n',
    );
  });

  it('a quoted selector name; an unterminated quote runs to the end of text (java:330-337)', () => {
    const sheet = parse(['"node" {', '  FontName "Open', '}']);
    expect(sheet.toString()).toBe('variables={}\n[node] {\n  FontName = Open\n}\n}\n');
  });

  it('a line of real newlines (getWithNewlines) counts every newline (java:91-95)', () => {
    let caught: unknown;
    try {
      RawStyleParser.parse(BlocLines.getWithNewlines('root {\nLineColor red\n}\nLineColor blue'));
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(StyleParsingException);
    expect((caught as StyleParsingException).getLine()).toBe(3);
  });
});
