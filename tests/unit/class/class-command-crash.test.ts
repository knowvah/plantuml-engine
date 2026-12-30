/**
 * Class commands that throw (issue #448). Upstream runs every command in a `ProtectedCommand`
 * (`AbstractDiagram.java:173-180`), so what it throws is an execution error at that command: for a block, at its closing
 * line. The jar's page of each `.puml` under `tests/fixtures/class-command-crash/` lies beside it
 * (`scripts/oracle-render.sh`); ours must end on the same line with the same text, and the xdot error must say both.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderSync, renderXdotSync } from '../../../src/index.js';
import { versionString } from '../../../src/core/version.js';

const FIXTURES = join(process.cwd(), 'tests', 'fixtures');
const rowsOf = (folder: string): string[] =>
  readdirSync(join(FIXTURES, folder))
    .filter((file) => file.endsWith('.puml'))
    .map((file) => `${folder}/${file.slice(0, -'.puml'.length)}`);
const read = (row: string, ext: string): string => readFileSync(join(FIXTURES, `${row}.${ext}`), 'utf8');

/** A block whose first line has text after the bracket: the jar draws it. */
const DRAWN = 'class-command-crash/element-block-text-on-first-line';
const REFUSED = [
  ...rowsOf('class-command-crash').filter((row) => row !== DRAWN),
  ...['bad-name', 'not-a-package'].map((name) => `class-multiline-element-refusal/${name}`),
];

/** What an error page says: the line of its last `[From … (line N) ]`, and its message. */
function errorOf(svg: string): { line: number; message: string | undefined } {
  const lines = [...svg.matchAll(/\[From [^<]*\(line (\d+)\) \]/g)].map((match) => Number(match[1]));
  const message = />([^<]*) \(Assumed diagram type: class\)</.exec(svg)?.[1];
  // The jar was built with no version in its text.
  return { line: lines.at(-1) ?? 0, message: message?.replace('$version$', versionString()) };
}

describe('a class command that throws', () => {
  it('has a row for every kind of command', () => {
    expect(REFUSED).toHaveLength(13);
  });

  it.each(REFUSED)('%s: ends on the line of the jar, with its message', (row) => {
    const expected = errorOf(read(row, 'svg'));
    expect(expected.line).toBeGreaterThan(1);
    expect(errorOf(renderSync(read(row, 'puml')))).toEqual(expected);
  });

  it.each(REFUSED)('%s: the xdot error has the line and the message of the page', (row) => {
    const { line, message } = errorOf(read(row, 'svg'));
    expect(renderXdotSync(read(row, 'puml'))).toEqual({ kind: 'error', reason: 'source', message, line });
  });

  it('draws a block with text after its opening bracket', () => {
    expect(read(DRAWN, 'svg')).toContain('data-diagram-type="CLASS"');
    expect(renderSync(read(DRAWN, 'puml'))).toContain('data-diagram-type="CLASS"');
    expect(renderXdotSync(read(DRAWN, 'puml'))).toMatchObject({ kind: 'graph', nodes: 2, edges: 0 });
  });
});
