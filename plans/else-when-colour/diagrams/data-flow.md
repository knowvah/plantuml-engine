# Data flow: a branch's parens colour

```plantuml
@startuml
participant "if-dispatch.ts" as P
participant "if builder" as B
participant "withBranchInColor\n(new, T2)" as W
participant "walk-if-*.ts" as K
participant "activity-rainbow.ts" as R

P -> B : ActivityIf.elseLabelColor\nActivityElseIf.labelColor
B -> W : tile, body, trailing, colour
alt branch is empty
  W --> B : inLabel.color = trailing arrow's
else parens carry a colour
  W --> B : inLabel.color = the parens' colour
else
  W --> B : tile unchanged
end
B -> K : tile tree
K -> K : applyInColor copies it to the edge
K -> R : edge.color
R --> R : members, dashes, neutral grey
@enduml
```
