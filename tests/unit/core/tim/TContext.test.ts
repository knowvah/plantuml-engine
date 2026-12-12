/**
 * Direct unit tests for the TIM interpreter's public surface -- the members
 * `preprocess()` does not exercise on its own (`getXargs`, `getDebug`,
 * `appendEndOfLine`, `getPreprocessingArtifact`, the JSON-path branch of
 * `asKnowledge`, RETURN_FUNCTION execution) plus each documented
 * plantuml-engine divergence, so that a future change to one of them fails HERE
 * rather than silently three layers downstream in a DOT-parity fixture.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java
 */
import { describe, expect, it, vi } from 'vitest';
import { preprocess, preprocessOrError } from '../../../../src/core/preprocessor.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';
import { LineLocationImpl } from '../../../../src/core/tim/LineLocationImpl.js';
import { EaterException } from '../../../../src/core/tim/EaterException.js';
import { TContext } from '../../../../src/core/tim/TContext.js';
import { TMemoryGlobal } from '../../../../src/core/tim/TMemoryGlobal.js';
import { TFunctionSignature } from '../../../../src/core/tim/TFunctionSignature.js';
import { TValue } from '../../../../src/core/tim/expression/TValue.js';
import { TVariableScope } from '../../../../src/core/tim/TVariableScope.js';
import { createDefaultTimEnvironment } from '../../../../src/core/tim/builtin/TimEnvironment.js';
import { IncludeNotFoundError } from '../../../../src/core/tim/IncludeStore.js';

/** The location `readLines()` would give line `i` of a source string -- SI6
 *  replaced `LineLocation`'s `unknown` stand-in with the upstream interface, so
 *  a bare index no longer types. */
function locationAt(i: number): LineLocationImpl {
  let location = new LineLocationImpl('string', undefined);
  for (let n = 0; n <= i; n++) location = location.oneLineRead();
  return location;
}

/** Run `lines` through a fresh interpreter; return it plus its memory. */
function run(lines: readonly string[]): { context: TContext; memory: TMemoryGlobal } {
  const context = new TContext();
  const memory = new TMemoryGlobal();
  context.executeLines(
    memory,
    lines.map((text, i) => new StringLocated(text, locationAt(i))),
    undefined,
    false,
  );
  return { context, memory };
}

/** The interpreter's emitted lines, as plain strings. */
function output(context: TContext): string[] {
  return context.getResultList().map((s) => s.getString());
}

describe('TContext — builtin registry', () => {
  it('registers every upstream builtin', () => {
    // 74 = the 74 concrete classes in `tim/builtin/` (75 files, one of which is
    // the abstract `SimpleReturnFunction` base). Upstream's
    // `addStandardFunctions` has 75 `addFunction` lines, but one
    // (`LoadJsonLegacy`) is commented out -- so 74 there too.
    expect(new TContext().functionsSet.size()).toBe(74);
  });

  it('takes its non-determinism from the injected environment, never the ambient clock', () => {
    const env = { ...createDefaultTimEnvironment(), clock: { nowMillis: () => 1_700_000_000_000 } };
    const context = new TContext({ env });
    const memory = new TMemoryGlobal();
    context.executeLines(memory, [new StringLocated('at %now()', locationAt(0))], undefined, false);
    expect(output(context)).toEqual(['at 1700000000']);
  });

  it('resolves a builtin by signature through getFunctionSmart', () => {
    const func = new TContext().getFunctionSmart(new TFunctionSignature('%strlen', 1));
    expect(func?.getSignature().getFunctionName()).toBe('%strlen');
  });

  it('reports declared user functions through doesFunctionExist', () => {
    const { context } = run(['!function $twice($x)', '!return $x * 2', '!endfunction']);
    expect(context.doesFunctionExist('$twice')).toBe(true);
    expect(context.doesFunctionExist('$nope')).toBe(false);
  });
});

describe('TContext — line execution', () => {
  it('substitutes a variable into a plain line', () => {
    const { context } = run(['!$who = "world"', 'hello $who']);
    expect(output(context)).toEqual(['hello world']);
  });

  it('executes a RETURN_FUNCTION body and substitutes its value inline', () => {
    const { context } = run(['!function $twice($x)', '!return $x * 2', '!endfunction', 'n = $twice(21)']);
    expect(output(context)).toEqual(['n = 42']);
  });

  it('resolves a JSON field path through asKnowledge', () => {
    const context = new TContext();
    const memory = new TMemoryGlobal();
    memory.putVariable(
      '$cfg',
      TValue.fromJson({ color: 'red' }),
      TVariableScope.GLOBAL,
      new StringLocated('seed', locationAt(0)),
    );
    const knowledge = context.asKnowledge(memory, locationAt(0));
    expect(knowledge.getVariable('$cfg.color').toString()).toBe('red');
  });

  it('records every executed line in the debug log', () => {
    const { context } = run(['alpha', 'beta']);
    expect(context.getDebug().map((s) => s.getString())).toContain('alpha');
  });

  it('appends an end-of-line fragment to the last emitted line', () => {
    const { context } = run(['class Foo']);
    context.appendEndOfLine(' {');
    expect(output(context)).toEqual(['class Foo {']);
    // Empty fragment is a no-op (upstream guards on length > 0).
    context.appendEndOfLine('');
    expect(output(context)).toEqual(['class Foo {']);
  });

  // TContext.java:1264-1286 reads the first line as `StringLocated.toString()` writes it ("(SL) " first), so the
  // first blank is the prefix's and the whole line comes back, `@startuml` included. The jar draws
  // `title [!{puml.xargs}] [%xargs()]` over a bare `@startuml` as "[@startuml] [@startuml]".
  it('gives the first line of the diagram, @startuml included, via getXargs', () => {
    expect(run(['@startuml alpha beta']).context.getXargs()).toBe('@startuml alpha beta');
    expect(run(['@startuml']).context.getXargs()).toBe('@startuml');
    expect(new TContext().getXargs()).toBeUndefined();
  });
});

describe('TContext — side-effect directives', () => {
  it('!assert passes silently when its condition holds', () => {
    expect(() => run(['!$x = 1', '!assert $x == 1'])).not.toThrow();
  });

  it('!assert throws when its condition fails', () => {
    expect(() => run(['!$x = 1', '!assert $x == 2'])).toThrow();
  });

  it('!log and !dump_memory emit nothing', () => {
    const { context } = run(['!$x = 1', '!log value is $x', '!dump_memory', 'kept']);
    expect(output(context)).toEqual(['kept']);
  });

  it('!option records a known option on the preprocessing artifact', () => {
    const { context } = run(['!option handwritten true']);
    expect([...context.getPreprocessingArtifact().getOptions()]).toEqual([['HANDWRITTEN', 'true']]);
    expect(context.getPreprocessingArtifact().getWarnings()).toEqual([]);
    expect(output(context)).toEqual([]);
  });

  it("!theme records the theme name and emits the theme's lines in place", () => {
    const { context } = run(['!theme cerulean', 'class Foo']);
    expect(context.getThemeName()).toBe('cerulean');
    const lines = output(context);
    expect(lines[lines.length - 1]).toBe('class Foo');
    expect(lines).toContain('skinparam useBetaStyle false');
  });
});

describe('TContext — plantuml-engine divergences (each preserves pre-TIM behavior)', () => {
  it('DIVERGENCE 1: an !include with no store supplied is a typed error, not a silent skip', () => {
    expect(() => run(['!include foo.iuml', 'class Foo'])).toThrow(IncludeNotFoundError);
  });

  // SI6 RETIRED the former DIVERGENCE 3 (the call site passed through as literal
  // text). Upstream throws; the jar renders the error diagram. Kept here, in the
  // divergence block, as the pin that the divergence is GONE.
  it('SI6: a known macro called with an uncoverable arity throws, as upstream does', () => {
    expect(() => run(['!define BOLD(x) <b>x</b>', 'BOLD(a,b)'])).toThrow('Function not found BOLD');
  });

  // unwind-U3 RETIRED the former DIVERGENCES 4 and 5. Upstream's PATTERN_UNDEF
  // is `simpleKeyword("!undef")` (TLineType.java:87), so `!undefine` is no
  // directive; since the Python preprocessor it is a Python statement line
  // (`PythonLine.isStatementLine`, TLineType.java:266), and the jar answers
  // "Python syntax error: expected end of line but found 'FOO' (column 10)".
  // `EaterUndef` removes a variable only (EaterUndef.java:48-54).
  it('unwind-U3: !undef drops the variable; !undefine is a Python statement', () => {
    expect(preprocess('!define FOO bar\n!undef FOO\ntext FOO').lines).toEqual(['text FOO']);
    const outcome = preprocessOrError('!define FOO bar\n!undefine FOO\ntext FOO');
    expect(outcome.ok).toBe(false);
    if (!outcome.ok)
      expect(String(outcome.failure.cause)).toContain("Python syntax error: expected end of line but found 'FOO'");
  });

  it('unwind-U3: !undef leaves a like-named macro in place', () => {
    const { context } = run(['!define BOLD(x) <b>x</b>', '!undef BOLD', 'BOLD(hi)']);
    expect(context.functionsSet.doesFunctionExist('BOLD')).toBe(true);
    expect(output(context)).toEqual(['<b>hi</b>']);
  });
});

describe('TContext — nesting the flat loop could not express', () => {
  it('nests !foreach inside !foreach', () => {
    const { context } = run(['!foreach $a in ["x", "y"]', '!foreach $b in ["1", "2"]', '$a$b', '!endfor', '!endfor']);
    expect(output(context)).toEqual(['x1', 'x2', 'y1', 'y2']);
  });

  it('nests !if inside !while', () => {
    const { context } = run([
      '!$i = 0',
      '!while $i < 4',
      '!if %mod($i, 2) == 0',
      'even $i',
      '!endif',
      '!$i = $i + 1',
      '!endwhile',
    ]);
    expect(output(context)).toEqual(['even 0', 'even 2']);
  });
});

describe('TContext — a failure of the host in a line (TContext.java:291-298)', () => {
  it('is "Fatal parsing error" on the line, logged, with the failure as its cause', () => {
    const failure = new TypeError('host failure');
    const notSafe = vi
      .spyOn(TContext.prototype as unknown as { executeOneLineNotSafe: () => never }, 'executeOneLineNotSafe')
      .mockImplementation(() => {
        throw failure;
      });
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      let caught: unknown;
      try {
        run(['hello']);
      } catch (e) {
        caught = e;
      }
      expect(caught).toBeInstanceOf(EaterException);
      expect((caught as EaterException).message).toBe('Fatal parsing error');
      expect((caught as EaterException).cause).toBe(failure);
      expect(logged).toHaveBeenCalledWith('TContext.executeOneLineSafe: Fatal parsing error', failure);
    } finally {
      notSafe.mockRestore();
      logged.mockRestore();
    }
  });
});
