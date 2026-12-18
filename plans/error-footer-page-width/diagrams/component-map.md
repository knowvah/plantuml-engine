# Component map — what efw touches

Green: created. Rendered with `scripts/oracle-render.sh` at planning; it parses.

```plantuml
@startuml
title Components touched by efw
package "tests/oracle/svg-conformance" {
  [error-page-footer.ts] as H #lightgreen
  [error-page-footer.test.ts] as HT #lightgreen
  [class-oneline-body gate] as G1
  [actor-line-routing gate] as G2
  [object-colour-refusal gate] as G3
  [compare.ts] as C
  [normalize.ts] as N
}
[src/core/version.ts] as V
package docs {
  [svg-conformance.md] as D1
  [DIVERGENCES.md] as D2
}
HT --> H : tests
G1 --> H : imports nonFooterDiffs
G2 --> H : imports nonFooterDiffs
G3 --> H : imports nonFooterDiffs
G1 --> C : compareSvg
H --> N : normalizeSvg
H --> C : compareSvg
H --> V : fullDescription
D2 --> D1 : points to the ruling
@enduml
```
