# Component map

Which file each task writes, and what reads it.

```plantuml
@startuml
package "src" {
  [License.ts] as License
  [PSystemLicense.ts] as Page
  [themes-source.ts] as Themes
}
package "tests/unit/version" {
  [License.test.ts] as LT
  [PSystemLicense.test.ts] as PT
}
package "authored rows" {
  [jar captures] as Jar
  [build-authored-baseline.mts] as Tool
  [authored-baseline.json] as Baseline
}
package "accounting" {
  [accepted-divergences.json] as Ledger
  [DIVERGENCES.md] as Div
}
Page --> License : draws its lines
LT --> License : asserts 68 lines (T1, T2)
LT --> Jar : reads the year range (T1)
LT --> Themes : reads the authors (T2)
LT --> Div : checks the quoted year (review)
PT --> Page : asserts 581 x 827 (T2)
Tool --> Page : renders the three fixtures
Tool --> Baseline : writes the scores (T3)
Ledger --> Baseline : re-signs three rows (T3)
Div --> Ledger : explains the signed rows (T3)
@enduml
```
