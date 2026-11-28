# Data flow: a `<style>` block to a merged style (after the mission)

```plantuml
@startuml
title Style resolution after step 1 of #222
participant "style-command.ts\n(CommandStyleMultilinesCSS)" as cmd
participant "StyleLoader" as loader
participant "RawStyleParser" as parser
participant "LegacyStyleFlattener" as flat
participant "StyleBuilder" as builder
participant "StyleIndex" as index
participant "engine image\n(e.g. EntityImage*)" as engine

loader -> parser : plantuml.skin text
parser --> loader : RawStyleSheet / MergedStyleNode
loader -> flat : flatten(root)
flat --> loader : Style[] keyed by StyleQuery
loader -> builder : loadInternal(style) per style
builder -> index : withLoaded(style)

cmd -> parser : style block body
alt StyleParsingException
  parser --> cmd : message + 0-based line
  cmd -> cmd : errorAt(block start + 1 + line)
else parsed
  parser --> cmd : MergedStyleNode
  cmd -> flat : flatten(root)
  flat --> cmd : Style[]
  cmd -> builder : muteStyle(styles)
  builder -> index : withMuted(styles), new index
end

engine -> builder : getMergedStyle(StyleQueries.X.withStereotype(s))
builder -> index : getMergedStyle(query, perDiagramCache)
index --> builder : fold of findMatching(query)
builder --> engine : Style
@enduml
```
