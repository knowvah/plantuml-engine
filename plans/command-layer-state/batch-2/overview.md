# Batch 2: shared entity, map, json and note commands

Nothing in this batch is reachable from `parseState`. Its close skips the survey.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T4](T4-entity-commands.md) | `CommandRemoveRestore`, `CommandHideShow2`, `CommandUrl` | typescript-pro | `src/core/classdiagram/command/*`, tests | T2 | [x] |
| [T5](T5-map-json.md) | `CommandCreateMap`, `CommandCreateJson`, `CommandCreateJsonSingleLine` | typescript-pro | `src/core/objectdiagram/command/*`, tests | T2 | [x] |
| [T6](T6-notes.md) | `CommandFactoryNote`, `CommandFactoryNoteOnEntity` | typescript-pro | `src/core/command/note/*`, tests | T2 | [x] |

Run them one after the other (one writer at a time).

## Interface contracts (consumed by T11)

```ts
// src/core/classdiagram/command/
export class CommandRemoveRestore extends SingleLineCommand2<CucaDiagram> {}
export class CommandHideShow2 extends SingleLineCommand2<CucaDiagram> {}
export class CommandUrl extends SingleLineCommand2<AbstractEntityDiagram> {}

// src/core/objectdiagram/command/  (onLeaf is the D4 recording hook)
export interface LeafCommandHooks { onLeaf?(entity: Entity, arg: RegexResult): void }
export class CommandCreateMap extends CommandMultilines2<AbstractEntityDiagram> { constructor(hooks?: LeafCommandHooks) }
export class CommandCreateJson extends CommandMultilines2<AbstractEntityDiagram> { constructor(hooks?: LeafCommandHooks) }
export class CommandCreateJsonSingleLine extends SingleLineCommand2<AbstractEntityDiagram> { constructor(hooks?: LeafCommandHooks) }

// src/core/command/note/  (onNote is the D4 recording hook)
export interface NoteRecord {
  readonly note: Entity;
  readonly host?: Entity;                  // absent for CommandFactoryNote
  readonly position?: Position;
  readonly lines: readonly string[];       // the display as written
  readonly color?: string;                 // raw COLOR group
  readonly url?: string;                   // raw [[...]]
}
export interface NoteCommandHooks { onNote?(record: NoteRecord): void }
export class CommandFactoryNote implements SingleMultiFactoryCommand<AbstractEntityDiagram> { constructor(hooks?: NoteCommandHooks) }
export class CommandFactoryNoteOnEntity implements SingleMultiFactoryCommand<AbstractEntityDiagram> {
  constructor(key: string, partialPattern: IRegex, mainPass: ParserPass, hooks?: NoteCommandHooks);
}
```

If `getSkinParam()` needs `getIHtmlColorSet`, type the diagram as `CommandFactoryNoteOnLink.ts#NoteOnLinkDiagram` does.

## Batch close

Task contract "Batch close", without the survey: gates, snapshot compare (0).
