# Component map

Which file each task writes, and what reads it.

```plantuml
@startuml
package "src/diagrams/version" {
  [License.ts] as License
  [PSystemLicense.ts] as Page
}
package "tests/unit/version" {
  [License.test.ts] as LT
  [PSystemLicense.test.ts] as PT
}
package "authored rows" {
  [build-authored-baseline.mts] as Tool
  [authored-baseline.json] as Baseline
  [utility ratchet test] as Ratchet
}
package "accounting" {
  [accepted-divergences.json] as Ledger
  [DIVERGENCES.md] as Div
}
Page --> License : getText1 and getText2
LT --> License : asserts 64 lines (T1)
PT --> Page : asserts 581 x 779 rows (T1)
Tool --> Page : renders the three fixtures
Tool --> Baseline : writes the scores (T2)
Ratchet --> Baseline : holds the scores
Ledger --> Baseline : re-signs three rows (T2)
Div --> Ledger : explains the signed rows (T2)
@enduml
```
