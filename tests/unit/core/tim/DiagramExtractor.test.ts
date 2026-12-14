/**
 * `DiagramExtractor` + the two `StartUtils` probes it rides on: which lines of
 * an included file actually get included when that file is itself a whole
 * `@startuml ... @enduml` document.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/preproc/DiagramExtractor.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/utils/StartUtils.java
 */
import { describe, expect, it } from 'vitest';
import { extractDiagram } from '../../../../src/core/tim/DiagramExtractor.js';
import { beforeStartUml, isEndDirective, isStartDirective } from '../../../../src/core/tim/StartUtils.js';
import { readLines } from '../../../../src/core/tim/ReadLineReader.js';
import { uncommentLines } from '../../../../src/core/tim/UncommentReadLine.js';

/** The extracted block, as plain strings; `undefined` when there is no block at all. */
function extract(source: string, suf?: string): string[] | undefined {
  const block = extractDiagram(readLines(source), suf);
  if (block === undefined) return undefined;
  return block.isFound ? block.lines.map((s) => s.getString()) : [];
}

describe('isStartDirective', () => {
  it.each([
    ['@startuml', true],
    ['   @startuml', true],
    ['\\startuml', true],
    ['@startuml(id=A)', true],
    ['@start', false], // needs at least one char after "start"
    ['@enduml', false],
    ['class A', false],
    ['', false],
    ['   ', false],
  ])('isStartDirective(%j) === %s', (line, expected) => {
    expect(isStartDirective(line)).toBe(expected);
  });
});

describe('isEndDirective', () => {
  it.each([
    ['@enduml', true],
    ['  @enduml', true],
    ['\\enduml', true],
    ['@startuml', false],
    ['class A', false],
    ['', false],
    ['@', false],
  ])('isEndDirective(%j) === %s', (line, expected) => {
    expect(isEndDirective(line)).toBe(expected);
  });
});

describe('extractDiagram', () => {
  it('returns undefined when the content holds no @start directive', () => {
    expect(extract('class A\nclass B')).toBeUndefined();
  });

  it('takes the first block, without its markers, and drops surrounding prose', () => {
    expect(extract('before\n@startuml\nclass A\n@enduml\nafter')).toEqual(['class A']);
  });

  it('runs to end-of-content when the block is unterminated', () => {
    expect(extract('@startuml\nclass A')).toEqual(['class A']);
  });

  it('a numeric suffix selects the nth block (0-based)', () => {
    const src = '@startuml\nA\n@enduml\n@startuml\nB\n@enduml\n@startuml\nC\n@enduml';
    expect(extract(src, '0')).toEqual(['A']);
    expect(extract(src, '2')).toEqual(['C']);
  });

  it('an out-of-range block index yields no lines', () => {
    expect(extract('@startuml\nA\n@enduml', '7')).toEqual([]);
  });

  it('a named suffix selects the block declared with that id', () => {
    const src = '@startuml(id=ONE)\nA\n@enduml\n@startuml(id=TWO)\nB\n@enduml';
    expect(extract(src, 'TWO')).toEqual(['B']);
  });

  it('an unknown id yields no lines', () => {
    expect(extract('@startuml(id=ONE)\nA\n@enduml', 'NOPE')).toEqual([]);
  });

  it('an id carrying regex metacharacters is matched literally, not as a pattern', () => {
    // Upstream splices the uid into a regex raw; this port escapes it (see checkUid).
    expect(extract('@startuml(id=ONE)\nA\n@enduml', 'O.E')).toEqual([]);
  });
});

describe('extractDiagram: whether the block is there (DiagramExtractor.java#isFound)', () => {
  const src = '@startuml(id=ONE)\nA\n@enduml';

  it.each([
    [undefined, true],
    ['0', true],
    ['ONE', true],
    ['1', false],
    ['NOPE', false],
    ['', false],
    ['2147483647', false],
  ])('selector %j: %s', (suf, isFound) => {
    expect(extractDiagram(readLines(src), suf)?.isFound).toBe(isFound);
  });

  it('throws for an index that no int holds, as Integer.parseInt does', () => {
    expect(() => extractDiagram(readLines(src), '2147483648')).toThrow(RangeError);
  });

  it('takes the last id= of a line, as a greedy match does', () => {
    expect(extract('@startuml(id=ONE) id=TWO)\nA\n@enduml', 'TWO')).toEqual(['A']);
  });

  // Not anchored, the search starts again at each character: 57 s for this line.
  it('reads a long @start line once', { timeout: 2000 }, () => {
    expect(extract(`@startuml${'id='.repeat(70_000)}\nA\n@enduml`, 'ONE')).toEqual([]);
  });
});

describe('beforeStartUml', () => {
  it.each([
    ['@startuml', ''],
    ['   @startuml', ''],
    [' * @startuml', ' *'],
    ['// @startuml', '//'],
    ['<b> # @startuml', '<b> #'],
    ['<a @startuml', '<a'],
    ['code @startuml', undefined],
    ['~@startuml', undefined],
    ['_@startuml', undefined],
    ['// comment', undefined],
    ['//   ', undefined],
    ['', undefined],
    // `Character.isWhitespace` takes a tab and an em space, and not a no-break space.
    ['\t@startuml', ''],
    ['#\t \u2003@startuml', '#'],
    ['\u00a0@startuml', '\u00a0'],
    ['\u{1F600}@startuml', '\u{1F600}'],
    ['<b>@startuml', '<b>'],
    ['<b code @enduml', undefined],
    ['# \\startuml', '#'],
  ])('beforeStartUml(%j) === %j', (line, expected) => {
    expect(beforeStartUml(line)).toBe(expected);
  });

  // Our loop steps over a run of blanks that upstream's reads one by one (StartUtils.java#beforeStartUml).
  it('answers as upstream does for each length of a run of blanks', () => {
    const answers = [0, 1, 2, 3, 50].flatMap((n) => {
      const blanks = ' \t'.repeat(n);
      return [beforeStartUml(`#${blanks}@startuml`), beforeStartUml(`#${blanks}x@startuml`), beforeStartUml(blanks)];
    });
    expect(answers).toEqual(Array.from({ length: 5 }, () => ['#', undefined, undefined]).flat());
  });

  it('reads a long run of blanks once', () => {
    expect(beforeStartUml(`#${' '.repeat(200_000)}#`)).toBeUndefined();
  });
});

describe('uncommentLines (UncommentReadLine.java)', () => {
  const uncomment = (text: string): string[] => uncommentLines(readLines(text)).map((s) => s.getString());

  it('drops the text before @start from each line that begins with it', () => {
    expect(uncomment('/**\n * @startuml\n * A\n *\n B\n * @enduml')).toEqual([
      '/**',
      ' @startuml',
      ' A',
      '',
      ' B',
      ' @enduml',
    ]);
  });

  it('changes nothing when the diagram stands alone', () => {
    const lines = readLines('@startuml\n * A\n@enduml');
    expect(uncommentLines(lines)).toEqual(lines);
  });

  it('gives back the lines of a text without an @start line', () => {
    const lines = readLines('# A\n\n B');
    const uncommented = uncommentLines(lines);
    expect(uncommented).toHaveLength(3);
    for (const [i, line] of uncommented.entries()) expect(line).toBe(lines[i]);
  });

  it('takes the prefix of each @start line for the lines below it', () => {
    expect(uncomment('# @startuml\n# A\n# @enduml\n// @startuml\n// B\n# C')).toEqual([
      ' @startuml',
      ' A',
      ' @enduml',
      ' @startuml',
      ' B',
      '# C',
    ]);
  });

  it('empties a line that is only the start of the prefix', () => {
    expect(uncomment(' ** @startuml\n *\n **\n ** A')).toEqual([' @startuml', '', '', ' A']);
  });
});
