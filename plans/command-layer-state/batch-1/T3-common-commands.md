# T3: `CommonCommands` and its missing classes

**Context.** Eight engines hold a copy of `common-commands-1.ts`. State has a third of it, so `minwidth`, `page`, `rotate`
and the `!pragma graphviz_dot` refusal are wrong there.

**Task.** Port, per D3:
- Classes, from `$J/command/`: `CommandNope`, `CommandPragma`, `CommandMinwidth`, `CommandPage`, `CommandRotate`.
- Classes, from `$J/classdiagram/command/`: `CommandNamespaceSeparator`, `CommandHideShowByVisibility`,
  `CommandHideShowByGender`. The last two act on a class or a description diagram
  (`CommandHideShowByVisibility.java:121-128`, `CommandHideShowByGender.java:148-190`). State does not reach those
  branches, so port the pattern and the ignored branch, and throw `unported: <Java line>` in the others, naming the
  class and description steps.
- `$J/statediagram/command/CommandHideEmptyDescription.java`, through a structural
  `setHideEmptyDescription(boolean)` on the diagram.
- `CommonCommands.ts`: `addTitleCommands`, `addCommonCommands2`, `addCommonScaleCommands`, `addCommonHides`,
  `addCommonCommands1`, in the Java's order (`CommonCommands.java:55-125`).

A matcher-backed entry claims against a throwaway target and executes against the real one, so passes TWO and THREE
change nothing. Find the target members each matcher needs in `cheneer/common-commands-1.ts`.

**Write-set:** the files above and their tests under `tests/unit/core/`.
**Read-set:** `src/diagrams/cheneer/common-commands-1.ts`, `src/diagrams/timing/timing-common-commands.ts`,
`src/core/{annotations/commands,scale-command,sprite-commands,assume-transparent,skin/Pragma}.ts`,
`src/diagrams/state/state-commands.ts` rules 1 to 3b and 17.

**Decisions:** D3. **Interface inputs:** T2's `FactoryCommand`.
**Interface outputs:** `CommonCommands.addCommonCommands1<S extends CommonCommandSystem>(cmds: FactoryCommand<S>[]): void`
(consumed by T11).

**Acceptance.**
- Given `addCommonCommands1`, then the registered names equal the Java's list, in order.
- Given `page 0x3`, then the error is `Argument must be positive`; given `page 2x3` or `minwidth 300`, then OK.
- Given `!pragma graphviz_dot jdot`, then the error is
  `This directive has been renamed to '!pragma layout smetana'. Please update your diagram.`
- Given a title claimed on pass TWO, then the diagram's annotations are unchanged.
- Given `set separator none`, then `getNamespaceSeparator()` is undefined.

**Observability:** N/A — no new observable operations. **Rollback:** Reversible.
