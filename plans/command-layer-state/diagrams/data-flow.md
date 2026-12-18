# Data flow after the state move

One factory walks the source once per pass. Commands drive `StateDiagram`; the projection still feeds layout until
#303 and #304.

```plantuml
@startuml
skinparam componentStyle rectangle
component "UmlSource\n(preprocessed lines)" as src
component "StateDiagramFactory\ninitCommandsList" as fac
component "core PSystemCommandFactory\nclaim, then execute per pass" as core
component "ProtectedCommand" as prot
component "command classes\n(core shared, state own)" as cmds
component "StateDiagram\nEntity, Link, records" as sd
component "state-ast-from-diagram.ts\n(projection, transitional)" as proj
component "layout.ts, renderer.ts" as draw
component "ParseRefusal\n(error page)" as err
src --> core : lines, ONE TWO THREE
fac --> core : registered list, in order
core --> prot : the first command that claims
prot --> cmds : execute
cmds --> sd : quarkInContext, addLink,\nrecords (D4)
core --> err : no claim, an error,\ncheckFinalError
sd --> proj : after the last pass
proj --> draw : StateDiagramAST
@enduml
```
