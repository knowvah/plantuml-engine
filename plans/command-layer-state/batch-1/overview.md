# Batch 1: acceptance rows, the factory, common commands

Nothing in this batch is reachable from `parseState`. Its close skips the survey (task contract).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-acceptance-rows.md) | Author the probe table as fixtures with jar oracles; gate them; capture the snapshot | orchestrator | `tests/fixtures/command-layer-state/*`, `tests/oracle/svg-conformance/command-layer-state.authored.test.ts` | T0 | [x] |
| [T2](T2-factory.md) | `PSystemCommandFactory`, `ProtectedCommand`, `errorAt` | typescript-pro | `src/core/command/{PSystemCommandFactory,ProtectedCommand,CommandExecutionResult}.ts`, tests | T1 | [x] |
| [T3](T3-common-commands.md) | `CommonCommands` and the classes it registers that core lacks | typescript-pro | `src/core/command/*`, `src/core/classdiagram/command/*`, `src/core/statediagram/command/*`, tests | T2 | [x] |

Run them one after the other (one writer at a time).

## Interface contracts (T2's output, consumed by T3 to T11)

```ts
// src/core/command/PSystemCommandFactory.ts
export interface ClaimInput {
  readonly lines: readonly string[];
  readonly index: number;
  readonly lineAt: (i: number) => StringLocated; // the line with its document location
}
export interface Claim<S> {
  readonly nextIndex: number;              // first line after the command
  execute(system: S, pass: ParserPass): CommandExecutionResult;   // never called when the pass is not eligible
}
export interface FactoryCommand<S> {
  readonly name: string;                   // the Java class name
  isEligibleFor(pass: ParserPass): boolean;
  claim(input: ClaimInput): Claim<S> | undefined;   // touches no diagram
}
export function singleLine<S>(name: string, command: SingleLineCommand2<S>): FactoryCommand<S>;
export function multiLine<S>(name: string, command: MultilineCommand<S>): FactoryCommand<S>;

export interface CommandSystem {
  getRequiredPass(): ReadonlySet<ParserPass>;
  startingPass(pass: ParserPass): void;
  checkFinalError(): string | undefined;
}
export abstract class PSystemCommandFactory<S extends CommandSystem> {
  protected abstract initCommandsList(cmds: FactoryCommand<S>[]): void;
  createSystem(source: UmlSource, system: S, dispatch?: StyleDispatch): S | ParseRefusal;
}
```

The names are the contract. If the Java or an existing core type forces another shape, change it here in the same commit
and journal why.

## Batch close

Task contract "Batch close", without the survey. Journal T1's capture input count and the `PENDING` count.
