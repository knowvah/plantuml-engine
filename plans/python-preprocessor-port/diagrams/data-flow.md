# Data flow: a diagram with Python lines (after the mission)

```plantuml
@startuml
title Python lines through the preprocessor (target state)
participant "BlockUmlBuilder" as B
participant "TContext" as T
participant "PythonChunks" as C
participant "TContextPython" as TP
participant "PythonRunner" as R
participant "Interp (sanskrit)" as I
B -> T : body lines + YAML header (D8)
T -> C : collapse(body, pythonSources)
C --> T : body with one PYTHON line per chunk
loop each line of the collapsed body
  alt PYTHON chunk, routed to Python
    T -> TP : executePython(chunk)
    TP -> R : run(code, chunk lines)
    R -> I : compile + run (step limit 10M)
    I --> R : emitted lines or PyError
    R --> TP : lines, or EaterExceptionMessage at a diagram line
    TP --> T : add lines to the result list
  else PYTHON chunk, routed legacy (#3032 rule)
    T -> T : executeLegacyAffectation / addPlain
  else plain text line
    T -> TP : addPlain: unescape double bang, interpolate, expand macros
    TP --> T : result lines
  end
end
T --> B : preprocessed lines
@enduml
```
