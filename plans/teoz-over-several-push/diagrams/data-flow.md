# Data flow — the issue repro in the jar

Upstream's `ensureDisjoint` for `note over A, B` `& note left of C` (`PlayingSpace.java:238-286`,
`NoteTile.java:176-188,315-332`). After T1 the port registers the same `DisjointConstraint`.
Rendered through the jar at planning: parses, no error page.

```plantuml
@startuml
participant "PlayingSpace\nensureDisjoint" as ps
participant "NoteTile\nnote over A, B" as left
participant "NoteTile\nnote left of C" as right
participant "RealLine" as line
ps -> left : getMaxX
left -> left : used = max(preferred, posD(B) - posB(A)), read pre-solve
left --> ps : max(middle(posC A, posC B) + used/2, posD(B))
ps -> right : getMinX
right --> ps : posC(C) - width
ps -> ps : cannotPushApart? C is right of B, so no
ps -> line : bMin.ensureBiggerThan(aMax)
note right of line : one compile pushes C right;\nthe jar draws 276 wide, A at 21.681
@enduml
```
