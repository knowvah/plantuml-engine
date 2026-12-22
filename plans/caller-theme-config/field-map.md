# Field map: `Partial<Theme>` to config lines

The rule is D2. Check each row against its handler before you write it: this list was read off the handler tables at
planning, not executed. T3 and T4 make it a typed table, so a field missing from it does not compile.

## Style lines (T3, T4)

The order of all lines is by phase (D2 as amended, `PHASES` in `theme-config-line.ts`): `styleOverrides`, generic lines,
the `root`, `element` and `*` buckets of `colors.elements`, skinparams of one key, `<style>` declarations, the other
buckets, skinparams by stereotype. `styleOverrides` comes first in its own `<style>` block, so fields win.

| Field | Declaration |
|---|---|
| `styleOverrides` | its own selectors and properties, verbatim |
| `colors.text`, `colors.border` | `root { FontColor }`, `root { LineColor }` |
| `graph.rootElementBackground` | `element { BackGroundColor }` |
| `diagramMargin` | `document { Margin t r b l }` |
| `colors.arrow`, `colors.arrowHead` | `arrow { LineColor; HeadColor }` |
| `cardinalityFont{Size,Family,Color,Style}` | `arrow { cardinality { FontSize FontName FontColor FontStyle } }` |
| `colors.nodeBackground` | `activityDiagram { activity { BackGroundColor } }`, and the diamond (`activity-renderer-if-shapes.ts`) |
| `colors.elements.<sname>` | `<sname> { ... }`: every `ElementColors` property by its `PName`; `header`, `title` and `stereotype` sub-blocks; `*ByStereo` maps as `.tag { }`. Dotted keys nest (`circle.start`). Keys the port made up (`group.<symbol>`, `composite.<symbol>`, `cluster-title.<symbol>`, `visibilityicon.<kind>`) take the signature in `style-element-scope.ts`. |
| `colors.noteTagCascade`, `colors.showStereotypeByTag` | `note { .tag { } }`, `.tag { ShowStereotype false }` |
| `graph.classCascade*`, `classCascadeHeader*`, `classCascadeQualified*`, `genericCascade*`, `classTagCascade` | `classDiagram { class { ... header { } generic { } qualified { } .tag { } } }`; the property per field is in `style-caller-class-fields.ts` (`COLORS`, `NUMBERS`), read backwards |
| `graph.spotCascade*` | `spot { }` |
| `graph.classCascadeArrowColor`, `descriptionCascadeArrowColor`, `*ArrowTagCascade` | the diagram's `arrow { }`, `arrow { .tag { } }` |
| `graph.noteCascade*` | `note { }` |
| `graph.visibilityIcon{Line,Background}Cascade` | `visibilityIcon { public { } ... }` |
| `graph.stateArrowLineColor`, `stateArrowHeadColor`, `stateCascadeRoundCorner` | `stateDiagram { arrow { LineColor; HeadColor } RoundCorner }` |
| `graph.stateLineThickness`, `stateRoundCorner`, `stateName*`, `stateDescription*`, `stateCircle*`, `stateArrowLineThickness` | `stateDiagram { state { } }` and its sub-blocks (`git log -S<field>` finds the deleted writer) |
| `graph.activityBar{Fork,Join}Color` | `activityBar { .fork { } .join { } }` |
| `graph.actorFill`, `usecaseFill` | `actor { BackGroundColor }`, `usecase { BackGroundColor }` |
| `graph.activity.circleInk` | `activityDiagram { circle { LineColor } }` |
| `graph.json.*` except the unmapped ones | `jsonDiagram, yamlDiagram { node { header { } separator { } } arrow { } highlight { } }` |

## Skinparam lines (T3, T4)

The key is the one whose handler writes the field.

- **Root:** `fontFamily` defaultFontName · `fontSize` and `defaultFontSize` defaultFontSize · `linetype` ·
  `fixCircleLabelOverlapping` · `componentStyle` · `conditionStyle` · `conditionEndStyle` · `actorStyle` · `minimumWidth`
  minClassWidth · `strictUml` style strictuml · `genericDisplayOld` genericDisplay old · `footbox` ·
  `handwritten` (written as `!option handwritten`, `CommandSkinParam.java:101-103`) ·
  `monochrome` · `reverseColor` · `stereotypeAlignment` · `svgDimensionStyle` · `shadowing` · `packageStyle` · `nodeSep` ·
  `rankSep` · `wrapWidth` · `dpi` · `topurl` · `lengthAdjust` · `maxMessageSize` · `sameClassWidth` ·
  `classAttributeIconSize` · `groupInheritance` · `tabSize` · `hyperlinkUnderline` · `svgLinkTarget` ·
  `preserveAspectRatio` · `padding` · `swimlaneWidth` (`-1` is `same`) · `swimlaneWrapTitleWidth`
- **Colours:** `background` and `backgroundGradient` backgroundColor · `noteBackground` noteBackgroundColor ·
  `arrowLollipopColor`
- **Graph:** `classBackground`, `classHeaderBackground`, `classBorder`, `classBorderThickness`, `interfaceBackground`,
  `enumBackground`, `actorStroke` (actorBorderColor), `package{Background,Border,BorderThickness}`, `arrowThickness`,
  `arrowFont{Size,Family,Style,Color}`, `classFont*`, `classAttributeFont*`, `classStereotypeFont*`, `circledCharacter*`,
  `icon*Color`, `icon*BackgroundColor`, `pathHoverColor`, `diagramBorder*`, `guillemet{Start,End}`, `monospacedFontName`
  (defaultMonospacedFontName), `partition*`, `stateMessageAlignment`, `classCascadeRoundCorner` (roundCorner)
- **Activity:** `background`, `border`, `barColor`, `diamond*`, `startColor`, `endColor`, `swimlane*`
- **By stereotype:** `class*ByStereo`, `state*ByStereo`, `activityBarColorByStereo`: `skinparam <key><<tag>> <value>`

A paired field (`classFontBold` and `classFontItalic`, `guillemetStart` and `guillemetEnd`) is one line. A `Gradient`
paint is `<color1><policy><color2>`, as `HColorSet.java:107-116` splits it.

## Unmapped (D4): the maintainer's list

| Field | Reaches today | Why no declaration |
|---|---|---|
| `sequence.participantGap` | sequence (`sequence-layout-participants.ts:242`) | the constant 10 of `LivingSpaces.java:61-71` |
| `sequence.activationWidth` | sequence self-messages (`sequence-layout-message.ts:462`) | a layout constant |
| `graph.edgeLabel` | no reader | a port default; upstream has the arrow font only |
| `colors.error` | the port's own error box | not a diagram element |
| `graph.json.{keyText,stringValue,numberValue,booleanValue,nullValue}` | no reader: json draws from styles (`json/layout.ts:72`) | upstream has one `FontColor` per node |
| `colors.note`, `colors.divider` | no reader found | no element |
| `graph.classTagCascadeGenerations` | no reader | build-theme bookkeeping (#313) |
| `graph.classBackgroundExplicit`, `classFontColorRelative` | class | side effects of `skinparam class*Color`, so that line sets them. Listed for a caller who sets only them. |
| `graph.activity.circleStyle` | activity | the port's own switch between two circle looks |
| `sprites` | no caller's: `deepMergeTheme` never copied it (`theme-merge.ts`) | a parsed registry of the document, not a value |
