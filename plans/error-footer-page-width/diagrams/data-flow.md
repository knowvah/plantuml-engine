# Data flow — one authored error row

Rendered with `scripts/oracle-render.sh` at planning; it parses.

```plantuml
@startuml
title An authored error row under the #283 rule
participant "authored gate" as G
participant "error-page-footer.ts" as H
participant "compareSvg" as C
G -> H : nonFooterDiffs(ours, jar)
H -> H : footerPaths(jar): version text, From text, its rect
H -> H : versionWidthRefusal(jar) and versionWidthRefusal(ours)
H -> C : compareSvg(ours, jar)
C --> H : diffs
H --> G : diffs not on the footer
alt nonFooterDiffs empty and label, line, Welcome match
  G -> G : row passes (ERROR_PAGE)
else
  G -> G : row held OPEN at maxDiffs
end
@enduml
```
