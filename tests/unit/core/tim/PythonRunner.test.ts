/**
 * `PythonRunner` (PythonRunner.java at b066ee08c). The cases of `python-runner.expected.json` are what
 * upstream's own PythonRunner answered for each step (`java-driver/RunnerDriver.java`): every
 * `puml.*` member, the globals, `run` returning the emitted lines, the diagram line an error is
 * reported on, the step limit, `interpolate` and the macros. The tests after them drive what the jar
 * cannot pin (the draw of `puml.random`, the environment, the log, a host exception) through the
 * seams the port injects.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_CLOCK } from '../../../../src/core/clock.js';
import { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { TValue } from '../../../../src/core/tim/expression/TValue.js';
import { RandomFunction } from '../../../../src/core/tim/builtin/RandomFunction.js';
import { createDefaultTimEnvironment, type TimEnvironment } from '../../../../src/core/tim/builtin/TimEnvironment.js';
import { EaterExceptionMessage, PythonRunner, type PythonRunnerInit } from '../../../../src/core/tim/PythonRunner.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';
import { LOC, NO_NAMED, fakeContext } from '../../../helpers/tim-builtin.js';
import { CASE_TIMEOUT_MS, ROWS, type Row, type Step, type StepResult } from './python-expected.js';

/** The legacy name the driver's runner knows (`RunnerDriver.runner`). */
const LEGACY = 'legacy';

/** A draw that cycles through 0, 1, 2, ... below the bound, the same for two environments. */
function countingRandom(): TimEnvironment['random'] {
  let draw = 0;
  return { nextInt: (bound) => draw++ % bound };
}

function environment(overrides: Partial<TimEnvironment> = {}): TimEnvironment {
  return { ...createDefaultTimEnvironment(), random: countingRandom(), ...overrides };
}

/** The runner `RunnerDriver.runner` builds, with the same strings. */
function init(warnings: string[], overrides: Partial<PythonRunnerInit> = {}): PythonRunnerInit {
  return {
    version: 'V1',
    arguments: new Map([
      ['a', '1'],
      ['b', 'two'],
    ]),
    metadata: new Map<string, unknown>([
      ['title', 'T'],
      ['list', ['x', 'y']],
      ['nested', new Map([['k', 'v']])],
    ]),
    diagram: { filename: 'f.puml', dirpath: '/d', filedate: '2020-01-02', xargs: '@startuml x y' },
    theme: () =>
      new Map([
        ['name', 't'],
        ['version', '1'],
      ]),
    resources: (name) => (name === 'missing' ? undefined : `text of ${name}`),
    warnings: (w) => warnings.push(w.message.join('\n')),
    legacyNames: { exists: (name) => name === LEGACY },
    env: environment(),
    clock: DEFAULT_CLOCK,
    ...overrides,
  };
}

/** The diagram lines of a chunk, as the driver names them: "@<n> <code line>". */
function diagramLines(code: string): StringLocated[] {
  return code.split('\n').map((line, i) => new StringLocated(`@${i + 1} ${line}`, undefined));
}

function stepResult(runner: PythonRunner, step: Step): unknown {
  const [first = '', second = ''] = step.fields;
  switch (step.kind) {
    case 'run':
      return runner.run(first, second === '1' ? diagramLines(first) : undefined);
    case 'expand':
      return runner.expandMacros(first, new StringLocated(`AT ${first}`, undefined));
    case 'interp':
      return runner.interpolate(first, second === '1');
    case 'ismacro':
      return runner.isMacro(first);
    case 'hasmacros':
      return runner.hasMacros();
    case 'hint':
      throw new Error('hint steps belong to PythonHint.test.ts');
  }
}

/** What `RunnerDriver.step` prints: `{ok}` or `{err, at}`. */
function observed(runner: PythonRunner, step: Step): StepResult {
  try {
    return { ok: stepResult(runner, step) };
  } catch (e) {
    if (!(e instanceof EaterExceptionMessage)) throw e;
    return { err: e.message, at: e.at?.getString() ?? null };
  }
}

describe('PythonRunner against the jar classes (RunnerDriver)', { timeout: CASE_TIMEOUT_MS }, () => {
  it.each(ROWS.filter((r: Row) => r.group !== 'hint'))('$group: $name', (row) => {
    const warnings: string[] = [];
    const runner = new PythonRunner(init(warnings));
    const results = row.steps.map((step) => observed(runner, step));
    expect({ steps: results, warnings }).toEqual(row.expected);
  });
});

describe('PythonRunner: the acceptance cases', () => {
  it('run returns what the chunk emitted', () => {
    const runner = new PythonRunner(init([]));
    expect(runner.run('emit("title " + type(puml.version).__name__)', undefined)).toEqual(['title str']);
  });

  it('puts the error of the third line on the third diagram line', () => {
    const runner = new PythonRunner(init([]));
    const code = 'x = 1\ny = 2\nz = 1 / 0\nw = 3';
    const lines = diagramLines(code);
    let caught: unknown;
    try {
      runner.run(code, lines);
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(EaterExceptionMessage);
    expect((caught as EaterExceptionMessage).at).toBe(lines[2]);
    expect((caught as EaterExceptionMessage).message).toBe('Python error: ZeroDivisionError: division by zero');
  });

  it('puml.version is "" when the diagram has none (upstream passes null)', () => {
    const runner = new PythonRunner(init([], { version: undefined }));
    expect(runner.run('emit(puml.version)', undefined)).toEqual(['']);
  });
});

describe('PythonRunner: puml.random draws from the environment, as %random does (D6)', () => {
  /** Runs `puml.random(...)` and `%random(...)` against two identical environments, draw for draw. */
  function bothDraws(pumlCall: string, legacyArgs: number[]): [string, string] {
    const runner = new PythonRunner(init([], { env: environment() }));
    const python = runner.run(`emit(str(${pumlCall}))`, undefined)[0]!;
    const legacy = new RandomFunction(environment())
      .executeReturnFunction(
        fakeContext(),
        undefined,
        LOC,
        legacyArgs.map((n) => TValue.fromInt(n)),
        NO_NAMED,
      )
      .toString();
    return [python, legacy];
  }

  it.each([
    ['puml.random()', []],
    ['puml.random(5)', [5]],
    ['puml.random(2, 9)', [2, 9]],
  ])('%s gives the value %%random gives at the same draw', (call, args) => {
    const [python, legacy] = bothDraws(call, args);
    expect(python).toBe(legacy);
  });

  it('asks the environment for the bound upstream asks RandomFunction.nextInt for', () => {
    const bounds: number[] = [];
    const env = environment({ random: { nextInt: (bound) => (bounds.push(bound), 0) } });
    const runner = new PythonRunner(init([], { env }));
    runner.run('puml.random()\nputs = puml.random(7)\nputs = puml.random(10, 14)', undefined);
    expect(bounds).toEqual([2, 7, 4]);
  });
});

describe('PythonRunner: the host seams', () => {
  afterEach(() => vi.restoreAllMocks());

  it('puml.getenv reads the environment seam, with the default for an unset name', () => {
    const env = environment({ getenv: (name) => (name === 'SET' ? 'value' : undefined) });
    const runner = new PythonRunner(init([], { env }));
    expect(
      runner.run('emit(puml.getenv("SET"))\nemit(puml.getenv("UNSET"))\nemit(puml.getenv("UNSET", "d"))', undefined),
    ).toEqual(['value', '', 'd']);
  });

  it('puml.getenv gives the value of a set name even with a default', () => {
    const env = environment({ getenv: () => 'v' });
    const runner = new PythonRunner(init([], { env }));
    expect(runner.run('emit(puml.getenv("A", "d"))', undefined)).toEqual(['v']);
  });

  it('puml.file_exists asks the environment seam', () => {
    const asked: string[] = [];
    const env = environment({ fileExists: (path) => (asked.push(path), path === 'yes.txt') });
    const runner = new PythonRunner(init([], { env }));
    expect(
      runner.run('emit(str(puml.file_exists("yes.txt")))\nemit(str(puml.file_exists("no.txt")))', undefined),
    ).toEqual(['True', 'False']);
    expect(asked).toEqual(['yes.txt', 'no.txt']);
  });

  it('puml.read asks the resource finder of the diagram', () => {
    const asked: string[] = [];
    const runner = new PythonRunner(init([], { resources: (name) => (asked.push(name), `body of ${name}`) }));
    expect(runner.run('emit(puml.read("inc.puml"))', undefined)).toEqual(['body of inc.puml']);
    expect(asked).toEqual(['inc.puml']);
  });

  it('puml.theme is read when called, not when the runner is built', () => {
    let theme = new Map([['name', 'early']]);
    const runner = new PythonRunner(init([], { theme: () => theme }));
    theme = new Map([['name', 'late']]);
    expect(runner.run('emit(puml.theme()["name"])', undefined)).toEqual(['late']);
  });

  it('puml.log writes "[Log] " and the text, as !log does', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const runner = new PythonRunner(init([]));
    runner.run('puml.log("hello")', undefined);
    expect(error.mock.calls).toEqual([['[Log] hello']]);
    expect(info.mock.calls).toEqual([]);
  });

  it('puml.warning hands the diagram one warning with a line per argument', () => {
    const warnings: string[] = [];
    new PythonRunner(init(warnings)).run('puml.warning("w1", "w2")', undefined);
    expect(warnings).toEqual(['w1\nw2']);
  });

  it('a host exception is not a Python error: it goes up as it is', () => {
    const boom = new TypeError('host failure');
    const resources = (): string => {
      throw boom;
    };
    const runner = new PythonRunner(init([], { resources }));
    expect(() => runner.run('puml.read("x")', undefined)).toThrow(boom);
    expect(() => runner.interpolate('!{puml.read("x")}', true)).toThrow(boom);
  });
});

describe('EaterExceptionMessage (PythonRunner.java:377-387)', () => {
  it('is an Error with the message and the diagram line', () => {
    const at = new StringLocated('A -> B', undefined);
    const e = new EaterExceptionMessage('m', at);
    expect(e).toBeInstanceOf(Error);
    expect([e.message, e.at]).toEqual(['m', at]);
  });
  it('has no line when it is not known', () => {
    expect(new EaterExceptionMessage('m', undefined).at).toBeUndefined();
  });
});

describe('PythonRunner compiles a repeated !{expr} once', () => {
  afterEach(() => vi.restoreAllMocks());

  it('counts one compile for the same field written three times, with the same values', () => {
    const compile = vi.spyOn(Interp, 'compile');
    const runner = new PythonRunner(init([]));
    expect(runner.interpolate('!{1 + 2} !{1 + 2} !{1 + 2}', true)).toBe('3 3 3');
    expect(compile).toHaveBeenCalledTimes(1);
  });

  it('compiles two different fields separately', () => {
    const compile = vi.spyOn(Interp, 'compile');
    const runner = new PythonRunner(init([]));
    expect(runner.interpolate('!{1 + 2} !{2 + 2}', true)).toBe('3 4');
    expect(compile).toHaveBeenCalledTimes(2);
  });

  it('keeps a field that fails to compile failing the same way each time', () => {
    const runner = new PythonRunner(init([]));
    const failure = (): unknown => {
      try {
        runner.interpolate('!{1 +}', false);
      } catch (e) {
        return (e as EaterExceptionMessage).message;
      }
      return undefined;
    };
    const first = failure();
    expect(first).toMatch(/^Python syntax error/u);
    expect(failure()).toBe(first);
  });
});
