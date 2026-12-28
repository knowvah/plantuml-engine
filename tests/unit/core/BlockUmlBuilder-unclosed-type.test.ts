/**
 * `BlockUmlBuilder#getUnclosedDiagramType`: the type of the last `@start…` block
 * the input left open at EOF, which `SourceStringReader#getNoValidStartMessage`
 * names (#263).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/BlockUmlBuilder.java:68-69, :142-147
 */
import { describe, expect, it } from 'vitest';
import { readBlockUmls } from '../../../src/core/BlockUmlBuilder.js';

const typeOf = (src: string): string | undefined => readBlockUmls(src).unclosedDiagramType;

describe('BlockUmlBuilder -- unclosedDiagramType', () => {
  it('names an unclosed @startchart and keeps no block (upstream T07.05)', () => {
    const result = readBlockUmls('@startchart\nh-axis [A, B, C]\nbar [1, 2, 3]\n');
    expect(result.blocks).toEqual([]);
    expect(result.unclosedDiagramType).toBe('chart');
  });

  it('keeps the case of the start word (START_TYPE is case-sensitive, not lowercased)', () => {
    expect(typeOf('@startUML\nAlice -> Bob\n')).toBe('UML');
  });

  it('accepts the backslash form ([@\\\\]start)', () => {
    expect(typeOf('\\startchart\nh-axis [A, B]\nbar [1, 2]\n')).toBe('chart');
  });

  it('trims the first line before matching (`.trim()`)', () => {
    expect(typeOf('   @startmindmap\n* root\n')).toBe('mindmap');
  });

  it('reads a CRLF source line by line: `uml`, not `uml\\r`', () => {
    expect(typeOf('@startuml\r\nAlice -> Bob\r\n')).toBe('uml');
  });

  it('stops at the first non-word character (`\\w+`)', () => {
    expect(typeOf('@startuml(id=foo)\nA -> B\n')).toBe('uml');
  });

  it('names the LAST open block: a later @start resets `current`', () => {
    expect(typeOf('@startjson\n{"a": 1}\n@startuml\nA -> B\n')).toBe('uml');
  });

  it('is undefined when no block opened', () => {
    expect(typeOf('hello there\n')).toBeUndefined();
    expect(typeOf('')).toBeUndefined();
  });

  it('is undefined when every block closed', () => {
    const result = readBlockUmls('@startuml\nA -> B\n@enduml\n');
    expect(result.blocks).toHaveLength(1);
    expect(result.unclosedDiagramType).toBeUndefined();
  });

  it('knows the line of the open @start, from 0, and none when no block is open (port-only, #427)', () => {
    expect(readBlockUmls('@startuml\nA -> B\n').unclosedPosition).toBe(0);
    expect(readBlockUmls('intro\n\n@startuml\nA -> B\n@enduml\n@startjson\n{}\n').unclosedPosition).toBe(5);
    expect(readBlockUmls('@startuml\nA -> B\n@enduml\n').unclosedPosition).toBeUndefined();
    expect(readBlockUmls('hello there\n').unclosedPosition).toBeUndefined();
  });

  it('names a trailing open block after a closed one, which still draws', () => {
    const result = readBlockUmls('@startuml\nA -> B\n@enduml\n@startuml\nB -> C\n');
    expect(result.blocks).toHaveLength(1);
    expect(result.unclosedDiagramType).toBe('uml');
  });
});
