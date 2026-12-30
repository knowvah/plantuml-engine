/** `PSystemCommandFactory#createSystem` over a two-pass fake system. @see PSystemCommandFactory.java:144-232, 317-370 */
import { describe, expect, it } from 'vitest';

import type { UmlSource } from '../../../../src/core/block-extractor.js';
import { CommandExecutionResult } from '../../../../src/core/command/CommandExecutionResult.js';
import { CommandMultilines2 } from '../../../../src/core/command/CommandMultilines2.js';
import { MultilinesStrategy } from '../../../../src/core/command/MultilinesStrategy.js';
import { ParserPass } from '../../../../src/core/command/ParserPass.js';
import {
  type FactoryCommand,
  multiLine,
  PSystemCommandFactory,
  singleLine,
} from '../../../../src/core/command/PSystemCommandFactory.js';
import { SingleLineCommand2 } from '../../../../src/core/command/SingleLineCommand2.js';
import { Trim } from '../../../../src/core/command/Trim.js';
import { Lazy } from '../../../../src/core/Lazy.js';
import type { ParseRefusal } from '../../../../src/core/parse-refusal.js';
import { RegexConcat } from '../../../../src/core/regex/RegexConcat.js';
import { RegexLeaf } from '../../../../src/core/regex/RegexLeaf.js';
import { StyleParsingException } from '../../../../src/core/style/parser/StyleParsingException.js';
import type { StyleDispatch } from '../../../../src/core/style/style-dispatch.js';
import type { LineLocation } from '../../../../src/core/tim/LineLocation.js';
import { TopLineLocation } from '../../../../src/core/tim/TopLineLocation.js';
import type { BlocLines } from '../../../../src/core/utils/BlocLines.js';

const { ONE, TWO } = ParserPass;

/** Records what happened to it, in order. */
class FakeSystem {
  readonly log: string[] = [];
  finalError: string | undefined;

  getRequiredPass(): ReadonlySet<ParserPass> {
    return new Set([ONE, TWO]);
  }
  startingPass(pass: ParserPass): void {
    this.log.push(`start ${pass}`);
  }
  checkFinalError(): string | undefined {
    return this.finalError;
  }
}

type Execute = (system: FakeSystem, pass: ParserPass, location?: LineLocation) => CommandExecutionResult;

const logged =
  (text: string): Execute =>
  (system, pass) => {
    system.log.push(`${text} ${pass}`);
    return CommandExecutionResult.ok();
  };

/** The result of a command that swaps the diagram; the fakes share no member with `AbstractDiagram`'s brand. */
const newDiagramOf = (next: object): CommandExecutionResult => CommandExecutionResult.newDiagram(next);

/** One line matching `word`, eligible on `passes`. */
function word(pattern: string, passes: readonly ParserPass[], execute: Execute): SingleLineCommand2<FakeSystem> {
  return new (class extends SingleLineCommand2<FakeSystem> {
    constructor() {
      super(RegexConcat.build(`word ${pattern}`, RegexLeaf.start(), new RegexLeaf(pattern), RegexLeaf.end()));
    }
    override isEligibleFor(pass: ParserPass): boolean {
      return passes.includes(pass);
    }
    protected executeArg(system: FakeSystem, location: LineLocation | undefined, _arg: unknown, pass: ParserPass) {
      return execute(system, pass, location);
    }
  })();
}

/** `block` … `end`. */
function block(executeBlock: (system: FakeSystem, lines: BlocLines) => CommandExecutionResult) {
  return new (class extends CommandMultilines2<FakeSystem> {
    constructor() {
      super(
        RegexConcat.build('block', RegexLeaf.start(), new RegexLeaf('block'), RegexLeaf.end()),
        MultilinesStrategy.KEEP_STARTING_QUOTE,
        Trim.BOTH,
        new Lazy(() => /^end$/),
      );
    }
    protected explainNow(): string | undefined {
      return undefined;
    }
    protected executeNow(system: FakeSystem, lines: BlocLines) {
      return executeBlock(system, lines);
    }
  })();
}

class FakeFactory extends PSystemCommandFactory<FakeSystem> {
  inits = 0;
  constructor(private readonly registered: readonly FactoryCommand<FakeSystem>[]) {
    super();
  }
  protected initCommandsList(cmds: FactoryCommand<FakeSystem>[]): void {
    this.inits++;
    cmds.push(...this.registered);
  }
}

const sourceOf = (...lines: string[]): UmlSource => ({ lines, type: 'state' });

/** The lines stand at document lines 10, 20, … and at trace indexes 1, 2, …. */
const placed = (...lines: string[]): UmlSource => ({
  ...sourceOf(...lines),
  linePositions: lines.map((_, i) => 10 * (i + 1)),
  traceIndexes: lines.map((_, i) => i + 1),
});

const refusalOf = (result: FakeSystem | ParseRefusal): ParseRefusal => {
  if ('refused' in result) return result;
  throw new Error('not refused');
};

describe('PSystemCommandFactory#createSystem', () => {
  it('claims a line on every pass and executes it on the eligible one only', () => {
    const system = new FakeSystem();
    const claims: string[] = [];
    const only2: FactoryCommand<FakeSystem> = {
      name: 'only2',
      isEligibleFor: (pass) => pass === TWO,
      claim: ({ index }) => {
        claims.push(`claim ${index}`);
        return { nextIndex: index + 1, execute: (s, pass) => logged('two')(s, pass) };
      },
    };
    const result = new FakeFactory([only2]).createSystem(sourceOf('a', 'b'), system);
    expect(result).toBe(system);
    expect(claims).toEqual(['claim 0', 'claim 1', 'claim 0', 'claim 1']);
    expect(system.log).toEqual([`start ${ONE}`, `start ${TWO}`, `two ${TWO}`, `two ${TWO}`]);
  });

  it('runs the first registered of two commands that match a line', () => {
    const system = new FakeSystem();
    const commands = [
      singleLine('First', word('a+', [ONE], logged('first'))),
      singleLine('Second', word('a', [ONE], logged('second'))),
    ];
    const factory = new FakeFactory(commands);
    factory.createSystem(sourceOf('a'), system);
    factory.createSystem(sourceOf('a'), new FakeSystem());
    expect(system.log).toEqual([`start ${ONE}`, `first ${ONE}`, `start ${TWO}`]);
    expect(factory.inits).toBe(1);
  });

  it('gives a command its line location, and skips the start and end directives of a hand-built source', () => {
    const positions: unknown[] = [];
    const command = word('a', [ONE], (_s, _p, location) => {
      positions.push(location?.getPosition());
      return CommandExecutionResult.ok();
    });
    const factory = new FakeFactory([singleLine('A', command)]);
    factory.createSystem(placed('a', 'a'), new FakeSystem());
    const result = factory.createSystem(sourceOf('@startuml', 'a', '@enduml'), new FakeSystem());
    expect('refused' in result).toBe(false);
    expect(positions).toEqual([10, 20, 1]);
  });

  it('tells a line that its top line called for which line that was, and changes nothing a reader of the location sees', () => {
    const seen: LineLocation[] = [];
    const command = word('a', [ONE], (_s, _p, location) => {
      seen.push(location!);
      return CommandExecutionResult.ok();
    });
    // The second line stands at line 20 of a library, and line 7 of the document called for it.
    const source = { ...placed('a', 'a'), callerPositions: [undefined, 7] };
    new FakeFactory([singleLine('A', command)]).createSystem(source, new FakeSystem());
    const [own, called] = seen;
    expect(own).not.toBeInstanceOf(TopLineLocation);
    expect(called).toBeInstanceOf(TopLineLocation);
    expect([(called as TopLineLocation).getTopLinePosition(), (called as TopLineLocation).isTopLine()]).toEqual([
      7,
      false,
    ]);
    expect([called!.getPosition(), called!.getDescription(), called!.getParent()]).toEqual([
      20,
      own!.getDescription(),
      undefined,
    ]);
  });

  it('refuses a line no command claims as a syntax error at that line', () => {
    const factory = new FakeFactory([singleLine('A', word('a', [ONE], logged('a')))]);
    expect(factory.createSystem(placed('a', 'zz', 'a'), new FakeSystem())).toEqual({
      refused: true,
      kind: 'syntax',
      line: 20,
      traceIndex: 2,
      consumed: 2,
      message: 'Syntax Error?',
      commandScore: 0,
    });
  });

  it('refuses a failed multi-line command at its opener, its trace ending on the closer', () => {
    const factory = new FakeFactory([
      multiLine(
        'Block',
        block(() => CommandExecutionResult.error('No note defined', 4)),
      ),
      singleLine('Any', word('.*', [ONE], logged('any'))),
    ]);
    expect(factory.createSystem(placed('x', 'block', 'body', 'end', 'y'), new FakeSystem())).toEqual({
      refused: true,
      kind: 'execution',
      line: 20,
      traceIndex: 4,
      consumed: 4,
      message: 'No note defined',
      commandScore: 4,
    });
  });

  it('ends the trace on the error location of a result that has one', () => {
    const bad = block((_s, lines) => CommandExecutionResult.errorAt('Bad row', lines.getAt(1)));
    const refusal = refusalOf(
      new FakeFactory([multiLine('Block', bad)]).createSystem(placed('block', 'row', 'row2', 'end'), new FakeSystem()),
    );
    expect([refusal.line, refusal.traceIndex, refusal.consumed, refusal.message]).toEqual([20, 2, 2, 'Bad row']);
  });

  it('tries the later commands when a multi-line command finds no block', () => {
    const system = new FakeSystem();
    const factory = new FakeFactory([
      multiLine(
        'Block',
        block((s) => logged('block')(s, ONE)),
      ),
      singleLine('Any', word('.*', [ONE], logged('any'))),
    ]);
    factory.createSystem(sourceOf('block', 'body'), system);
    expect(system.log).toEqual([`start ${ONE}`, `any ${ONE}`, `any ${ONE}`, `start ${TWO}`]);
  });

  it('turns a throwing command into the mail-this-log execution error', () => {
    const boom = new Error('boom');
    const command = word('a', [ONE], () => {
      throw boom;
    });
    const refusal = refusalOf(
      new FakeFactory([singleLine('A', command)]).createSystem(sourceOf('a'), new FakeSystem()),
    );
    expect(refusal.kind).toBe('execution');
    expect(refusal.message).toMatch(/^You should send a mail to plantuml@gmail\.com with this log \(V.*\) boom$/);
    expect(refusal.rootCause).toBe(boom);
  });

  it('goes on with the diagram a command returned', () => {
    const [first, second] = [new FakeSystem(), new FakeSystem()];
    const swap = word('swap', [ONE], () => newDiagramOf(second));
    const factory = new FakeFactory([singleLine('Swap', swap), singleLine('A', word('a', [ONE], logged('a')))]);
    expect(factory.createSystem(sourceOf('swap', 'a'), first)).toBe(second);
    expect(second.log).toEqual([`a ${ONE}`, `start ${TWO}`]);
  });

  it('throws on a returned diagram of another class', () => {
    const swap = word('swap', [ONE], () => newDiagramOf({}));
    const factory = new FakeFactory([singleLine('Swap', swap)]);
    expect(() => factory.createSystem(sourceOf('swap'), new FakeSystem())).toThrow(
      new Error('ClassCastException: the new diagram is of another class'),
    );
  });

  it('ends the pass at an end directive, and reads one in another case as a line', () => {
    const system = new FakeSystem();
    const factory = new FakeFactory([singleLine('A', word('a', [ONE], logged('a')))]);
    factory.createSystem(sourceOf('a', '@enduml', 'a'), system);
    expect(system.log).toEqual([`start ${ONE}`, `a ${ONE}`, `start ${TWO}`]);
    for (const line of ['@ENDUML', '@STARTUML'])
      expect(refusalOf(factory.createSystem(placed('a', line, 'a'), new FakeSystem()))).toMatchObject({
        kind: 'syntax',
        line: 20,
        message: 'Syntax Error?',
      });
  });

  it('asks a multi-line command only about the lines that can end its block', () => {
    const command = block(() => CommandExecutionResult.ok());
    const asked: number[] = [];
    const isValid = command.isValid.bind(command);
    command.isValid = (lines) => {
      asked.push(lines.size());
      return isValid(lines);
    };
    const body = Array.from({ length: 50 }, (_, i) => `row ${i}`);
    const factory = new FakeFactory([multiLine('Block', command)]);
    const result = factory.createSystem(sourceOf('block', ...body, 'end'), new FakeSystem());
    expect('refused' in result).toBe(false);
    const [opener, firstRound, closer] = [1, 1, body.length + 2];
    expect(asked).toEqual([opener, firstRound, closer, opener, firstRound, closer]);
  });

  it('refuses a final error on the line after the start line', () => {
    const system = new FakeSystem();
    system.finalError = 'not compatible';
    const factory = new FakeFactory([singleLine('A', word('a', [ONE], logged('a')))]);
    expect(factory.createSystem(placed('a', 'a', 'a'), system)).toEqual({
      refused: true,
      kind: 'final',
      line: 10,
      traceIndex: 1,
      consumed: 1,
      message: 'not compatible',
      commandScore: 0,
    });
  });

  it('executes the pending style declarations where they stand, on the first pass only', () => {
    const system = new FakeSystem();
    const factory = new FakeFactory([singleLine('A', word('a', [ONE, TWO], logged('a')))]);
    const dispatch = {
      skinparam: new Map<string, string>(),
      style: { executeStyle: (style: string) => system.log.push(style) },
      pending: [
        { position: 15, style: 'between' },
        { position: 25, style: 'after' },
      ],
    } as unknown as StyleDispatch;
    expect(factory.createSystem(placed('a', 'a'), system, dispatch)).toBe(system);
    expect(system.log).toEqual([
      `start ${ONE}`,
      `a ${ONE}`,
      'between',
      `a ${ONE}`,
      'after',
      `start ${TWO}`,
      `a ${TWO}`,
      `a ${TWO}`,
    ]);
  });

  it.each([
    ['before a line', 5],
    ['after the last one', 99],
  ])('refuses a rejected <style> block %s', (_where, position) => {
    const dispatch = {
      skinparam: new Map<string, string>(),
      style: {
        executeStyle: () => {
          throw new StyleParsingException('bad sheet');
        },
      },
      pending: [{ position, style: 'x' }],
    } as unknown as StyleDispatch;
    const factory = new FakeFactory([singleLine('A', word('a', [ONE], logged('a')))]);
    const refusal = refusalOf(factory.createSystem(placed('a'), new FakeSystem(), dispatch));
    expect([refusal.kind, refusal.message]).toEqual(['execution', 'Error in style definition: bad sheet']);
  });
});
