# Component map — teoz-self-note-stack

Which port modules read a note-on-message wrapper chain, and the upstream class each mirrors. T1 changes the three
consumers marked T1; T2 the two marked T2.

```plantuml
@startuml
skinparam componentStyle rectangle
package "src/diagrams/sequence" {
  [sequence-layout-note.ts\nlayoutNotesOnMessage / wrapSide / Chain] as note
  [sequence-note-anchor.ts\nnoteAnchor (T1)] as anchor
  [sequence-tile-margins.ts\nensureOwnBoxClearsSelf (T1)] as margins
  [sequence-layout-frame-extent.ts\ngeoSpan / selfDrawnSpan (T2)] as frame
  [sequence-layout-self-reach.ts\nselfWrapperOffset (T2; split out at review)] as clearance
}
package "upstream teoz" {
  [TileBuilder.buildOne] as tb
  [CommunicationTileSelfNoteRight / Left] as self
  [CommunicationTileNoteBottomTopAbstract] as bt
  [GroupingTile.stableMaxX / stableMinX] as gt
}
note --> anchor : asks where the note starts
note --> frame : drawn extent per note geo
margins ..> anchor : selfCompWidth
clearance ..> frame : loop drawn extent
tb --> self : wraps the tile so far, once per note
self --> bt : may wrap or be wrapped by
gt --> self : reads only the outermost wrapper
note ..> tb : mirrors the fold
anchor ..> self : mirrors getNotePosition
margins ..> self : mirrors ensureOwnBoxClearsNote
clearance ..> gt : mirrors stableMaxX
@enduml
```
