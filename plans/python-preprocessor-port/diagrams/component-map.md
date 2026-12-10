# Component map: what the mission adds and touches

```plantuml
@startuml
title python-preprocessor-port: components
package "src/core/tim (modified)" {
  [TContext] as TC
  [TContextPython] as TCP
  [PythonChunks] as PC
  [FunctionsSet] as FS
}
package "src/core/tim (new)" {
  [PythonRunner] as PR
  [PythonMacros] as PM
  [PythonHint] as PH
  [PythonColorModule] as PCM
}
package "src/core/sanskrit (new)" {
  [PyLexer + PyParser] as FE
  [Resolver + CodeGen] as CG
  [Interp + PyOps] as IN
  [Builtins, Methods, Fmt, libs] as LIB
}
package "existing seams" {
  [clock.ts] as CLK
  [decimal/BigDecimal (extended)] as BD
  [diagrams/yaml parser] as YP
  [security] as SEC
}
TC --> PC : collapse body
TC --> TCP : Python half of TContext
TCP --> PR : run, interpolate, macros
TCP --> YP : YAML header (allowlisted)
TCP --> PH : error hints
PR --> PM : macro declare, expand
PR --> PCM : color module
PR --> IN : run chunks
PR --> SEC : getenv, file_exists, resource
FS --> PR : reserved macro names
FE --> CG : AST
CG --> IN : Code
IN --> LIB : builtins and modules
LIB --> BD : float formatting, fsum
IN --> CLK : time and datetime now
@enduml
```
