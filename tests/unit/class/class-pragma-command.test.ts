/** `CommandPragma#executeArg` for a class diagram (`CommandPragma.java:110-140`): the pragma lands on the core diagram. */
import { describe, expect, it } from 'vitest';
import { PragmaKey } from '../../../src/core/skin/PragmaKey.js';
import { classDiagramOf } from '../../helpers/class-core-dot.js';

const pragmaOf = (line: string) => classDiagramOf(line, 'class A').getPragma();

describe('class !pragma', () => {
  it.each([
    ['!pragma EDGE_CORNER_RADIUS 10', PragmaKey.EDGE_CORNER_RADIUS, '10'],
    ['!pragma edge_corner_radius 10', PragmaKey.EDGE_CORNER_RADIUS, '10'],
    ['!pragma kermor on', PragmaKey.KERMOR, 'on'],
    ['!pragma graphattributes bgcolor=red; pad=2', PragmaKey.GRAPH_ATTRIBUTES, 'bgcolor=red; pad=2'],
  ])('%s defines its key', (line, key, value) => {
    expect(pragmaOf(line).getValue(key)).toBe(value);
  });

  it('svgsize defines none', () => {
    const pragma = pragmaOf('!pragma svgsize 100 200');
    expect(Object.values(PragmaKey).filter((key) => pragma.isDefine(key))).toEqual([]);
  });
});

describe('!pragma layout and graphviz_dot (CommandPragma.java:114-140)', () => {
  it.each([
    ['!pragma layout smetana', true, false],
    ['!pragma LAYOUT Elk', false, true],
    ['!pragma layout vizjs', false, false],
  ])('%s picks the engine: smetana %s, elk %s', (line, smetana, elk) => {
    const diagram = classDiagramOf(line, 'class A');
    expect([diagram.isUseSmetana(), diagram.isUseElk()]).toEqual([smetana, elk]);
  });

  it.each([
    ['jdot', 'smetana'],
    ['foo', 'foo'],
  ])('graphviz_dot %s is refused, naming the layout pragma', (value, engine) => {
    expect(() => classDiagramOf(`!pragma graphviz_dot ${value}`, 'class A')).toThrow(
      `This directive has been renamed to '!pragma layout ${engine}'. Please update your diagram.`,
    );
  });
});
