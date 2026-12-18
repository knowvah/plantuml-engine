/** Runs one command class on a real `StateDiagram`, for the command tests of `src/core` and the state engine. */
import { expect } from 'vitest';

import type { Entity } from '../../src/core/abel/Entity.js';
import { LeafType } from '../../src/core/abel/LeafType.js';
import { CommandControl } from '../../src/core/command/CommandControl.js';
import type { CommandExecutionResult } from '../../src/core/command/CommandExecutionResult.js';
import type { CommandMultilines2 } from '../../src/core/command/CommandMultilines2.js';
import { ParserPass } from '../../src/core/command/ParserPass.js';
import type { SingleLineCommand2 } from '../../src/core/command/SingleLineCommand2.js';
import { Display } from '../../src/core/klimt/creole/Display.js';
import { createStyleDispatch } from '../../src/core/style/style-dispatch.js';
import { PreprocessingArtifact } from '../../src/core/tim/PreprocessingArtifact.js';
import { StringLocated } from '../../src/core/tim/StringLocated.js';
import { BlocLines } from '../../src/core/utils/BlocLines.js';
import { createStateDiagram, type StateDiagram } from '../../src/diagrams/state/StateDiagram.js';

/** What {@link runLine} and {@link runBlock} answer for a command that succeeded. */
export const OK = 'ok';

/** A diagram holding one STATE leaf per name, with `skinparam` set before the first line. */
export function diagramWith(names: readonly string[] = [], skinparam: Record<string, string> = {}): StateDiagram {
  const style = { ...createStyleDispatch({}), skinparam: new Map(Object.entries(skinparam)) };
  const diagram = createStateDiagram({ lines: [] }, new PreprocessingArtifact(), undefined, style);
  for (const name of names)
    diagram.reallyCreateLeaf(
      undefined,
      diagram.quarkInContext(true, name),
      Display.getWithNewlines(diagram.getPragma(), name),
      LeafType.STATE,
      undefined,
    );
  return diagram;
}

/** The entity of that simple name, whatever group is open and wherever it is. */
export function entityOf(diagram: StateDiagram, name: string): Entity {
  const entity = [...diagram.leafs(), ...diagram.groups()].find((e) => e.getName() === name);
  if (entity === undefined) throw new Error(`no entity named ${name}`);
  return entity;
}

/** {@link OK}, or the error's text. */
function textOf(result: CommandExecutionResult): string {
  return result.isOk() ? OK : result.getError();
}

export function runLine<S>(
  command: SingleLineCommand2<S>,
  system: S,
  line: string,
  pass: ParserPass = ParserPass.ONE,
): string {
  const located = new StringLocated(line, undefined);
  expect(command.isValid(located)).toBe(CommandControl.OK);
  return textOf(command.execute(system, located, pass));
}

export function runBlock<S>(
  command: CommandMultilines2<S>,
  system: S,
  lines: readonly string[],
  pass: ParserPass = ParserPass.ONE,
): string {
  const bloc = BlocLines.fromArray([...lines]);
  expect(command.isValid(bloc)).toBe(CommandControl.OK);
  return textOf(command.execute(system, bloc, pass));
}

/** The text of a display's lines. */
export function linesOf(entity: Entity): string[] {
  return [...entity.getDisplay()].map(String);
}
