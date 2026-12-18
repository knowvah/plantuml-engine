# Component map: what each task adds and retires

```plantuml
@startuml
left to right direction
package "src/diagrams/state (retired by T12)" {
  component "parser.ts loop\npending note, pending json" as loop
  component "state-commands.ts\nrules 1-3b, 17" as rules
  component "state-commands-declarations.ts" as decl
  component "state-transitions.ts\nstate-node-style.ts\nstate-link-add.ts" as trans
  component "state-commands-notes.ts\nstate-notes.ts\nstate-note-multiline.ts" as notes
  component "state-json-commands.ts" as json
}
package "src/core" {
  component "PSystemCommandFactory\nProtectedCommand" as fac
  component "CommonCommands" as common
  component "CommandRemoveRestore\nCommandHideShow2\nCommandUrl" as ent
  component "CommandCreateMap\nCommandCreateJson" as leafs
  component "CommandFactoryNote\nCommandFactoryNoteOnEntity" as nfac
}
package "src/diagrams/state/command (new)" {
  component "CommandCreateState\nCommandAddField\ngroups, regions, ends" as st
  component "CommandLinkState\nCommandLinkStateReverse" as ln
}
loop --> fac : T2, T11
rules --> common : T3
rules --> ent : T4
json --> leafs : T5
notes --> nfac : T6
decl --> st : T7, T8
trans --> ln : T9
@enduml
```
