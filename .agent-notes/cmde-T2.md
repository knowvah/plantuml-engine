## Observation: description ignores strictUml when resolving componentStyle
- **Context**: cmde T2, porting the description skin param's `componentStyle()`.
- **Finding**: Upstream `SkinParam#componentStyle` returns UML2 whenever `strictUmlStyle()` is on (`SkinParam.java:850-852`).
  The port's `mapComponentStyle(theme.componentStyle)` (`usymbol-resolve.ts:82`) and `DescriptionSkinParam` read only
  `skinparam componentStyle`, so `skinparam style strictuml` + `componentStyle uml1` would draw UML1 here. Not
  measured against the jar.
- **Impact**: A probe with an oracle decides whether it is a divergence; both readers must change together.
- **Confidence**: High for the code reading; Low that a corpus row exercises it.
