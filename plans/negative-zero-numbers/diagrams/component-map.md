# Component map

```plantuml
@startuml
package "src/core" {
  component "svg-format.ts\n(changed: trimZeros)" as format
  component "java-number-format.ts\n(unchanged: keeps Java's\nsigned zero in label text)" as java
  component "svg-graphics-core.ts\n(comment only)" as klimt
  component "svg.ts, svg-shapes.ts\n(unchanged)" as strings
}
package "tests" {
  component "svg-negative-zero.ts\n(new)" as rule
  component "refusal-coverage-gate.ts\n(one more check)" as gate
}

klimt --> format : formatDecimal
strings --> format : formatDecimal, fmt
java --> format : javaFixedN only
gate --> rule : negativeZeros
gate --> klimt : renders every source
gate --> strings
@enduml
```
