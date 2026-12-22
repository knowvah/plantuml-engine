# Module catalog

**Generated — do not edit by hand.** Regenerate with `npm run catalog`;
`tests/architecture/catalog.test.ts` fails if this file drifts from `src/`.

This is the index `CLAUDE.md` means by "**Check before implementing
anything**; agents routinely rebuild what exists". It answers *does a
module for X already exist?* — one row per module, its exported surface
named. For *where is symbol Y defined*, use Serena's `find_symbol` or
`ast-grep`, which are better at it than any document.

2931 modules · 9698 exported names.

## `src/`

| Module | Exports | Purpose |
|---|---|---|
| `index.ts` | `RenderOptions`, `ImageProvider`, `ImageFetchResult`, `assembleSvg`, `loadElk`, `ElkBackend`, `stdlibStore`, `withStdlib`, `BundleData`, `StdlibStore`, `themeStore`, `withThemes`, `PackagedTheme`, `ThemePackage`, `ThemeStore`, `ThemeOverride`, `stdlibRegistry`, `StdlibChunkLoadError`, `StdlibRegistry`, `prepareIncludeStore`, `CspIncludeError`, `CorsIncludeError`, `IncludeResolveError`, `CircularIncludeError`, `StdlibNotBundledError`, `IncludeWarmupOptions`, `SecurityProfile`, `remoteStdlib`, `StdlibResourceFetchError`, `StdlibRemoteManifest`, `RemoteBundle`, `spriteSplitStdlib`, `SpriteNotBundledError`, `SpriteSplitManifest`, `combineAssetStores`, `AssetPayload`, `AssetStore`, `renderPagesSync`, `renderSync`, `render`, `renderPages`, `renderAll` |  |
| `registered-plugins.ts` | `PluginRegistrar`, `registerPlugins` | The composition root's registrations, in upstream's factory order: the `factories.add(...)` run of `PSystemBuilder`'s constructor. |

## `src/core/`

| Module | Exports | Purpose |
|---|---|---|
| `activity-box-builder-at.ts` | `PositionedStyleSource`, `lastDeclarationPosition`, `declaredBefore`, `builderAtPosition` | The style builder as it stood at a document line (smc-T4b). |
| `activity-box-style.ts` | `ActivityBoxStyleResolver`, `stereotypeOf`, `resolveActivityBoxStyle`, `builderOf`, `ActivityBoxStyleAtResolver`, `activityBoxStyleOf`, `activityCompositeStyleOf`, `withActivityBoxStyle`, `activityBoxStyleAtOf`, `ActivityCompositeStyleResolver`, `withActivityCompositeStyle` | A stereotyped activity box's ONE merged style (mission ubt, T1b, D3). |
| `activity-circle-style.ts` | `ActivityCircleColors`, `ActivityCircleStyle`, `ActivityCircleStyleSource`, `paintOf`, `resolveActivityCircleStyle`, `withActivityCircleStyle` | The activity start/stop circles' merged-style colours (mission add4, T3f, `labala-74-juki864`). |
| `activity-debug-option.ts` | `withActivityDebugOption`, `activityDebugOf` | `!option debug true` for an activity diagram: `FtileBox#drawU` draws a blue 2px `URectangle` of the tile's size under every box (`FtileBox.java:201-206`), read off the preprocessing artifact's options (`skinParam().options().getValue(Option |
| `activity-diamond-style.ts` | `ActivityDiamondStyle`, `ActivityDiamondStyleResolver`, `withActivityDiamondStyle`, `activityDiamondStyleAt` | An `if`/`while`/`repeat` diamond's ONE merged style (aar-T6b). |
| `activity-document-style.ts` | `ActivityShadowing`, `ActivityCircleThickness`, `ActivityDocumentStyle`, `resolveActivityDocumentStyle`, `withActivityDocumentStyle`, `activityDocumentStyleOf` | The merged-style facts an activity diagram's plain elements read off the document's ONE style builder: the `Shadowing` of the start/stop/end circles, and the action box. |
| `activity-swimlane-style.ts` | `ActivitySwimlaneStyle`, `withActivitySwimlaneStyle`, `activitySwimlaneStyleOf` | The swimlane's `FontSize` and `LineThickness`, read off the document's ONE style builder: `Swimlanes#getStyle` merges `{root, element, activityDiagram, swimlane}` (`Swimlanes.java:135-138`) and `getTitle` takes its font configuration (`:287 |
| `activity-theme-at.ts` | `ThemeAtResolver`, `withThemeAt`, `themeAtPosition`, `documentThemeOf` | The flat theme as the style builder at a document line reads it (aar-T6b). |
| `arrow-label-font.ts` | `ARROW_LABEL_DEFAULT_COLOR`, `ArrowLabelFont`, `resolveArrowLabelFont`, `resolveCardinalityFontColor`, `resolveCardinalityFont`, `fontConfigurationOf` | D3: the arrow-label font resolver -- `GraphvizImageBuilder.java:234-235` (`getDefaultStyleDefinitionArrow(stereotype).getMergedStyle(...) .getFontConfiguration(...)`), upstream's `labelFont` argument to `SvekEdge`'s constructor. |
| `arrow-message-alignment.ts` | `ArrowMessageAlignment`, `DEFAULT_ARROW_MESSAGE_ALIGNMENT`, `arrowMessageAlignmentOf`, `withArrowMessageAlignment`, `arrowMessageAlignmentOfTheme` | `skinparam arrowMessageAlignment`, the alignment of every activity arrow label: `AbstractFtile#arrowHorizontalAlignment` reads `getHorizontalAlignment(AlignmentParam.arrowMessageAlignment, null, false, null)` off the flat parameter map. |
| `assemble-svg-activity.ts` | `finalizeActivityFragment` | Activity's per-diagram body finalization — split out of `assemble-svg.ts` (T2d-a pass 2, 500-line hook) to make room for the DOCGRAD gradient background branch. |
| `assemble-svg-backcolor.ts` | `backcolorMarkup`, `URL_PAINT_PREFIX`, `splitLeadingBackgroundRect` | assemble-svg-backcolor.ts -- the body markup of `SvgGraphics`' constructor paint for the four finalizers that share `svg-backcolor.ts#backcolorPaint` (decisions.md D2: json/yaml/hcl, state, class, description). |
| `assemble-svg-json.ts` | `finalizeJsonFragment` | assemble-svg-json.ts -- json/yaml/hcl's per-diagram body finalization (formerly `json/renderer-shell.ts#assembleJsonShell`), dispatched from `assemble-svg.ts#finalizeShellFragment`. |
| `assemble-svg-sequence.ts` | `finalizeSequenceBody`, `finalizeSequenceFragment` | assemble-svg-sequence.ts -- sequence's per-diagram body finalization, dispatched from `assemble-svg.ts#finalizeShellFragment`. |
| `assemble-svg-splice.ts` | `CONTENT_G_OPEN_RE`, `spliceAsFirstChild`, `spliceIntoContentGroup` | assemble-svg-splice.ts -- the two content-`<g>` splices the per-engine finalize functions of `assemble-svg.ts` share. |
| `assemble-svg.ts` | `assembleSvg`, `seedOfUmlSource` | The single central document-assembly choke point — extracted from `src/index.ts` (mission A5 / T4), which sits at the repo's 500-line hook cap. |
| `asset-store.ts` | `AssetPayload`, `AssetStore`, `combineAssetStores` | ADR-2's asset store seam (`plans/s1l-tail-fix/decisions.md`) — the synchronous, pre-fillable channel for vendored binary/text asset payloads (the jar-internal `/sprites/**` bundle, F4-a; Twemoji artwork, F4-b). |
| `assume-transparent.ts` | `RE_ASSUME_TRANSPARENT`, `isAssumeTransparent` | `CommandAssumeTransparent`: `!assume transparent dark\|light`, a historical directive every command factory registers through `CommonCommands#addCommonCommands2` (`command/CommonCommands.java:65`). |
| `available-font-family-names.ts` | `availableFontFamilyNames` | `GraphicsEnvironment.getLocalGraphicsEnvironment().getAvailableFontFamilyNames()`: the JVM host's font families. |
| `backed-include-store.ts` | `BackedIncludeStore` | The store the async include prefetch fills and `render()` hands to the interpreter (`include-resolver.ts`, `startPrefetchWalk`). |
| `block-extractor.ts` | `DiagramType`, `UmlSource`, `finalizeBlock`, `upstreamTypeOf`, `extractBlocks` | Block extractor: types a block's PREPROCESSED content, from the @start<type> keyword suffix or -- for plain @startuml -- by probing the first 20 non-empty content lines. |
| `BlockUmlBuilder.ts` | `RawBlock`, `BlockUmlOk`, `BlockUmlErr`, `BlockUml`, `BlockUmlBuilderResult`, `readBlockUmls`, `buildBlockUmls`, `rawBlocksOf`, `getYamlHeader`, `buildBlockUml`, `isBlockEmpty` | `BlockUmlBuilder` -- the document -> blocks stage, and the reason it runs BEFORE the preprocessor. |
| `build-theme.ts` | `ResolvedThemeAndStyles`, `buildTheme` | Theme resolution -- extracted out of `src/index.ts` (this repo's `check-complexity.py` 500-line file cap; a MECHANICAL move, no behavior change). |
| `clock.ts` | `Clock`, `DEFAULT_CLOCK`, `renderClock`, `zoneOffsetSeconds`, `localEpochDay` | The one injected clock (gantt-engine-port D3a): TIM `%now` / `%date` and gantt's `today` read it, never the ambient wall clock. |
| `cluster-title-table.ts` | `computeTitleTableHeight` | `ClusterHeader`'s title/stereotype/attribute-text-height formula — moved out of `../diagrams/state/state-composite-header.ts` (namespace-cluster-box mission T3: the class engine needs the same formula for its own cluster title table, and no |
| `color-override.ts` | `resolveBareOrBackColor` | Shared `#color`/`#back:color;...` background-override extraction — split out of `renderer-classifier-box.ts` (G2 N34) so `renderer-note.ts` can reuse the SAME bare/`back:`-component grammar for a note's own `#color` override (`ClassNote.col |
| `creole-atoms-drawable.ts` | `isDrawableAtom` | Whether an atom reaches the line: `StripeSimple#addSprite` adds an `AtomSprite` when the container holds the sprite, whatever its size, and adds nothing when it does not (the line of nothing else then falls back to one space). |
| `creole-atoms-image-resolver.ts` | `ResolvedDrawableAtom`, `SpritePrimitiveCollector`, `resolveSvgSpriteAtom`, `makeAtomImageResolverFor` | creole-atoms-image-resolver.ts — SI5b+E2r T7 (moved from `diagrams/ description/render-atoms.ts` by SI27 T2 — upstream's `AtomSprite`/ `SvgNanoParser` decomposition is ONE shared place both the description engine (`renderer-entity.ts`) and |
| `creole-atoms-img.ts` | `cannotDecodeText`, `stripImgSrc`, `SvgImgDecoded`, `isSvgDataImage`, `decodeSvgDataImage`, `remoteImageToDataUri` | `<img>` source handling split out of `creole-atoms.ts` (500-line cap): the src-string clean-up (`CommandCreoleImg.executeAndAdvance`), the cannot-decode fallback texts (`AtomImg.create`), and the `data:image/svg+xml;base64,` branch (`AtomIm |
| `creole-atoms-measure.ts` | `measureInlineAtom`, `spriteScale`, `spriteAtomScale`, `lineAtomHeightExcess` | Measurement (D9) for Creole `<img>` / `<$sprite>` / `<&openiconic>` inline atoms — the scaled pixel dims each atom contributes to label measurement, and the per-line width/height composition built on top of them. |
| `creole-atoms-openicon.ts` | `scanOpenIconSpans`, `matchOpenIconAt` | OpenIconic `<&glyph>` span recognizer -- split out of `creole-atoms.ts` purely to keep that file under this project's 500-line cap (G2 N41; mirrors the existing `class-layout-helpers.ts`/`class-member-rows.ts` split precedent). |
| `creole-atoms.ts` | `ImgAtomToken`, `SpriteAtomToken`, `OpenIconicAtomToken`, `InlineAtomToken`, `RenderSegment`, `LineAtomScan`, `DrawablePrimitive`, `StringBounderSupplier`, `AtomImageResolver`, `SpriteDims`, `SpriteDimsLookup`, `IMG_PATTERN_SOURCE`, `SPRITE_NAME_PATTERN_SOURCE`, `SPRITE_PATTERN_SOURCE`, `parseScale`, `parseColorFromBlock`, `AtomSpan`, `scanLineForAtoms`, `AtomMatchAt`, `spanToMatch`, `matchAtomAt` | Creole `<img>` / `<$sprite>` / `<&openiconic>` inline atoms. |
| `creole-lexer.ts` | `CreoleSpan`, `EMPTY_STATE`, `tokenise`, `mergeSpans`, `parseTokens` | Creole markup lexer + inline-style parser. |
| `creole-svg.ts` | `spansToTspan` | Creole span → SVG `<tspan>` serialisation. |
| `creole-table.ts` | `TableCell`, `TableToken`, `parseTableRow`, `isTableLine`, `DEFAULT_LINE_HEIGHT`, `measureTable`, `tableTokenToSvg` | Creole table parsing, measurement, and SVG rendering. |
| `creole.ts` | `CreoleSpan`, `TableCell`, `TableToken`, `measureTable`, `tableTokenToSvg`, `spansToTspan`, `CreoleToken`, `parseCreole`, `parseCreoleTokens`, `creoleToSvg` | Creole markup parser for PlantUML labels. |
| `descriptive-keywords.ts` | `USymbol`, `ALL_TYPES`, `KEYWORD_TO_SYMBOL`, `stripSpriteRegions` | Shared descriptive-keyword table — single source of truth for the descriptive diagram engine (component / use-case / deployment). |
| `diagram-type-set.ts` | `DiagramType`, `humanReadableName`, `findStartTypes` | Faithful port of `net.sourceforge.plantuml.core.DiagramType`'s start-tag candidate set — `findStartTypes` only. |
| `DirectOsDiagram.ts` | `DirectOsDiagram`, `DirectOsGeometry` | `DirectOsDiagram`: a diagram that writes its own bytes to the output stream instead of exporting a klimt `TextBlock` (`@startmath`, `@startlatex`). |
| `dispatcher-types.ts` | `ParseOptions`, `RenderFragment`, `CompleteSvg`, `AssembledSvg`, `PaginatedPlugin`, `PSystemFactoryBase`, `SyncPlugin`, `AsyncPlugin`, `DiagramPlugin` | The plugin contract and the fragment shapes the dispatcher resolves to: `ParseOptions`, `RenderFragment`, `CompleteSvg`, `AssembledSvg`, `PaginatedPlugin`, `SyncPlugin`, `AsyncPlugin`, `DiagramPlugin`. |
| `dispatcher.ts` | `ParseOptions`, `RenderFragment`, `CompleteSvg`, `AssembledSvg`, `PaginatedPlugin`, `SyncPlugin`, `AsyncPlugin`, `DiagramPlugin`, `PSystemFactoryBase`, `parseRefusalOf`, `Resolution`, `DiagramRegistry`, `registry` | Dispatcher: holds a registry of DiagramPlugin instances and resolves which one owns a given UmlSource **by attempting the parse**, exactly as upstream does (`PSystemBuilder#createPSystem`, `:257-283`). |
| `document-back-color.ts` | `DocumentBackColor`, `styleNameOf`, `currentStyleBuilderOf`, `documentStyleBuilder`, `defaultFontStyleBuilder`, `isDark`, `documentBackColor` | The document background through the style engine (dss T1a, D1, D3, D4, D6): upstream's one read, `TitledDiagram#calculateBackColor`, over the ported `StyleBuilder`: StyleQuery.of3(SName.root, SName.document, getDiagramType().getStyleName()) |
| `document-margin.ts` | `DocumentMargin`, `SEQUENCE_DOCUMENT_MARGIN`, `CUCA_DOCUMENT_MARGIN`, `documentMarginOf`, `calculateMargin`, `removeDocumentMargin`, `applyDocumentMargin` | document-margin.ts -- lgm-T1a: `TextBlockExporter`'s outer document margin, applied to a fragment AFTER `DiagramChromeFactory.create` composed its chrome (title/legend/caption/header/footer/mainframe), as upstream does. |
| `document-positions.ts` | `documentPositions` |  |
| `dot-engine-measurer.ts` | _(none)_ | The single install point for `@knowvah/dot-engine`'s text measurer. |
| `dot-engine-messages.ts` | `withEngineMessagesDropped`, `withEngineMessagesCollected` | Keeps `@knowvah/dot-engine`'s graphviz messages off the host's console. |
| `dot-splines.ts` | `dotSplinesAttrs` | Translates the `linetype` semantic enum on `DotInputGraph` into the DOT attribute pairs upstream emits for it. |
| `double-bits.ts` | `doubleToRawLongBits`, `doubleToRawBitsUnsigned`, `highWord`, `lowWord`, `withHighWord`, `withLowWord`, `fromHighWord`, `signBit` | double-bits.ts — port-only leaf module: the raw IEEE-754 bits of a JS number, as Java reads them with `Double.doubleToRawLongBits` and fdlibm's `__HI`/`__LO`. |
| `edge-label-box-note-merge.ts` | `NoteOnLinkPosition`, `MergedLabelBoxInput`, `computeMergedLabelBox` | The `note on link` merge half of `edge-label-box.ts` — the note operand, the four `Position` merges and the shield. |
| `edge-label-box.ts` | `stripCreoleMarkup`, `resolveLineFont`, `ReservedLabelBox`, `CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT`, `VisibilityIconAdjustment`, `applyVisibilityIcon`, `applyGuillemet`, `MagicArrowDirection`, `MagicArrowLabel`, `parseMagicArrowLabel`, `ReservedLabelBoxOptions`, `computeReservedLabelBox`, `QuantifierBox`, `computeQuantifierBox`, `computeMergedLabelBox`, `MergedLabelBoxInput`, `NoteOnLinkPosition` | The reserved box an edge label occupies in the DOT handed to graphviz. |
| `element-open-pattern.ts` | `ALL_KW_ALT`, `ELEMENT_DECORATION_RUN`, `ELEMENT_MULTILINE_OPEN_RE`, `STEREOTYPE_RUN_RE`, `ELEMENT_MULTILINE_OPEN_TYPE0_RE`, `ELEMENT_MULTILINE_END0_RE`, `ELEMENT_MULTILINE_END1_RE` | The `CommandCreateElementMultilines` opener patterns, shared by the description parser and by `preprocessor-collector.ts` (core), which must know where a `[ ... |
| `EmbeddedDiagram.ts` | `Line`, `NestedDiagramRenderer`, `getEmbeddedType`, `createAndSkipLines`, `EmbeddedDiagramDepthError`, `EmbeddedDiagram` | EmbeddedDiagram — a creole `{{ ... |
| `graph-layout-build-borderpoint.ts` | `ClusterHandles`, `buildBorderPointClusterHandles`, `placeBorderPointMembers` | G7 T14b border-point (`<<entrypoint>>`/`<<exitpoint>>`-child, `portRanksLabelOnEe`) cluster nesting — split out of ./graph-layout-build.ts#addClusters (500-line file-cap compliance; pure extraction, no behavior change). |
| `graph-layout-build-constraint.ts` | `withSameContainerConstraints` | The two graph-level paths to `constraint=false`. |
| `graph-layout-build-edges.ts` | `CARDINALITY_FONT_SIZE`, `EdgeIndex`, `edgeKey`, `addEdges`, `addClustersAndEdges` | `addEdges` — split out of ./graph-layout-build.ts (500-line file-cap compliance, forced by G7 T14b's border-point wiring additions; pure move, no behavior change). |
| `graph-layout-build-kermor.ts` | `kermorHasAlpha`, `KermorNoteSlot`, `kermorNoteClusterId`, `registerKermorClusterIds`, `buildKermorClusterHandles`, `placeKermorMembers`, `addNodesWithKermorRootEmpty`, `KERMOR_ROOT_EMPTY_ID` | `!pragma kermor on` cluster nesting for the layout builder -- the `ClusterDotStringKermor.printInternal` shape (`svek/ClusterDotStringKermor.java:67-165`): [alpha {label=<note TOP table or "">] only if the group has a TOP or BOTTOM note (:8 |
| `graph-layout-build-portcluster.ts` | `isHasPortCluster`, `addTitledAnchorNode`, `rankEdgesOf`, `printRankGroup`, `buildHasPortClusterHandles`, `placeHasPortMembers` | cdd4-T6 (E3-10b): the layout-builder half of `ClusterDotString`'s `hasPort()` branch. |
| `graph-layout-build-special-nodes.ts` | `LAYOUT_LABEL_BGCOLOR`, `addRowPortNode`, `addShieldNode`, `addRecordNode`, `addSmetanaBoxNode`, `addSpecialShapeNode` | The layout copies of the HTML-label node shapes (row ports, shield tables, records), split out of ./graph-layout-build.ts for its 500-line cap (laep T3b-2; a pure move, no behavior change). |
| `graph-layout-build.ts` | `PX_PER_INCH`, `addClustersAndEdges`, `addEdges`, `edgeKey`, `CARDINALITY_FONT_SIZE`, `EdgeIndex`, `applyGraphAttrs`, `firstEncounterOrder`, `addNodes`, `ClusterIndex`, `addClusters` | @knowvah/dot-engine builder construction for `layoutGraph()` — split from `graph-layout.ts` (500-line file cap). |
| `graph-layout-cluster.types.ts` | `DotInputPortRank`, `DotInputCluster` | `DotInputCluster` — the cluster half of the layout input contract. |
| `graph-layout-node-corner.ts` | `portNodeSize`, `shieldCorner`, `cornerSize`, `svekCornerOf` | A laid-out node's top-left corner — split from `graph-layout.ts` (file-size cap) with no behaviour change: the HTML-sized node boxes (G9/T9, cdd-T15) and, for the Svek read, the parsed corner (cdd3-T-D3). |
| `graph-layout-polygon.ts` | `PolygonVertex`, `polygonVertices`, `svekNodePolygon` | The vertices graphviz gives a regular-sided polygon node (`shape=octagon`/`hexagon`), which the jar reads back off the node's `<polygon points=...>` (`DotStringFactory.java:411-421`, `SvekNode#setPolygon`, `SvekNode.java:412-420`) and `Enti |
| `graph-layout-result.types.ts` | `DotLayoutResult` | `DotLayoutResult` — the layout engine's OUTPUT shape. |
| `graph-layout-svek-read.ts` | `svgDouble`, `SvekFrame`, `svekFrame`, `svekY`, `svekPoint`, `SvekNodeBox`, `svekNodeCorner`, `LabelTable`, `EdgeLabelTables`, `edgeLabelTables`, `svekEdge`, `svekCluster` | cdd3-T-D3 (D3): read the layout the way the jar's Svek reads it. |
| `graph-layout.ts` | `CARDINALITY_FONT_SIZE`, `LayoutInputEvent`, `setLayoutInputObserver`, `enterNestedDiagramLayout`, `exitNestedDiagramLayout`, `layoutGraph`, `DotInputNode`, `DotInputNodeShape`, `DotInputEdge`, `DotInputCluster`, `DotInputGraph`, `DotInputTogether`, `DotLayoutResult` |  |
| `graph-layout.types.ts` | `DotInputNodeShape`, `DotInputPortRow`, `DotInputNode`, `DotInputEdge`, `DotInputCluster`, `DotInputTogether`, `DotInputGraph`, `DotLayoutResult` |  |
| `hyperlink-font.ts` | `HyperlinkSpec`, `resolveHyperlinkSpec`, `hyperlinkFontFields` | The two hyperlink fields `FontConfiguration.create(skinParam, style, colors)` reads off the merged style (`FontConfiguration.java:212-217`): `PName.HyperLinkColor` and `Style#getHyperlinkUnderlineStroke`. |
| `image-provider.ts` | `ImageFetchResult`, `ImageProvider` | Injectable fetch seam for remote images (`<img:http(s)://…>`, `<img src=…>`). |
| `include-prefetch-walk.ts` | `WalkSources`, `walkIncludes` | The walk that fills the {@link IncludeStore} before the synchronous interpreter runs (`include-resolver.ts`). |
| `include-resolver-errors.ts` | `CspIncludeError`, `CorsIncludeError`, `IncludeResolveError`, `blockedUrlError`, `includeTimeoutError`, `noFileError`, `tooDeepError`, `tooManyFilesError`, `CircularIncludeError` | The include seam's error types, split out of `include-resolver.ts` (which sits at the repo's 500-line cap) and re-exported from it unchanged. |
| `include-resolver-node.ts` | `ReadFileFn`, `RealpathFn`, `makeNodeFsFetcher` |  |
| `include-resolver-timeout.ts` | `withIncludeTimeout` | Bounding one include fetch by time -- the port of upstream's `Future#get(SecurityUtils.getSecurityProfile().getTimeout(), MILLISECONDS)` around every URL read (`security/SURL.java:357-358`, :402, :438). |
| `include-resolver.ts` | `MapIncludeStore`, `IncludeNotFoundError`, `StdlibNotBundledError`, `EMPTY_INCLUDE_STORE`, `IncludeStore`, `IncludeFetcher`, `CspIncludeError`, `CorsIncludeError`, `IncludeResolveError`, `CircularIncludeError`, `fetchInclude`, `prefetchIncludes`, `IncludeWarmupOptions`, `prepareIncludeStore` | The ASYNC half of the include seam. |
| `include-targets.ts` | `isComputed`, `Target`, `TextScan`, `scanText`, `networkUrlOf`, `isRelative` | What a text names, for the include prefetch walk (`include-prefetch-walk.ts`): the files that it includes, the archives that it imports, and whether a target leaves the page ({@link networkUrlOf}). |
| `internal-emoji-store.ts` | `INTERNAL_EMOJI_ASSET_PREFIX`, `internalEmojiAssetKey`, `InternalEmojiStore`, `EmojiArtworkResolver`, `emojiArtworkResolverFor`, `internalEmojiStoreFrom` | The Twemoji artwork half of `<:name:>` emoji rendering. |
| `internal-render-options.ts` | `InternalRenderOptions`, `isJarCompatibleStyleInput`, `withJarCompatibleStyleInput`, `clockOfOptions`, `sourceDescriptionOf`, `withSourceDescription`, `withClock`, `randomOfOptions`, `withRandom`, `injectedSeamsOf` |  |
| `internal-sprite-store.ts` | `INTERNAL_SPRITE_ASSET_PREFIX`, `internalSpriteAssetKey`, `InternalSpriteStore`, `readPng`, `internalSpriteStoreFrom`, `matchJarSpriteLine` | `SpriteImage.fromInternal` (java `klimt/sprite/SpriteImage.java:100-128`) — the jar-internal `/sprites/**` bundle, ported onto ADR-2's synchronous asset channel (`plans/s1l-tail-fix/decisions.md`). |
| `java-hash-set.ts` | `javaDoubleHashCode`, `javaHashSetOrder` | java-hash-set.ts — the iteration order of a `java.util.HashSet` built by successive `add` calls, for code upstream iterates straight out of a `HashSet` (e.g. |
| `java-number-format.ts` | `javaTrim`, `javaFormatF`, `javaFormatE`, `javaFormatLong`, `isLongValued`, `javaDoubleToString`, `parseDouble` | Java's number text: `String.format("%.Nf" \| "%.Ne" \| "%d")` (Locale.US) and `Double.parseDouble`'s grammar. |
| `java-whitespace.ts` | `isJavaWhitespaceAt` | `Character.isWhitespace(char)`, enumerated. |
| `later-pages.ts` | `laterPageStarts`, `laterPage` | The pages after the first of a block whose `newpage` is `CommandNewpage`: each is a fresh diagram, with its own `skinparam`, `skin` and `<style>` declarations and none of the earlier pages' (`NewpagedDiagram.java:60-73`). |
| `latex-metrics.ts` | `TeXIconSize`, `texIconDimension`, `measureTeXIcon` | The size of a `<latex>` image, by the rule upstream sizes it with. |
| `latex.ts` | `measureNodeLabel`, `renderNodeLabel`, `LabelSpan`, `parseLatexLabel`, `stripMathModeDollars`, `measureLatex`, `renderLatexMathML`, `renderLatexAsImage` | LaTeX label parsing, sizing, and rendering utilities. |
| `Lazy.ts` | `Lazy` | `Lazy<T>`: a value computed on first `get()` and kept. |
| `legacy-stereotype-font.ts` | `CLASS_STEREOTYPE_BUCKET`, `OBJECT_STEREOTYPE_BUCKET`, `legacyStereotypeFonts` | The colour of a class or object stereotype label (dss T3b, D8). |
| `link-style-regex.ts` | `STYLE_KEY1`, `STYLE_KEY2`, `LINE_STYLE`, `LINE_STYLE_MULTIPLES`, `UBREX_KEY1`, `UBREX_KEY2`, `UBREX_LINE_STYLE` | The link line-style grammar shared by every engine whose arrows take a `[#red,dashed]` style/colour bracket. |
| `magma.ts` | `computeBranch`, `MagmaGroupInput`, `buildMagmaEdges` | "Magma" standalone chaining — the shared cucadiagram/svek layout feature that arranges link-less ("standalone") leaves into a square grid of INVISIBLE edges so graphviz packs them compactly. |
| `measurer-bounder.ts` | `MeasurerStringBounder` | measurer-bounder.ts — `StringMeasurer` -> `StringBounder` adapter (description-leaf-sizing-audit T6 / ADR-6). |
| `measurer-deterministic.ts` | `DeterministicMeasurer`, `svgFileFormatOf` | Deterministic string measurer (dual-measurer conformance/ratchet seam). |
| `measurer-jar.data.ts` | `JarFontMetrics`, `JAR_SANS_SERIF_METRICS`, `JAR_SANS_SERIF_BOLD_METRICS` | Per-point (font size == 1) jar-measured font metrics, keyed by codepoint. |
| `measurer-jar.ts` | `JarMeasurer`, `jarMeasurer` | Jar-faithful string measurer (architecture decision D12). |
| `measurer-width-table.data.ts` | `SANS_SERIF_BLOCKS` |  |
| `measurer.ts` | `FontSpec`, `StringMeasurer`, `glyphWidth`, `FormulaMeasurer`, `WidthTableMeasurer`, `CanvasMeasurer`, `FixedMeasurer` | String measurement implementations for plantuml-engine. |
| `nested-diagram-registry.ts` | `registerNestedDiagramRenderer`, `getNestedDiagramRenderer` | nested-diagram-registry.ts — CDD B7FU-R2 (coordinator design correction, journal row 160): the chrome `{{ }}`-embed registration slot, moved here FROM `src/diagrams/class/class-nested-diagram-renderer.ts` so that `src/core/annotations/block |
| `nested-previous.ts` | `Previous`, `withPrevious`, `takePendingPrevious`, `inheritingRenderFn` | nested-previous.ts -- sdd3-T8h: the skinparams a nested `{{ }}` diagram inherits from the diagram that embeds it (upstream's `Previous`). |
| `newpage-lines.ts` | `newpageLines` | The `newpage` lines of a block that upstream runs as `CommandNewpage`. |
| `note-style-facts.ts` | `NoteStyleFacts`, `withNoteStyleFacts`, `noteStyleFactsOf`, `noteRoundCornerOf`, `withNoteRoundCorner`, `noteRoundCornerOfTheme` | The merged `note` style's `Shadowing` and `LineThickness` for a diagram that draws its notes through `EntityImageNote` (state) or `FtileWithNoteOpale` (activity). |
| `openiconic-glyphs-data.ts` | `RawGlyph`, `RAW_GLYPHS` | `RAW_GLYPHS` -- the OpenIconic glyph data table, split out of `openiconic-glyphs.ts` purely to keep that file under this project's 500-line cap (F1-c, S1L tail-fix G11; mirrors the existing `svg.ts`->`svg-markers.ts` / `style-map-theme.ts`- |
| `openiconic-glyphs.ts` | `OPENICONIC_NATURAL_SIZE`, `isKnownOpenIconicGlyph`, `OpenIconicOp`, `parsedOpsFor`, `openIconicFactor`, `openIconicDims`, `openIconicStartingAltitude`, `openIconicOriginY`, `buildOpenIconicPathD` | OpenIconic `<&glyph>` inline icons (G2 N41, extended to the full upstream set F1-c). |
| `own-entry.ts` | `ownEntry` | `map[key]` for a key the document writes, such as a stereotype label: an own entry only. |
| `packaged-theme-residue.ts` | `resolveBaseTheme` | Stage 1 of `buildTheme`: the named base theme, with the residual summary of a theme that ships in a registered package (#180). |
| `paint.ts` | `Gradient`, `LinearGradientStopPaint`, `LinearGradientPaint`, `isLinearGradientPaint`, `Paint`, `parseColor`, `isTransparentColor`, `hashString`, `paintToSvg`, `noGradient` | Paint — the color/gradient value model for the rendering layer. |
| `parse-refusal.ts` | `SYNTAX_ERROR_MESSAGE`, `UNCLOSED_STYLE_MESSAGE`, `getSyntaxErrorMessage`, `syntaxErrorMessageOf`, `ParseRefusalKind`, `RefusedLine`, `refusedAt`, `noiseFreeAt`, `finalRefusedAt`, `ParseRefusal`, `refuse`, `NULL_SCORE`, `NULL_SYSTEM`, `refusalScore`, `mergeRefusals`, `parseRefusalOf` | The refusal outcome a plugin returns instead of an AST, and the upstream tie-break for picking a winner when every candidate refuses. |
| `PlainStringsDiagram.ts` | `PlainStringsDiagram` | `PlainStringsDiagram` — a {@link UgDiagram} whose page is its `strings` drawn black on white, optionally with an `image` at `imagePosition` (`version`, the eggs). |
| `png-string-bounder.ts` | `BOLD_START`, `BOLD_END`, `pngDefaultStringBounder`, `pngStringBounderOf` | `FileFormat.PNG.getDefaultStringBounder()`: the bounder an SVG render reaches when the Java measures through a PNG export or asks for PNG's bounder by name (wire `print`, `WireDiagram.java:133`; a creole math rollback, `AtomMath.java:63-70` |
| `preprocessor-collector.ts` | `embeddedOpenerOf`, `embeddedCloserOf`, `DataLine`, `StyleTrace`, `traceUpTo`, `StyleAndSkinparamCollector`, `collectStylesAndSkinparams` | preprocessor-collector.ts -- the `<style>` / `skinparam` / `skin` line collector `preprocessor.ts#resultOf` runs over the interpreter's finished result list. |
| `preprocessor-environment.ts` | `stdlibJsonEnvironment` | The stdlib JSON half of the preprocessor's {@link TimEnvironment} (#249, sjc D3). |
| `preprocessor-failure.ts` | `failureDataOf`, `markLastLine`, `messageOf` | The located-line helpers `preprocessor.ts` builds a `PreprocessorFailure` and its `BlockUml#data` with -- split out of `preprocessor.ts` (500-line cap). |
| `preprocessor-first-page.ts` | `DOCUMENT_START`, `firstPageAssignments`, `FirstPageInput`, `firstPageOf`, `pageAfter` | `CommandNewpage` starts a brand-new diagram (`CommandNewpage.java:68-73`, `NewpagedDiagram.java:60-73`), so a `skinparam` or `<style>` after it belongs to a later page. |
| `preprocessor.ts` | `SkinDirective`, `PreprocessorResult`, `InterpretedResult`, `SkinparamAssignment`, `SkinparamForm`, `DeclarationOrder`, `PreprocessOptions`, `preprocess`, `PreprocessorFailure`, `PreprocessOutcome`, `preprocessOrError`, `preprocessLinesOrError` | Preprocessor -- a thin wrapper over the TIM interpreter (`src/core/tim/`). |
| `printed-diagram-type.ts` | `withPrintedDiagramType`, `printedDiagramTypeOf` | The `data-diagram-type` a fragment prints when it differs from its routing key (`RenderFragment.diagramType`). |
| `remote-image-prefetch.ts` | `prefetchRemoteImages`, `withRemoteImages` | The async half of remote images: `render()` asks the host's {@link ImageProvider} for every `<img:http(s)://...>` url in a block and hands the successes to the synchronous pipeline as an {@link AssetStore} (key scheme and read side: `remote |
| `remote-image-store.ts` | `REMOTE_IMAGE_ASSET_PREFIX`, `remoteImageKey`, `remoteImageStoreFrom`, `isRemoteImageSrc`, `scanRemoteImageSrcs`, `inlineRemoteImages`, `inlineRemoteImageLines` | The remote-image half of `<img:http(s)://...>`: the asset-store key scheme, the scan that finds the urls, and the rewrite that hands a served image to the existing `AtomImg.java:153-161` decode paths. |
| `render-options.ts` | `RenderOptions`, `getDefaultMeasurer`, `resolveMeasurer`, `parseOptionsOf` | `RenderOptions` and measurer resolution — extracted from `src/index.ts` (mission A5 / T4). |
| `resolved-ast.ts` | `astOf` |  |
| `rose-note-dim.ts` | `RoseNoteDim`, `roseNoteDim` | The note operand `computeMergedLabelBox` (`core/edge-label-box.ts`) merges into an edge label: `EntityImageNoteLink`'s own dimension. |
| `scale-command.ts` | `ScaleSpec`, `matchScaleCommand`, `isScaleCommand`, `resolveScaleFactor`, `isExportScaled` | scale-command.ts — shared `scale ...` directive parsing + factor resolution (mission G1 I-scale). |
| `skin-command.ts` | `skinCommandError`, `SkinCut`, `linesBefore`, `skinCutOf` | The `skin <name>` command's failure path — unwind2-S8. |
| `skin-loader.ts` | `skinRunsOf`, `applySkinRun`, `applySkinLayer` | `skin <name>` directive resolution — skin-file-loading mission, Batch 1 (decisions D1/D2/D6); unwind2-S8. |
| `skinparam-accumulator.ts` | `SkinparamAccumulator`, `createSkinparamAccumulator` | Mutable accumulator threaded through the resolveSkinparam key-processing loop (skinparam-key-handlers.ts, skinparam-stereo-keys.ts) and consumed by the theme-partial builder (skinparam-theme-builder.ts). |
| `skinparam-arrow-stereo.ts` | `applyArrowColorByStereo` | gtc T3: `skinparam arrow<<tag>> { Color X;line.Bold() }` (and the flat `arrowColor<<tag>>`; the preprocessor normalizes both to `arrowcolor<<tag>>`) -- the stereotype-signed LineColor / LineThickness of a description link. |
| `skinparam-element-buckets.ts` | `ELEMENT_BUCKET_SNAMES`, `ElementColorRole`, `matchElementColorKey`, `matchStereotypeSpotColorKey`, `matchElementFontSizeKey`, `matchElementShadowingKey`, `parseShadowingValue`, `matchElementLineThicknessKey` | Per-element (SName) style-bucket matching for the skinparam pipeline. |
| `skinparam-key-handlers-add-magic.ts` | `ADD_MAGIC_HANDLERS` | The per-`addMagic(SName)` skinparam handlers (`<sname>BorderStyle`, `<sname>RoundCorner`) -- split out of skinparam-key-handlers-table-a.ts (aepp-T1d) when RoundCorner took that file over the 500-line cap. |
| `skinparam-key-handlers-shared.ts` | `arrowFontColorValue`, `ROOT_LINE_COLOR_KEY`, `carryGradient`, `flatWithGradient`, `KeyHandler`, `parseFiniteNumber`, `parseFiniteFloat`, `parseFiniteInt`, `parseNonZeroInt`, `parseFontStyleFlags`, `applyGuillemet` | Shared `KeyHandler` type + parse helpers for the skinparam key→handler table. |
| `skinparam-key-handlers-table-a.ts` | `KEY_HANDLERS_A` | Key -> handler table, half A (entries 1-36 of 73: backgroundcolor through style) -- split out of skinparam-key-handlers.ts (itself already the split target of skinparam.ts) because the table alone formats to 527 lines, over this project's 5 |
| `skinparam-key-handlers-table-b.ts` | `parseHorizontalAlignment`, `KEY_HANDLERS_B` | Key -> handler table, half B (entries 37-73 of 73: footbox through swimlanebordercolor) -- split out of skinparam-key-handlers.ts (itself already the split target of skinparam.ts) because the table alone formats to 527 lines, over this proj |
| `skinparam-key-handlers-table-c.ts` | `lengthAdjustOfName`, `KEY_HANDLERS_C` | Table-driven dispatch, continued — see `skinparam-key-handlers.ts`'s own doc comment for the full module map and why the table is split (`-table- a.ts`/`-table-b.ts` were both already at the 500-line cap). |
| `skinparam-key-handlers.ts` | `resolveColorPaint`, `applyNormalKey` | Table-driven dispatch for normalized (non stereotype-qualified) skinparam keys — the body of upstream SkinParam.java's key switch. |
| `skinparam-key-normalize.ts` | `UNPARSEABLE_COLOR`, `isColorSpec`, `resolveColor`, `normaliseKey` | Skinparam key/value normalisation primitives. |
| `skinparam-stereo-keys.ts` | `applyStereoOverride` | Stereotype-qualified skinparam key handling (`key.includes('<<')` branch). |
| `skinparam-style-block.ts` | `regularSchemeOf`, `parseStyleBlock` | `<style>` block parsing — parseStyleBlock and its internal helpers. |
| `skinparam-supersedes-cascade.ts` | `supersededCascadeFields`, `withoutSupersededCascades` | A skinparam that executes after a `<style>` block wins its property by storage order. |
| `skinparam-theme-builder.ts` | `buildThemePartial` | Builds a `Partial<Theme>` from a populated {@link SkinparamAccumulator} — only the keys that were actually seen during key processing are set. |
| `skinparam-types.ts` | `SkinparamResult`, `StyleMap` | Shared public types for the skinparam resolution pipeline. |
| `skinparam-warnings.ts` | `skinParamWarning`, `addUniqueWarning`, `SkinparamWarningSource`, `skinParamWarnings`, `uniqueWarnings`, `withWarningBanner` | The shared warning channel and banner of the engines that draw one (activity, sequence), lifted out of `diagrams/activity/activity-warnings.ts` (sdd2-T7e) so a second engine does not copy it. |
| `skinparam.ts` | `SkinparamResult`, `StyleMap`, `resolveColor`, `ELEMENT_BUCKET_SNAMES`, `parseStyleBlock`, `resolveSkinparam` | Skinparam resolution pipeline for plantuml-engine. |
| `skins-builtin-rose-1.ts` | `ROSE_SKIN_PART1` | `rose` built-in `<style>`-grammar skin, part 1 of 2 -- skin-file-loading mission Batch 4 split, purely to keep every module under this project's 500-line-per-file limit (`rose.skin` alone is ~550 lines verbatim, by far the largest of the fi |
| `skins-builtin-rose-2.ts` | `ROSE_SKIN_PART2` | `rose` built-in `<style>`-grammar skin, part 2 of 2 -- see {@link ROSE_SKIN_PART1}'s doc comment for why this split exists and how the two halves recombine. |
| `skins-builtin-sonyxperiadev-1.ts` | `SONYXPERIADEV_SKIN_PART1` | `sonyxperiadev` built-in `<style>`-grammar skin, part 1 of 2 -- the oracle jar's `skin/sonyxperiadev.skin` verbatim (`unzip -p oracle/dist/plantuml-oracle.jar skin/sonyxperiadev.skin` is byte-identical to `~/git/plantuml/src/main/resources/ |
| `skins-builtin-sonyxperiadev-2.ts` | `SONYXPERIADEV_SKIN_PART2` | `sonyxperiadev` built-in `<style>`-grammar skin, part 2 of 2 -- the oracle jar's `skin/sonyxperiadev.skin` verbatim (`unzip -p oracle/dist/plantuml-oracle.jar skin/sonyxperiadev.skin` is byte-identical to `~/git/plantuml/src/main/resources/ |
| `skins-builtin.ts` | `BUILTIN_SKINS` | Built-in PlantUML skin stylesheets (`skin <name>` directive) -- skin-file-loading mission, Batches 1 (D1/D2) and 4; unwind2-S8. |
| `spline-clip.ts` | `ClipRect`, `subdivide`, `clipSplineStart`, `clipSplineEnd` | spline-clip.ts — faithful port of upstream's compound-edge boundary clipping (`DotPath#simulateCompound`, klimt/shape/DotPath.java), applied when an edge endpoint is a container/group. |
| `spot-glyph-data.ts` | `DEFAULT_SPOT_FONT_SIZE`, `spotGlyphPath` | Captured glyph outlines of the circled-character SPOT letter -- the `<path>` the jar draws inside a `CircledCharacter` badge. |
| `sprite-command-base64.ts` | `matchSpriteBase64Command` | `CommandSpriteBase64` — `sprite $name data:image/png;base64,<payload>`, the inline-image sprite definition. |
| `sprite-commands.ts` | `addSprite`, `createSpriteRegistry`, `getSprite`, `getSpriteMonochrome`, `getSpriteSvg`, `getSpriteColor4096`, `spriteDimsLookupFor`, `surfaceSpriteWarnings`, `SpriteRegistry`, `isSpriteMultilineOpenLine`, `isSpriteMultilineCloseLine`, `isSvgSpriteOpenLine`, `isSvgSpriteCloseLine`, `matchSpriteCommand` | `matchSpriteCommand` — the shared sprite-DEFINITION matcher parsers call at their own command-dispatch position, mirroring `matchAnnotationCommand` (`core/annotations/commands.ts`) exactly: extraction inside each parser, never a textual pre |
| `sprite-prefetch.ts` | `scanSpriteNames` | Scan a diagram source for the `<$name>` sprite references it contains. |
| `sprite-registry.ts` | `SpriteRegistry`, `createSpriteRegistry`, `addSprite`, `surfaceSpriteWarnings`, `getSprite`, `getAllSpriteNames`, `spriteDimsLookupFor`, `getSpriteMonochrome`, `isSpriteColor4096`, `getSpriteColor4096`, `getSpriteImage`, `getSpriteSvg` | `SpriteRegistry` — the per-diagram sprite map and its lookup seams, split out of `sprite-commands.ts` (which owns the sprite-DEFINITION grammar) purely to keep that file under this repo's 500-line module cap; the same split precedent as `op |
| `sprite-split-stdlib.ts` | `SpriteSplitManifest`, `SpriteNotBundledError`, `spriteSplitNamesOf`, `spriteSplitStdlib`, `assembleSpriteSplitContent` | si11b T4 -- per-sprite stdlib bundle registration, and the prefetch-side assembly it enables. |
| `state-style-facts.ts` | `withStateNameFont`, `stateNameFontSizeOf`, `withStateShadowing` | The merged state style's `Shadowing` (smc T4c) and name `FontSize`. |
| `stdlib-content.ts` | `bundlesFor`, `stdlibContentFor` | Resolving a `<bundle/thing>` include target to its CONTENT, for the prefetch walk's third channel (`include-prefetch-walk.ts#bundledContent`). |
| `stdlib-json-prefetch.ts` | `loadJsonStdlibNames`, `jsonBundleOf`, `jsonBundlesFor` | The stdlib bundles that `%load_json('<bundle/file.json>')` names, for the async prefetch (#249, `plans/stdlib-json-channel/decisions.md` D4). |
| `stereotype-decoration.ts` | `GuillemetPair`, `DEFAULT_GUILLEMET`, `wrapGuillemet`, `hasMultipleLabel`, `splitStereotypeLabels`, `splitStereotypeStyleTags`, `CircledCharDecoration`, `parseCircledCharDecoration`, `CircledSpriteDecoration`, `parseCircledSpriteDecoration`, `DEFAULT_CIRCLED_CHARACTER_FONT_SIZE`, `resolveBadgeRadius` | stereotype-decoration.ts — the port of `StereotypeDecoration#buildComplex` (`~/git/plantuml/src/main/java/net/sourceforge/plantuml/stereo/ StereotypeDecoration.java:143-182`): how a `<<...>>` run splits into the label(s) a diagram DISPLAYS |
| `string-utils-arrow.ts` | `manageArrowForCuca`, `getArrowDirection`, `getQueueDirection` | The arrow helpers of `StringUtils` that the cuca link commands share: `manageArrowForCuca`, `getArrowDirection`, `getQueueDirection`. |
| `string-utils-trim.ts` | `isTrimmable`, `trin`, `trim2`, `getKeywordArgument` | The trims of `StringUtils`: `isTrimmable`, `trin`, `trim2`. |
| `style-caller-class-fields.ts` | `withClassFieldsForCaller` | PORT-ONLY, for #312: what a document's `<style>` blocks and skins say about class elements, as the `colors.graph` fields the class engine's caller tier reads, when the caller's `Partial<Theme>` replaced `colors.elements`. |
| `style-caller-theme.ts` | `replacesElements`, `withCallerTheme`, `hasCallerTheme`, `hasReplacedElements`, `isUntouchedDefault`, `isCallerDefault`, `callerThemeValue` | ssq D4: a caller's `RenderOptions.theme` keeps its reach on an engine that reads per-element styles. |
| `style-caller-tier.ts` | `CallerRead`, `callerValue`, `callerPaint`, `callerStroke`, `callerFont` | dsq D4, csq D4: the caller tier of a description or class read that moved off the theme. |
| `style-command.ts` | `StyleCommandFailure`, `styleCommandFailure`, `styleCommandError`, `styleCutOf`, `commandCutsOf`, `withoutFailingSheets` | The `<style>` commands' failure path — smc T1b (D3). |
| `style-element-scope.ts` | `ElementSignature`, `ElementScopeColors`, `ElementScopeOptions`, `clusterBucketOf`, `compositeBucketOf`, `clusterTitleBucketOf`, `VisibilityIconKind`, `visibilityIconBucketOf`, `LINK_NOTE_BUCKET`, `CLASS_GENERIC_BUCKET`, `CLASS_QUALIFIED_BUCKET`, `STATE_CHOICE_BUCKET`, `ELEMENT_SIGNATURES`, `isForeignDiagramPrefix`, `elementScopeColors` | Element colours through the style engine (dss T2a, D1, D1a, D2, D2a, D3, D3a, D5, D5a): one table of what each element's own Java asks the `StyleBuilder`, StyleQuery.of3(<snames>).getMergedStyle(getSkinParam().getCurrentStyleBuilder()) prec |
| `style-generation.ts` | `styleBlockCounter` | How many `<style>` blocks (their own opening tag's source line) sit strictly before a line: the generation an element created there captures, for an element with no core entity to ask (`Entity#currentStyleBuilder`; `preprocessor.ts#Preproce |
| `style-line-style.ts` | `LineStyleDash`, `lineStyleDash`, `BorderStyleConversion`, `convertBorderStyleValue` | `PName.LineStyle` -- the dash half of a style's stroke, and the skinparam front-end that writes it (`skinparam <sname>BorderStyle`). |
| `style-map-arrow-font.ts` | `computeCardinalityFontOverride`, `computeArrowFontOverride` | The arrow-label and cardinality fonts, off a raw `StyleMap`, as theme fields: `arrow-label-font.ts` is their one reader, for the engines and the caller tiers that take a link's font off the theme. |
| `style-map-cascade-color.ts` | `CLASS_SNAMES`, `ARROW_SNAMES`, `cascadeHex`, `cascadeFontColorHex`, `cascadeNumber` | A colour off a raw `StyleMap`, for the shared theme fields that engines without per-element style queries still read (`style-map-arrow-font.ts`, `style-map-note.ts`), and the signatures those fields' writers share. |
| `style-map-element.ts` | `collectElementStyleBuckets`, `cleanStereotypeToken`, `collectStyleTagNames`, `resolveStyleCascade`, `computeShowStereotypeByTag`, `computeNoteStyleTagCascade`, `resolveGlobalShadowing`, `resolveGlobalBackground`, `resolveGlobalBorder` | Element-scoped `<style>` block routing — decision D4. |
| `style-map-global.ts` | `resolveGlobalShadowing`, `resolveGlobalBackground`, `resolveGlobalBorder`, `resolveGlobalFontName` | Bare `root`/`element` universal-selector resolvers (the diagram-wide Shadowing / BackgroundColor / LineColor defaults), moved verbatim out of `style-map-element.ts` to keep that module under the 500-line cap (cdd6 T1a, a pure file-cap move; |
| `style-map-note.ts` | `computeNoteOverrides` | The class note's style values, off a raw `StyleMap`. |
| `style-map-round-corner.ts` | `computeRoundCornerOverride` | The `RoundCorner` a `<style>` declares for `root`, `element`, `classDiagram` or `class`, which `skinparam roundCorner` also writes (`root { RoundCorner }`, `FromSkinparamToStyle.java:164`). |
| `style-map-simple-fields.ts` | `computeSimpleSelectorOverrides` | Single-selector → single-or-few `Theme.colors.graph` field mappings (actor / usecase / class / interface / enum / statediagram / activitybar / package). |
| `style-map-state-box.ts` | `StateBoxOverride`, `computeStateBoxOverrides` | The state box's stroke, corner and hyperlink values, off a raw `StyleMap`. |
| `style-map-tag-cascade.ts` | `TagCascadeEntry`, `cleanStereotypeToken`, `collectStyleTagNames`, `resolveStyleCascade`, `computeShowStereotypeByTag`, `computeNoteStyleTagCascade` | The `.tagname` stereotype sub-selector cascade (`StyleQuery #matchAllImpl` / `StyleIndex#computeMergedStyle`, G2 N36/N37) -- moved verbatim out of `style-map-element.ts` to keep that module under the 500-line cap (cdd6 T1a, a pure file-cap |
| `style-map-theme.ts` | `applyStyleMap` | Selector → Theme field mapping (element-scoped <style> blocks). |
| `style-root-shadowing.ts` | `dropRootShadowed`, `rootColoursOf` | A later `root` declaration of a colour beats every EARLIER declaration of that colour, however specific its selector (unwind2-S5). |
| `style-skinparam-segments.ts` | `StyleSkinparamSegment`, `StyleSkinparamSource`, `styleSkinparamSegments` | The `skinparam` and `<style>` declarations of one block, back in the ONE order upstream applies them (cdd4-T7b). |
| `svek-dot-emit-clusters.ts` | `inches`, `nodeLine`, `clusterBlock` | Node lines and cluster blocks for the Svek DOT emitter — split out of ./svek-dot-emit.ts for the 500-line file cap (G9/T1; pure move apart from the wrapper emission that motivated the split, see below). |
| `svek-dot-emit-labels.ts` | `hex`, `round`, `trunc`, `labelTable`, `edgeLabelTable`, `shieldTable`, `portTable`, `rowPortTable` | Svek HTML-label table builders — the `label=<...>` values `svek-dot-emit.ts` writes into node, edge and cluster statements. |
| `svek-dot-emit.ts` | `inches`, `wrapperLevels`, `WrapperLevels`, `toSvekDot` |  |
| `svek-dot-horizontal.ts` | `printedClusters` | The order in which one cluster declares its content so that a horizontal link (a single dash, `minlen=0`) keeps its tail on the left of its head (upstream issue #1825). |
| `svek-dot-lines0.ts` | `orderLines0Edges` | `Bibliotekon#addLine`'s `lines0` insertion tie-break (`~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Bibliotekon .java:87-106`): a note-labelled edge (`hasNoteLabelText()`, `SvekEdge.java :383-385` -- this port's `label` + `lab |
| `svek-dot-order.ts` | `firstEncounterOrder` | The order Svek's DOT text declares nodes in — the single definition of "which node does graphviz's parser meet first", shared by the two consumers of one `DotInputGraph`. |
| `svek-dot-sequence.ts` | `Seq`, `NodeRec`, `ClusterColors`, `EdgeColors`, `ClusterTree`, `buildClusterTree`, `SeqAssignment`, `assignSequence` |  |
| `svek-dot-swimlane.ts` | `SwimlaneNames`, `swimlaneNames`, `swimlaneClusters`, `swimlaneRankLines`, `swimlaneClusterLines`, `swimlanePointIds`, `swimlaneEncounterHead`, `withSwimlanePoints`, `addSwimlaneRanks` | The swimlane DOT of a cluster, shared by the three consumers of one `DotInputGraph` (the text emitter, the node encounter order and the layout builder), opt-in per cluster: only an engine that sets `DotInputCluster.swimlane` gets any of it, |
| `svek-dot-together.ts` | `ROOT_TOGETHER_PREFIX`, `togetherClusters` | `together { }` blocks as svek prints them: an unlabelled `subgraph <clusterId>t<k> { ... |
| `svek-dot-top.ts` | `IsNormalPosition`, `nodesOrderedTop`, `nodesOrderedWithoutTop`, `normalPositionOf`, `topsFirstClusters`, `rootTops` | `Cluster#getNodesOrderedTop` / `getNodesOrderedWithoutTop` — the split `printCluster1` / `printCluster2` make of one cluster's own nodes. |
| `svek-dot-wrappers.ts` | `NO_LABEL`, `WrapperLevels`, `wrapperLevels`, `unwrappedNodeIdOf`, `BorderPointAnchorDecl`, `borderPointAnchorDecl`, `subgraphNoLabel`, `outerWrapperLines`, `innerWrapperLines`, `closeCount` | ClusterDotString's protection-wrapper nesting, shared by the two consumers of one `DotInputGraph`: the LAYOUT builder (`graph-layout-build.ts` #addClusters, which already built this nesting) and the DOT-TEXT emitter (`svek-dot-emit.ts`, whi |
| `svg-backcolor.ts` | `Backcolor`, `backcolorPaint` | The document background, decided once the way `SvgGraphics`' constructor decides it -- a pure port of its three-way split so every finalizer that has no verified copy of its own (json family, state, class, description) calls ONE implementat |
| `svg-defs-scale.ts` | `scaleShadowFilterDefs` | svg-defs-scale.ts -- the document scale applied to the shadow `<filter>` def. |
| `svg-defs-seeded.ts` | `getSeed`, `seededDefIdRenames`, `applySeededDefIds` | svg-defs-seeded.ts — the seeded def-id pass over an assembled document. |
| `svg-defs.ts` | `nextDef`, `extractGradientDefs`, `extractFilterDefs`, `backColorFilterId`, `backColorFilterDef`, `ANY_ID_RE`, `idOfElement`, `collapseDuplicateFilterDefs`, `DQUOTE`, `collapseDuplicateGradientDefs`, `withContentGradientIds`, `collectDocumentDefs`, `INLINE_DEF_OPENS`, `mapOutsideInlineDefs` | svg-defs.ts — `<defs>` collection for the pure-string SVG assembler. |
| `svg-format.ts` | `DEFAULT_SVG_DECIMALS`, `javaFixedN`, `trimZeros`, `formatDecimal`, `withDeferredFormat`, `fmt`, `shortenColor`, `formatOpacity`, `formatPercent`, `escapeAttribute`, `escapeText`, `escapeComment` | Shared SVG formatting rules — decimal precision, color shortening, and opacity/percent formatting. |
| `svg-id-prefix.ts` | `computeIdPrefix`, `applyIdPrefix` | `!option svgIdPrefix`: the ids of one SVG document prefixed, so that several diagrams can be inlined in one HTML page (upstream issue #3046). |
| `svg-link-title.ts` | `linkTitle` | Matches `<U+XXXX>` escapes in a link tooltip. |
| `svg-markers.ts` | `ArrowType`, `ALL_ARROW_TYPES`, `arrowHeadRef`, `arrowHead`, `openArrowHeadDef` | SVG arrow-marker builders — the `<marker>` `<defs>` for every edge arrowhead. |
| `svg-path-builder.ts` | `moveTo`, `lineTo`, `arcTo`, `splinePathD`, `roundedTopRectD`, `roundedBottomRectD`, `cubicTo` | Shared `<path>` `d`-string segment builder — the plain-string counterpart to `UPath` (`core/klimt/shape/UPath.ts`) for this port's several class-diagram renderers that draw markup as plain strings rather than through a `UGraphic`/`SvgGraphi |
| `svg-rect-corners.ts` | `roundedCornerAttrs` | Whether a `<rect>` carries `rx`/`ry` at all. |
| `svg-sanitize.ts` | `SanitizeSvgOptions`, `sanitizeSvg` | SVG sanitizer — strips executable content and external resource references. |
| `svg-shapes-text.ts` | `text`, `multilineText`, `tspan` | SVG text emitters (`<text>`, stacked-`<tspan>` text, single `<tspan>`). |
| `svg-shapes.ts` | `emittedTextForm`, `text`, `multilineText`, `tspan`, `fillAttrsOf`, `rect`, `line`, `image`, `path`, `ellipse`, `circle`, `diamond`, `polygon`, `polyline`, `NoteBoxStyle`, `noteBox`, `foreignObject`, `decorationLines` | SVG shape emitters (rect/line/text/image/path/ellipse/diamond/polygon). |
| `svg-text-font.ts` | `textFontFamily`, `emittedTextForm`, `DriverTextPlacement`, `driverTextPlacement` | Text emission rules that depend on the FONT FAMILY — the SVG-safe family string, PlantUML's `monospaced` -> CSS `monospace` rename, and the two NBSP substitutions. |
| `svg.ts` | `arrowHead`, `arrowHeadRef`, `ALL_ARROW_TYPES`, `ArrowType`, `BoxStyle`, `LineStyle`, `TextStyle`, `SvgAttrs`, `escapeXml`, `escapeXmlText`, `attrs`, `attrsFromRecord`, `SvgAttrsPaint`, `resolvePaint`, `resolvePaintAttrs`, `PAINT_NONE`, `ROOT_FONT_FAMILY`, `RootLengthAdjust`, `rootGroupOpen`, `ROOT_GROUP_OPEN`, `ROOT_GROUP_CLOSE`, `strokeDecorationOf`, `rect`, `line`, `text`, `multilineText`, `tspan`, `image`, `path`, `ellipse`, `circle`, `diamond`, `polygon`, `polyline`, `noteBox`, `emittedTextForm`, `foreignObject`, `decorationLines`, `NoteBoxStyle`, `group`, `linkWrap`, `defs`, `extractGradientDefs`, `extractFilterDefs`, `backColorFilterId`, `backColorFilterDef`, `collapseDuplicateFilterDefs`, `collectDocumentDefs`, `svgRoot` | SVG primitive builders — pure string functions, no DOM API. |
| `text-escapes.ts` | `resolveTextEscapes` | Shared text-escape resolution — `<U+XXXX>`/`<U+XXXXX>` unicode-codepoint escapes and `&#NNN;` HTML numeric character references, resolved to their literal glyph. |
| `TextBlockExporter.ts` | `DocumentDims`, `DocumentEdges`, `applyCucaDocumentMargin`, `scaleFragmentBody`, `formatScaledFragmentBody`, `BODY_ANCHOR`, `ACTIVITY_EXTRA_SCALABLE_ATTR_RE`, `scaleActivityBody`, `exportTo`, `finalizeTitledDiagramFragment` | `TextBlockExporter#calculateFinalDimension` — the diagram's outer margin applied to whatever the inner `TextBlock` measured, plus the truncating `+1` `SvgGraphics` applies when it sizes the canvas. |
| `theme-colors-fields.ts` | `ThemeColorFields` | `Theme.colors` field shape — split out of theme.ts (cdd-T30) to keep that file under the project's 500-line file-size cap. |
| `theme-dark.ts` | `DARK_MODE_DEFAULTS` | `skinparam mode dark` default-color table (cdd-T33). |
| `theme-element-resolve.ts` | `ANY_ELEMENT_BUCKET`, `elementGradient`, `stereotypePaint`, `stereotypeLineThickness`, `stereotypeRoundCorner`, `stereotypeFontColor`, `resolveElementPaint`, `resolveElementFontSize`, `resolveElementShadowing`, `resolveElementLineThickness`, `resolveElementMinimumWidth`, `resolveElementMaximumWidth`, `resolveClusterTitleAlignment`, `resolveElementRoundCorner` | Per-element (SName) resolution helpers for {@link Theme} — the color, font-size, and shadowing cascades each element's renderer reads. |
| `theme-graph-colors-a.ts` | `ThemeGraphColorsA` | theme-graph-colors-a.ts — first half of `ThemeGraphColors` (split further out of ./theme-graph-colors.ts to keep every file under the project's 500-line cap; combined back via intersection in that module). |
| `theme-graph-colors-b.ts` | `ThemeGraphColorsB` | theme-graph-colors-b.ts — second half of `ThemeGraphColors` (split further out of ./theme-graph-colors.ts to keep every file under the project's 500-line cap; combined back via intersection in that module). |
| `theme-graph-colors-c.ts` | `ThemeGraphColorsC` | theme-graph-colors-c.ts — third slice of `ThemeGraphColors`, split out because `theme-graph-colors-a.ts`/`-b.ts` are both at the project's 500-line cap (cdd2-T8) — mirrors the `-a`/`-b` split precedent exactly (combined back via intersectio |
| `theme-graph-colors.ts` | `ElementColors`, `ThemeGraphColors` | theme-graph-colors.ts — the `Theme["colors"]["graph"]` sub-object, extracted from ./theme.ts (which re-declares it as `graph: ThemeGraphColors`) purely to keep theme.ts under the project 500-line file-size cap after the mission skin-file-lo |
| `theme-merge.ts` | `mergeElementBuckets`, `deepMergeTheme` | `deepMergeTheme` and its helpers — split out of `theme.ts` (mechanical extraction to keep that file under the project's 500-line cap, same rationale as `theme-graph-colors.ts`/`theme-element-resolve.ts`; a pure move, no behavior change). |
| `theme-root-fields.ts` | `ThemeRootFields` |  |
| `theme-sequence-fields.ts` | `ThemeSequenceFields` | `Theme.sequence` field shape — split out of theme.ts (cdd-T30) to keep that file under the project's 500-line file-size cap. |
| `theme.ts` | `ElementColors`, `ThemeGraphColors`, `ThemeColorFields`, `ThemeSequenceFields`, `ThemeRootFields`, `PackageStyleSetting`, `Theme`, `defaultTheme`, `darkTheme`, `sketchyTheme`, `monochromeTheme`, `ThemeOverride`, `deepMergeTheme`, `mergeElementBuckets`, `resolveTheme`, `resolveElementPaint`, `resolveElementFontSize`, `resolveElementShadowing`, `resolveElementLineThickness`, `resolveElementMinimumWidth` | Theme system for plantuml-engine. |
| `themes-builtin-a-m.ts` | `BUILTIN_THEMES_A_M` | Built-in PlantUML theme residue (aws-orange .. |
| `themes-builtin-p-v.ts` | `BUILTIN_THEMES_P_V` | Built-in PlantUML theme residue (reddress-darkorange .. |
| `themes-builtin.ts` | `BUILTIN_THEMES` | Built-in PlantUML theme residue: only the fields an executed `!theme` does not yet reach -- see scripts/compile-themes.py. |
| `themes-source.ts` | `THEME_SOURCES` | GENERATED by `scripts/build-theme-sources.ts` -- do not edit by hand. |
| `TitledDiagram.ts` | `DiagramType`, `UmlSource`, `Previous`, `TitledDiagram` |  |
| `UgDiagram.ts` | `TextBlockExporter`, `stringBounderFor`, `builderBackcolor`, `exportTo`, `UgDiagram` | `UgDiagram` — the base of every diagram that exports one klimt `TextBlock`, and its export path for the diagrams that are NOT a `TitledDiagram` (`getExporter`'s `else` arm, UgDiagram.java:140-145): the utility pages (`license`, `version`, ` |
| `UgSimpleDiagram.ts` | `UgSimpleDiagram` | `UgSimpleDiagram` — a {@link UgDiagram} that is its own `TextBlock`: the subclass implements `calculateDimension`/`drawU`, and `getTextBlock` hands back `this` (`final` upstream). |
| `uml-source-lines.ts` | `mutateExpandsBreakline`, `mutateExpands1`, `loadInternal`, `patchBase64Line`, `startsSequence`, `umlSourceLines` | Upstream's `UmlSource#source` -- `BlockUml#data` as `PSystemBuilder#createPSystem` turns it into a `UmlSource`: the list every factory iterates, `seed()` hashes and the error page prints. |
| `uml-source-of-block.ts` | `umlSourceOfBlock` | The `UmlSource` a diagram engine parses for one block: its preprocessed interior plus the style sources the interpreter pulled out of THAT block. |
| `usymbol-shapes.ts` | `IconGeo`, `renderDatabaseIcon`, `renderComponentIcon`, `renderActorIcon`, `renderUseCaseIcon`, `renderUSymbolIcon` | Shared per-USymbol leaf-shape renderers — the SVG for a descriptive element's icon (component notch, database cylinder, actor stick-figure, usecase ellipse). |
| `utf16.ts` | `MIN_SURROGATE`, `MAX_HIGH_SURROGATE`, `MIN_LOW_SURROGATE`, `MAX_SURROGATE`, `MIN_SUPPLEMENTARY_CODE_POINT`, `isSurrogate`, `isHighSurrogate`, `isLowSurrogate`, `toCodePoint` | utf16.ts — port-only leaf module: the UTF-16 surrogate tests of `java.lang.Character`, written once for the Python interpreter (`PyStr`, `PyOps-compare`, `JsonLib-parse`) and the Python line scanner (`PythonLine`). |
| `version.ts` | `VERSION`, `COMMIT`, `COMPILE_TIME_STRING`, `versionString`, `fullDescription`, `DOT_ENGINE_VERSION` | The version banner the error diagram prints above the source listing. |

## `src/core/abel/`

| Module | Exports | Purpose |
|---|---|---|
| `Bag.ts` | `Bag` | Bag — upstream marker interface shared by `Entity` and `Together` (an empty tagging interface; no members — kept genuinely empty so classes can `implements` it without TS's weak-type check rejecting them). |
| `Colors.ts` | `ColorParamOfType`, `NoteColorsSkinParam`, `HColor`, `Colors` |  |
| `ColorType.ts` | `ColorType`, `getType` | ColorType — which slot of an element's color set a color applies to (`klimt/color/ColorType.java`). |
| `CucaNote.ts` | `CucaNote` |  |
| `Direction.ts` | `Direction`, `getInv`, `getShortCode`, `fromChar`, `lazzyValueOf`, `getWBSDirection` | Direction — the four-way direction selector (`utils/Direction.java`). |
| `DisplayPositioned.ts` | `DisplayPositioned` |  |
| `entity-state-description.ts` | `StateDescriptionOwner`, `fontConfigurationOf`, `stateDescriptionOf` | `Entity#getStateDescription`'s body past `checkGroup()`: a composite state's description block, its raw body lines in the `{root, element, stateDiagram, state, description}` style, created with `Display#create` (`LineBreakStrategy.NONE`, `C |
| `Entity.ts` | `Entity` |  |
| `EntityBase.ts` | `EntityBase` |  |
| `EntityFactory.ts` | `EntityFactory` |  |
| `EntityGender.ts` | `EntityGender` |  |
| `EntityGenderUtils.ts` | `byEntityType`, `byEntityAlone`, `byStereotype`, `byPackage`, `and`, `all`, `emptyMethods`, `emptyFields`, `byClassName` |  |
| `EntityPort.ts` | `EntityPort` |  |
| `EntityPortion.ts` | `EntityPortion`, `asSet`, `getEntityPortion` | EntityPortion — which slice of an entity a `hide`/`show` directive targets. |
| `EntityPosition.ts` | `EntityPosition`, `RADIUS`, `getInputs`, `getOutputs`, `getNormals`, `isNormal`, `isInput`, `isOutput`, `fromStereotype`, `isPort`, `usePortP`, `getDimension`, `getShapeType` | EntityPosition — where a leaf sits relative to its parent group's frontier: a normal inner node, or one of the border-attached entry/exit points, pins, expansion nodes, and ports. |
| `EntityUtils.ts` | `isPureInnerLink12`, `isPureInnerLink3` |  |
| `FontConfiguration.ts` | `FontConfiguration` |  |
| `GroupType.ts` | `GroupType` | GroupType — the 8-value group-entity kind selector of the abel model: which kind of container a group Entity is (package, state region, activity partition, ...). |
| `Hideable.ts` | `Hideable` | Hideable — implemented by anything a `hide` command can hide. |
| `IEntityImage.ts` | `IEntityImage` | IEntityImage — ADR-2 consumed-interface stub for `svek/IEntityImage.java` (the rendered-block contract every svek leaf image implements). |
| `ISkinParam.ts` | `UFont`, `StyleBuilder`, `Style`, `FontParam`, `ISkinParam`, `ISkinParamWithSimple` |  |
| `Kal.ts` | `Kal` |  |
| `LeafType.ts` | `LeafType`, `getLeafType`, `isLikeClass`, `toHtml` | LeafType — the 51-value leaf-entity kind selector of the abel model: which kind of leaf a `Quark`'s Entity is (class-family, usecase, activity, state, Chen-ER, ports, ...). |
| `LineConfigurable.ts` | `LineConfigurable` |  |
| `Link.ts` | `Link` |  |
| `LinkArg.ts` | `LinkArg` |  |
| `LinkArrow.ts` | `LinkArrow`, `reverse`, `mute` | LinkArrow — the sequence-style direction hint on a link label (`-->` label arrows): none/several, along the link, or against it. |
| `LinkBase.ts` | `USE_INTERFACE_EYE1`, `LinkBase` |  |
| `LinkStrategy.ts` | `LinkStrategy` | LinkStrategy — how link extremity decoration is realised: `LEGACY` draws arrow tail/head in the graphviz-generated dot and recovers the decoration angle from the produced SVG (fragile — graphviz sometimes omits them); `SIMPLEST` emits no ta |
| `NoteLinkStrategy.ts` | `NoteLinkStrategy`, `computeDimension` | NoteLinkStrategy — how a note attached to a link contributes to layout sizing: fully, as a half-width placeholder that is still printed, or not at all. |
| `Position.ts` | `Position`, `fromString`, `reverseDirection`, `withRankdir` |  |
| `Removeable.ts` | `Removeable` | Removeable — implemented by anything a `remove` command can remove. |
| `SingleStrategy.ts` | `SingleStrategy`, `computeBranch` | SingleStrategy — how standalone (unlinked) leaves are arranged (`svek/SingleStrategy.java`). |
| `SpecificBackcolorable.ts` | `SpecificBackcolorable` |  |
| `Stereostyles.ts` | `Stereostyles` | Stereostyles — the `<<<name>>>` triple-guillemet style references an entity can carry (`stereo/Stereostyles.java`). |
| `Stereotag.ts` | `Stereotag` | Stereotag — a `$tag` marker attached to an entity (`stereo/Stereotag.java`). |
| `Together.ts` | `Together` |  |

## `src/core/annotations/`

| Module | Exports | Purpose |
|---|---|---|
| `annotation-clockwise.ts` | `ZERO_SIDES`, `parseClockwise` | Padding / Margin shorthand — ClockwiseTopRightBottomLeft.read. |
| `annotation-color.ts` | `expandGrayShorthand`, `resolveChromeColor` | Chrome color shorthand helpers — gray-shorthand hex expansion and the `transparent` -> `null` mapping shared by skinparam and `<style>` override resolution (`annotation-skinparam.ts`, `annotation-style-overrides.ts`). |
| `annotation-defaults.ts` | `SKIN_NULL_BASELINE`, `BASE_DEFAULTS`, `cloneBoxStyle` | Base defaults — plantuml.skin document{} / mainframe{} blocks, verbatim. |
| `annotation-round-corner.ts` | `MergedRoundCorner`, `mergedRoundCornerReader` | `RoundCorner` of a chrome box, off the merged style. |
| `annotation-skinparam.ts` | `applySkinparamOverrides` | skinparam overrides — FromSkinparamToStyle.java:87-176. |
| `annotation-style-overrides.ts` | `applyStyleOverrides` | `<style>` overrides — parseStyleBlock's already-parsed StyleMap. |
| `annotation-style-types.ts` | `BoxSides`, `AnnotationBoxStyle`, `AnnotationElement`, `ANNOTATION_ELEMENTS`, `LegendStyleFor`, `ResolvedAnnotationStyles` | Shared types for annotation chrome style resolution — see `style.ts`'s module doc comment for the full layering/design rationale these types support. |
| `blocks-creole-atoms.ts` | `isCreoleAtomData`, `atomDim`, `UrlCapableUGraphic`, `urlCapable`, `drawAtom`, `fontOfAtom` | blocks-creole-atoms.ts — cdd6 T1b: the per-atom measure/draw helpers `chromeAtomOps` (`blocks-creole.ts`) composes, split out so `blocks-creole.ts` stays under this project's 500-line cap after D3's `ChromeTextPaint.hyperlinkColor` addition |
| `blocks-creole.ts` | `ChromeTextPaint`, `ChromeTextBlock`, `chromeFontConfiguration`, `chromeAtomOps`, `buildChromeCreoleBlock`, `buildChromeTextBlock` | blocks-creole.ts — cdd-T28: the creole half of `Style #createTextBlockBordered` (`style/Style.java:353-369`), split out of `blocks.ts` (which stays the BORDER/margin half, `TextBlockBordered` + `TextBlockMarged`) to keep both files under th |
| `blocks.ts` | `AnnotationBlock`, `buildAnnotationBlock` | blocks.ts — mission G0b / T4: the drawable half of `Style .createTextBlockBordered` (`style/Style.java:315-332`) + `TextBlockBordered` (`klimt/shape/TextBlockBordered.java`) + `TextBlockMarged` (`klimt/shape/TextBlockMarged.java`, applied v |
| `body-ink.ts` | `InkBox`, `inkOfBody` | body-ink.ts -- lgm-T1a: `TextBlockUtils.getMinMax(original, sb, false)` (the `LimitFinder` draw pass `DiagramChromeFactory.decorateWithFrame` and `BigFrame` size the mainframe from) over an ALREADY-SERIALIZED fragment body. |
| `chrome-export.ts` | `applyExportedChrome` | chrome-export.ts -- lgm-T1a: `UgDiagram#getExporter`'s order, once, for every fragment whose producer splits the document margin from the block. |
| `chrome-mainframe.ts` | `ChromeTextContext`, `FramedOriginal`, `nonNullDisplay`, `addMainframe` | chrome-mainframe.ts — `DiagramChromeFactory.decorateWithFrame` (cdd-T34), split out of `chrome.ts` (cdd6 T2f, 500-line file cap) — a pure move, not a refactor: every function below is verbatim from that file, along with the shared {@link Ch |
| `chrome.ts` | `AnnotationStyles`, `mergeTB`, `getTextX`, `applyChrome` | chrome.ts — mission G0b / T4: `DiagramChromeFactory.create`'s warnings-less half (mainframe → legend → title → caption → header/footer, header/footer outermost — decisions.md D1/D9) plus `DecorateEntityImage`'s vertical-stack composition ma |
| `commands.ts` | `removeEmptyColumns`, `matchAnnotationCommand` | `matchAnnotationCommand` — the line-oriented matcher parsers call at their own command-dispatch position (decisions.md D3: extraction inside each parser, never a textual pre-pass, so a `title`-shaped line inside a `note ... |
| `coord-shift.ts` | `shiftFragmentBody`, `shiftedFold`, `formatShiftedCoordinates` | coord-shift.ts — mission G1d: the eager-arithmetic equivalent of upstream's `UGraphic.apply(new UTranslate(dx, dy))` coordinate-context threading (`klimt/UGraphic.java`/`UTranslate.java`, already ported at `src/core/klimt/UTranslate.ts` and |
| `index.ts` | `DisplayPositioned`, `DiagramAnnotations`, `createAnnotations`, `horizontalAlignmentFromString`, `horizontalAlignmentFromStringOrDefault`, `isDisplayPositionedNull`, `isEmpty`, `noneDisplayPositioned`, `setCaption`, `setLegend`, `setMainFrame`, `setTitle`, `singleDisplayPositioned`, `updateFooter`, `updateHeader`, `verticalAlignmentFromString`, `withDisplay`, `withHorizontalAlignment`, `withLocation`, `matchAnnotationCommand`, `AnnotationBlock`, `buildAnnotationBlock`, `AnnotationStyles`, `applyChrome`, `getTextX`, `mergeTB` | Public surface of the annotation model + command matcher (mission G0b). |
| `model.ts` | `DisplayPositioned`, `noneDisplayPositioned`, `singleDisplayPositioned`, `isDisplayPositionedNull`, `withDisplay`, `withHorizontalAlignment`, `withLocation`, `horizontalAlignmentFromString`, `horizontalAlignmentFromStringOrDefault`, `verticalAlignmentFromString`, `DiagramAnnotations`, `createAnnotations`, `isEmpty`, `setTitle`, `setCaption`, `setLegend`, `setMainFrame`, `updateHeader`, `updateFooter` | DisplayPositioned + DiagramAnnotations — the shared chrome model ported from upstream `TitledDiagram`'s title/caption/legend/header/footer/ mainFrame fields. |
| `style.ts` | `BoxSides`, `AnnotationBoxStyle`, `AnnotationElement`, `LegendStyleFor`, `ResolvedAnnotationStyles`, `expandGrayShorthand`, `parseClockwise`, `resolveAnnotationStyles`, `getStyleName` | Annotation chrome style resolution. |
| `WarningBannerBlock.ts` | `WarningBannerBlock`, `addWarnings` | `DiagramChromeFactory#addWarnings` and its `WarningBannerBlock` — the yellow banner `DiagramChromeFactory.create` draws ABOVE the raw text block (its first step, before the mainframe/legend/title/caption/header/footer `chrome.ts` composes), |

## `src/core/atmp/`

| Module | Exports | Purpose |
|---|---|---|
| `CucaDiagram.ts` | `CUCA_DOCUMENT_MARGIN_TOP`, `CUCA_DOCUMENT_MARGIN_RIGHT`, `CUCA_DOCUMENT_MARGIN_BOTTOM`, `CUCA_DOCUMENT_MARGIN_LEFT` | `CucaDiagram#getDefaultMargins()` — the document margins every diagram in the cuca family inherits. |

## `src/core/classdiagram/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractEntityDiagram.ts` | `AbstractEntityDiagram` | `AbstractEntityDiagram`: the shared base of the entity diagrams (class, description, state, chen), a `CucaDiagram` that adds the svek DOT defaults, the CLI description and the package-packing pass (cmde D2). |

## `src/core/classdiagram/command/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandCreateClassMultilines.ts` | `addTags` |  |
| `CommandHideShow2.ts` | `elementsClause`, `CommandHideShow2` |  |
| `CommandHideShowByGender.ts` | `genderOf`, `CommandHideShowByGender` |  |
| `CommandHideShowByVisibility.ts` | `DiagramTypeOwner`, `CommandHideShowByVisibility` |  |
| `CommandNamespaceSeparator.ts` | `NamespaceSeparatorTarget`, `CommandNamespaceSeparator` |  |
| `CommandRemoveRestore.ts` | `CommandRemoveRestore` |  |
| `CommandUrl.ts` | `CommandUrl` |  |

## `src/core/code/deflate/`

| Module | Exports | Purpose |
|---|---|---|
| `BitInputStream.ts` | `BitInputStream` | A stream of bits that can be read. |
| `ByteBitInputStream.ts` | `ByteBitInputStream` |  |
| `ByteHistory.ts` | `ByteHistory` |  |
| `CanonicalCode.ts` | `CanonicalCode` |  |
| `Decompressor.ts` | `Decompressor` |  |
| `decompressPlantumlZ.ts` | `decompressPlantumlZ` |  |
| `DeflateErrors.ts` | `EOFException`, `DataFormatException` | Upstream's `code/deflate` package throws two checked JDK exception types that TS has no built-in equivalent for: `java.io.EOFException` (from {@link BitInputStream.readNoEof} and `Decompressor#decompressUncompressedBlock`) and `java.util.zi |
| `OutputStreamProtected.ts` | `OutputStreamProtected` | A growable byte sink with a hard size cap, guarding against a malformed or hostile DEFLATE stream expanding without bound. |

## `src/core/command/`

| Module | Exports | Purpose |
|---|---|---|
| `Command.ts` | `Command` |  |
| `CommandControl.ts` | `CommandControl` | CommandControl -- the verdict of `Command#isValid`: the line is a valid command (`OK`), is not (`NOT_OK`), or becomes valid once the dispatcher appends the next line's opening bracket (`OK_PARTIAL`). |
| `CommandCreateElementFull.ts` | `ALL_TYPES`, `CODE`, `CODE_WITH_QUOTE`, `DISPLAY`, `DISPLAY_WITHOUT_QUOTE`, `optionalStereotype`, `elementTail`, `compileUpstream` | The public regex constants of `CommandCreateElementFull`, which upstream's `CommandCreateElementFull2` (class factory) reads as well. |
| `CommandCreateJson.ts` | `JSON_MULTILINE_DECL_RE`, `JSON_SINGLE_LINE_RE`, `parseJsonNode`, `finalizeJsonBody`, `isJsonBodyComplete`, `JsonCommandHost`, `applyJsonMultilineOpen`, `applyJsonSingleLine`, `jsonCommands` | `json` declaration command shared by the class and description parsers (`CommandCreateJson` + `CommandCreateJsonSingleLine` + `BodierJSon`). |
| `CommandExecutionResult.ts` | `AbstractDiagram`, `CommandExecutionResult` | CommandExecutionResult — the ok/error outcome every command returns. |
| `CommandFootboxIgnored.ts` | `CommandFootboxIgnored` |  |
| `CommandMinwidth.ts` | `CommandMinwidth` |  |
| `CommandMultilines2.ts` | `OpenBlockReader`, `MultilineCommand`, `HasNbMaxLines`, `CommandMultilines2` | `CommandMultilines2`: a command spanning several lines: a start pattern on the first line (`RegexConcat`), an end pattern on the last (`Pattern2`), and the lines between kept verbatim. |
| `CommandNope.ts` | `CommandNope` |  |
| `CommandPage.ts` | `CommandPage` |  |
| `CommandPragma.ts` | `PragmaTarget`, `CommandPragma` |  |
| `CommandRankDir.ts` | `CommandRankDir` |  |
| `CommandRotate.ts` | `CommandRotate` |  |
| `CommonCommands.ts` | `CommonCommandSystem`, `addCommonCommands1`, `addCommonCommands2`, `addCommonScaleCommands`, `addCommonHides`, `addTitleCommands` | `CommonCommands`: the commands every diagram factory registers, in upstream's registration order. |
| `initial-noise.ts` | `Located`, `removeInitialNoise` | `UmlSource#removeInitialNoise`, which `PSystemBasicFactory`, `PSystemSingleLineFactory` and `PSystemNgDotFactory` start with (`source = source.removeInitialNoise()`): the source they walk, count and hand to their errors. |
| `java-integer.ts` | `parseInteger` | `Integer.MAX_VALUE`. |
| `JsonBodyBrackets.ts` | `JsonBodyBrackets` |  |
| `JsonNode.ts` | `JsonNode` | Parsed value of a `json Name { ... |
| `multiline-candidate.ts` | `MultilineStep`, `isMultilineCommandOk` | `PSystemCommandFactory#isMultilineCommandOk` and `addOneSingleLineManageEmbedded2`: how the dispatcher reads a multi-line command. |
| `MultilinesStrategy.ts` | `MultilinesStrategy`, `cleanList` | `MultilinesStrategy`: what `BlocLines#cleanList` does to the lines of a multi-line command before it is matched or run. |
| `NameAndCodeParser.ts` | `nameAndCode` |  |
| `ParserPass.ts` | `ParserPass` | ParserPass — which of the (up to) three parsing passes is running. |
| `ProtectedCommand.ts` | `ExecutableCommand`, `ProtectedCommand` | `ProtectedCommand`: every command's `execute` runs inside one (`AbstractDiagram#executeCommand`, `core/AbstractDiagram.java:173-180`), so a throw (a Java `NullPointerException`, a `NumberFormatException`) is an execution error at that comma |
| `PSystemBasicFactory.ts` | `EMPTY_DESCRIPTION`, `BasicFactory`, `preprocessingArtifactOf`, `upstreamLinesOf`, `documentLineOf`, `upstreamRefusedAt`, `createSystem` | `PSystemBasicFactory` as a plugin helper: the line-by-line base `PSystemCreoleFactory`, `PSystemDefinitionFactory`, `PSystemMathFactory` and `PSystemLatexFactory` extend (decisions.md D3). |
| `PSystemCommandFactory.ts` | `ClaimInput`, `Claim`, `FactoryCommand`, `CommandSystem`, `singleLine`, `multiLine`, `PSystemCommandFactory` | `PSystemCommandFactory`: the engine every command-driven diagram is parsed by. |
| `PSystemSingleLineFactory.ts` | `SingleLineType`, `RenderContext`, `SingleLineSpec`, `SingleLineGeometry`, `singleLinePlugin` | `PSystemSingleLineFactory` as a plugin helper: every `@startuml` utility page (`license`, `colors`, `sudoku`, the eggs, ...) is a factory that accepts a source of exactly one line between `@startuml` and `@enduml`, after the noise directly |
| `SingleLineCommand2.ts` | `SingleLineCommand2` | SingleLineCommand2 -- base class of the commands whose syntax is one `RegexConcat` matched against one source line. |
| `Trim.ts` | `Trim`, `trimWith` | `Trim`: how a multi-line command trims the last line before matching its end pattern. |
| `UBrexCommandFootboxIgnored.ts` | `UBrexCommandFootboxIgnored` |  |
| `UBrexCommandHideShow2.ts` | `UBrexCommandHideShow2` |  |
| `UBrexCommandMultilines2.ts` | `UBrexCommandMultilines2` | `UBrexCommandMultilines2`: `CommandMultilines2` with its start and end patterns as `UnicodeBracketedExpression`s. |
| `UBrexCommandRankDir.ts` | `RankdirTarget`, `UBrexCommandRankDir` |  |
| `UBrexSingleLineCommand2.ts` | `UBrexSingleLineCommand2` | UBrexSingleLineCommand2 -- base class of the commands whose syntax is a single `UnicodeBracketedExpression` matched against one source line. |

## `src/core/command/note/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandFactoryNote.ts` | `CommandFactoryNote` |  |
| `CommandFactoryNoteOnEntity.ts` | `CommandFactoryNoteOnEntity` |  |
| `CommandFactoryNoteOnLink.ts` | `NoteOnLinkDiagram`, `CommandFactoryNoteOnLink` | `CommandFactoryNoteOnLink`: `note [position] on link [#color] : text`, and the block form closed by `end note`. |
| `note-command-support.ts` | `NoteDiagram`, `NoteRecord`, `NoteCommandHooks`, `textClause`, `noteDecorationClause` | What `CommandFactoryNote` and `CommandFactoryNoteOnEntity` share: their diagram type and the recording hook. |
| `SingleMultiFactoryCommand.ts` | `SingleMultiFactoryCommand` | `SingleMultiFactoryCommand`: a note command factory that builds the one-line flavour (`note right: text`) and the block flavour (`note right` ... |

## `src/core/common/`

| Module | Exports | Purpose |
|---|---|---|
| `routespl.ts` | `makePolyline`, `routesplines` |  |
| `shapes.ts` | `ShapeKind`, `nodeboundingbox`, `shapeOf` |  |

## `src/core/cucadiagram/`

| Module | Exports | Purpose |
|---|---|---|
| `Bodier.ts` | `Bodier` |  |
| `BodierAbstract.ts` | `BodierAbstract` |  |
| `BodierJSon.ts` | `BodierJSon` |  |
| `BodierLikeClassOrObject.ts` | `BodierLikeClassOrObject` |  |
| `BodierMap.ts` | `BodierMap` |  |
| `BodierSimple.ts` | `BodierSimple` |  |
| `BodyEnhanced1.ts` | `BodyEnhanced1` |  |
| `BodyEnhanced1Config.ts` | `BodyEnhanced1Config`, `BodyEnhanced1StyleValues`, `BodyEnhanced1Style`, `requireBodyEnhanced1SkinParam`, `requireBodyEnhanced1Style` |  |
| `BodyEnhanced2.ts` | `BodyEnhanced2Config`, `BodyEnhanced2StyleValues`, `BodyEnhanced2`, `addOneSingleLineManageEmbedded2` |  |
| `BodyEnhancedAbstract.ts` | `BodyEnhancedAbstract` |  |
| `BodyFactory.ts` | `BodyFactory` |  |
| `CucaDiagram.ts` | `DiagramType`, `Previous`, `UmlSource`, `InstallationRequirement`, `CucaDiagram` |  |
| `CucaDiagramBase.ts` | `EntityHideOrShow`, `CucaDiagramBase` |  |
| `CucaDiagramBase2.ts` | `CucaDiagramBase2` |  |
| `Elected.ts` | `Elected` | Elected — a (portShortName, score) pair produced by `MethodsOrFieldsArea#getElected` when a member row's display text matches one of the owning leaf's declared port short names (`entity::portName` edge targets): score 100 for a word-boundar |
| `GroupHierarchy.ts` | `GroupHierarchy` |  |
| `HideOrShow.ts` | `HideOrShow` |  |
| `LinkConstraint.ts` | `LinkConstraint` |  |
| `linkDedup.ts` | `LinkConnection`, `containsSimilarLink`, `dropsAsSingleDuplicate`, `arrowStyleHasSingle` | The shared `-[single]->` add-time dedup — ADR-3 (SI1): the EXACT `CucaDiagram.addLink` / `containsSimilarLink` / `Link.sameConnections` semantics, exposed as a helper over a caller-supplied link list so each engine's own link shape (`Descri |
| `Magma.ts` | `Magma` |  |
| `MagmaList.ts` | `MagmaList` |  |
| `Member.ts` | `Member` |  |
| `MethodsOrFieldsArea.ts` | `MethodsOrFieldsArea` |  |
| `MethodsOrFieldsAreaConfig.ts` | `MethodsOrFieldsAreaSkinParam`, `MethodsOrFieldsAreaConfig`, `MethodsOrFieldsAreaStyleValues`, `VisibilityModifierStyleValues` |  |
| `PortionShower.ts` | `PortionShower` |  |
| `SquareLinker.ts` | `SquareLinker` | SquareLinker — the two link-emitting callbacks `SquareMaker` drives while chaining items into a square grid. |
| `SquareMaker.ts` | `SquareMaker` |  |
| `TextBlockMap.ts` | `TextBlockMap` | `TextBlockMap` — a `map` leaf's entries: one row per key, the key column aligned by the map style's `HorizontalAlignment`, the value column flush left, a full-width line above every row and a vertical line after the key column of every row |
| `TextBlockTracer.ts` | `isMember`, `fullInnerPosition`, `TextBlockTracer` |  |

## `src/core/decimal/`

| Module | Exports | Purpose |
|---|---|---|
| `BigDecimal-round.ts` | `RoundingMode`, `MathContext`, `divideAndRound`, `decomposeDouble` | Rounding half of the `java.math.BigDecimal` subset: `MathContext`, the rounding modes `sanskrit` uses, the exact `double` decomposition and `divideAndRound` (split from `BigDecimal.ts` for the 500-line limit). |
| `BigDecimal.ts` | `MathContext`, `RoundingMode`, `Parts`, `BigDecimal` |  |

## `src/core/decoration/`

| Module | Exports | Purpose |
|---|---|---|
| `LinkDecor.ts` | `LinkDecor`, `getMargin`, `isFill`, `getArrowSize`, `isExtendsLike`, `lookupDecors1`, `lookupDecors2`, `getRegexDecors1`, `getRegexDecors2`, `getExtremityFactoryComplete`, `getExtremityFactoryLegacy` | LinkDecor — the 25-value link-extremity decoration enum: which arrowhead/diamond/crowfoot/circle a link end carries, its dot-emit data (margin, fill, arrowsize), the raw-token lookup tables the arrow grammar uses, and the extremity-factory |
| `LinkMiddleDecor.ts` | `LinkMiddleDecor`, `getInversed`, `getMiddleFactory` |  |
| `LinkStyle.ts` | `javaDoubleToString`, `LinkStyle` | LinkStyle — the line style of a link (normal/dashed/dotted/bold/ invisible) plus an optional thickness override, and its `UStroke` derivation. |
| `LinkType.ts` | `LinkType` | LinkType — the immutable decor1/style/decor2/middle-decor bundle a `Link` carries (via `WithLinkType.type` — T6's write-set), with the copy-on-write mutators the command layer uses and the svek dot attribute emission. |
| `WithLinkType.ts` | `WithLinkType` |  |

## `src/core/decoration/symbol/`

| Module | Exports | Purpose |
|---|---|---|
| `SymbolContext.ts` | `SymbolContext` |  |
| `usymbol-resolve.ts` | `resolveActorStyle`, `JAR_DEFAULT_TEXT_COLOR`, `upstreamKeyword`, `mapComponentStyle`, `resolvePackageStyle`, `descriptionLeafUSymbol`, `resolveSymbol`, `textFontColor`, `paintTextColor`, `textFont`, `stereotypeTextFont`, `entityTitleStyles` | usymbol-resolve.ts — shared symbol/style/font resolution for `USymbol` draw paths (SI27 T2: moved from `diagrams/description/renderer-symbol.ts` — upstream keeps this ONE place, `Entity#getUSymbol`, for every factory; the class engine's `re |
| `USymbol.ts` | `SName`, `USymbol`, `Margin` |  |
| `USymbolAction.ts` | `USymbolAction` |  |
| `USymbolActor.ts` | `USymbolActor` |  |
| `USymbolActorBusiness.ts` | `USymbolActorBusiness` |  |
| `USymbolArtifact.ts` | `USymbolArtifact` |  |
| `USymbolBoundary.ts` | `USymbolBoundary` |  |
| `USymbolCard.ts` | `USymbolCard` |  |
| `USymbolCloud.ts` | `USymbolCloud` |  |
| `USymbolCollections.ts` | `USymbolCollections` |  |
| `USymbolComponent1.ts` | `USymbolComponent1` |  |
| `USymbolComponent2.ts` | `USymbolComponent2` |  |
| `USymbolControl.ts` | `USymbolControl` |  |
| `USymbolDatabase.ts` | `getClosingPath`, `drawDatabase`, `getMargin`, `USymbolDatabase` |  |
| `USymbolEntityDomain.ts` | `USymbolEntityDomain` |  |
| `USymbolFile.ts` | `USymbolFile` |  |
| `USymbolFolder.ts` | `USymbolFolder` |  |
| `USymbolFrame.ts` | `USymbolFrame` |  |
| `USymbolHexagon.ts` | `drawRect`, `getMargin`, `USymbolHexagon` |  |
| `USymbolInterface.ts` | `USymbolInterface` |  |
| `USymbolLabel.ts` | `USymbolLabel` |  |
| `USymbolNode.ts` | `USymbolNode` |  |
| `USymbolPerson.ts` | `USymbolPerson` |  |
| `USymbolProcess.ts` | `drawProcess`, `getMargin`, `getHTitle`, `USymbolProcess` |  |
| `USymbolQueue.ts` | `getClosingPath`, `drawQueue`, `getMargin`, `USymbolQueue` |  |
| `USymbolRectangle.ts` | `USymbolRectangle` |  |
| `USymbols.ts` | `ComponentStyle`, `PackageStyle`, `SkinParamSymbolStyles`, `ACTION`, `ACTOR_AWESOME`, `ACTOR_HOLLOW`, `ACTOR_STICKMAN`, `ACTOR_STICKMAN_BUSINESS`, `AGENT`, `ARCHIMATE`, `ARTIFACT`, `BOUNDARY`, `CARD`, `CLOUD`, `COLLECTIONS`, `COMPONENT_RECTANGLE`, `COMPONENT1`, `COMPONENT2`, `CONTROL`, `DATABASE`, `ENTITY_DOMAIN`, `FILE`, `FOLDER`, `FRAME`, `GROUP`, `HEXAGON`, `INTERFACE`, `LABEL`, `NODE`, `PACKAGE`, `PARTITION`, `PERSON`, `PROCESS`, `QUEUE`, `RECTANGLE`, `STACK`, `STORAGE`, `USECASE`, `USECASE_BUSINESS`, `actorStyleToUSymbol`, `componentStyleToUSymbol`, `packageStyleToUSymbol`, `fromString`, `USymbols` |  |
| `USymbolSimpleAbstract.ts` | `USymbolSimpleAbstract` |  |
| `USymbolStack.ts` | `USymbolStack` |  |
| `USymbolStorage.ts` | `drawStorage`, `getMargin`, `USymbolStorage` |  |
| `USymbolUsecase.ts` | `USymbolUsecase` |  |

## `src/core/descdiagram/`

| Module | Exports | Purpose |
|---|---|---|
| `boxed-glyph-data.ts` | `isBoxedCharacterFont`, `boxedGlyphPath` | Captured outlines of the `BoxedCharacter` letter a domain draws in its corner (decisions D4). |
| `BoxedCharacter.ts` | `BoxedCharacter` | `BoxedCharacter` — a `2r x 2r` square with one letter centred in it: the corner tag of a Problem Frames domain. |
| `descdiagram-common.ts` | `DescdiagramBoxParams`, `nameAndStereotypeDimension` | What the four Problem Frames images (`EntityImageDomain`, `EntityImageMachine`, `EntityImageDesignedDomain`, `EntityImageRequirement`) read off their `Entity` and `ISkinParam`, resolved by the caller: the description engine, which has no co |
| `EntityImageDesignedDomain.ts` | `EntityImageDesignedDomain` | `EntityImageDesignedDomain` — a Problem Frames designed domain (`<<D>>`, `<<Designed>>`, `<<Nested>>`, `<<Solved>>`, `Stereotype.java:224-227`): the name in a box with a second, 4px-wide box along its left edge; the title is drawn 4px right |
| `EntityImageDomain.ts` | `EntityImageDomainParams`, `EntityImageDomain` | `EntityImageDomain` — a Problem Frames domain: the name in a box, a `BoxedCharacter` letter in the bottom right corner below the title (`X` lexical or given, `C` causal, `B` biddable or uncertain, `P` otherwise, `GeneralImageBuilder.java:24 |
| `EntityImageMachine.ts` | `EntityImageMachine` | `EntityImageMachine` — a Problem Frames machine (`<<Machine>>`, `<<M>>`, `<<S>>`, `<<Spec>>`, `<<Specification>>`, `Stereotype.java:229-233`): the name in a box with a second, 4px-wide box 4px in from its left edge; the title is drawn 5px r |
| `EntityImageRequirement.ts` | `REQUIREMENT_STYLE_SIGNATURE`, `EntityImageRequirementParams`, `EntityImageRequirement` | `EntityImageRequirement` — a Problem Frames requirement: its text (under its stereotype, when it has one) in a dashed ellipse fitted by `TextBlockInEllipse`. |

## `src/core/dot/`

| Module | Exports | Purpose |
|---|---|---|
| `CucaDiagramSimplifierActivity.ts` | `CucaDiagramSimplifierActivity` | CucaDiagramSimplifierActivity: turns every autarkic group into a leaf. |
| `CucaDiagramSimplifierState.ts` | `CucaDiagramSimplifierState`, `getOrdered` | CucaDiagramSimplifierState: turns every autarkic state group into a leaf, deepest first. |
| `DotData.ts` | `DotDataInit`, `DotData` | DotData: what one `GraphvizImageBuilder` pass lays out. |
| `Neighborhood.ts` | `Neighborhood` | Neighborhood: the same-tail links of a leaf, and its other links. |

## `src/core/elk/`

| Module | Exports | Purpose |
|---|---|---|
| `CucaDiagramFileMakerElk.ts` | `CENTER_LABEL_TEXT`, `TAIL_LABEL_TEXT`, `HEAD_LABEL_TEXT`, `ElkMakerMaps`, `ElkMakerResult`, `MyElkDrawingFactory`, `getPosition`, `CucaDiagramFileMakerElk`, `makeElkLayout` | The ELK maker: builds the ELK graph of a cuca diagram, lays it out through an {@link ElkBackend}, and returns what upstream hands to `new MyElkDrawing(...)` (cdd8 D3, D13). |
| `elk-backend.ts` | `ElkBackend`, `LayoutServices`, `ElkBackendError` | The ELK seam (cdd8 D2): one interface that a layout backend implements and the ELK maker (`CucaDiagramFileMakerElk` port) calls. |
| `elk-engine-backend.ts` | `ElkEngineModule`, `createElkEngineBackend` | `ElkBackend` over `@knowvah/elk-engine`'s synchronous ELK object model (eeb D1): upstream's `elk/proxy/` layer, where every proxy holds the true ELK object and forwards to it. |
| `elk-engine-null-monitor.ts` | `NullElkProgressMonitor` | ELK's `NullElkProgressMonitor`, the monitor upstream passes to every layout (proxy `core/util/NullElkProgressMonitor.java:8` instantiates `org.eclipse.elk.core.util.NullElkProgressMonitor`; eeb D7). |
| `elk-engine-options.ts` | `EngineProperty`, `EngineValue`, `engineProperty`, `engineValue` | What upstream's `Reflect` resolves before ELK sees a property (eeb D1, D2): the `CoreOptions` field behind an `IProperty`, and the true ELK object behind each value `ElkWithProperty#setProperty` passes on. |
| `elk-object.ts` | `ELK_CORE_OPTIONS_PACKAGE`, `ELK_PROXY_OPTIONS_PACKAGE`, `ELK_OPTION_TYPE`, `IProperty`, `ElkEnumObject`, `ElkPaddingObject`, `ElkProxyEnumSetObject`, `ElkTrueObject`, `ElkPropertyValue`, `elkEnum`, `elkProperty` | The objects upstream's ELK proxy layer hands to ELK itself, named backend-neutrally. |
| `ElkDiagramAdapter.ts` | `ElkClusterHeader`, `ElkClusterStyle`, `ElkArrowStyle`, `ElkColors`, `ElkDiagramAdapter` | The engine-supplied diagram the ELK maker reads (cdd8 D13). |
| `layout-services.ts` | `ELK_RENDER_SYNC_UNSUPPORTED`, `layoutServicesSync`, `layoutServices` | Which `LayoutServices` a render hands to `SyncPlugin.layoutSync` (cdd8 D2b). |
| `load-elk.ts` | `ElkBackend`, `loadElk` | The ELK backend, loaded on demand (eeb D3). |
| `MyElkCluster.ts` | `ElkClusterDiagram`, `MyElkCluster` | `MyElkCluster` port (cdd8 T2c): draws one package/cluster at the position ELK gave its node, and answers the `MagneticBorder` a link attached to the cluster reads. |
| `MyElkDrawing.ts` | `translatedNodeImage`, `MyElkDrawing`, `newMyElkDrawing` | The ELK drawing: "The Drawing class does the real drawing" — every cluster, then every node image at its ELK corner, then every edge (cdd8 D13). |
| `MyElkEdge.ts` | `MyElkNodeImage`, `MyElkEdgeCluster`, `MyElkEdgeArgs`, `getRoleLabelPosition`, `MyElkEdge` | One ELK edge, drawn: straight `ULine` legs from the section start through each bend point to the section end, the two extremity decorations, then the centre, tail and head labels and the roles beside them (cdd8 D13). |

## `src/core/elk/proxy/`

| Module | Exports | Purpose |
|---|---|---|
| `ElkObjectProxy.ts` | `ElkObjectProxy`, `ElkProxyEnum` |  |

## `src/core/elk/proxy/core/`

| Module | Exports | Purpose |
|---|---|---|
| `RecursiveGraphLayoutEngine.ts` | `ElkLayoutRunner`, `RecursiveGraphLayoutEngine` |  |

## `src/core/elk/proxy/core/math/`

| Module | Exports | Purpose |
|---|---|---|
| `ElkPadding.ts` | `ElkPadding` |  |

## `src/core/elk/proxy/core/options/`

| Module | Exports | Purpose |
|---|---|---|
| `CoreOptions.ts` | `CoreOptions` |  |
| `Direction.ts` | `Direction` |  |
| `EdgeLabelPlacement.ts` | `EdgeLabelPlacement` |  |
| `HierarchyHandling.ts` | `HierarchyHandling` |  |
| `NodeLabelPlacement.ts` | `NodeLabelPlacement` |  |
| `SizeConstraint.ts` | `SizeConstraint` |  |

## `src/core/elk/proxy/core/util/`

| Module | Exports | Purpose |
|---|---|---|
| `NullElkProgressMonitor.ts` | `NullElkProgressMonitor` | Proxy for `org.eclipse.elk.core.util.NullElkProgressMonitor`: a monitor that records nothing. |

## `src/core/elk/proxy/graph/`

| Module | Exports | Purpose |
|---|---|---|
| `ElkBendPoint.ts` | `ElkBendPoint` | Proxy for `org.eclipse.elk.graph.ElkBendPoint`. |
| `ElkEdge.ts` | `ElkEdge` |  |
| `ElkEdgeSection.ts` | `ElkEdgeSection` |  |
| `ElkLabel.ts` | `ElkLabel` |  |
| `ElkNode.ts` | `ElkNode` |  |
| `ElkWithProperty.ts` | `ElkPropertyArgument`, `ElkWithProperty`, `trueValueOf` |  |

## `src/core/elk/proxy/graph/util/`

| Module | Exports | Purpose |
|---|---|---|
| `ElkGraphUtil.ts` | `ElkGraphUtil` |  |

## `src/core/error/`

| Module | Exports | Purpose |
|---|---|---|
| `arecibo-image.ts` | `ARECIBO_IMAGE` | The Arecibo message -- the `arecibo` image of upstream's `src/main/resources/net/sourceforge/plantuml/error/messages.yaml`, which `MessageRenderer.java#render` draws. |
| `error-block.ts` | `Sink`, `ErrorBlock`, `mergeTB`, `mergeLR`, `drawImage`, `imageBlock`, `withMargin`, `renderErrorBlock` | The `TextBlock` composition the error, Welcome and Unsupported pages are built from — unwind2-S8. |
| `error-diagrams.ts` | `preprocessorErrorSvg`, `DiagramRefusal`, `blockErrorSvg`, `errorSvg`, `getNoValidStartMessage`, `noValidStartSvg`, `emptySvg` | Error diagrams — upstream's `BlockUml#getDiagram`. |
| `error-page-exact.ts` | `errorPageBlock` | Exact `PSystemError` page geometry (C-17) — split out of `error-renderer.ts` (500-line complexity hook). |
| `error-renderer.ts` | `setErrorPageObserver`, `renderPSystemError`, `renderPSystemUnsupported`, `renderPSystemWelcome` | Draws a `PSystemError` (and the black-on-white Welcome / Unsupported pages) to SVG. |
| `error-text.ts` | `BLACK`, `RED`, `MY_GREEN`, `SANS`, `SIZE_12`, `SIZE_14`, `ERROR_PAGE_MARGIN`, `BAND_PAD_X`, `BAND_PAD_TOP`, `BAND_PAD_BOTTOM`, `HEADER_PAD_RIGHT`, `HEADER_PAD_BOTTOM`, `Run`, `parseCreoleSubset`, `drawRun` | The text primitives the error, Welcome and Unsupported pages share: the `HColors` and `GraphicStrings` font constants, the margins of `PSystemError#getGraphicalFormatted`, the Creole subset the Welcome and Unsupported strings use, and the o |
| `ErrorUml.ts` | `ErrorUmlType`, `AssumedDiagramType`, `ErrorUml` | One error, as the error diagram prints it: the message, the line it was raised on, a score (used to pick the "best" error when several diagram parsers each fail on the same source), and — when the parser had already committed to a diagram t |
| `graphic-strings.ts` | `GraphicPosition`, `blackOnWhite` | `GraphicStrings.createBlackOnWhite` — the Welcome and Unsupported blocks, with the PlantUML logo in a corner (unwind2-S8). |
| `index.ts` | `ErrorUml`, `ErrorUmlType`, `PSystemError`, `PSystemErrorEmpty`, `PSystemErrorPreprocessor`, `PSystemErrorV2`, `PSystemUnsupported`, `PSystemWelcome`, `buildV2`, `merge`, `umlSourceOf`, `renderPSystemError`, `renderPSystemUnsupported`, `renderPSystemWelcome` | The error diagram — upstream's `net/sourceforge/plantuml/error/` (plus the Welcome screen it stacks on top, from `eggs/PSystemWelcome`). |
| `plantuml-logo.ts` | `PLANTUML_LOGO` | The PlantUML logo -- the raster `PSystemVersion.getPlantumlImage()` draws (`PSystemVersion.java:92-94`, `src/main/resources/net/sourceforge/plantuml/version/logo.png`). |
| `PSystemError.ts` | `PSystemError` | The error diagram: PlantUML never throws on a malformed document, it RENDERS one. |
| `PSystemErrorEmpty.ts` | `PSystemErrorEmpty` | The error diagram for a document that parsed but said nothing — the jar's `Empty description`. |
| `PSystemErrorPreprocessor.ts` | `PSystemErrorPreprocessor` | The error diagram for a PREPROCESSOR (TIM) failure — an orphan `!endif`, a call to an unknown function, an include that cannot be resolved. |
| `PSystemErrorUtils.ts` | `buildV2`, `merge` | Factory + merge helpers for the error diagram. |
| `PSystemErrorV2.ts` | `PSystemErrorV2` | The general error diagram: a parser (or any later stage) failed on a line, and the failure is reported against the lines executed so far. |
| `PSystemUnsupported.ts` | `PSystemUnsupported` | The "Diagram not supported by this release" screen: an `@start<something>` this build does not know. |
| `PSystemWelcome.ts` | `PSystemWelcome` |  |
| `raster-image.ts` | `RasterImage` | A bundled raster the error pages draw: its pixel size (`PortableImage #getWidth`/`#getHeight`) and the data URI the jar's SVG embeds for it. |
| `UmlSource.ts` | `umlSourceOf` | The diagram's own lines — `@start…` through `@end…` — sliced out of the raw input. |

## `src/core/flashcode/`

| Module | Exports | Purpose |
|---|---|---|
| `FlashCodeFactory.ts` | `getFlashCodeUtils` | `FlashCodeFactory` — the `FlashCodeUtils` this build has. |
| `FlashCodeUtils.ts` | `FlashCodeUtils` | `FlashCodeUtils` — renders a text as a 2-D barcode (QR code) image. |
| `FlashCodeUtilsNone.ts` | `FlashCodeUtilsNone` | `FlashCodeUtilsNone` — the `FlashCodeUtils` that exports no image. |

## `src/core/gantt/`

| Module | Exports | Purpose |
|---|---|---|
| `Failable.ts` | `Failable` | Failable — upstream's ok-or-error result carrier (an ad-hoc `Result<O, string>` living in the gantt package but consumed across the codebase; `CucaDiagram#quarkInContextSafe` returns one). |

## `src/core/golem/`

| Module | Exports | Purpose |
|---|---|---|
| `MinMaxGolem.ts` | `MinMaxGolem` | `MinMaxGolem`: the integer bounding box of golem positions. |
| `Path.ts` | `Path` | `Path`: a link from one `TileArea` to another. |
| `Position.ts` | `Position` | `Position`: an immutable golem rectangle `(xmin,ymin)-(xmax,ymax)` in half-cell units; every tile is 2 wide. |
| `Tile.ts` | `Tile` | `Tile`: a golem cell identity with its five `TileArea`s, built once. |
| `TileArea.ts` | `TileArea` | `TileArea`: one side (or the centre) of a tile, the end of a `Path`. |
| `TileGeometry.ts` | `TileGeometry`, `TILE_GEOMETRY_VALUES`, `opposite`, `fromString` | `TileGeometry`: the four sides of a golem tile plus `CENTER`. |
| `TilesField.ts` | `TilesField` | `TilesField`: the golem grid. |

## `src/core/klimt/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractCommonUGraphic.ts` | `ShapeConstructor`, `UDriver`, `AbstractCommonUGraphic` |  |
| `Back.ts` | `Back` |  |
| `CopyForegroundColorToBackgroundColor.ts` | `CopyForegroundColorToBackgroundColor` |  |
| `document-shell-fragment.ts` | `extractViewBoxDims`, `extractDefs`, `extractBody`, `unwrapContentG`, `extractFlatContent`, `RenderDrawableToFragmentOptions`, `DrawableFragment`, `renderDrawableToFragment`, `withoutDef`, `mergeFragmentDefs` | document-shell-fragment.ts — the disassembly half of `document-shell.ts` (SVG-fragment extraction and per-drawable klimt emission), split out (CDD T32) purely to keep `document-shell.ts` under the 500-line hook cap after widening `assembleD |
| `document-shell.ts` | `DQUOTE`, `VERSION_PLACEHOLDER`, `DEFAULT_PRESERVE_ASPECT_RATIO`, `DIAGRAM_TYPE_ATTR`, `SvgDimensionStyleFlag`, `ShellFragment`, `CONTENT_G_OPEN_RE`, `CONTENT_G_CLOSE`, `EMPTY_CONTENT_G_RE`, `assembleDocumentShell`, `extractViewBoxDims`, `extractDefs`, `extractBody`, `unwrapContentG`, `extractFlatContent`, `renderDrawableToFragment`, `mergeFragmentDefs`, `RenderDrawableToFragmentOptions`, `DrawableFragment` | document-shell.ts — shared klimt-document-shell assembly/disassembly helpers. |
| `Fashion.ts` | `Fashion` |  |
| `Fore.ts` | `Fore` |  |
| `LineBreakStrategy.ts` | `LineBreakStrategy` | LineBreakStrategy — wraps the raw `wrapWidth`/`maxMessageSize` skinparam string value (`"auto"`, a signed-integer pixel width, or unset/`null` meaning "no wrapping") and exposes it as `isAuto()`/`getMaxWidth()`. |
| `SvgAttributes.ts` | `SvgAttributes` | SvgAttributes — the literal SVG attributes a `<text name=value …>…</text>` creole tag attaches to the `<text>` elements drawn inside it. |
| `UBackground.ts` | `UBackground` |  |
| `UChange.ts` | `UChange` | UChange — marker interface for every state transition `UGraphic#apply` accepts (translate, stroke, foreground/background color, ...). |
| `UForeground.ts` | `UForeground` |  |
| `UGraphic.ts` | `UGraphic`, `UGraphicWithUrl` |  |
| `UGraphicWithScale.ts` | `XAffineTransform`, `ColorResolver`, `UGraphicWithScale` |  |
| `UMotif.ts` | `UMotif` |  |
| `UParam.ts` | `UParam` |  |
| `UShape.ts` | `UShape` | UShape — marker interface for every drawable primitive in the klimt rendering model (rectangles, lines, text, paths, ...). |
| `UStroke.ts` | `UStroke` |  |
| `UTranslate.ts` | `Point2D`, `UTranslate` |  |

## `src/core/klimt/color/`

| Module | Exports | Purpose |
|---|---|---|
| `background-relative-color.ts` | `asDrawable`, `documentBackground`, `isBackgroundRelativeColor`, `resolveBackgroundRelativeColor`, `adjustColorForBackground`, `resolveOnDefaultBackground`, `resolveDocumentColors` | The two colours with no value of their own, `automatic` (`HColorAutomagic`) and `?light:dark[:transparent]` (`HColorScheme`): `HColor#getAppropriateColor(back)` picks one for what lies behind. |
| `ColorMapper.ts` | `ColorMapper`, `muteColorMapper`, `mapPaint`, `HColorOrPaint`, `toSvgPaint`, `toSvgSolid` |  |
| `ColorOrder.ts` | `ColorOrder`, `getColor`, `getReverse`, `fromString` | ColorOrder -- a channel permutation, used by `ColorMapper.reverse(order)` (`ColorMapper.java:93-100`) for `skinparam reversecolor <order>` (`TitledDiagram.java:308-312`). |
| `ColorParser.ts` | `COLOR_REGEXP`, `PART2`, `COLORS_REGEXP`, `ColorParser` |  |
| `ColorTrieNode.ts` | `RgbTriple`, `getColor`, `NAMES` | ColorTrieNode — the named-color -> RGB table upstream registers into a letter-indexed trie. |
| `ColorUtils.ts` | `getGrayScale`, `getGrayScaleColor`, `getGrayScaleColorReverse`, `distance`, `to255` |  |
| `fragment-color-mapper.ts` | `MonochromeMode`, `HexColorMapper`, `applyMonochromeHex`, `getReversed`, `colorMapperOf`, `mapDocumentBackground`, `applyColorMapperToFragment`, `applyMonochromeToFragment` | fragment-color-mapper.ts -- `skinparam monochrome true\|reverse` (G2 N61). |
| `HColorAutomagic.ts` | `HColorAutomagic` |  |
| `HColorGradient.ts` | `GradientPolicy`, `HColorGradient` |  |
| `HColors.ts` | `HColors` |  |
| `HColorScheme.ts` | `HColorScheme` |  |
| `HColorSet.ts` | `ResolvedColor`, `parseSimpleColor`, `parseColor`, `toSvgHex`, `resolveColorToSvgHex`, `GradientToken`, `splitGradientToken`, `ConditionalColorSpec`, `parseConditionalColor`, `resolveConditionalColor`, `ParsedColor`, `UNKNOWN_COLOR_NEUTRAL`, `colorOrNeutral`, `refusesAsBareColor`, `WHITE_COLOR_TOKEN`, `colorOrWhite`, `asColorToken`, `HColorSet` | HColorSet — resolves a single color token (a `#RRGGBB`/`#RGB`/`#RRGGBBAA` hex form, or a named color from {@link ColorTrieNode}) to a canonical SVG-ready hex string, mirroring `HColorSet#parseSimpleColor` and `XColor#toSvg`. |
| `HColorSimple.ts` | `HColorSimple` |  |
| `HUSLColorConverter.ts` | `xyzToRgb`, `rgbToXyz`, `xyzToLuv`, `luvToXyz`, `luvToLch`, `lchToLuv`, `hsluvToLch`, `lchToHsluv`, `hpluvToLch`, `lchToHpluv`, `rgbToHex`, `hexToRgb`, `lchToRgb`, `rgbToLch`, `hsluvToRgb`, `rgbToHsluv`, `hpluvToRgb`, `rgbToHpluv`, `hsluvToHex`, `hpluvToHex`, `hexToHsluv`, `hexToHpluv` | HUSLColorConverter -- the HSLuv / HPLuv colour-space conversions (Alexei Boronine's reference implementation, as vendored upstream). |
| `NoSuchColorException.ts` | `NoSuchColorException` | NoSuchColorException — thrown by `HColorSet#getColor` for a token that resolves to no colour. |
| `UBrexColorParser.ts` | `UBrexColorParser` | `UBrexColorParser`: the `#color` token as a `UnicodeBracketedExpression` part, for the commands written in UBrex (the `ColorParser` of the regex commands has `ColorParser.ts`). |

## `src/core/klimt/creole/`

| Module | Exports | Purpose |
|---|---|---|
| `CreoleContext.ts` | `CreoleContext` | CreoleContext — per-numbered-list-order running counter, used while parsing a creole block to assign sequential numbers to `#`-style ordered-list lines (`StripeStyle#getHeader`) and reset the count for a deeper/shallower nesting `order` onc |
| `CreoleHorizontalLine.ts` | `CreoleHorizontalLine` | CreoleHorizontalLine — the drawable `Atom` a creole `--...--`/`==...==`/ `..'..`/bare-`====` separator line becomes: a bare infinite horizontal rule when the line carries no captured label, or (once unblocked — see below) an infinite rule w |
| `CreoleMode.ts` | `CreoleMode` | CreoleMode — the creole-parsing mode `Display#create0`/`SheetBuilder` select per call: how much creole markup a display's text is parsed for. |
| `Display.ts` | `DisplayElement`, `QuarkLike`, `Display` | Display — the value type every diagram element's label/description text flows through: an ordered list of lines (plain `string`, or a `Stereotype`/`MessageNumber` "special" element at certain positions), plus the metadata `create0`'s dispat |
| `DisplayCreole.ts` | `CreoleRenderContext`, `StereotypeFontOverride`, `CreoleMargins`, `CreoleDispatchParams`, `forceFont`, `create0` | DisplayCreole — `Display#create0`'s three-way dispatch (`createStereotype`/`createMessageNumber`/`getCreole`, java:614-713), split out of `Display.ts` (rendering-layer responsibility, needs `SheetBlock1`/`SheetBlock2`/`ISkinSimple`/`AtomOps |
| `DisplayEquality.ts` | `displayEquals`, `displayHashCode` | DisplayEquality — `Display#equals`/`#hashCode` (java:105-115), split out of `Display.ts` to stay under this project's per-file size cap (that file's own module doc comment). |
| `DisplayNewlines.ts` | `JawsWarning`, `jawsWarningToWarning`, `getWithNewlines3`, `ParsedNewlines`, `parseWithNewlines`, `hasSeveralGuideLinesOfAll`, `hasSeveralGuideLinesOfString`, `splitDisplayLines` | DisplayNewlines — the pure, `this`-free half of `klimt/creole/Display.java`: the `\n`/tab/left-align/right-align escape-sequence scanner (`getWithNewlines`/`getWithNewlines3`), the deprecation-warning helper it calls (`addWarning`, `warning |
| `DisplayReaders.ts` | `getStereotypeIfAny`, `isWhite`, `toStringOf`, `contentWidth`, `cacheKeyOf`, `iteratorOf`, `equalsLike`, `createFooOf` | `Display`'s read-only derived-value methods (`getStereotypeIfAny`, `isWhite`, `toString`, `contentWidth`, `cacheKey`, the `Iterable` protocol), plus `equalsLike` and the `createFoo` factory -- split out of `Display.ts` purely to keep that f |
| `DisplayText.ts` | `replaceBackslashT`, `replace`, `manageGuillemet`, `withPage`, `removeEndingStereotype`, `getEndingStereotype`, `underlined`, `underlinedName`, `addAll`, `addFirst`, `appendFirstLine`, `add`, `addGeneric`, `splitMultiline`, `toTooltipText`, `hasSeveralGuideLines` | DisplayText — `Display`'s "same metadata, new content" list-manipulation family (`add*`/`with*`/`replace*`/`underlined*`/`splitMultiline`/...) plus its two subsystem-blocked seams (`withoutStereotypeIfNeeded`, `hasUrl`). |
| `Emoji.ts` | `EmojiEntry`, `getAll`, `retrieveEmoji`, `emojiCharacter` | Emoji — the `<:name:>` creole emoji name registry. |
| `Fission.ts` | `NeutronType`, `getSplitted` | Fission — word-wrap. |
| `Parser.ts` | `MONOSPACED`, `isLatexStart`, `isLatexEnd`, `isCodeStart`, `isCodeEnd`, `isTreeStart`, `getScale`, `getColor` | Parser — small static line-classification helpers `CreoleParser` (T9a) needs to dispatch a raw display line to the code/latex/tree/table branches, plus two pure `<style>`-attribute readers unrelated to that dispatch but part of the same ups |
| `Position.ts` | `Position` |  |
| `Sea.ts` | `AtomOps`, `Sea` |  |
| `Sheet.ts` | `Sheet` | Sheet — an ordered list of `Stripe`s (one per physical creole display line) plus the `HorizontalAlignment` the sheet as a whole aligns to. |
| `SheetBlock1.ts` | `Atom`, `SheetBlock1` |  |
| `SheetBlock2.ts` | `SheetBlock2` |  |
| `SheetBuilder.ts` | `StereotypeLike`, `MemberLike`, `DisplayLine`, `DisplayLike`, `isNullDisplay`, `SheetBuilder` | SheetBuilder — the single method `Display#getCreole` calls to turn a `Display` into a laid-out `Sheet`. |
| `Stencil.ts` | `Stencil` |  |
| `Stripe.ts` | `StripeAtom`, `Stripe` | Stripe — one physical creole display line's built atom sequence. |
| `StripeStyle.ts` | `StripeStyle` | StripeStyle — the per-line style tag every non-plain `Stripe` producer (`StripeTable`/`StripeTree`/`StripeCode`/`StripeLatex`, all still unported) carries: which `StripeStyleType` the line is, its nesting `order` (list depth / heading level |
| `StripeStyleType.ts` | `StripeStyleType` | StripeStyleType — the per-line creole classification `CreoleStripeSimpleParser`'s regex cascade assigns before a line's atoms are built. |

## `src/core/klimt/creole/atom/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractAtom.ts` | `AbstractAtom` | AbstractAtom — upstream: klimt/creole/atom/AbstractAtom.java (`abstract class AbstractAtom extends TextBlockMemoized implements Atom`). |
| `Atom.ts` | `CreoleAtomUrl`, `CreoleAtom` | Atom — one drawable/measurable piece of a creole `Stripe` (one physical display line). |
| `AtomBlank.ts` | `AtomBlank` | The blank header of a word-wrapped list line (`Fission#blank`): an atom of the header's own size and starting altitude that draws nothing, so a continuation line of a `* item` starts under the item's text, not under its bullet. |
| `AtomEmoji.ts` | `EMOJI_MAGIC`, `EMOJI_BOX_FACTOR`, `EMOJI_ALTITUDE_FACTOR`, `EMOJI_LINE_HEIGHT_FACTOR`, `emojiLineHeightFactor`, `emojiFactor`, `emojiBoxDim`, `emojiSquareDim`, `emojiStartingAltitude`, `emojiRenderRun` | AtomEmoji — sizing constants for one `<:name:>` creole emoji atom. |
| `AtomImg.ts` | `createQrcode` | `AtomImg.createQrcode` — the image atom a creole `<qrcode:...>` adds (`StripeSimple#addQrcode`, java:216-218). |
| `AtomImgPortableImage.ts` | `TYPE_INT_RGB`, `buildPortableImage`, `scalePortableImage` | The `PortableImage` pieces `AtomImg.createQrcode` reaches (AtomImg.java:95, :98): `PortableImageFactory.build(w, h, TYPE_INT_RGB)` and the `UImage(PixelImage(im, TYPE_NEAREST_NEIGHBOR)).scale(scale).getImage(1)` chain, which ends in `Portab |
| `AtomMath.ts` | `AtomMath` | AtomMath — upstream: klimt/creole/atom/AtomMath.java (`extends AbstractAtom implements Atom`). |
| `AtomOpenIconic.ts` | `AtomOpenIconic`, `asAtomOpenIconic` | `AtomOpenIconic` — an OpenIconic `<&name>` glyph inside a creole line (`StripeSimple#addOpenIcon`, StripeSimple.java:239-243), as the polymorphic `Atom` `Sea`/`SheetBlock1` lay out: `calculateDimensionSlow` (`openIconic.asTextBlock` padded |
| `AtomSpace.ts` | `SPACE_ATOM_HEIGHT`, `SPACE_ATOM_STARTING_ALTITUDE`, `spaceAtomDim` | AtomSpace — the creole `<space:N>` atom: N pixels of horizontal advance, nothing drawn. |
| `AtomTable.ts` | `AtomTable` | AtomTable — the drawable/measurable creole table `StripeTable` builds: a grid of `Atom` cells (each itself a `SheetBlock1` wrapping one cell's own nested `Sheet`), laid out column-width/row-height-first (every cell in a column shares that c |
| `AtomTree.ts` | `AtomTree` | AtomTree — a stack of `Atom` cells, each tagged with an integer nesting `level`, measured/drawn top-to-bottom with a `Skeleton2` bullet/hline/ vline connector drawn beside each cell at its own vertical midpoint. |
| `AtomVerticalTexts.ts` | `VerticalTextsLine`, `MeasureOps`, `AltitudeOps`, `verticalTextsDimension`, `verticalTextsStartingAltitude`, `drawVerticalTexts` | AtomVerticalTexts — the atom `AtomTextUtils#createUrl` returns when a `[[url label]]` label has more than one display line: one stacked text per line, each carrying the url. |
| `AtomWithMargin.ts` | `AtomWithMargin` | AtomWithMargin — wraps another `Atom`, adding a fixed top/bottom margin to its measured height (`marginY1`/`marginY2`) and translating it down by `marginY1` at draw time. |
| `Bullet.ts` | `Bullet` | Bullet — the leading glyph a `*`-prefixed (LIST_WITHOUT_NUMBER) creole line draws before its text: a filled 5×5 disc at depth 0, a filled 3.5×3.5 square at every deeper level, each indented by its own depth. |
| `Skeleton2.ts` | `Skeleton2` | Skeleton2 — accumulates one `Entry` (level, y-midpoint) per drawn cell of an `AtomTree` and, once every cell has been drawn, renders the bullet + horizontal + vertical connector lines that give the tree its indentation guides. |

## `src/core/klimt/creole/command/`

| Module | Exports | Purpose |
|---|---|---|
| `AddStyle.ts` | `addFontStyle` | AddStyle — applies one `FontStyle` flag to a `FontConfiguration`. |
| `Command.ts` | `StripeBuilder`, `Command` | Command — one inline creole markup recognizer (`**bold**`, `<b>bold</b>`, `<b>bold to end of line`, ...), tried in sequence by `StripeSimple#modifyStripe`'s per-character scan. |
| `CommandCreoleColorAndSizeChange.ts` | `createColorAndSizeChangeCommands` | CommandCreoleColorAndSizeChange — `<font size=N color=X>text</font>` and the EOL (no closing tag) form; `size=`/`color=` attrs may appear in either order, and either may be omitted (but at least one must be present — a bare `<font ...>` wit |
| `CommandCreoleColorChange.ts` | `createColorChangeCommands` | CommandCreoleColorChange — `<color:name-or-hex>text</color>` and the EOL (no closing tag) form. |
| `CommandCreoleEmoji.ts` | `createEmojiCommand` | CommandCreoleEmoji — the `<:name:>` / `<#color:name:>` creole emoji atom. |
| `CommandCreoleExposantChange.ts` | `createExposantChangeCommand` | CommandCreoleExposantChange — `<sup>text</sup>` (EXPOSANT) and `<sub>text</sub>` (INDICE). |
| `CommandCreoleFontFamilyChange.ts` | `createFontFamilyChangeCommands` | CommandCreoleFontFamilyChange — `<font:FamilyName>text</font>` / `<font FamilyName>text</font>` and the EOL (no closing tag) form. |
| `CommandCreoleLatex.ts` | `createLatexCommand` | CommandCreoleLatex — `<latex>expr</latex>`. |
| `CommandCreoleMath.ts` | `createMathCommand` | CommandCreoleMath — `<math>expr</math>`. |
| `CommandCreoleMonospaced.ts` | `createMonospacedCommand` | CommandCreoleMonospaced — the creole `""text""` monospace run. |
| `CommandCreoleQrcode.ts` | `createQrcodeCommand` | CommandCreoleQrcode — the creole `<qrcode:text>` / `<qrcode text{scale=N}>` tag: one image atom (`AtomImg.createQrcode`, via `stripe.addQrcode`). |
| `CommandCreoleSizeChange.ts` | `createSizeChangeCommands` | CommandCreoleSizeChange — `<size:N>text</size>` and `<size:N>text to end of line` (no closing tag needed). |
| `CommandCreoleSpace.ts` | `createSpaceCommand` | CommandCreoleSpace — the creole `<space:N>` / `<space:N/>` tag. |
| `CommandCreoleStyle.ts` | `createStyleCommands`, `createStyleCommandsWithoutCreoleForm`, `createBackcolorCommands` | CommandCreoleStyle — the BOLD/ITALIC/UNDERLINE/STRIKE/WAVE inline style commands: `**text**`/`//text//`/`__text__`/`--text--`/`~~text~~` (pure Creole double-punctuation) and `<b>text</b>`/`<b>text to end of line` (HTML-tag-style, with or wi |
| `CommandCreoleSvgAttributeChange.ts` | `createSvgAttributeChangeCommand`, `createSvgAttributeChangeEolCommand` | CommandCreoleSvgAttributeChange — `<text name=value …>inner</text>` and its EOL twin (no closing tag): the tag is not drawn, `inner` is drawn as creole under a font whose `svgAttributes` carry the pairs, and every `<text>` the jar emits for |
| `CommandCreoleUrl.ts` | `HYPERLINK_COLOR`, `createUrlCommand` | CommandCreoleUrl — the `[[...]]` creole command: matches `Pattern2.cmpile("^(" + UrlBuilder.getRegexp() + ")")` at the scan position and builds the link through `UrlBuilder#getUrl` in STRICT mode, then draws the resulting `Url`'s LABEL in t |
| `Splitter.ts` | `Splitter` | Splitter — the creole `htmlTag` alternation and `purgeAllTag`, which strips every tag it matches (salt's `AbstractElementText#getCharNumber`). |

## `src/core/klimt/creole/legacy/`

| Module | Exports | Purpose |
|---|---|---|
| `AtomText.ts` | `atomTextStartingAltitude`, `TAB_STOP_FONT_SIZE_FACTOR`, `TAB_STRING`, `BLOCK_E1_REAL_TABULATION`, `hasTabulation`, `tabStopWidth`, `advanceToTabStop`, `TabToken`, `tokenizeOnTabs`, `tabStringFor`, `TabTokenPlacement`, `TabbedTextLayout`, `layoutTabbedText`, `tabStopMeasurer`, `atomTextWidth` | AtomText — the TAB-STOP-aware width of one creole text run. |
| `AtomTextUtils.ts` | `createListNumber` | AtomTextUtils — upstream's factory helpers around the legacy `AtomText`. |
| `CommandCreoleBuilder.ts` | `CREOLE_COMMANDS`, `CREOLE_COMMANDS_OTHER` | CommandCreoleBuilder — builds the `starter prefix -> Command[]` map `StripeSimple#searchCommand` looks up against. |
| `CreoleParser.ts` | `CreoleTextStyle`, `CreoleParserAdapters`, `CreoleParser` | CreoleParser — the ONLY upstream implementor of `SheetBuilder`: turns a `Display` into a `Sheet` of `Stripe`s, one physical display line at a time, dispatching each line to a table/tree/code/latex/plain-text classifier. |
| `CreoleStripeSimpleParser.ts` | `StripeClassification`, `splitOnNewlineSentinel`, `classifyStripeLine` | CreoleStripeSimpleParser — classifies ONE already-`\n`-split display line into a `StripeStyleType` + its content, per upstream's regex cascade. |
| `PSystemCreole.ts` | `CreoleClasspath`, `PSystemCreole` | `@startcreole`: every body line is one creole line, drawn serif 14 with a fresh `SkinParam`, so no `title`, `skinparam` or `<style>` line is a command (`cov-creole-title`: `title foo` is text). |
| `PSystemCreoleFactory.ts` | `PSystemCreoleFactory`, `creoleClasspathOf`, `parseCreole`, `CreoleGeometry`, `creolePlugin` | `PSystemCreoleFactory`: a `PSystemBasicFactory` (decisions.md D3) whose every body line is `doCommandLine`; the start line is ignored. |
| `StripeCode.ts` | `StripeCode` | StripeCode — one `<code>...</code>` fenced block: a "raw" continuation stripe that accumulates every physical line between `<code>` and `</code>` verbatim (no creole markup parsing inside the fence) and draws them top-to-bottom in one `Font |
| `StripeLatex.ts` | `StripeLatex` | StripeLatex — one `<latex>...</latex>` block: a "raw" continuation stripe that accumulates every physical line between `<latex>` and `</latex>` verbatim, then lazily builds a single `AtomMath` wrapping the whole accumulated formula. |
| `StripeRaw.ts` | `StripeRaw` | StripeRaw — upstream: klimt/creole/legacy/StripeRaw.java (`interface StripeRaw extends Stripe, Atom`). |
| `StripeSimple.ts` | `fontConfigurationForHeading`, `buildStripeAtoms`, `buildLiteralAtoms`, `LineBuildAtoms`, `buildLineAtoms` | StripeSimple — builds one physical creole display line's flat `CreoleAtom` sequence: plain-text runs interleaved with `<img>`/`<$sprite>`/`<latex>` atoms, each text run carrying its own resolved `FontConfiguration` (nested `<b>`/`**`/etc. |
| `StripeTable.ts` | `StripeTable` | StripeTable — the `Stripe` a `\|cell\|cell\|`/`\|=Header\|=Header\|` creole TABLE line (optionally `<#color>`/`<#backcolor,linecolor>`-prefixed, per-cell OR per-line) becomes: parses the line into cells (each its own nested `Sheet` of one-or-more |
| `StripeTree.ts` | `computeLevel`, `StripeTree` | StripeTree — one `\|_`-prefixed tree-list creole block. |

## `src/core/klimt/drawing/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractUGraphicHorizontalLine.ts` | `AbstractUGraphicHorizontalLine` |  |
| `ink-walk.ts` | `klimtStringBounderFor`, `runInkWalk`, `runInkWalkDrawn`, `driverBounderFor` | The `LimitFinder` ink walk every svek engine's `SvekResult#calculateDimension` runs (`TextBlockUtils.getMinMax`, klimt/shape/TextBlockUtils.java), with the string-bounder adapters the real draw pass uses. |
| `LimitFinder.ts` | `LimitFinder` |  |
| `UGraphicDelegator.ts` | `UGraphicDelegator` |  |
| `UGraphicNo.ts` | `UGraphicNo` |  |
| `UGraphicStencil.ts` | `UGraphicStencil` |  |

## `src/core/klimt/drawing/hand/`

| Module | Exports | Purpose |
|---|---|---|
| `HandJiggle.ts` | `HandPoint`, `HandCubic`, `HandJiggle` | @see ~/git/plantuml/.../klimt/drawing/hand/HandJiggle.java The wobble every handwritten shape is built from: walk a straight run in ~10-unit segments and push each intermediate point sideways by a random offset, PERPENDICULAR to the run. |
| `JavaRandom.ts` | `JavaRandom` | `java.util.Random`, reproduced bit-for-bit. |
| `shapes.ts` | `rectangleHand`, `lineHand`, `polygonHand`, `ellipseHand`, `HandSegment`, `HandRun`, `pathHand` | The six shape builders `UGraphicHandwritten` dispatches to, ported together because each is a few lines over {@link HandJiggle} and they share one `JavaRandom`. |
| `UDotPathHand.ts` | `UDotPathHand` |  |
| `UEllipseHand.ts` | `UEllipseHand` |  |
| `UGraphicHandwritten.ts` | `UGraphicHandwritten` |  |
| `ULineHand.ts` | `ULineHand` |  |
| `UPathHand.ts` | `UPathHand` |  |
| `UPolygonHand.ts` | `UPolygonHand` |  |
| `URectangleHand.ts` | `URectangleHand` |  |

## `src/core/klimt/drawing/svg/`

| Module | Exports | Purpose |
|---|---|---|
| `driver-centered-character-svg.ts` | `DriverCenteredCharacterSvg` | driver-centered-character-svg.ts — the `UCenteredCharacter` → SVG `<path>` driver: one glyph outline, filled with the current foreground colour. |
| `driver-dot-path-svg.ts` | `DriverDotPathSvg` | driver-dot-path-svg.ts — the `DotPath` → SVG `<path>` driver (svek edge splines). |
| `driver-ellipse-svg.ts` | `DriverEllipseSvg` | driver-ellipse-svg.ts — the `UEllipse` → SVG `<ellipse>` (full ellipse) or `<path>` (elliptical arc) driver. |
| `driver-image-svg-svg.ts` | `DriverImageSvgSvg` | driver-image-svg-svg.ts — `UImageSvg` → SVG `<image>` with an inlined, base64-encoded SVG document (`DriverImageSvgSvg`). |
| `driver-image-svg.ts` | `DriverImageSvg` | driver-image-svg.ts — the `UImage` → SVG `<image>` driver (SI5b+E2r T7, D7). |
| `driver-line-svg.ts` | `DriverLineSvg` | driver-line-svg.ts — the `ULine` → SVG `<line>` driver. |
| `driver-path-svg.ts` | `DriverPathSvg` | driver-path-svg.ts — the `UPath` → SVG `<path>` driver. |
| `driver-pixel-svg.ts` | `DriverPixelSvg` | driver-pixel-svg.ts — the `UPixel` → SVG `<rect>` driver. |
| `driver-polygon-svg.ts` | `DriverPolygonSvg` | driver-polygon-svg.ts — the `UPolygon` → SVG `<polygon>` driver. |
| `driver-rectangle-svg.ts` | `DriverRectangleSvg` | driver-rectangle-svg.ts — the `URectangle` → SVG `<rect>` driver. |
| `driver-svg-stubs.ts` | `DriverImagePng`, `DriverTextAsPathSvg` | driver-svg-stubs.ts — D3′ throwing stubs for the SVG driver family members this task defers. |
| `driver-text-svg-decorations.ts` | `ExtraLine`, `TextRenderDecorations`, `fontWeightOf`, `fontStyleOf`, `extraLineStrokeWidth`, `drawsUnderline`, `textRenderDecorations` | driver-text-svg-decorations.ts — the pure, emitter-independent half of `DriverTextSvg#draw`: every decision that method makes about a text run's `font-weight`, `font-style`, `text-decoration`, extended-colour decoration LINES and BACKCOLOR |
| `driver-text-svg.ts` | `StringBounder`, `DriverTextSvg` | driver-text-svg.ts — the `UText` → SVG `<text>` driver. |
| `svg-graphics-core.ts` | `LengthAdjust`, `TransparentFillBehavior`, `basicSvgOption`, `SvgOption`, `seedOf`, `SvgGraphicsCore` | svg-graphics-core.ts — SvgGraphics's document-lifecycle layer: the options shape, low-level number formatting, fill/stroke state, and gradient-def registration needed by the constructor itself. |
| `svg-graphics-elements.ts` | `TextOptions`, `RectangleGeometry`, `SvgGraphicsElements` | svg-graphics-elements.ts — the shape-drawing methods: every `svg*`-prefixed element-creation call plus the legacy `newpath`/`moveto`/…/`fill` path-builder API. |
| `svg-graphics-shadow.ts` | `SvgGraphicsShadow` | svg-graphics-shadow.ts — the `<filter>` def machinery for drop shadows and text-backcolor filters. |
| `svg-graphics.ts` | `SvgOption`, `basicSvgOption`, `LengthAdjust`, `TransparentFillBehavior`, `TextOptions`, `RectangleGeometry`, `META_HEADER`, `getMetadataHex`, `SvgGraphics`, `UGroupType`, `XmlNode` | svg-graphics.ts — the single upstream-named `SvgGraphics` entry point. |
| `svg-interactive-assets.ts` | `interactiveCss`, `interactiveJs` | The `/svg/*.min.css` and `/svg/*.min.js` resources `SvgGraphics#getData` reads for `!pragma svginteractive true` (`SvgGraphics.java:214-225,254-263,276-286`), byte for byte, which a browser-safe library cannot read off a classpath. |
| `svg-linear-gradient.ts` | `NumberFormat`, `buildLinearGradientKey`, `createLinearGradientElement`, `appendLinearGradientStops` | svg-linear-gradient.ts -- the multi-stop half of `SvgGraphics#createSvgGradient`. |
| `svg-option.ts` | `LengthAdjust`, `lengthAdjustOverride`, `TransparentFillBehavior`, `SvgOption`, `basicSvgOption` | svg-option.ts -- the `SvgOption` shape and the two small enums it carries. |
| `svg-seed.ts` | `getSeed`, `seedOf`, `gradientVector` | UmlSource seed hashing (seedOf/getSeed) + gradient-vector policy for the SVG emitter. |
| `u-graphic-svg.ts` | `UGraphicSvg` | u-graphic-svg.ts — `UGraphicSvg`, the concrete SVG backend that wires every `Driver*Svg` from this task into `AbstractCommonUGraphic`'s driver registry and owns the shared `SvgGraphics` document. |
| `xml-writer.ts` | `XmlContent`, `XmlWriter`, `XmlLeaf`, `XmlNode`, `XmlDocument` | xml-writer.ts — the dependency-free XML/SVG node stack `SvgGraphics` builds its document out of: a streaming text writer (`XmlWriter`) plus a small eager DOM (`XmlDocument`/`XmlNode`/`XmlLeaf`/`XmlContent`). |

## `src/core/klimt/font/`

| Module | Exports | Purpose |
|---|---|---|
| `FontConfigurationBridge.ts` | `BOLD_CSS_WEIGHT`, `bridgeFontConfiguration` |  |
| `FontParam.ts` | `ARROW_LABEL_FONT_SIZE`, `NOTE_FONT_SIZE` | `FontParam` — the fixed per-element font sizes upstream declares as enum entries, each independent of the diagram's own default font size. |
| `FontPosition.ts` | `FontPosition`, `fontPositionSpace`, `muteFontSize`, `fontPositionHtmlTag` | FontPosition — where a creole text run sits relative to the normal baseline: NORMAL, EXPOSANT (`<sup>`) or INDICE (`<sub>`). |
| `FontStack.ts` | `FontStack` | FontStack — a comma-separated font-family definition (`FontName`), as the SVG and PDF back ends name it. |
| `StringBounder.ts` | `StringBounderFileFormat`, `StringBounder` |  |
| `UFont.ts` | `UFontFace`, `UFont` |  |
| `UFontFactory.ts` | `UFontFactory` |  |

## `src/core/klimt/geom/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractPlacementStrategy.ts` | `AbstractPlacementStrategy` |  |
| `BasicEnsureVisible.ts` | `BasicEnsureVisible` |  |
| `ClockwiseTopRightBottomLeft.ts` | `ClockwiseTopRightBottomLeft` |  |
| `CoordinateChange.ts` | `CoordinateChange` |  |
| `EnsureVisible.ts` | `EnsureVisible` | EnsureVisible — the callback surface a clickable region (`Url`) exposes so drivers can report every point they actually painted for it; the accumulated bounding box becomes the image-map/SVG link geometry. |
| `GraphicPosition.ts` | `GraphicPosition` | `GraphicPosition` — where `GraphicStrings` places its image. |
| `HorizontalAlignment.ts` | `HorizontalAlignment`, `horizontalAlignmentFromString`, `drawHorizontalAlignment` |  |
| `MagneticBorder.ts` | `MagneticBorder` |  |
| `MagneticBorderNone.ts` | `MagneticBorderNone` |  |
| `MinMax.ts` | `MinMax` |  |
| `MinMaxMutable.ts` | `MinMaxMutable` |  |
| `Moveable.ts` | `Moveable` | Moveable — anything that can be shifted by a relative (dx, dy) delta, in place. |
| `NaturalSpline.ts` | `naturalSplineThrough` | NaturalSpline — a natural cubic spline through points (second derivative 0 at both ends), each interval written exactly as one cubic Bézier. |
| `PlacementStrategy.ts` | `PlacementStrategy` |  |
| `PlacementStrategyVisibility.ts` | `PlacementStrategyVisibility` |  |
| `PlacementStrategyX1X2.ts` | `PlacementStrategyX1X2` |  |
| `PlacementStrategyX1Y2Y3.ts` | `PlacementStrategyX1Y2Y3` |  |
| `PlacementStrategyY1Y2.ts` | `PlacementStrategyY1Y2` |  |
| `PlacementStrategyY1Y2Center.ts` | `PlacementStrategyY1Y2Center` |  |
| `PlacementStrategyY1Y2Left.ts` | `PlacementStrategyY1Y2Left` |  |
| `PlacementStrategyY1Y2Right.ts` | `PlacementStrategyY1Y2Right` |  |
| `Positionable.ts` | `Positionable` |  |
| `PositionableImpl.ts` | `PositionableImpl` |  |
| `PositionableUtils.ts` | `intersect`, `addMargin`, `moveAwayFrom` |  |
| `Rankdir.ts` | `Rankdir` | Rankdir — the layout direction a `SkinParam` carries (`left to right direction` / `top to bottom direction`, `CommandRankDir`). |
| `ULayoutGroup.ts` | `ULayoutGroup` |  |
| `VerticalAlignment.ts` | `VerticalAlignment` | VerticalAlignment — the 3-way alignment `TextBlockHorizontal` uses to position each block within the merged row's height (top/center/bottom). |
| `XDimension2D.ts` | `XDimension2D` |  |
| `XLine2D.ts` | `XLine2D` |  |
| `XPoint2D.ts` | `XPoint2D` | XPoint2D — an immutable (x, y) point. |
| `XRectangle2D.ts` | `XRectangle2D` | XRectangle2D — an immutable (x, y, width, height) axis-aligned rectangle. |

## `src/core/klimt/shape/`

| Module | Exports | Purpose |
|---|---|---|
| `big-frame.ts` | `Dim`, `Sides`, `BigFrameStyle`, `BigFrameLayout`, `buildBigFrame` | big-frame.ts — cdd-T34 (E14 `mainframe`): `klimt/shape/BigFrame.java`, the box `core/DiagramChromeFactory.java#decorateWithFrame` wraps the WHOLE diagram body in for `mainframe TEXT` — a rounded rect with a folder-tab title cutout in its to |
| `CircledCharacter.ts` | `CircledCharacter` |  |
| `DotPath.ts` | `Bezier`, `PointAndAngle`, `DotPath` |  |
| `GraphicStrings.ts` | `MARGIN`, `SIZE_14`, `GraphicStringsClasspath`, `GraphicStrings` | `GraphicStrings` — a list of lines drawn as one creole block (sans-serif 12 black on white by default) inside a 5px margin, optionally with an image in a corner or under the text. |
| `SingleLine.ts` | `SingleLine` | `SingleLine` — one line of {@link TileText}s laid side by side. |
| `TextBlock.ts` | `TextBlock`, `textBlockMagneticBorder` |  |
| `TextBlockArrow2.ts` | `TextBlockArrow2` | TextBlockArrow2: the magic-arrow glyph of a link label, a triangle pointing along the link. |
| `TextBlockHorizontal.ts` | `TextBlockHorizontal` |  |
| `TextBlockInEllipse.ts` | `TextBlockInEllipse` |  |
| `TextBlockLineBefore.ts` | `TextBlockLineBefore` |  |
| `TextBlockMarged.ts` | `TextBlockMarged` |  |
| `TextBlockMemoized.ts` | `TextBlockMemoized` |  |
| `TextBlockMinWidth.ts` | `TextBlockMinWidth` |  |
| `TextBlockRaw.ts` | `TextBlockRaw` | `TextBlockRaw` — strings drawn as they are, one {@link SingleLine.rawText} per string stacked downwards, no creole. |
| `TextBlockSprited.ts` | `TextBlockSprited` |  |
| `TextBlockUtils.ts` | `TextBlockUtils` |  |
| `TextBlockVertical.ts` | `TextBlockVertical` |  |
| `TextBlockWithUrl.ts` | `Url`, `TextBlockWithUrl` |  |
| `TileText.ts` | `TileText` | `TileText` — one run of raw text (no creole) in a {@link SingleLine}: its height is the font's, at least 10, plus `\|getSpace()\|`; each token is drawn at `y = getSpace()`, the baseline being placed by the line (`maxDeltaY`). |
| `UCenteredCharacter.ts` | `UCenteredCharacter` |  |
| `UComment.ts` | `UComment` |  |
| `UDrawable.ts` | `UDrawable` |  |
| `UEllipse.ts` | `Dimension2D`, `UEllipse` |  |
| `UEmpty.ts` | `UEmpty` |  |
| `UGroup.ts` | `UGroupType`, `getSvgKeyAttributeName`, `UGroup` | UGroupType — the SVG `<g>`/element attribute keys `UGroup` can carry (id, class, title, and various `data-*` bookkeeping keys svek/layout attach for traceability back to source). |
| `UHorizontalLine.ts` | `UHorizontalLine` |  |
| `UImage.ts` | `UImage` |  |
| `UImageSvg.ts` | `UImageSvg`, `svgImagePayload` | Port of `UImageSvg` -- an SVG document drawn as an image, as `EmbeddedDiagram#drawU` builds it for a `{{ }}` sub-diagram (`EmbeddedDiagram.java:169-174`) -- plus the payload `SvgGraphics#svgImage (UImageSvg, x, y)` wraps it in before base64 |
| `ULine.ts` | `ULine` |  |
| `UPath.ts` | `USegmentType`, `USegment`, `UPath` |  |
| `UPixel.ts` | `UPixel` |  |
| `UPolygon.ts` | `UPolygon` |  |
| `URectangle.ts` | `URectangle` |  |
| `UText.ts` | `FontStyle`, `getRegexActivationPattern`, `getRegexDeactivationPattern`, `FontFace`, `NORMAL_FONT_FACE`, `FontConfiguration`, `getFont`, `getFontFace`, `changeExtendedColor`, `changeAttributes`, `getSpace`, `UText` |  |

## `src/core/klimt/sprite/`

| Module | Exports | Purpose |
|---|---|---|
| `archimate-sprite-names.ts` | `ArchimateSpriteName`, `ARCHIMATE_SPRITE_NAMES` | `ARCHIMATE_SPRITE_NAMES` -- the `sprites/<folder>/` jar entries `listsprite` prints: folders and files in `ResourcesUtils.getJarFile` order (`TreeSet`, `ResourcesUtils.java:89-115`), kept/split as `PSystemListArchimateSprites.java:64-73` do |
| `AsciiEncoder.ts` | `AsciiEncoder` | PlantUML's own 6-bit encoding used for sprite/URL payloads -- NOT base64. |
| `ColorPalette4096.ts` | `Rgb4096`, `colorForCode4096` | ColorPalette4096 — the 64-character alphabet + 2-char-code <-> 12-bit-RGB mapping `SpriteColorBuilder4096` reads a `/color` sprite body through. |
| `ColorResolver.ts` | `GrayLevelRange`, `ColorResolver`, `colorResolverToSvgHex` | ColorResolver — resolves a raw SVG color token (from a decomposed `<$sprite>` `<path>`'s `fill`/`stroke` attribute) to a concrete color, honouring an optional "forced" override color and the sprite's own grey-level range. |
| `CommandListSprite.ts` | `CommandListSprite` | `CommandListSprite`: `listsprite` or `listsprites` alone on the line. |
| `listsprite-common-commands.ts` | `DispatchOutcome`, `addCommonCommands1` | `CommonCommands.addCommonCommands1` as `ListSpriteDiagramFactory#initCommandsList` registers it (first): the title commands, `addCommonCommands2`, the scale commands and the hides. |
| `listsprite-export.ts` | `calculateBackColor`, `muteColorMapper`, `calculateMargin`, `renderListSprite` | `ListSpriteDiagram`'s export: `TextBlockExporter`'s export of `ListSpriteDiagram#getTextBlock` on the klimt substrate, regex's (`regex/index.ts`) with the `HELP` root type and the `activityDiagram` style name (lsp D1, D8). |
| `listsprite-skin-param.ts` | `SkinParam`, `SkinParamSource` | `ListSpriteDiagram`'s `SkinParam`: `TitledDiagram`'s `SkinParam.create(...)` (TitledDiagram.java:107), the slice the sprite page and its export read — the sprites, the colour set, the current style builder, `handwritten`, `monochrome`/`mode |
| `ListSpriteDiagram.ts` | `ListSpriteDiagram` | `ListSpriteDiagram`: the `@startsprites` page (or an `@startuml` block every earlier factory refused), a `TitledDiagram` typed `HELP` — upstream borrows the help type, so the root says `data-diagram-type="HELP"` (lsp D8). |
| `ListSpriteDiagramFactory.ts` | `ListSpriteStores`, `initCommandsList`, `parseListSprite`, `ListSpriteGeometry`, `listSpritePlugin` | `ListSpriteDiagramFactory`: `CommonCommands.addCommonCommands1`, `addCommonCommands2` and `addCommonScaleCommands` (the last two add nothing the first did not, `listsprite-common-commands.ts`), then `CommandListSprite`, and `PSystemCommandF |
| `png-encoder.ts` | `RGBA_BYTES_PER_PIXEL`, `crc32`, `encodePng`, `toBase64`, `toBase64DataUri` | Deterministic PNG writer, browser-safe, synchronous: the byte stream the jar's `javax.imageio` PNG writer produces for a sprite raster. |
| `png-ihdr.ts` | `PngIhdr`, `parsePngIhdrFromDataUri` | PNG IHDR chunk reader for `data:image/png;base64,...` data URIs. |
| `PSystemListArchimateSprites.ts` | `listArchimateSpritesLines`, `PSystemListArchimateSprites` | `PSystemListArchimateSprites` -- the `listsprite` page: every vendored `sprites/<folder>/` file drawn as `<$folder/name> name (fmt)`, split into 4 columns by `getCols`. |
| `PSystemListArchimateSpritesFactory.ts` | `acceptsListArchimateSprites`, `listArchimateSpritesPlugin` | `PSystemListArchimateSpritesFactory` -- accepts a one-line source starting (case-insensitively) with `listsprite`. |
| `sprite-bilinear.ts` | `scaledRasterSize`, `scaleBilinear` | The jar's sprite/img raster scale: `PortableImageAwt#scale` (`klimt/awt/PortableImageAwt.java:113-127`) builds a `round(w * scale) x round(h * scale)` `TYPE_INT_ARGB` destination and runs `java.awt.image.AffineTransformOp` with `TYPE_BILINE |
| `sprite-raster.ts` | `SpriteLike`, `spriteMonochromeAsLike`, `RgbaBitmap`, `spriteToRgba`, `SpritePngResult`, `spriteToPngDataUri`, `spriteColor4096ToRgba`, `spriteColor4096ToPngDataUri`, `ArgbImage`, `getDarkerRgb`, `muteColor`, `monochrome`, `argbImageToPngDataUri` | Monochrome-sprite tint + PNG rasterization (T5 of SI5b/decisions.md D7). |
| `sprite-text-block.ts` | `SpriteRef`, `asTextBlock` | `Sprite#asTextBlock(fontColor, forcedColor, scale, backColor)` as a `TextBlock`, reached through the creole sprite atom (lsp D4). |
| `sprite-tint.ts` | `SpriteTint`, `spriteBackColor`, `spriteTintHref`, `spriteHrefOver` | sprite-tint.ts — a monochrome sprite's tint, deferred until the back colour it is drawn over is known (unwind2-S7). |
| `Sprite.ts` | `Sprite` | The shared marker every sprite kind implements: pixel dimensions. |
| `SpriteColor4096.ts` | `SpriteColor4096` |  |
| `SpriteColorBuilder4096.ts` | `buildSpriteColor4096` | SpriteColorBuilder4096 — decodes a `sprite $name [WxH/color] { ... |
| `SpriteContainerEmpty.ts` | `SpriteContainerEmpty` | `SpriteContainerEmpty` — the skin `GraphicStrings` hands its creole text (GraphicStrings.java:135): no skinparams, `<<`/`>>` left as typed, and sprites only from the jar-resident bundle (`SpriteImage.fromInternal`). |
| `SpriteGrayLevel.ts` | `SpriteGrayLevel` |  |
| `SpriteImage.ts` | `SpriteImage` | `SpriteImage` — a sprite backed by a raster `PortableImage`: what `SpriteImage.fromInternal` returns for a jar-internal `/sprites/**.png` (SpriteImage.java:113-115; the probe itself is `internal-sprite-store.ts`). |
| `SpriteMonochrome.ts` | `SpriteMonochrome` |  |
| `SpriteSvg.ts` | `svgDimension`, `svgInkBox`, `SpriteSvg`, `isSpriteSvg` | `SpriteSvg` — a sprite defined by an inline `<svg>…</svg>` element rather than the encoded grey-level grid `SpriteMonochrome` carries. |
| `svg-nanoparser-shapes.ts` | `DATA_STROKE`, `getFillString`, `applyFillAndStroke`, `drawCircle`, `drawEllipse`, `drawText` | svg-nanoparser-shapes.ts -- the `<circle>`/`<ellipse>`/`<text>` element emitters plus the shared `applyFillAndStroke`/`getFillString` attribute resolution `SvgNanoParser.drawU` dispatches to, split into its own module per this task's comple |
| `svg-nanoparser-transform.ts` | `extract`, `applyTransformAttribute` | svg-nanoparser-transform.ts -- `<g transform="...">`/element `transform=` attribute-string parsing for `SvgNanoParser`, split into its own module per this task's complexity-hook budget (the combined port exceeded the 500-line split threshol |
| `svg-path-bbox.ts` | `PathBox`, `pathBBox` | Bounding box of an SVG path `d`, computed the way `UPath` does. |
| `SvgNanoParser.ts` | `SvgNanoParser` |  |
| `SvgPath.ts` | `parseSvgPath` |  |

## `src/core/klimt/sprite/sax/`

| Module | Exports | Purpose |
|---|---|---|
| `sax-context.ts` | `RenderContext` |  |
| `sax-defs.ts` | `GradientStop`, `BufferedElement`, `DefsCollector` |  |
| `sax-events.ts` | `SaxAttributes`, `SaxHandler`, `SaxParseError`, `parseSaxEvents` |  |
| `sax-gradient.ts` | `SpreadMethod`, `LinearGradientStop`, `parseJavaDouble`, `GradientVector`, `HColorLinearGradient`, `determineGradientPolicy`, `extractGradientPaint` |  |
| `sax-render-handler.ts` | `GroupState`, `RenderHandler` |  |
| `sax-shapes.ts` | `handleRect`, `handleCircle`, `handleEllipse`, `handleLine`, `handlePolyline`, `handlePolygon`, `handlePath` |  |
| `sax-style.ts` | `applyTransform`, `getAttrOrStyle`, `extractGradientColor`, `applyStyleAndTransform`, `getDoubleAttr`, `parseFontSize`, `parseFontFace`, `applyTextDecoration` |  |
| `sax-text-image-use-decode.ts` | `ImageSize`, `decodeDataImage` |  |
| `sax-text-image-use.ts` | `handleText`, `handleImage`, `handleUse` |  |
| `svg-sprite-parser-factory.ts` | `SvgParserSelector`, `SvgSpriteParser`, `getParserSelector`, `createSvgSpriteParser` |  |
| `SvgSaxParser.ts` | `SvgSaxParser` |  |

## `src/core/latex-metrics/`

| Module | Exports | Purpose |
|---|---|---|
| `accent.ts` | `accentGlyph`, `accentedBox`, `overlinedBox`, `underlinedBox` | Accents and over/under lines: `AccentedAtom`, `OverlinedAtom` and `UnderlinedAtom` (JLaTeXMath 1.0.7, `~/git/plantuml/gradle/libs.versions.toml:12`, decompiled with `javap -c -p` from the pinned oracle jar). |
| `atoms.ts` | `Limits`, `FontGlyph`, `CharAtom`, `RowAtom`, `SpaceAtom`, `ScriptsAtom`, `BigOperatorAtom`, `FractionAtom`, `NthRootAtom`, `Delimiter`, `FencedAtom`, `TypedAtom`, `WrapAtom`, `PhantomAtom`, `MatrixEnv`, `MatrixAtom`, `BreakMarkAtom`, `AccentAtom`, `OverlinedAtom`, `UnderlinedAtom`, `OverUnderDelimiterAtom`, `VRowAtom`, `StackSpace`, `UnderOverAtom`, `DotsAtom`, `Atom`, `leftType`, `rightType`, `limitsOf`, `setOrdinary`, `isBigOperator`, `BuildBox` | The atom model JLaTeXMath typesets, reduced to what sizing needs, and the type queries glue and scripts read from it. |
| `box.ts` | `Box`, `ALIGN_LEFT`, `ALIGN_RIGHT`, `ALIGN_CENTER`, `Align`, `strutBox`, `charBox`, `addItalicCorrectionToWidth`, `HBox`, `hbox`, `hboxAligned`, `VBox` | The box algebra JLaTeXMath sizes a formula with: `Box`, `CharBox`, `StrutBox`, `HorizontalBox` and `VerticalBox` (JLaTeXMath 1.0.7, the version pinned at `~/git/plantuml/gradle/libs.versions.toml:12`). |
| `brace.ts` | `braceBox`, `overUnderDelimiterBox` | `\underbrace` / `\overbrace`: `OverUnderDelimiter`, `OverUnderBox` and the brace `DelimiterFactory#create(String, TeXEnvironment, float)` builds (JLaTeXMath 1.0.7, `~/git/plantuml/gradle/libs.versions.toml:12`, decompiled with `javap -c -p` |
| `convert.ts` | `Context`, `delimiter`, `Converter`, `FormulaBuilder`, `AtomConverter`, `asRow`, `FAMILY_TYPES`, `STYLES`, `BOLD_FONTS`, `bigOperatorSymbol`, `leafAtom`, `opLimits`, `text` | KaTeX parse tree → JLaTeXMath atoms: what `TeXParser`/`PredefMacros` would have built for the same source (JLaTeXMath 1.0.7, `~/git/plantuml/gradle/libs.versions.toml:12`), with every glyph's metrics taken from KaTeX in the font the source |
| `dots.ts` | `dotsBox` | `DdotsAtom` and `VdotsAtom` (JLaTeXMath 1.0.7, `~/git/plantuml/gradle/libs.versions.toml:12`, `javap -c -p` of the pinned oracle jar): three `ldotp` dots, stacked with a `SpaceAtom(UNIT_MU, 0, 4.0f, 0)` between them. |
| `fraction.ts` | `fractionBox`, `delimiterBox`, `fencedBox`, `nthRootBox` | Vertical constructions: `FractionAtom`, `NthRoot`, `FencedAtom` and the `DelimiterFactory` they size delimiters with (JLaTeXMath 1.0.7, `~/git/plantuml/gradle/libs.versions.toml:12`). |
| `jlm-accepts.ts` | `jlmAccepts` | Would JLaTeXMath 1.0.7 parse `tex` without throwing? |
| `jlm-commands.ts` | `JLM_NAMES` | GENERATED by `plans/creole-math-factories-port/measurements/jlm-commands.mjs --write` -- do not edit by hand. |
| `jlm-symbols.ts` | `notSymbol`, `ldotsAtom`, `notEqualsAtom`, `notInAtom`, `jlmCharSymbol`, `jlmSymbol`, `VDOTS_GLYPH`, `vdotsAtom`, `negationAtom` | The symbols and macros JLaTeXMath builds from other atoms than the glyph KaTeX draws for the same name (JLaTeXMath 1.0.7, `~/git/plantuml/gradle/libs.versions.toml:12`, decompiled with `javap -c -p` from the pinned oracle jar). |
| `katex-glyphs.ts` | `Glyph`, `KNode`, `KATEX_MACROS`, `toKNode`, `nodeField`, `nodeList`, `stringField`, `parseLatex`, `probeGlyph` | Glyph metrics and parse trees from KaTeX, the library this port typesets with instead of JLaTeXMath (DIVERGENCES.md, "LaTeX rendering engine"). |
| `kern.ts` | `CharFont`, `kernBetween`, `Ligature`, `ligatureOf` | Ligatures and kerns between adjacent glyphs of one font: the tables `DefaultTeXFont#getLigature` and `#getKern` read (`FontInfo#getLigature`, `FontInfo#getKern`; JLaTeXMath 1.0.7, `~/git/plantuml/gradle/libs.versions.toml:12`). |
| `matrix.ts` | `matrixBox` | `MatrixAtom#createBox` for the `array` and `matrix` environments (JLaTeXMath 1.0.7, `~/git/plantuml/gradle/libs.versions.toml:12`). |
| `nodes.ts` | `convertNode`, `formulaRoot` | One KaTeX parse node → the JLaTeXMath atom its macro builds (`PredefMacros`, `PredefinedTeXFormulas`, `TeXParser`; JLaTeXMath 1.0.7, `~/git/plantuml/gradle/libs.versions.toml:12`). |
| `row.ts` | `PREC`, `scaledCharBox`, `bigOperatorSymbolBox`, `charAtomBox`, `glueBox`, `spaceBox`, `Dummy`, `rowBox` | Horizontal typesetting: `RowAtom.createBox`, the glyph boxes of `CharAtom` and `SymbolAtom`, `SpaceAtom`, and the inter-atom glue they get (JLaTeXMath 1.0.7, `~/git/plantuml/gradle/libs.versions.toml:12`). |
| `scripts.ts` | `scriptsBox`, `bigOperatorBox` | Sub- and superscripts and big-operator limits: `ScriptsAtom.createBox` and `BigOperatorAtom.createBox` (JLaTeXMath 1.0.7, `~/git/plantuml/gradle/libs.versions.toml:12`). |
| `stack.ts` | `vrowBox`, `underOverBox`, `STACK_SPACES`, `StackKind`, `StackParts`, `stackParts` | Stacked constructions: the `VRowAtom` a formula-level `\\` builds and the `UnderOverAtom` behind `\stackrel`, `\overset` and `\underset` (JLaTeXMath 1.0.7, `~/git/plantuml/gradle/libs.versions.toml:12`, decompiled with `javap -c -p` from th |
| `tex-font.ts` | `STYLE_DISPLAY`, `STYLE_TEXT`, `STYLE_SCRIPT`, `STYLE_SCRIPT_SCRIPT`, `crampStyle`, `denomStyle`, `numStyle`, `subStyle`, `supStyle`, `ROOT_STYLE`, `sizeFactor`, `FontParameter`, `param`, `XHEIGHT_CM`, `XHEIGHT_CMBX`, `xHeight`, `interwordSpace`, `TEX_ICON_SIZE`, `unitFactor`, `muUnit`, `TYPE_ORDINARY`, `TYPE_BIG_OPERATOR`, `TYPE_BINARY_OPERATOR`, `TYPE_RELATION`, `TYPE_OPENING`, `TYPE_CLOSING`, `TYPE_PUNCTUATION`, `TYPE_INNER`, `glueWidth` | JLaTeXMath's font parameters, styles and inter-atom glue: the numbers `DefaultTeXFont`, `TeXEnvironment`, `Glue` and `SpaceAtom` hand to the box builders. |

## `src/core/math/`

| Module | Exports | Purpose |
|---|---|---|
| `AsciiMath.ts` | `AsciiMath` | AsciiMath — upstream: `math/AsciiMath.java` (79 lines). |
| `ASCIIMathTeXImg.ts` | `ASCIIMathTeXImg` | ASCIIMathTeXImg — a faithful transcription of upstream's `math/ASCIIMathTeXImg.java` (1032 lines): the ASCIIMath-notation to LaTeX converter reached from `AsciiMath`'s constructor, and through it from `ScientificEquationSafe.fromAsciiMath` |
| `ASCIIMathTeXImgSymbols.ts` | `Ttype`, `Flag`, `Tuple`, `aAMsqrt`, `aAMroot`, `aAMfrac`, `aAMdiv`, `aAMover`, `aAMsub`, `aAMsup`, `aAMtext`, `aAMmbox`, `aAMquote`, `aAMsymbols` | ASCIIMathTeXImgSymbols — the data half of upstream's `math/ASCIIMathTeXImg.java`: the `Ttype` (java:96-99) and `Flag` (java:101-104) enums, the `Tuple` record (java:106-141), the ten named tuples (java:142-151) and the `aAMsymbols` table (j |
| `latex-atom.ts` | `LatexAtomLike`, `RollbackLayout`, `rollbackLayout`, `rollbackSvgText`, `drawLatexAtom`, `latexAtomDimension` | The size of a creole `<math>`/`<latex>` atom for the engines that read the data-oriented `CreoleAtom` instead of building an `AtomMath`: upstream reaches `ScientificEquationSafe#getDimension` from every engine through the same `StripeLatex` |
| `ScientificEquationSafe.ts` | `DEFAULT_FOREGROUND`, `DEFAULT_BACKGROUND`, `rollbackDimension`, `drawRollback`, `ScientificEquationSafe` | ScientificEquationSafe — upstream: math/ScientificEquationSafe.java. |

## `src/core/nio/`

| Module | Exports | Purpose |
|---|---|---|
| `NFolder.ts` | `InputFile`, `NFolder`, `isLibraryFolder`, `ROOT`, `HOME`, `PARENT_SEGMENT`, `climbsOut`, `normalizeSegments`, `parentFrom` | A folder that paths are looked up in, and the file that such a lookup names. |
| `NFolderRegular.ts` | `RegularFile`, `NFolderRegular` | A folder beside the diagram. |
| `NFolderStdlib.ts` | `NFolderStdlib` | A folder inside a stdlib library, reached by `!include <lib/x>`. |
| `NFolderZip.ts` | `NFolderZip` | A folder inside an archive that `!import` registered. |
| `PathSystem.ts` | `FoundFile`, `firstHeld`, `PathSystem` | Where a path named by `!include`, `!includesub`, `!import`, `!theme` or `puml.read` is looked up: in the current folder, then in each archive that `!import` registered. |

## `src/core/objectdiagram/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractClassOrObjectDiagram.ts` | `ClassOrObjectSkinParam`, `AbstractClassOrObjectDiagram` | `AbstractClassOrObjectDiagram`: the shared base of the class and object diagrams, an `AbstractEntityDiagram` whose namespace separator defaults to `.` and which owns the association-class points (`Association`), the link-splitting `insertBe |
| `Association.ts` | `APOINT`, `Association` | `Association`: the inner class of `AbstractClassOrObjectDiagram`, in its own file for the 500-line cap (the `CucaDiagramBase` precedent). |

## `src/core/objectdiagram/command/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandCreateJson.ts` | `CommandCreateJson` |  |
| `CommandCreateJsonSingleLine.ts` | `CommandCreateJsonSingleLine` |  |
| `CommandCreateMap.ts` | `CommandCreateMap` |  |
| `leaf-command-support.ts` | `LeafDiagram`, `LeafCommandHooks`, `setCircledStereotype`, `setJson`, `leafDisplay`, `decorationClause`, `URL_IGNORED` | What `CommandCreateMap`, `CommandCreateJson` and `CommandCreateJsonSingleLine` share: the diagram type they accept, the recording hook, and the two statements each `executeArg0` repeats. |

## `src/core/plasma/`

| Module | Exports | Purpose |
|---|---|---|
| `PEntry.ts` | `PEntry` |  |
| `Plasma.ts` | `MAGIC_SEPARATOR`, `Plasma` |  |
| `Quark.ts` | `Quark` |  |

## `src/core/real/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractReal.ts` | `IllegalStateException`, `IllegalArgumentException`, `UnsupportedOperationException`, `NullPointerException`, `ClassCastException`, `javaDoubleToString`, `AbstractReal`, `castAbstractReal` |  |
| `PositiveForce.ts` | `PositiveForce` |  |
| `Real.ts` | `Real` | `Real` — a one-dimensional coordinate that lazily resolves to a `double`. |
| `RealDebug.ts` | `RealDebug` | `RealDebug` — the opt-in creation-point capture for `Real`s. |
| `RealDelta.ts` | `RealDelta` |  |
| `RealDeltaLive.ts` | `RealDeltaLive` |  |
| `RealImpl.ts` | `RealImpl` |  |
| `RealLine.ts` | `RealLine` |  |
| `RealMax.ts` | `RealMax` |  |
| `RealMiddle.ts` | `RealMiddle` |  |
| `RealMiddle2.ts` | `RealMiddle2` |  |
| `RealMin.ts` | `RealMin` |  |
| `RealMoveable.ts` | `registerRealDeltaFactory`, `RealMoveable`, `castRealMoveable` |  |
| `RealOrigin.ts` | `RealOrigin` |  |
| `RealUtils.ts` | `RealUtils` |  |

## `src/core/regex/`

| Module | Exports | Purpose |
|---|---|---|
| `IRegex.ts` | `IRegex` | `IRegex` -- one node of a command grammar (`RegexLeaf`, `RegexOptional`, `RegexOr`, `RegexConcat`). |
| `Pattern2.ts` | `transform`, `toJsPattern`, `compileInternal` | `Pattern2` -- the `%`-token expander and the CASE_INSENSITIVE compile every `RegexLeaf` grammar goes through. |
| `RegexComposed.ts` | `RegexComposed` | `RegexComposed` -- the base of the composite nodes: it concatenates its children's sources, counts their groups and, as a root, compiles and runs the whole pattern. |
| `RegexConcat.ts` | `RegexConcat` | `RegexConcat` -- the sequence of its children; as a root it is a whole command grammar, bracketed by `RegexLeaf.start()` and `RegexLeaf.end()`. |
| `RegexLeaf.ts` | `RegexLeaf` | `RegexLeaf` -- a named piece of regex source with a declared capture-group count. |
| `RegexOptional.ts` | `RegexOptional` | `RegexOptional` -- `(?:child)?`. |
| `RegexOr.ts` | `RegexOr` | `RegexOr` -- the alternation of its children, one capture group when it is named (`arg.get(name, 0)` is then the whole alternative, or `undefined` when the `or` did not take part). |
| `RegexPartialMatch.ts` | `RegexPartialMatch` | `RegexPartialMatch` -- the captured strings of one named regex node. |
| `RegexResult.ts` | `RegexResult` | `RegexResult` -- result of a command pattern match, backed either by the named groups `RegexComposed#matcher` fills in (the regex/`RegexConcat` world) or by a ubrex {@link UMatcher}. |

## `src/core/sanskrit/`

| Module | Exports | Purpose |
|---|---|---|
| `Ast-base.ts` | `AstEnum`, `Ctx`, `Operator`, `UnaryOperator`, `BoolOperator`, `CmpOperator`, `Stmt`, `Expr`, `CtxExpr` | The enums and abstract bases of the syntax tree. |
| `Ast-expr.ts` | `BoolOp`, `BinOp`, `UnaryOp`, `Lambda`, `IfExp`, `SetExpr`, `DictExpr`, `CompExpr`, `ListComp`, `GeneratorExp`, `SetComp`, `DictComp`, `Compare` | The operator, lambda, display and comprehension expression nodes of the syntax tree. |
| `Ast-names.ts` | `ConstantValue`, `Call`, `FormattedValue`, `JoinedStr`, `Constant`, `Attribute`, `Subscript`, `Starred`, `Name`, `ListExpr`, `TupleExpr`, `Slice` | The call, f-string, literal, name, target and slice expression nodes of the syntax tree. |
| `Ast-nodes.ts` | `ExceptHandler`, `Alias`, `Arg`, `ArgumentsInit`, `Arguments`, `Keyword`, `Comprehension` | The nodes that are neither statements nor expressions: handlers, aliases, parameters, keywords and comprehension clauses. |
| `Ast-stmt.ts` | `Module`, `FunctionDefInit`, `FunctionDef`, `ClassDefInit`, `ClassDef`, `Return`, `Delete`, `Assign`, `AugAssign`, `ForInit`, `For`, `While`, `If`, `Raise`, `Try`, `Assert`, `Import`, `ImportFrom`, `NameDeclaration`, `Global`, `Nonlocal`, `ExprStmt`, `Pass`, `Break`, `Continue` | The module and statement nodes of the syntax tree. |
| `Ast.ts` | `* from ./Ast-base.js`, `* from ./Ast-expr.js`, `* from ./Ast-names.js`, `* from ./Ast-nodes.js`, `* from ./Ast-stmt.js` | The kinds of syntax tree nodes. |
| `AstDump.ts` | `AstDump` | Text form of a syntax tree. |
| `AstEnum.ts` | `AstEnum` | The part of `java.lang.Enum` the syntax tree uses: `name()`. |
| `BoundMethod.ts` | `BoundMethod` | A method bound to its object: either a method of a builtin value, e.g. |
| `Builtin.ts` | `BuiltinFn`, `BuiltinKwFn`, `KwOnlyFn`, `Builtin` | A function implemented in the host. |
| `Builtins-attr.ts` | `isInstance`, `isSubclass`, `attrName`, `attrOrNull` | The type and attribute builtins: `isinstance`, `issubclass`, `hasattr`, `getattr`, `setattr`, `delattr`. |
| `Builtins-build-class.ts` | `BUILD_CLASS` | `Builtins.BUILD_CLASS`, the function the code of a class statement calls: `BUILD_CLASS(body, name, qualname[, base])`. |
| `Builtins-convert.ts` | `count`, `noKw`, `parseInt`, `toInt`, `toIntKw`, `toFloat`, `makeDict`, `makeRange` | The conversions of the builtin types: `int()`, `float()`, `dict()`, `range()` and the helpers they share (`count`, `noKw`). |
| `Builtins-functions.ts` | `functions` | The table of the builtin functions (`Builtins.FUNCTIONS`, filled by the second half of `Builtins.init()`). |
| `Builtins-init.ts` | `makeExceptionInit`, `makeObjectInit` | The two `__init__` functions of the builtin types, made by a function so that `Builtin` is defined when they are (see `Builtins.ts`). |
| `Builtins-iter.ts` | `items`, `minmax`, `enumerate`, `sum`, `sorted`, `reversed`, `zip`, `map`, `filter`, `anyAll` | The builtins that read an iterable: `min`, `max`, `sum`, `sorted`, `reversed`, `enumerate`, `zip`, `map`, `filter`, `any`, `all`, and the `items` helper `list()`, `tuple()`, `sorted()` and `reversed()` share. |
| `Builtins-numeric.ts` | `round`, `divmod`, `pow`, `radix` | The numeric builtins: `round`, `divmod`, `pow`, `hex`/`oct`/`bin`. |
| `Builtins-types.ts` | `installConstructors` | The constructors of the builtin types (`Types.INT.ctor = ...`, the first half of `Builtins.init()`). |
| `Builtins.ts` | `Builtins` | The builtin functions, types and exception classes. |
| `Cell.ts` | `Cell` | A variable shared between a function and the functions nested in it. |
| `Code.ts` | `CodeInit`, `Code` | A compiled function body, or a whole module. |
| `CodeGen-control.ts` | `ifStatement`, `whileStatement`, `forStatement`, `assertStatement`, `raiseStatement`, `tryStatement` | The compound statements of `CodeGen`: `if`, `while`, `for`, `assert`, `raise` and `try` (CodeGen.java:711-854). |
| `CodeGen-defs.ts` | `genModule`, `makeFunction`, `loadDecorators`, `applyDecorators`, `classDef`, `mangle`, `qualname` | The first half of `CodeGen`: modules, function and lambda bodies, comprehensions, functions, decorators and classes (CodeGen.java:237-448). |
| `CodeGen-expressions.ts` | `expression` | The expression half of `CodeGen`: the dispatch on the kind of expression, displays, unary and comparison operators, and calls (CodeGen.java:856-1176). |
| `CodeGen-labels.ts` | `Label`, `Loop`, `Entry` | The small records `CodeGen` keeps while it emits: jump labels, the loops around the statement being compiled, and exception-table entries. |
| `CodeGen-statements.ts` | `statements`, `statement`, `store`, `binOp` | The statement half of `CodeGen`: the dispatch on the kind of statement and the statements that bind and delete (CodeGen.java:483-709). |
| `CodeGen.ts` | `CodeGen` | Compiles the syntax tree of a module to {@link Code}, one function at a time. |
| `DatetimeLib-date.ts` | `fillDate` | The methods of `datetime.date` (inherited by `datetime` unless it replaces them). |
| `DatetimeLib-datetime.ts` | `fillDatetime` | The methods of `datetime.datetime`. |
| `DatetimeLib-fields.ts` | `ORDINAL_1970`, `REQUIRED`, `checkDate`, `checkTime`, `field`, `intArg`, `strArg`, `Params`, `params`, `bind`, `noTimezone`, `pad`, `isoDate`, `isoDatetime`, `checkOrdinal`, `timestamp`, `parseDate`, `parseTime`, `invalidIso` | The pieces of `DatetimeLib` that need neither of its two classes: field access, checks, argument binding, the ISO text and the timestamp arithmetic. |
| `DatetimeLib-register.ts` | `method`, `methodKw`, `classFn`, `exactlyOne`, `count`, `comparisons` | The registration helpers of `DatetimeLib` and the methods the two classes share: `__eq__`, `__hash__` and the four ordering methods. |
| `DatetimeLib.ts` | `DatetimeLib` | The `datetime` module, a first version: the classes `date` and `datetime` of CPython, for naive objects in UTC. |
| `ExecutionLimitError.ts` | `ExecutionLimitError` | The program used up its instruction budget. |
| `FdLibm-exp.ts` | `exp` | Port-only: `java.lang.FdLibm.Exp` of JDK 21, the `StrictMath.exp` (StrictMath.java:274) that `FdLibm.Sinh` and `FdLibm.Cosh` call (FdLibm.java:3156,3164,3225,3231,3239). |
| `FdLibm-hyperbolic.ts` | `sinh`, `cosh`, `tanh` | Port-only: `java.lang.FdLibm.Sinh`, `Cosh` and `Tanh` of JDK 21, which `Math.sinh`, `Math.cosh` and `Math.tanh` delegate to through `StrictMath` (Math.java:2670,2698,2738; StrictMath.java:2117,2143,2176). |
| `FdLibm-log1p-expm1.ts` | `log1p`, `expm1` | Port-only: `java.lang.FdLibm.Log1p` and `Expm1` of JDK 21, which `Math.log1p` and `Math.expm1` delegate to through `StrictMath` (Math.java:2806,2843; StrictMath.java:2232,2265). |
| `FdLibm-trig.ts` | `asin`, `acos`, `atan` | Port-only: `java.lang.FdLibm.Asin`, `Acos` and `Atan` of JDK 21, which `Math.asin`, `Math.acos` and `Math.atan` delegate to through `StrictMath` (Math.java:240,258,279; StrictMath.java:194,209,227). |
| `FdLibm.ts` | `getExponent`, `scalbOne`, `hypot` | Port-only: the parts of `java.lang.FdLibm` and `java.lang.Math` that `MathLib` reaches and whose result JS `Math` does not reproduce. |
| `Fmt-float.ts` | `repr`, `general`, `floatBody`, `negative`, `parseFloat` | The float half of `Fmt`: `repr(float)`, the fixed, scientific and general presentations, and `float(text)`. |
| `Fmt-format.ts` | `format`, `formatInt`, `formatFloat` | `format(value, spec)`: the str, int and float presentations. |
| `Fmt-percent.ts` | `percent`, `percentOne` | The `%` operator on a str. |
| `Fmt-repr.ts` | `hexEscape`, `printable`, `reprStr`, `asciiStr` | The str half of `Fmt`: `repr(str)` and the `ascii` escapes. |
| `Fmt-spec.ts` | `MAX_FIELD_DIGITS`, `SPACE`, `ZERO_FILL`, `ASCII_ZERO`, `CHAR_RANGE_MESSAGE`, `NONE`, `Spec`, `isDigitAt`, `parseSpec`, `checkSize`, `cpLength`, `pad`, `groupPadded`, `group`, `signOf` | The format-spec half of `Fmt`: `Spec`, its parser and the padding and grouping every presentation shares. |
| `Fmt-strformat.ts` | `strFormat` | `str.format(*args, **kw)`. |
| `Fmt.ts` | `Fmt` | Number and string formatting: repr of floats, format specs, the `%` operator. |
| `int-bounds.ts` | `INT_MAX`, `MAX_CODE_POINT`, `arityExpectation` | int-bounds.ts — port-only leaf module (no imports, so any module may import it at load without a cycle): the `Integer.MAX_VALUE` and `Character.MAX_CODE_POINT` that sanskrit modules used to declare under several names, and the "takes N argu |
| `Interp-bind.ts` | `ArgSpan`, `KwArgs`, `arraycopy`, `bind` | `Interp.bind`: the slow path of a call, which binds positional and keyword arguments to the slots of a new frame. |
| `Interp-callable.ts` | `isCallable` | `Interp.isCallable`, in a module of its own so that `Builtins` (whose `callable()` uses it) need not import `Interp`, which imports `Builtins` and the code generator (module-load-order test). |
| `Interp-calls.ts` | `isStackOverflow`, `instantiate_init`, `asPyError`, `withSelf`, `callGeneric_target`, `callBuiltin` | Helpers of `Interp`'s call path, kept out of `Interp.ts` (D1: part files hold free functions taking the instance): the `__init__` half of `instantiate`, the target of a builtin call and the stack-overflow net of `execute`. |
| `Interp-frame.ts` | `Frame`, `Handler`, `findHandler`, `unbound`, `excMatches` | The frame record of the interpreter loop and the helpers `Interp.execute` and `Interp.run` share (D4): the exception-table search, the "unbound" errors and the `except` match. |
| `Interp-ops-build.ts` | `BUILD_HANDLERS` | The handlers of the opcodes that build containers and strings or add to them, and `UNPACK`: the `case`s of `Interp.run` from `Op.BUILD_LIST` to `Op.UNPACK` (D4). |
| `Interp-ops-data.ts` | `DATA_HANDLERS` | The handlers of the attribute, operator, comparison, subscript and slice opcodes: the `case`s of `Interp.run` from `Op.LOAD_ATTR` to `Op.BUILD_SLICE`, and `Op.STORE_ATTR`/`Op.DELETE_ATTR` (D4). |
| `Interp-ops-flow.ts` | `FLOW_HANDLERS` | The handlers of the control-flow, call, exception, import and formatting opcodes: the `case`s of `Interp.run` from `Op.JUMP` to `Op.FORMAT_VALUE` (D4). |
| `Interp-ops-stack.ts` | `STACK_HANDLERS` | The handlers of the stack, local, cell and global variable opcodes: the `case`s of `Interp.run` from `Op.NOP` to `Op.DELETE_GLOBAL_Q` (D4). |
| `Interp-run.ts` | `HANDLERS`, `run` | The dispatch loop of `Interp.run` (D4): a table of handlers indexed by opcode, one handler per `case Op.X` of Java's `switch (ins & 0xff)`. |
| `Interp.ts` | `Output`, `Interp` | The interpreter: runs compiled code on a stack machine. |
| `java-hash.ts` | `javaDoubleHashCode`, `javaStringHashCode`, `javaIntegerHashCode`, `javaBooleanHashCode`, `javaArraysHashCode` | java-hash.ts — the JDK `hashCode` functions the Python interpreter's dict and set keys rely on (`PyDict.norm` keys are Java `String`, `Integer`, `Double` and `PyTuple` values, hashed by their own `hashCode`, `PyDict.java:29-75`, `PyTuple.ja |
| `java-object.ts` | `JavaObject`, `javaEquals`, `javaHashCode`, `javaKeyKind`, `javaStructuralKey`, `javaArraysEquals`, `javaArraysHashCodeOf` | java-object.ts — port-only (decision D3): Java's `Object.equals` and `Object.hashCode` for the values a `PyDict`/`PySet` key can be, so that `PyTuple.equals` (`Arrays.equals`) and `PyTuple.hashCode` (`Arrays.hashCode`) mean what they mean i |
| `JavaIterator.ts` | `JavaIterator` | port-only: `java.util.Iterator` (`hasNext`/`next`) over a JS iterator, with the one-element look-ahead `hasNext` needs. |
| `JavaLinkedHashMap.ts` | `KeyKind`, `JavaLinkedHashMap` | JavaLinkedHashMap.ts — port-only (decision D3): the `LinkedHashMap<Object, ...>` that `PyDict.map` and `PySet.map` are (`PyDict.java:21`, `PySet.java:18`), with the key's Java `equals`/`hashCode` supplied as functions because a TS value has |
| `JsonLib-dump.ts` | `dumps` | The writer of `json.dumps`. |
| `JsonLib-limits.ts` | `MAX_DEPTH` | The limit `JsonLib-parse` and `JsonLib-dump` share: one field of the single Java class, split per D4. |
| `JsonLib-parse.ts` | `JsonParser` | The reader of `json.loads`: a hand-written recursive descent parser, so that the result is the same on every edition (JsonLib.java:3-11). |
| `JsonLib.ts` | `JsonLib` | The `json` module: `loads(s)` and `dumps(obj)`, written by hand (no regex, no reflection) so that the result is the same on every edition. |
| `limit-messages.ts` | `INSTRUCTION_LIMIT_EXCEEDED`, `OUT_OF_MEMORY`, `STRING_TOO_LARGE`, `LIST_TOO_LARGE`, `TUPLE_TOO_LARGE`, `RANGE_TOO_LARGE`, `SEQUENCE_TOO_LARGE`, `RECURSION_EXCEEDED`, `RECURSION_EXCEEDED_IN_COMPARISON`, `RECURSION_EXCEEDED_IN_REPR`, `RECURSION_EXCEEDED_IN_JSON_ENCODE`, `RECURSION_EXCEEDED_IN_JSON_DECODE`, `multipleValuesForKeyword` | The messages of the interpreter's limits, written once; upstream repeats each literal at every site. |
| `MathLib.ts` | `MathLib` | The `math` module. |
| `Memory.ts` | `Memory` | The estimate of the memory held by the values of a program, in units (about a byte): one per character of a str, `SLOT` per item of a list or a tuple, `ENTRY` per entry of a dict, `ATTR` per attribute of an object, and `OBJECT` for the valu |
| `Methods-case.ts` | `isDigit`, `isLetter`, `isLetterOrDigit`, `isUpperCase`, `isLowerCase`, `isTitleCase`, `isCased`, `isCaseIgnorable`, `lowerAt`, `titleOf` | The character predicates and case mappings `Methods` uses for `str` (`upper`, `lower`, `title`, `capitalize`, `swapcase`, `isalpha`, ...), split from `Methods.ts` (D1, D4). |
| `Methods-dict.ts` | `update`, `dictMethods` | The method table of `dict` (`Methods.dictMethods()`) and `Methods.update`, split from `Methods.ts` (D1, D4). |
| `Methods-list.ts` | `listMethods`, `tupleMethods` | The method tables of `list` and `tuple` (`Methods.listMethods()`, `tupleMethods()`), split from `Methods.ts` (D1, D4). |
| `Methods-str.ts` | `strMethods` | The method table of `str` (`Methods.strMethods()`), split from `Methods.ts` (D1, D4) at upstream statement boundaries: one helper per run of `def(...)` statements. |
| `Methods-strmodes.ts` | `PAD_MODE`, `STR_KIND` | The int codes Java's `Methods` passes to its str helpers, named. |
| `Methods-strutil.ts` | `strArg`, `self`, `isSpace`, `optIndex`, `window`, `find`, `stripWith`, `split`, `pad`, `allChars`, `affix`, `replace`, `splitlines` | The text helpers of the `str` methods: windows, search, strip, split, pad, affixes, replace and splitlines. |
| `Methods-table.ts` | `def`, `defKw`, `forStr` | The registration helpers of the method tables and the wrapper every method of `str` goes through. |
| `Methods.ts` | `Methods` | Methods of str, list, dict and tuple (those of set are in `PySet`). |
| `Node.ts` | `Node` | A node of the syntax tree. |
| `Op.ts` | `OPCODE_MASK`, `ARG_SHIFT`, `MAX_ARG`, `OPERATOR_MASK`, `IS_NOT`, `NOT_IN`, `CALL_EX_KWARGS`, `MAKE_FUNCTION_DEFAULTS`, `MAKE_FUNCTION_KWDEFAULTS`, `MAKE_FUNCTION_CLOSURE`, `FORMAT_CONVERSION_MASK`, `FORMAT_STR`, `FORMAT_REPR`, `FORMAT_ASCII`, `FORMAT_SPEC`, `Op` | Instruction set of the stack machine. |
| `PyDict.ts` | `Entry`, `PyDict` | A Python dict, in insertion order. |
| `PyError.ts` | `PyError` | A Python exception travelling through host code. |
| `PyException.ts` | `PyException` | An exception instance, as seen by the program. |
| `PyFloat.ts` | `PyFloat` | Port-only (decision D2): a Python `float`. |
| `PyFunction.ts` | `PyFunction` | A function defined by the program. |
| `PyHashKey.ts` | `PyHashKey` | The key of a dict for an instance of a native class that has `__hash__` and `__eq__` (datetime.date...): two keys are the same if the hashes are and the instances are equal, as in CPython. |
| `PyInstance.ts` | `PyInstance` | An instance of a class defined by the program (not of an exception class: those are `PyException`). |
| `PyInt.ts` | `PyInt` | The integers of the interpreter. |
| `PyIter.ts` | `PyIter`, `ListIter`, `ArrayIter`, `StrIter`, `RangeIter`, `DICT_CHANGED`, `DictIter` | An iterator over a builtin value. |
| `PyLexer-chars.ts` | `KEYWORDS`, `OPS3`, `OPS2`, `OPS1`, `LETTER`, `DECIMAL_DIGIT`, `isLetter`, `isDecimalDigit`, `javaDigit`, `parseLong` | The keyword and operator tables of the lexer, and the JDK character and number predicates `PyLexer` calls (`Character.isLetter`, `isDigit`, `digit`, `Long.parseLong`), ported to the JDK definitions for a UTF-16 unit (see task-contract "Java |
| `PyLexer.ts` | `PyLexer` | The lexer of the Python subset: source text to tokens, with INDENT, DEDENT and NEWLINE as CPython makes them. |
| `PyList.ts` | `PyList` | A Python list. |
| `PyModule.ts` | `PyModule` | A builtin module such as math. |
| `PyNone.ts` | `PyNone` | The value `None`. |
| `PyNotImplemented.ts` | `PyNotImplemented` | The value `NotImplemented`: what a comparison method returns to say that it does not know the other operand, so that Python tries the other side. |
| `PyOps-attr.ts` | `getattr`, `setattr`, `delattr` | PyOps part 7: attributes. |
| `PyOps-compare.ts` | `sameObject`, `eq`, `eqItem`, `callNative`, `compareStrings`, `compare`, `order`, `contains` | `PyOps`, part 2 (T13a): identity, equality, ordering and `in`. |
| `PyOps-iter.ts` | `extend`, `isIterable`, `getIter`, `toArrayList` | PyOps part 4: iteration. |
| `PyOps-numbers.ts` | `MAX_NESTING`, `rint`, `copySign`, `isTrue`, `checkList`, `checkString`, `size`, `isIntLike`, `isNum`, `asInt`, `asDouble`, `asIndex`, `floatMod`, `floatFloorDiv`, `cPow`, `floatPow`, `binary`, `inplace`, `negate`, `plus`, `invert` | `PyOps`, part 1 (T13a): truthiness, size limits, the numbers, the binary, in-place and unary operators. |
| `PyOps-repr.ts` | `repr`, `str`, `excText` | PyOps part 6: `repr`, `str` and the text of an exception. |
| `PyOps-sort.ts` | `sortList` | PyOps part 5: the sort of `list.sort` and `sorted`. |
| `PyOps-subscript.ts` | `normIndex`, `SliceRange`, `sliceRange`, `getitem`, `setitem`, `delitem`, `len` | PyOps part 3: subscripts. |
| `PyOps.ts` | `PyOps` | PyOps — the statics of `PyOps.java` (1407 lines). |
| `PyParser-atoms.ts` | `atom`, `comprehensions` | The atoms of the parser: names, numbers, strings, keywords-as-values, and the parenthesized, list, dict, set and comprehension forms. |
| `PyParser-escapes.ts` | `unescape` | The escape sequences of a non-raw string literal body: the part of `PyParser`'s string reading that `PyParser-strings.ts` hands each literal text to (D1; split from it for the 500-line file limit). |
| `PyParser-expressions.ts` | `startsExpression`, `testList`, `targetList`, `test`, `orTest` | The expressions of the parser, from `test` down to the postfix operators (call, subscript, attribute). |
| `PyParser-messages.ts` | `MSG_STARRED`, `MSG_DICT_UNPACKING`, `MSG_ASYNC`, `MSG_FINALLY`, `MSG_WALRUS`, `notSupported` | The messages of the parser that more than one of its part files raises. |
| `PyParser-simple.ts` | `simpleStatement`, `setContext` | The simple statements of the parser: pass, return, raise, assert, global, del, imports, expression statements and assignments, and the assignment targets (`setContext`). |
| `PyParser-statements.ts` | `module`, `statement`, `parameters` | The compound statements and the parameters of the parser: module, block, if / while / for / try, def and class. |
| `PyParser-strings.ts` | `strings`, `LineCounter` | The string literals of the parser: adjacent literals, f-strings (literal parts, replacement fields, conversions, format specs). |
| `PyParser.ts` | `PyParser` | Recursive descent parser for the Python subset described in upstream's `PYTHON_PREPROCESSOR.md` (at the root of the PlantUML repository, pin b066ee08c; not copied here). |
| `PyRange.ts` | `PyRange` | `range(start, stop, step)`, all 32-bit. |
| `PySet-methods.ts` | `setMethods` | The method table of `set` (`PySet.methods()`), split from `PySet.ts` (D1, D4) at upstream statement boundaries: one helper per run of `def(...)` statements. |
| `PySet.ts` | `PySet`, `SetIter` | A Python set. |
| `PySlice.ts` | `PySlice` | `slice(lower, upper, step)`; each part is an int (`number`) or `None`. |
| `PyStr.ts` | `PyStr` | The strings of the interpreter. |
| `PySyntaxError.ts` | `PySyntaxError` | A syntax error found while reading Python source. |
| `PyTuple.ts` | `PyTuple` | An immutable sequence; equality and hash code are structural (`Arrays.equals`/`Arrays.hashCode`, here `java-object.ts`). |
| `PyType.ts` | `PyTypeInit`, `PyType` | A type that is a value: int, str, ..., the exception classes and the classes defined by the program. |
| `PyView.ts` | `PyView` | `dict.keys()`, `dict.values()` or `dict.items()`: a live view of the dict. |
| `Resolver-expressions.ts` | `resolveExpression`, `comprehension` | The expression half of `Resolver`: `expression` (split by kind of node, D4) and `comprehension`. |
| `Resolver.ts` | `Resolver` | Decides, for every name of every scope, whether it is local, global, a cell (local captured by an inner function) or free (captured from an enclosing function). |
| `Scope.ts` | `MODULE_SCOPE_NAME`, `LAMBDA_SCOPE_NAME`, `COMPREHENSION_PARAM`, `Scope` | The names of one module, function, lambda, comprehension or class body, and how each is stored. |
| `TimeLib-format.ts` | `SECONDS_PER_DAY`, `SECONDS_PER_HOUR`, `SECONDS_PER_MINUTE`, `MILLIS_PER_SECOND`, `MICROS_PER_SECOND`, `MICROS_PER_MILLI`, `floorDiv`, `floorMod`, `daysFromCivil`, `civilFromDays`, `TimeTuple`, `TimeField`, `HmsuTuple`, `fields`, `isoWeek`, `format` | The calendar arithmetic and the `strftime` of the C locale that `TimeLib` and `DatetimeLib` share. |
| `TimeLib.ts` | `TimeLib` | The `time` module: the functions of CPython's `time` that a diagram can use, with the same names and the same results, in UTC and in English. |
| `Token.ts` | `StringLit`, `TokenValue`, `Token` | A lexical token of the Python subset, and the value of a string literal token. |
| `Types.ts` | `ASSERTION_ERROR_NAME`, `Types` | The builtin types and exception classes. |

## `src/core/security/`

| Module | Exports | Purpose |
|---|---|---|
| `fetch-gate.ts` | `isFetchOk` | The access decision for a url that the host's `fetch` opens. |
| `SecurityProfile.ts` | `SecurityProfile`, `DEFAULT_SECURITY_PROFILE`, `allowDotSvg`, `getTimeout` | Upstream's `SecurityProfile` -- the parts that govern network access. |
| `SecurityUtils.ts` | `ignoreThisLink`, `withAllowJavascriptInLink` | The link-filtering half of upstream's `SecurityUtils`. |
| `SURL.ts` | `isUrlOk` | The access decision of upstream's `SURL` -- which URL a diagram may open. |
| `URLCheck.ts` | `isURLforbidden` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/security/URLCheck.java |

## `src/core/sequencediagram/`

| Module | Exports | Purpose |
|---|---|---|
| `MessageNumber.ts` | `MessageNumber`, `isMessageNumber` | `MessageNumber` — the auto-numbered `autonumber`/explicit sequence message index (`1)`, `<b>2)`), and one of the `CharSequence`-typed element kinds a `Display`'s element list can hold (`Display.create0`'s `get(0) instanceof MessageNumber` d |

## `src/core/sequencediagram/graphic/`

| Module | Exports | Purpose |
|---|---|---|
| `Segment.ts` | `Segment` |  |

## `src/core/skin/`

| Module | Exports | Purpose |
|---|---|---|
| `ActorAwesome.ts` | `ActorAwesome` |  |
| `ActorHollow.ts` | `ActorHollow` |  |
| `ActorStickMan.ts` | `ActorStickMan` |  |
| `ActorStyle.ts` | `ActorStyle`, `actorStyleGetTextBlock` |  |
| `ColorParam.ts` | `ColorParam`, `ActivityColorParam`, `NoteColorParam` |  |
| `CucaSkinParam.ts` | `CucaSkinParamSource`, `CucaSkinParam` | `CucaSkinParam`: the slice of upstream's `skin/SkinParam.java` a `CucaDiagram` reaches through `TitledDiagram#getSkinParam()`, from the parse (the `topurl` read) through the core svek driver (`SvekSkinParam`: `GraphvizImageBuilder`, `DotStr |
| `Pragma.ts` | `Pragma` | Pragma — the resolved `!pragma <key> <value>` table for one diagram, plus the `WarningHandler` capability every pragma-aware command shares. |
| `PragmaKey.ts` | `PragmaKey`, `pragmaKeyDefaultValue`, `pragmaKeyLazyFrom` | PragmaKey — the fixed set of `!pragma <key> <value>` keys `Pragma` stores. |
| `SkinParamColors.ts` | `SkinParamColors` |  |
| `SkinParamDelegator.ts` | `SkinParamDelegator` |  |
| `SkinParamFont.ts` | `SkinParamFont`, `skinParamColorHex`, `skinParamFont` | The font a legacy `FontParam` is given by `skinparam` lines (`FontConfiguration.create(skinParam, param, stereotype)`): `<param>fontsize<<label>>`, then `<param>fontsize`, then `defaultfontsize`, and the same for the name, the style and the |
| `SkinParamFresh.ts` | `SkinParamClasspath`, `OptionStore`, `SkinParamFresh` | A fresh `SkinParam`: `SkinParam.create(md5map, pathSystem, type, Pragma.createEmpty(), option)` for a diagram whose source no command can reach -- `PSystemCreole#getTextBlock` (java:83-84) and `Help`, whose factory has only the five `help` |
| `SkinParamUtils.ts` | `LegacyColorSkin`, `getColor` | `SkinParamUtils.getColor`: the legacy `ColorParam` read, through `Rose#getHtmlColor` -- the first param the skin answers, else the first param's default. |
| `VisibilityModifier.ts` | `ColorParam`, `SName`, `VisibilityModifier` |  |

## `src/core/statediagram/command/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandHideEmptyDescription.ts` | `HideEmptyDescriptionTarget`, `CommandHideEmptyDescription` |  |

## `src/core/stereo/`

| Module | Exports | Purpose |
|---|---|---|
| `Stereogroup.ts` | `BOX_STYLE_STEREOTYPES`, `BOX_STYLE_PLAIN`, `Stereogroup` | Stereogroup — a command's trailing `<<a>> <<b>>` group: its labels, the stereotype built from the whole group, the activity box style and the state leaf type its first labels name, and the colours its labels carry (`#back`, `##line`, `###te |
| `Stereotype.ts` | `CircledFont`, `Stereotype`, `isStereotype` | `Stereotype` — a `<<label>>` decoration attached to a classifier/entity, and one of the `CharSequence`-typed element kinds a `Display`'s element list can hold (`Display.create0`'s `get(0) instanceof Stereotype` / `get(size()-1) instanceof S |
| `StereotypeDecoration.ts` | `GuillemetPair`, `GUILLEMET_NONE`, `GUILLEMET_DOUBLE_COMPARATOR`, `StereotypeDecoration`, `cutLabels` | `StereotypeDecoration` — the resolved `<<...>>` blob a {@link Stereotype} wraps: the raw label text plus any circled-character/circled-sprite decoration (`<<(X,red)Foo>>` / `<<($name,red)Foo>>`) folded out of it. |
| `StereotypePattern.ts` | `optional`, `mandatory` | `StereotypePattern` -- the `<<stereo>>` slot of the regex command grammars (`optional`, `mandatory`). |

## `src/core/style/`

| Module | Exports | Purpose |
|---|---|---|
| `AtomArray.ts` | `AtomArray` | AtomArray — an immutable, sorted, duplicate-free collection of {@link StyleAtom}, backed by a plain array instead of a `TreeSet` (AtomArray.java:42-71). |
| `AutomaticCounter.ts` | `AutomaticCounter` | AutomaticCounter — the source of style-value priorities: each parsed value takes the next int (`ValueImpl.regular/dark`, ValueImpl.java:50-60). |
| `AutomaticCounterBasic.ts` | `AutomaticCounterBasic` |  |
| `checked-style-builder.ts` | `checkedStyleBuilder` | `abel/ISkinParam.ts:30-37` and `abel/Link.ts` type a style builder as an opaque `object` stand-in for `style/StyleBuilder.java`; the one they hold is the style {@link StyleBuilder}. |
| `DarkString.ts` | `DarkString` |  |
| `enum-map.ts` | `enumMapPut` | PORT-ONLY. |
| `FromSkinparamToStyle.ts` | `convertSkinparam` | FromSkinparamToStyle — the `skinparam key value` -> `Style[]` converter: one flat static table (`key -> [{propertyName, styleNames}]`, built once at module load exactly as upstream's `static {}` block builds `knowledge`) plus `convertNow`'s |
| `ISkinSimple.ts` | `ISkinSimple` | ISkinSimple — the skin-parameter capability interface `Display`/ `CreoleParser` (and, once ported, `StripeTable`/`StripeTree`/ `EmbeddedDiagram`) consume to reach fonts, sprites, guillemets, and a `SheetBuilder`. |
| `java-string-split.ts` | `javaTokenize`, `javaSplit` | Java string-splitting helpers used by `FromSkinparamToStyle` (moved out of that file to keep it under the 500-line limit, sie T8). |
| `LegacyStyleFlattener.ts` | `flatten` | LegacyStyleFlattener — turns a {@link MergedStyleNode} tree into the flat `Style[]` every loader (`StyleBuilder#loadInternal`, `StyleBuilder#muteStyle`) consumes. |
| `LevelConstraint.ts` | `LevelConstraint` | LevelConstraint — the `depth(n)` / `*` side of a style declaration or query, used on both sides of a match exactly as the legacy the pre-c9d62097ff5 `matchAllImpl` used its level/star pair (LevelConstraint.java:38-72): on a declaration, `st |
| `MergeStrategy.ts` | `MergeStrategy` | MergeStrategy — how `Style#mergeWith` treats an existing value whose priority is above `StyleLoader.DELTA_PRIORITY_FOR_STEREOTYPE` (Style.java:121-135). |
| `mindmap-style-builder.ts` | `DEFAULT_SKIN`, `ConvertSkinparam`, `MindmapStyleSource`, `PositionedDeclaration`, `positionedDeclarationsOf`, `LocatedDeclaration`, `locatedDeclarationsOf`, `cleanForKeySlow`, `removeStartingQuote`, `readLines`, `styleBlockLines`, `styleBlockBody`, `SkinParam`, `buildMindmapStyleBuilder`, `createMindmapSkinParam`, `executeDeclaration` | The mindmap's `StyleBuilder`: the style half of upstream's `SkinParam` (java:155-265) replayed over a preprocessed source (decision D2). |
| `parse-style.ts` | `SkinParamUser`, `executeStyleBefore`, `styleLineReader`, `firstPageStyleDispatch`, `pageStyleDispatch` | dsq T1, lifted to core for class (csq T2): upstream's `skinparam`/`<style>` commands mute the diagram's builder where they stand (`CommonCommands.java:64-66,89-91`), so an entity captures the builder current at its creation (`Entity.java:16 |
| `PName.ts` | `PNAMES`, `PName`, `getFromName` | PName — every style property name of `style/PName.java` (1.2026.8beta1), constant names verbatim, as a readonly declaration-order array plus the string-literal union it induces (no `const enum`, project convention). |
| `SName.ts` | `SNAMES`, `SName`, `retrieve` | SName — every style-element name of `style/SName.java` (1.2026.8beta1), the enum constant names verbatim (trailing underscores included: `class_`, `goto_`, `interface_`, `package_`, `private_`, `protected_`, `public_` -- Java keywords upstr |
| `Specificity.ts` | `Specificity` | Specificity — how specific a style declaration is: an ordered tuple compared one component at a time, most significant first, never one number that several tiers are summed or multiplied into. |
| `style-dispatch.ts` | `StyleDispatch`, `createStyleDispatch`, `executeDeclarationsBefore`, `positionOf`, `markDarkScheme`, `DispatchSkinParam` | The `skinparam`/`<style>` commands the preprocessor pulled out of the source, executed where they occur. |
| `style-reads.ts` | `stylePaint`, `styleFont`, `linkStylesOf`, `linkArrowStyleOf` | Style reads shared by every engine that draws through `SvekEdge` and the description-family entity images: a `Style` value as this renderer's `Paint`, its `FontConfiguration`, and the arrow / cardinality styles of one link's builder. |
| `Style.ts` | `Style`, `darkSchemeStyle` |  |
| `StyleAtom.ts` | `StyleAtom` | StyleAtom — one "tag" a style declaration or a query element can carry, under a single total order so a {@link StyleAtomTrie} indexes both families together: an {@link SName} (compared by ordinal, the SNAMES declaration order) or a stereoty |
| `StyleAtomTrie.ts` | `TrieQuery`, `StyleAtomTrie` | StyleAtomTrie — a set-trie: every declaration is stored under the sorted path of {@link StyleAtom} it requires, and {@link StyleAtomTrie.findMatching} walks it once to return every declaration whose required atom set is a subset of the quer |
| `StyleBuilder.ts` | `StyleBuilder`, `setDarkScheme` |  |
| `StyledQuery.ts` | `StyledQuery`, `styledQueryOf` | PORT-ONLY: a merged style with the query that asked for it. |
| `StyleIndex.ts` | `StyleIndex` | StyleIndex — every loaded {@link Style}, indexed by its query's atoms in a {@link StyleAtomTrie}, so a query visits only the declarations that can match it. |
| `StyleLoader.ts` | `NoStyleAvailableException`, `loadSkin`, `parseStyleText`, `getInputStreamForStyle`, `getMissingRootProperties`, `addStereotypeCount` |  |
| `StyleQueries.ts` | `StyleQueries` | StyleQueries — the selectors upstream centralised in 8a92b93099e: every frequently used {@link StyleQuery}, one constant per element kind, in StyleQueries.java declaration order, names unchanged. |
| `StyleQuery.ts` | `StyleQuery` | StyleQuery — what a {@link StyleAtomTrie} is asked to resolve: the element's tags (its {@link SName} set plus any stereotypes) and its {@link LevelConstraint} (StyleQuery.java:48-55). |
| `usymbol-snames.ts` | `usymbolSNames` | `USymbol#getSNames()` as the style layer's `SName[]`. |
| `Value.ts` | `HColor`, `HColorSet`, `Value` |  |
| `ValueAbstract.ts` | `ValueAbstract` |  |
| `ValueColor.ts` | `ValueColor` |  |
| `ValueImpl.ts` | `javaParseInt`, `ValueImpl` |  |
| `ValueNull.ts` | `ValueNull` |  |

## `src/core/style/parser/`

| Module | Exports | Purpose |
|---|---|---|
| `MergedStyleNode.ts` | `MergedStyleNode` | MergedStyleNode — one node of the canonical, merged style tree: at most one node per (selector name, `*`-or-not) pair at a level (MergedStyleNode.java: 47-90). |
| `PrioritizedValue.ts` | `PrioritizedValue` | PrioritizedValue — one property value with the priority it was merged in at: a light value, a dark (`@media`) one, or both (PrioritizedValue.java: 38-54). |
| `raw-style-cursor.ts` | `NUL`, `VAR_REF`, `RawStyleCursor` | The lexical half of {@link RawStyleParser}: its character cursor, the line counter of 96380842043, and the private helpers that only read characters (`readValue`, `readIdentifier`, `readQuoted`, `isDelimiter`, `skipInlineSpaces`, `skipWhite |
| `RawSelector.ts` | `RawSelectorKind`, `RawSelector` | RawSelector — one alternative name inside a (possibly comma-separated) selector list, exactly as spelled in a .skin file; a purely syntactic classification (RawSelector.java:40-49). |
| `RawStyleParser.ts` | `RawStyleParser` | RawStyleParser — turns the raw text of a .skin file or `<style>` block into a {@link RawStyleSheet}: a literal tree of `selector { ... |
| `RawStyleRule.ts` | `RawStyleRule` | RawStyleRule — one `selector { ... |
| `RawStyleSheet.ts` | `RawStyleSheet` | RawStyleSheet — the literal result of parsing one .skin file: the CSS variables (`--name: value;`, keyed without `--`) and the top-level blocks in file order, `var(--name)` already substituted (RawStyleSheet.java:41-52). |
| `StyleParsingException.ts` | `StyleParsingException` | StyleParsingException — a style text {@link RawStyleParser} rejects, as of 96380842043: it carries the 0-based line, in the text given to the parser, where the faulty statement starts (-1 when unknown), so the command can report the error o |
| `StyleScheme.ts` | `StyleScheme` | StyleScheme — which half of a `DarkString` a parsed value fills: `REGULAR` before an `@media` block, `DARK` from it on (StyleParser.java:128-129, 150-152). |

## `src/core/style/skins/`

| Module | Exports | Purpose |
|---|---|---|
| `plantuml-skin.ts` | `SKIN_JAR_VERSION`, `PLANTUML_SKIN`, `STRICTUML_SKIN` | GENERATED by `scripts/extract-jar-skin.ts` -- do not edit by hand. |

## `src/core/svek/`

| Module | Exports | Purpose |
|---|---|---|
| `Bibliotekon.ts` | `BibliotekonLine`, `Bibliotekon` | Bibliotekon: the registry of one svek pass. |
| `Boundary.ts` | `Boundary` |  |
| `CircleInterface2.ts` | `CircleInterface2` |  |
| `cluster-dot-string.ts` | `clusterIdOf`, `ClusterNoteContext`, `printClusters` | `ClusterDotString#printInternal`, as the seam takes it: one `DotInputCluster` per opened cluster (in `Bibliotekon#allCluster` order, parented by `getParentCluster`), the nodes printed into it, its title table, its wrappers, and the special |
| `cluster-kermor-notes.ts` | `drawKermorNotes` | The KERMOR branch of `Cluster#drawU`: under `!pragma kermor`, the group's first TOP and BOTTOM notes (`Entity#addNote`), each drawn as its `EntityImageNoteLink` at the min corner `DotStringFactory#solve` read for it (`DotStringFactory.java: |
| `cluster-layout-frontier.ts` | `FrontierNode`, `FrontierInput`, `manageEntryExitPoint` | `Cluster#manageEntryExitPoint`'s arithmetic, as a pure function of what it reads off the cluster: the box `FrontierCalculator` suggests from the NORMAL nodes' rectangles, the children's boxes and the border points' centres, widened to the t |
| `cluster-layout.ts` | `ClusterLayoutDiagram`, `ClusterLayoutNode`, `ClusterRectangleArea`, `ClusterPoint`, `ClusterLayout` | The layout half of upstream `Cluster`: the tree of clusters one svek pass opens (`ClusterManager#openCluster`), the nodes printed into each, the four `ColorSequence` values each consumes, and the box and title position `DotStringFactory#sol |
| `Cluster.ts` | `ClusterGeometry`, `CENTER_ID`, `getSpecialPointId`, `ClusterUrl`, `ClusterGroupInfo`, `ClusterStyleDefaults`, `ClusterHeaderInfo`, `ClusterSymbolInfo`, `resolveBorderColor`, `resolveRoundCorner`, `getStrokeInternal`, `resolveBackColor`, `Cluster` | Cluster — the DRAWING half of a description/component/usecase-diagram container (a `package`, `frame`, `node`, or component/interface acting as a group): the `<!--cluster X-->` comment, the `<g class="cluster" data-qualified-name="..." id=" |
| `ClusterDecoration.ts` | `ClusterGeometry`, `ClusterDecoration` | ClusterDecoration — resolves a Cluster's `USymbol` (an explicit one, or a `PackageStyle` fallback) and draws its `asBig` chrome (body outline + title + stereotype) at the cluster's own geometry. |
| `ClusterHeader.ts` | `ClusterHeaderSkinParam`, `ClusterHeaderResult`, `ClusterHeaderGroup`, `getStyleQuery`, `getStyle`, `getStereoStyleQuery`, `getStereoStyle`, `createClusterHeader` | `ClusterHeader` — the title block of a group and the `(int)` size of the title table the DOT reserves for it (`ClusterDotString` writes `getTitleAndAttributeWidth()` by `getTitleAndAttributeHeight() - 5`). |
| `ClusterManager.ts` | `ClusterManager` | ClusterManager: the cursor `GraphvizImageBuilder` prints into. |
| `ColorSequence.ts` | `ColorSequence` | ColorSequence: the counter whose values are the svek nodes', edges' and clusters' colours (and so the `sh####` ids upstream writes in the DOT). |
| `ConcurrentStates.ts` | `Separator`, `separatorFromChar`, `separatorAdd`, `ConcurrentStates` | `ConcurrentStates` — the image of a composite state's concurrent regions: each region's image laid side by side (`\|\|`, `VERTICAL` separator) or stacked (`--`, `HORIZONTAL`), with no gap, and a dashed separator drawn across the whole between |
| `Control.ts` | `Control` |  |
| `CucaDiagramFileMaker.ts` | `CucaDiagramFileMaker` | CucaDiagramFileMaker: the base of the cuca file makers. |
| `CucaDiagramFileMakerSvek.ts` | `CucaDiagramFileMakerSvek`, `addLinkNew` | CucaDiagramFileMakerSvek: the svek file maker. |
| `DecorateEntityImage.ts` | `UGraphicWithGroups`, `DecorateEntityImage`, `EntityDecorationInfo`, `decorateEntityDrawing` |  |
| `diagram-type-style-name.ts` | `getStyleName` | `DiagramType#getStyleName`: the `SName` a diagram kind's style signatures carry (`activityDiagram` for every kind the table does not list, as upstream's trailing `return`). |
| `dot-string-factory-align.ts` | `rebuildPathWithCorner`, `alignEdgesAtLabelNodes` | `DotStringFactory#alignEdgesAtLabelNodes` and its helpers: under `splines=ortho`, the two lines through a `transition_…` label node are rebuilt with right-angle corners so they meet at the node's centre x. |
| `DotMode.ts` | `DotMode` | `DotMode`: how `GraphvizImageBuilder` asks for the DOT. |
| `DotStringFactory.ts` | `SEAM_GRAPHVIZ_VERSION`, `DotStringFactory` | DotStringFactory: the DOT of one svek pass and the read of its layout. |
| `edge-label-embed.ts` | `EdgeLabelSegment`, `splitEdgeLabelEmbeds`, `edgeLabelEmbedAtom`, `edgeLabelEmbedDimension`, `StackedEdgeLabel`, `stackEdgeLabelStripes` | edge-label-embed.ts — a svek link label whose display holds a `{{ … }}` line (ele T1a, issue #144). |
| `EntityDomain.ts` | `EntityDomain` |  |
| `EntityImageDegenerated.ts` | `DEGENERATED_DELTA`, `EntityImageDegenerated` | `EntityImageDegenerated`: what `GraphvizImageBuilder#buildImage` returns for a diagram with exactly one leaf, no link and no group: the leaf's own image, translated by `delta` and padded by `delta` on every side, with no graphviz pass. |
| `EntityImageSimpleEmpty.ts` | `SIMPLE_EMPTY_SIZE`, `EntityImageSimpleEmpty` | `GraphvizImageBuilder.EntityImageSimpleEmpty`: what `buildImage` returns for a pass with no entity, no group and no link: a 10x10 block that draws nothing. |
| `FrontierCalculator.ts` | `RectangleArea`, `Point`, `ENTITY_POSITION_RADIUS`, `FrontierRankdir`, `frontierCalculator`, `ensureMinWidth` | FrontierCalculator — the post-layout box-correction jar applies to a cluster's own graphviz-assigned rectangle before drawing it, whenever the cluster carries `<<entrypoint>>`/`<<exitpoint>>` (port) members alongside or instead of normal-po |
| `GeneralImageBuilder.ts` | `LegacyLeafImage`, `createEntityImageBlockInternal` | `GeneralImageBuilder#createEntityImageBlockInternal`, for the leaf types of the legacy activity engine only: `NOTE`, `ACTIVITY`, `CIRCLE_START`, `CIRCLE_END`, `BRANCH`/`STATE_CHOICE` and `SYNCHRO_BAR`/`STATE_FORK_JOIN`, in upstream's order, |
| `graphviz-image-builder-opale.ts` | `isOpalisable`, `foldOpaleNote` | The opale fold of `GraphvizImageBuilder#buildImage`: a note leaf with exactly one visible link, to a non-note, is handed that link (`EntityImageNote#setOpaleLine`) and the link is marked opale, so the note draws notched towards the entity a |
| `GraphvizImageBuilder.ts` | `GraphvizImageBuilderInit`, `GraphvizImage`, `isOverrideImage`, `GraphvizImageBuilder` | GraphvizImageBuilder: one svek pass. |
| `GroupMakerActivity.ts` | `GroupMakerActivity` | GroupMakerActivity: the image of an autarkic activity group. |
| `GroupMakerState.ts` | `GroupMakerStateImage`, `GroupMakerState` | GroupMakerState: the image of an autarkic state group. |
| `GuideLine.ts` | `GuideLine` | GuideLine: what a "magic arrow" glyph points along. |
| `hexagon-polygon.ts` | `hexagonPolygonPoints` | hexagon-polygon.ts -- the svek node polygon of a `USymbols.HEXAGON` leaf, shared by the engines that draw `EntityImageDescription#drawHexagon`. |
| `IEntityImage.ts` | `ENTITY_IMAGE_MARGIN`, `ENTITY_IMAGE_MARGIN_LINE` | `IEntityImage` — the margins every svek entity image insets its content by. |
| `InnerActivity.ts` | `THICKNESS_BORDER`, `InnerImage`, `InnerActivity` | `InnerActivity` — the image of an autarkic activity group: the nested svek result inside a rounded rectangle filled with the group's back colour and framed in its border colour (`THICKNESS_BORDER` 1.5). |
| `InnerStateAutonom.ts` | `InnerStateAutonom` | `InnerStateAutonom` — the image of an autarkic composite state: its nested pass (`im`) inside a `RoundedContainer` under the state's name and description. |
| `KalStyle.ts` | `getStyle` | The style of `Kal` (csq D3), a link end's qualifier box: fill, border and font, on the diagram's builder, with the stereotype and stereostyles of the qualified class. |
| `PackageStyle.ts` | `PackageStyle`, `PackageStyleName`, `packageStyleToUSymbol` | PackageStyle — the container "shape family" a group falls back to when it has no explicit `USymbol` (e.g. |
| `PortGeometry.ts` | `PortGeometry` | PortGeometry — one named port's resolved (position, height) box on its owning entity's left edge, plus the `score` `Ports#add` uses to prefer a higher-confidence match when the same port id is reported twice. |
| `PortoutRanking.ts` | `PortoutCandidate`, `PortoutContentCluster`, `portoutRanking` | Ranking of the portouts of a cluster, shared by both cluster printers (upstream issues #2457, #1602, #2032). |
| `Ports.ts` | `Ports` | Ports — the id-keyed collection of `PortGeometry` a `WithPorts` implementor reports (`SheetBlock2#getPorts`, `MethodsOrFieldsArea`'s member-row port lookups, SI1 scope, not this task) so an edge targeting `entity::portName` can resolve a pr |
| `quantifier-collision.ts` | `manageCollision` | `SvekEdge#manageCollision` (`svek/SvekEdge.java:1205-1218`): a quantifier that overlaps a node, plus a margin of 8, is moved away from it. |
| `RoleLabels.ts` | `Pt`, `Dim`, `RoleLabelBoxes`, `RoleLabelLine`, `RoleBlock`, `createRoleBlock`, `getPosition` | Role labels of an association (`A "1"/"owner" --> B`): where the block is drawn. |
| `rose-html-color.ts` | `COLOR_PARAM_BACKGROUND`, `ColorValueSource`, `RoseColorParam`, `skinParamHtmlColor`, `roseHtmlColor` | `Rose#getHtmlColor(skin, stereotype, colorParam)` over `SkinParam#getHtmlColor`: the stereotype's own `<param>color<<label>>`, then `<param>color`, else the parameter's default. |
| `RoundedContainer.ts` | `RoundedContainerArgs`, `RoundedContainer` | `RoundedContainer` — the frame of a composite state's `InnerStateAutonom`: a rounded rectangle whose name, description and body zones fill with their own back colours, split by a line under the name and one under the description. |
| `RoundedNorth.ts` | `RoundedNorth` | `RoundedNorth` — the name zone of a composite state's `RoundedContainer`: the top band, its two upper corners rounded, filled with the name back colour; nothing for a transparent colour. |
| `RoundedSouth.ts` | `RoundedSouth` | `RoundedSouth` — the body zone of a composite state's `RoundedContainer`: the bottom band, its two lower corners rounded, filled with the body back colour; nothing for a transparent colour. |
| `ShapeType.ts` | `ShapeType` | `ShapeType` — the geometric family svek and the DOT emitter branch on. |
| `string-with-arrow.ts` | `StringWithArrow`, `addMagicArrow`, `addSeveralMagicArrows` | StringWithArrow: a link label that opens or closes with `<` or `>`, which upstream takes off the text and draws as a triangle pointing along the link (the "magic arrow"), one per line when a label has several such lines. |
| `svek-driver-seams.ts` | `LeafImageOf`, `MinMaxOf`, `SvekDriverSeams`, `engineSeamsOf`, `SvekDiagram`, `svekDriverSeamsOf` | What the svek driver reads from outside a diagram: the measuring seams upstream's `FileFormatOption` gives (`getDefaultStringBounder`), and the diagram typed with the skin param the driver reads. |
| `svek-edge-dot-line.ts` | `DotEnd`, `DotLineEdge`, `labelTableOf`, `appendLine` | `SvekEdge#appendLine`: the `DotInputEdge` the seam takes for one line. |
| `svek-edge-dzeta.ts` | `DzetaEdge`, `getHorizontalDzeta`, `getVerticalDzeta` | `SvekEdge#getHorizontalDzeta`/`getVerticalDzeta`: the room one link asks of the graph spacing — the sum of its label, tail and head text sizes along one axis (a horizontal link's widths, any other's heights) plus its two decor margins; a se |
| `svek-edge-extremity.ts` | `PlacedExtremity`, `place`, `placeTailExtremity`, `placeHeadExtremity` |  |
| `svek-edge-geometry.ts` | `buildDotPathFromSplinePoints`, `arrowDirectionInRadianOf` |  |
| `svek-edge-input.ts` | `SvekEdgeInputContext`, `lightPaintOf`, `createSvekEdgeInput` | `SvekEdge.create`: a solved {@link SvekEdgeLine} becomes the `SvekEdgeInput` the shared klimt drawing half (`SvekEdge.ts`) takes. |
| `svek-edge-line.ts` | `SvekEdgeLine` | The construction half of upstream `SvekEdge`: what the constructor builds (the two DOT ends, `ltail`/`lhead`, the four colours, the texts), `appendLine`, the dzetas and `solveLine`. |
| `svek-edge-solve.ts` | `SolvedLine`, `solveLine` | `SvekEdge#solveLine`, as the seam answers it: the spline comes from the `DotLayoutResult` edge (read by `graph-layout-svek-read.ts`, not from SVG text, sdc D2), trimmed by `DotPath#simulateCompound` to the `ltail`/`lhead` cluster box when a |
| `svek-edge-stroke.ts` | `SvekLinkStyle`, `strokeForStyle` |  |
| `svek-edge-texts.ts` | `EdgeTexts`, `EdgeTextContext`, `arrowSignature`, `styleBuilderOf`, `labelFontOf`, `elkLabelFontOf`, `createLabelBlock`, `getMessageTextAlignment`, `buildLabelOnly`, `labelPlainText`, `mergedLabelText`, `quantifierBlock`, `buildEdgeTexts` | The texts a `SvekEdge` builds in its constructor and that the DOT reserves a box for: the label (with the `note on link` merged onto it), the quantifiers and the roles, and `labelShield`. |
| `svek-result-cluster.ts` | `packageStyleOf`, `buildCluster` | One solved cluster as `Cluster#drawU` draws it: the layout half (`ClusterLayout`, its box, title position and header) becomes the inputs of the shared drawing half (`Cluster.ts`). |
| `svek-result-edges.ts` | `SvekResultEdgeContext`, `edgeInputsOf`, `drawEdges` | The line loop of `SvekResult#drawU`: one drawing-half `SvekEdge` per solved `SvekEdgeLine`, translated by the line's accumulated `moveDelta` (and, for a group's auto-link, the cluster's width), sharing one id set. |
| `svek-skin-param.ts` | `SvekSkinParam`, `useSwimlanes` | The skin-param surface the core svek driver reads (`ISkinParam` upstream): the leaf images' slice plus the members `SvekEdge`, `DotStringFactory` and `GraphvizImageBuilder` read. |
| `svek-togethers.ts` | `SvekTogethers` | The `together { }` blocks of one svek pass, as the seam takes them: an id per `Together`, its parent's id, and the block each node and each cluster is in. |
| `SvekEdge.ts` | `isTransparentPaint`, `getDefaultStyleDefinition`, `SvekEdgeLabel`, `SvekEdgeEndText`, `SvekEdgeInput`, `SvekEdge` |  |
| `SvekEdgeStyle.ts` | `getArrowStyle`, `getCardinalityStyle` | The two styles of a link (csq D3), on whatever builder the reader asks: the link's own for its line, its label and its quantifiers, the diagram's for the label's wrap width, an ELK edge and the neighbourhood stubs. |
| `SvekNode.ts` | `SvekNodeImage`, `PassVisitor`, `SvekNode` | SvekNode: one leaf of a svek pass. |
| `SvekResult.ts` | `INK_DELTA`, `JAR_INK_MARGIN`, `InkExtent`, `svekDimension`, `svekInkShift`, `InkWalk`, `SvekResultSeams`, `SvekResult` | SvekResult: the `SvekResult` class a solved svek pass answers (legacy activity and Chen EER draw through it, sdc T8), and the two constants its `calculateDimension` applies to every svek diagram's ink extent (`INK_DELTA`, `JAR_INK_MARGIN`) |
| `UnportedError.ts` | `UnportedError` | UnportedError: an upstream branch this port has not built yet. |
| `WithPorts.ts` | `WithPorts` |  |

## `src/core/svek/extremity/`

| Module | Exports | Purpose |
|---|---|---|
| `closest-side.ts` | `ContactRect`, `getClosestSide` |  |
| `draw-line-segment.ts` | `drawLineSegment` |  |
| `Extremity.ts` | `Extremity` |  |
| `ExtremityArrow.ts` | `ExtremityArrow`, `ExtremityFactoryArrow` |  |
| `ExtremityArrowAndCircle.ts` | `ExtremityArrowAndCircle`, `ExtremityFactoryArrowAndCircle` | `ExtremityArrowAndCircle`: the plain arrow polygon drawn `radius` (5) back from the path end, and a circle of that radius on the end, filled with the diagram background and stroked 1.5 wide. |
| `ExtremityCircle.ts` | `ExtremityCircle`, `ExtremityFactoryCircle` |  |
| `ExtremityCircleConnect.ts` | `ExtremityCircleConnect`, `ExtremityFactoryCircleConnect` |  |
| `ExtremityCircleCross.ts` | `ExtremityCircleCross`, `ExtremityFactoryCircleCross` | `ExtremityCircleCross`: a crossed circle of radius 7 centred on the path end, filled with the diagram background and stroked 1.5 wide; its two diagonals in the line's own stroke. |
| `ExtremityCircleCrowfoot.ts` | `ExtremityCircleCrowfoot`, `ExtremityFactoryCircleCrowfoot` |  |
| `ExtremityCircleLine.ts` | `ExtremityCircleLine`, `ExtremityFactoryCircleLine` |  |
| `ExtremityCrowfoot.ts` | `ExtremityCrowfoot`, `ExtremityFactoryCrowfoot` |  |
| `ExtremityDiamond.ts` | `ExtremityDiamond`, `ExtremityFactoryDiamond` |  |
| `ExtremityDoubleLine.ts` | `ExtremityDoubleLine`, `ExtremityFactoryDoubleLine` |  |
| `ExtremityExtends.ts` | `ExtremityExtends` |  |
| `ExtremityExtendsLike.ts` | `ExtremityExtendsLike`, `ExtremityExtendsLikeRedefines`, `ExtremityExtendsLikeDefinedBy`, `ExtremityFactoryExtendsLike` |  |
| `ExtremityFactory.ts` | `ExtremityFactory` |  |
| `ExtremityFactoryExtends.ts` | `ExtremityFactoryExtends` |  |
| `ExtremityHalfArrow.ts` | `ExtremityHalfArrow`, `ExtremityFactoryHalfArrow` |  |
| `ExtremityLineCrowfoot.ts` | `ExtremityLineCrowfoot`, `ExtremityFactoryLineCrowfoot` |  |
| `ExtremityNotNavigable.ts` | `ExtremityNotNavigable`, `ExtremityFactoryNotNavigable` |  |
| `ExtremityParenthesis.ts` | `ExtremityParenthesis`, `ExtremityFactoryParenthesis` |  |
| `ExtremityPlus.ts` | `ExtremityPlus`, `ExtremityFactoryPlus` |  |
| `ExtremitySquare.ts` | `ExtremitySquare`, `ExtremityFactorySquare` |  |
| `ExtremityTriangle.ts` | `TriangleGeom`, `ExtremityTriangle`, `ExtremityFactoryTriangle` |  |
| `link-decor.ts` | `LinkDecorName`, `lookupDecors1`, `lookupDecors2`, `isFillDecor`, `buildExtremityFactory`, `looksLikeRevertedForSvg`, `looksLikeNoDecorAtAllSvg`, `getLinkTypeName` |  |
| `MiddleCircleDecor.ts` | `CircleMiddleDecor`, `MiddleDecor`, `LABEL_SHIELD`, `drawMiddleDecor` | The mid-link decoration (`-0)-` and its three siblings), for every engine that draws one (D5 of description-divergence-drive): `LinkMiddleDecor#getMiddleFactory`'s `MiddleCircle` and `MiddleCircleCircled`. |
| `MiddleFactory.ts` | `MiddleFactory` |  |
| `MiddleFactorySubset.ts` | `MiddleFactorySubset` |  |
| `MiddleSubset.ts` | `MiddleSubset` |  |
| `rotate-point.ts` | `rotatePoint`, `rotateAndTranslate` |  |
| `Side.ts` | `Side` | Side — the four cardinal sides `ExtremityCrowfoot` clamps its left/right wing endpoints against when the link approaches a node from directly N/E/S/W (see `ExtremityCrowfoot.ts`). |

## `src/core/svek/image/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractEntityImage.ts` | `LeafImageSkinParam`, `AbstractEntityImage` | `AbstractEntityImage` — the base of every svek leaf image built from an `Entity` (the legacy activity images of laep T2a). |
| `Circle.ts` | `Circle` |  |
| `CircleEnd.ts` | `CircleEnd` | `CircleEnd` — the end circle of a legacy activity diagram: an empty ring and a filled 12×12 core. |
| `CircleStart.ts` | `JUNCTION_SIZE`, `CircleStart` | `CircleStart` — the filled start circle of a legacy activity diagram. |
| `ContainingEllipse.ts` | `ContainingEllipse` |  |
| `creole-run-sprite.ts` | `CreoleRunSpriteImage`, `creoleRunSpriteImage`, `creoleRunImageHref` | creole-run-sprite — the drawable image of a creole `<$sprite>` atom for the `creole-text-lines.ts` seam (unwind2-S11). |
| `creole-sea-line.ts` | `ATOM_TEXT_MIN_HEIGHT`, `SeaLineOps`, `SeaLineLayout`, `bulletDimension`, `creoleAtomStartingAltitude`, `verticalAtomBox`, `layoutLineThroughSea`, `measurerSeaLineOps` | creole-sea-line — the vertical half of one physical (post-word-wrap) creole line: `Sea` placement, the line's own height, and the per-run baseline offset a `<sup>`/`<sub>` run needs (SI30 `decisions.md#D2`). |
| `creole-text-lines.ts` | `CreoleRunImage`, `CreoleTextLine`, `CreoleTextRun`, `FontStyleFlags`, `CreoleHyperlinkStyle`, `creoleTextLines` | creole-text-lines — the ONE core creole-text seam shared by the state sizer (T6) and the state renderer (T7), per `plans/state-declared-size-fix/ decisions.md#D1`. |
| `creole-text-run-types.ts` | `FontStyleFlags`, `CreoleRunImage`, `CreoleTextRun`, `CreoleRunRollback`, `CreoleRunBullet`, `CreoleTextLine` | creole-text-run-types — the public run/line shape `creole-text-lines.ts` reports (`FontStyleFlags`, `CreoleRunImage`, `CreoleTextRun`, `CreoleTextLine`). |
| `EntityImageActivity.ts` | `OctagonPolygon`, `NodePolygons`, `NO_POLYGONS`, `CORNER`, `EntityImageActivity` | `EntityImageActivity` — an activity box of a legacy activity diagram: a rounded rect (`CORNER` 25 → `rx` 12.5) with its text, drawn with no `<g>` around either (the jar's own quirk, D9). |
| `EntityImageAssociationPointStyle.ts` | `getStyle` | The style of `EntityImageAssociationPoint` (csq D3), the dot of an association class: its `LineColor` alone, on the diagram's builder. |
| `EntityImageAssociationStyle.ts` | `getStyle` | The style of `EntityImageAssociation` (csq D3), the diamond of an n-ary association: fill, border, stroke and shadow, on the diagram's builder. |
| `EntityImageBranch.ts` | `EntityImageBranch` | `EntityImageBranch` — the `if` diamond of a legacy activity diagram, in an `entity` group with no `data-source-line` (upstream builds `new UGroup()`). |
| `EntityImageBranchStyle.ts` | `getStyle` | The style of `EntityImageBranch` (csq D3), a `diamond` leaf, on the diagram's builder. |
| `EntityImageChenAttribute.ts` | `EntityImageChenAttribute` | `EntityImageChenAttribute` — the ellipse of a Chen EER attribute, sized by `TextBlockInEllipse`. |
| `EntityImageChenCircle.ts` | `EntityImageChenCircle` | `EntityImageChenCircle` — the fixed 25x25 circle of a Chen EER subclass connector, its title centred. |
| `EntityImageChenEntity.ts` | `EntityImageChenEntity` | `EntityImageChenEntity` — the rectangle of a Chen EER entity; `<<weak>>` adds an inner rectangle at `+3,+3`, `delta(-6)`. |
| `EntityImageChenRelationship.ts` | `EntityImageChenRelationship` | `EntityImageChenRelationship` — the diamond of a Chen EER relationship, sized around its title at aspect ratio 2; `<<identifying>>` adds an inner diamond at `+10,+5`, `delta(-20, -10)`. |
| `EntityImageChenSupport.ts` | `ChenLeafName`, `hasStereotype`, `getChenStyle`, `createChenTitle`, `getStroke`, `applyChenColor`, `startChenGroup`, `closeChenGroup` | What the four `EntityImageChen*` images share. |
| `EntityImageCircleEnd.ts` | `EntityImageCircleEnd` | `EntityImageCircleEnd` — the end leaf of a legacy activity diagram, in an `end_entity` group. |
| `EntityImageCircleStart.ts` | `EntityImageCircleStart` | `EntityImageCircleStart` — the start leaf of a legacy activity diagram, in a `start_entity` group. |
| `EntityImageClassHeaderStyle.ts` | `getStyleHeader`, `getStyleStereotype`, `getStyleGeneric`, `getStyleSpot` | The styles `EntityImageClassHeader` merges (csq D3), every one on the diagram's builder (`getSkinParam().getCurrentStyleBuilder()`), unlike `EntityImageClass`'s. |
| `EntityImageClassStyle.ts` | `getStyle`, `getStyleHeader` | The two styles of `EntityImageClass` (csq D3), `getStyle` and `getStyleHeader`, each merged on the entity's own builder (`getEntity().getCurrentStyleBuilder()`), which the caller passes. |
| `EntityImageDeepHistory.ts` | `DEEP_HISTORY_TEXT`, `EntityImageDeepHistory` | `EntityImageDeepHistory` — `[H*]` and `state h <<history*>>`: a pseudo-state lettered `H*` that answers to `history` and `deepHistory`, so `.deepHistory { … }` styles it alone and `.history { … }` styles both kinds. |
| `EntityImageDescription.ts` | `ShapeType`, `Margins`, `resolveDescriptionUSymbol`, `HexagonPolygon`, `getDescriptionStyles`, `getQueryStereo`, `getQueryTitle`, `getStyleQuery`, `EntityImageDescriptionStyles`, `EntityUrl`, `EntityImageDescriptionEntity`, `EntityImageDescriptionSymbol`, `EntityImageDescriptionLabels`, `EntityImageDescriptionStereotypeSprite`, `EntityImageDescriptionPaint`, `EntityImageDescriptionLinkInfo`, `EntityImageDescriptionParams`, `EntityImageDescription` | EntityImageDescription — draws a descriptive/deployment leaf entity (`component`, `usecase`, `database`, `interface`, `rectangle`, ...): the `<!--entity NAME--><g class="entity" ...>` wrapper, the resolved `USymbol`'s `asSmall` chrome, an o |
| `EntityImageDescriptionClusterTitle.ts` | `ClusterTitleOptions`, `buildClusterTitle` | A group's title block: `ClusterHeader#getTitleBlock` builds it with `label.create9(fontConfiguration, alignment, g.getSkinParam(), style.wrapWidth())` (`ClusterHeader.java:129`, upstream 927f7531ddf: the title wraps at the style's `MaximumW |
| `EntityImageDescriptionDelegates.ts` | `hasSomeHorizontalLinkVisible`, `isThereADoubleLink`, `hasSomeHorizontalLinkDoubleDecorated`, `computeShieldMargins`, `hideTextOffsets`, `requireGroups`, `descAtomOps`, `buildLocalSkinSimple`, `buildDesc`, `resolveStereotypeSprite`, `labelsForGuillemet`, `buildStereo` | EntityImageDescriptionDelegates — every private-instance-method body `EntityImageDescription` delegates to (`buildDesc`, `buildStereo`, the three link-scanning helpers, `computeShieldMargins`, `hideTextOffsets`, `requireGroups`). |
| `EntityImageDescriptionEmbed.ts` | `descEmbeddedRenderer` | EntityImageDescriptionEmbed — the `{{ ... |
| `EntityImageDescriptionEmoji.ts` | `EmojiAtomLike`, `EmojiArtworkResolver`, `drawEmojiAtom` | The `<:name:>` emoji draw branch of `descAtomOps`, split out of `EntityImageDescriptionDelegates.ts` at the 500-line cap. |
| `EntityImageDescriptionInline.ts` | `ResolvedAtomImageWithRaster`, `drawResolvedInline` | EntityImageDescriptionInline — the description engine's draw of one resolved `<img>`/`<$sprite>` inline atom (`descAtomOps#drawU`'s tail). |
| `EntityImageDescriptionLinkScan.ts` | `hasSomeHorizontalLinkVisible`, `isThereADoubleLink`, `hasSomeHorizontalLinkDoubleDecorated` | The three link-scanning helpers `EntityImageDescription` delegates to (`hasSomeHorizontalLinkVisible`/`isThereADoubleLink`/ `hasSomeHorizontalLinkDoubleDecorated`) -- split out of `EntityImageDescriptionDelegates.ts` purely to stay under th |
| `EntityImageDescriptionName.ts` | `Create2NameWidths`, `buildCreate2Name`, `packageTitle`, `EntityNamePaint`, `buildEntityName` | `EntityImageDescription`'s `name` block — `BodyFactory.create2` (`EntityImageDescription.java:198-199`): ```java name = BodyFactory.create2(getSkinParam().getDefaultTextAlignment(HorizontalAlignment.CENTER), codeDisplay, getSkinParam(), ste |
| `EntityImageDescriptionShield.ts` | `computeShieldMargins`, `hideTextOffsets`, `requireGroups` | EntityImageDescriptionShield — the three pure geometry/narrowing helpers `EntityImageDescription` delegates to (`computeShieldMargins`, `hideTextOffsets`, `requireGroups`). |
| `EntityImageDescriptionStyle.ts` | `EntityImageDescriptionStyles`, `getStyleQuery`, `getQueryTitle`, `getQueryStereo`, `getDescriptionStyles` | The style part of `EntityImageDescription` (dsq D3): the three styles its constructor merges on the entity's builder (`EntityImageDescription.java:142-157`) and `getStyleQuery` (`:111-113`). |
| `EntityImageDescriptionSupport.ts` | `measureLine`, `buildTextBlock`, `ShapeType`, `Margins`, `HexagonPolygon`, `resolveDescriptionUSymbol`, `resolveUSymbol`, `resolveShapeType`, `displayEqualsLikeCode` | EntityImageDescriptionSupport — module-level helpers for `EntityImageDescription.ts`, extracted purely to stay under this project's 500-line complexity-hook ceiling (see this project's established "500-line splits" workaround — `EntityImage |
| `EntityImageDescriptionTextBlock.ts` | `measureLine`, `drawWithAtomUrl`, `buildTextBlock` | EntityImageDescriptionTextBlock — the text-construction seam split out of `EntityImageDescriptionSupport.ts` (E2r/L1's own home for it) purely to stay under this project's 500-line complexity-hook ceiling once T9 (svg-sprite-nanoparser) wid |
| `EntityImageDescriptionTextMeasure.ts` | `ResolvedAtomImageWithRaster`, `MIN_TEXT_RUN_HEIGHT`, `measureLine`, `LineMetrics`, `SEPARATOR_SIZE_HEIGHT`, `SEPARATOR_DRAW_ADVANCE`, `SEPARATOR_WIDTH_CONTRIBUTION`, `SEPARATOR_DEFAULT_THICKNESS`, `LineBuild`, `buildLine`, `measuringFont`, `measureAtomsWidthHeight`, `measureBuiltLine`, `measureSingleAtomWidth`, `buildWrappedLines` | EntityImageDescriptionTextMeasure -- the measuring half of `EntityImageDescriptionTextBlock.ts` (`measureLine`, the per-line atom build, `LineMetrics`, the wrap), split out by a pure move only to keep both files under this project's 500-lin |
| `EntityImageEmptyPackage.ts` | `EmptyPackageSkinParam`, `getEmptyPackageStyle`, `EntityImageEmptyPackage` | `EntityImageEmptyPackage` — a package with no content, drawn as one node: `ClusterDecoration` over the title block (a partition that holds nothing is muted to `LeafType.EMPTY_PACKAGE`, `GraphvizImageBuilder.java:416-418`). |
| `EntityImageJson.ts` | `JSON_NAME_MARGIN`, `JSON_CELL_MARGIN_X`, `JSON_CELL_MARGIN_Y`, `JSON_X_MARGIN_CIRCLE`, `JSON_EMPTY_HEIGHT_FALLBACK`, `EntityImageJsonParams`, `JSON_STYLE_SIGNATURE`, `JSON_HEADER_STYLE_SIGNATURE`, `jsonStereotypeStyleQuery`, `EntityImageJson` | `EntityImageJson` / `TextBlockCucaJSon` — the margins a `json` leaf embedded in a cuca diagram insets its cells and title by. |
| `EntityImageLollipopInterfaceStyle.ts` | `getStyle` | The style of `EntityImageLollipopInterface` (csq D3): a `()` lollipop's fill, border, shadow and label font, on the diagram's builder. |
| `EntityImageMap.ts` | `MAP_STYLE_SIGNATURE`, `MAP_HEADER_STYLE_SIGNATURE`, `mapStereotypeStyleQuery`, `EntityImageMapParams`, `EntityImageMap` | `EntityImageMap` — a `map` leaf: the json image's header (name over an optional stereotype, margin 2,2) above a `TextBlockMap`, in a rounded box. |
| `EntityImageNote.ts` | `OpaleLine`, `EntityImageNote` | `EntityImageNote` — a note leaf (`note right: text` of a legacy activity diagram): the sizing half (`GraphvizImageBuilder` writes the note's DOT node from it) and `drawU`: the plain folded box, or the Opale notched towards the one entity it |
| `EntityImageNoteLink.ts` | `PureNoteTextDim`, `PureNoteTextMeasurer`, `measureLinkNoteDim`, `EntityImageNoteLink` | ONE port of `EntityImageNoteLink`'s dimension -- collapses the FOUR former copies (`class/class-note-link-box.ts:70`, the former `state/state-dot-graph.ts:172` and `state/state-composite-edge-label.ts:49` -- byte-identical private duplicate |
| `EntityImageNoteSized.ts` | `EntityImageNoteSized` | Port-only (ssd D2, dsd D2): an `EntityImageNote` sized by its engine's own note sizer, for an engine whose notes core does not image yet. |
| `EntityImageObjectStyle.ts` | `ObjectImage`, `getStyle`, `getStyleHeader`, `getStyleStereotype` | The styles of the object family (csq D3): `EntityImageObject`, `EntityImageMap` and `EntityImageJson` hold the same three methods over their own query, each merged on the diagram's builder (`getSkinParam().getCurrentStyleBuilder()`). |
| `EntityImagePortStyle.ts` | `getStyle` | The style of `EntityImagePort` (csq D3): fill, border and label font, on the diagram's builder (`AbstractEntityImageBorder#getStyle`). |
| `EntityImagePseudoState.ts` | `HISTORY_TEXT`, `PseudoStateSkinParam`, `EntityImagePseudoState` | `EntityImagePseudoState` — a history pseudo-state (`[H]`, `state h <<history>>`): its style query, the implicit `history` stereotype every history state answers to, and the style and colours its constructor reads. |
| `EntityImageState.ts` | `MIN_WIDTH`, `MIN_HEIGHT`, `drawSymbol`, `EntityImageState` | `EntityImageState` (with `EntityImageStateCommon`) — a state box: the entity's name over a separator line and its raw body as fields. |
| `EntityImageState2Style.ts` | `getStyle` | The style of `EntityImageState2` (csq D3), a `<<sdlreceive>>` state, on the diagram's builder. |
| `EntityImageStateCommon.ts` | `STYLE`, `getStyleStateName`, `getStyleStateDescription`, `getStyleState`, `getStyleStateBody`, `getStyleStateDescriptionOfImage` | `EntityImageStateCommon`'s style statics: the `{root, element, stateDiagram, state}` query and its `name`, `description` and `body` zones, each merged with the entity's stereotype. |
| `EntityImageSynchroBar.ts` | `EntityImageSynchroBar` | `EntityImageSynchroBar` — the `===B===` bar of a legacy activity diagram: an 80×8 rect (8×80 in left to right), filled with the style's `BackGroundColor`, no line, no group. |
| `EntityImageTransitionLabel.ts` | `transitionLabelStyleQuery`, `TRANSITION_LABEL_MARGIN`, `TRANSITION_LABEL_ROUND_CORNER`, `TRANSITION_LABEL_SHAPE_TYPE`, `TransitionLabelDim`, `transitionLabelDimension`, `drawTransitionLabel`, `EntityImageTransitionLabel` | `EntityImageTransitionLabel` — a `STATE_TRANSITION_LABEL` leaf (`stateDiagramEdgeLabelStyle node`, #235): the transition's label drawn as a node. |
| `Footprint.ts` | `Footprint` |  |
| `leaf-image-support.ts` | `PaintColor`, `mergedStyleOf`, `asPaintColor`, `styleColor`, `colorsGetColor`, `isPaintColorTransparent`, `applyFore`, `applyBack`, `entityGroup`, `inGroup` | Helpers the legacy activity leaf images share: the merged style (`getMergedStyle` is nullable here, upstream dereferences it), `Colors#getColor(Style, PName, HColorSet)`, the colour narrowing the klimt `Fore`/`Back` need, and the `<g>` the |
| `leaf-sizing-consts.ts` | `ComponentStyle`, `BoxSizingOpts`, `ACTOR_WIDTH`, `ACTOR_HEIGHT`, `ACTOR_STICKMAN_WIDTH`, `ACTOR_STICKMAN_HEIGHT`, `USECASE_HEIGHT`, `USECASE_ELLIPSE_BIGGER`, `USECASE_ALPHA_MIN`, `USECASE_ALPHA_MAX`, `BOX_MIN_WIDTH_DEFAULT`, `DEFAULT_SIZING_STROKE_THICKNESS`, `SYMBOL_BOX_MARGIN`, `DEFAULT_BOX_MARGIN`, `SYMBOL_ICON_ALLOWANCE`, `STEREO_MARGIN`, `LINE_HEIGHT_FACTOR`, `PORT_SIZE`, `FOLDER_FAMILY_SHOW_TITLE`, `FOLDER_TAB_WIDTH`, `FOLDER_TAB_HEIGHT`, `INTERFACE_CIRCLE_SIZE`, `NOTE_FONT_SIZE`, `NOTE_MARGIN_H`, `NOTE_MARGIN_V`, `Dim` | Shared constants + context types for description leaf sizing. |
| `leaf-sizing-entity.ts` | `sizingAtomImageResolverFor`, `titleAlignmentFor`, `measureEntityLeaf`, `measureEntityLeafShield`, `measureUsecaseOrActorLeaf`, `LeafSymbolInk`, `measureUsecaseOrActorLeafInk`, `measureEntityLeafInk` | `EntityImageDescription.calculateDimensionSlow` routing for the description engine's leaf sizer (T6/ADR-6). |
| `leaf-sizing-folder-title.ts` | `ShownFolderTitleOpts`, `measureShownFolderTitle` | The SHOWN folder-family title block (`package`) — the faithful `BodyFactory.create2` → `BodyEnhanced1` route (SI1 T12, ADR-4). |
| `leaf-sizing-folder.ts` | `measureFolderLeaf`, `measureFolderLeafInk` | `folder` / `package` leaf sizing — `USymbolFolder(sname, showTitle)`. |
| `leaf-sizing-text.ts` | `lineCount`, `CREOLE_HR_HEIGHT`, `isCreoleHrLine`, `textBlockHeight`, `baseFontConfiguration`, `LeafTextAtomPlacement`, `LeafTextLineLayout`, `leafTextLineLayout`, `creoleVisibleText`, `inlineAtomWidth`, `maxLineWidth`, `atomHeightBonus` | Shared per-line text measurement for the description engine's leaf sizing. |
| `leaf-sizing.ts` | `BoxSizingOpts`, `ComponentStyle`, `ACTOR_HEIGHT`, `ACTOR_WIDTH`, `INTERFACE_CIRCLE_SIZE`, `PORT_SIZE`, `USECASE_HEIGHT`, `measureUsecaseOrActorLeaf`, `measureUsecaseOrActorLeafInk`, `LeafSymbolInk`, `measureLeafNode`, `measureLeafShield`, `NoteBodyOpts`, `buildNoteBody`, `measureUsecase` | Leaf-node box sizing for the description diagram engine. |
| `LeafSizingSubject.ts` | `EntitySizing`, `LeafSizingStereotypeSprite`, `LeafSizingSubject` | Structural subject type for the leaf-sizing family (`leaf-sizing*.ts`, this directory) — the exact fields `measureLeafNode` and its callees read off the description engine's leaf-node AST type (`src/diagrams/description/ast.ts:45`), extract |
| `opale-rounded-path.ts` | `opaleRoundedOutline`, `opaleRoundedCorner` | The rounded note outline as SVG path data, for the engines that draw a note as a `<path>` string (class, state). |
| `Opale.ts` | `OPALE_CORNERSIZE`, `OPALE_MARGIN_X1`, `OPALE_MARGIN_X2`, `OPALE_MARGIN_Y`, `OpalePoint`, `OpaleBox`, `OpaleConnector`, `opalePolygonLeft`, `opalePolygonRight`, `opaleCorner`, `opalePolygonUp`, `opalePolygonDown`, `OpaleDirection`, `getOpaleStrategy`, `isOpalisableSpline`, `resolveOpaleConnector`, `Opale` | `Opale` — the note shape's own geometry constants (the folded-corner box svek draws for `note`/`note on link`). |
| `OpalePolygons.ts` | `OpaleBounds`, `OPALE_DELTA`, `getPolygonLeft`, `getPolygonRight`, `getPolygonUp`, `getPolygonDown`, `corner`, `polygonNormal`, `getPolygonLinked` |  |
| `RotatedEllipse.ts` | `RotatedEllipse` |  |
| `SmallestEnclosingCircle.ts` | `SmallestEnclosingCircle` |  |
| `TextBlockCucaJSon.ts` | `TextBlockCucaJSon` | `TextBlockCucaJSon` — the entries area of a `json` leaf: a recursive table of key cells and value cells (`TextBlockJson` for an object, `TextBlockArray` for an array, a margin-5,2 creole cell for a scalar). |
| `YTransformer.ts` | `YTransformer` |  |

## `src/core/syntax/`

| Module | Exports | Purpose |
|---|---|---|
| `LanguageDescriptor.ts` | `LanguageDescriptor` | The PlantUML vocabulary: diagram types, keywords and preprocessor directives, as upstream's syntax tooling and `help types` / `help keywords` list them. |

## `src/core/text/`

| Module | Exports | Purpose |
|---|---|---|
| `BackSlash.ts` | `BackSlash` | BackSlash — line-separator/escape constants and the `\n` hide/reveal-via-private-use-block round trip `preproc/Define.java` uses to protect a literal `\n` inside a `!define` macro body from the preprocessor's own line splitting. |
| `Guillemet.ts` | `GuillemetPair`, `GUILLEMET_DEFAULT`, `guillemetFromDescription`, `manageGuillemet` | `Guillemet` — the `<<x>>` -> `«x»` display-text substitution. |
| `PythonLine.ts` | `unescapeBang`, `startsWithEscapedBang`, `startsWithInterpolation`, `isDecoratorLine`, `isKeywordLine`, `isLegacyAffectation`, `nameAssignedWithoutDollar`, `isStatementLine` | Tells a legacy preprocessor line from a Python line, by hand (no regex). |

## `src/core/tim/`

| Module | Exports | Purpose |
|---|---|---|
| `DiagramExtractor.ts` | `ExtractedDiagram`, `extractDiagram` | `!include file.puml` where the included file is itself a full `@startuml ... |
| `Eater.ts` | `Eater`, `ParseException` | Character-cursor base class for every TIM directive parser (`!procedure`, `!function`, `!if`, `!foreach`, ...). |
| `EaterAffectation.ts` | `EaterAffectation` | `!$var = <expr>` (and `!local`/`!global $var = <expr>`, `!$var ?= <expr>` conditional assignment). |
| `EaterAffectationDefine.ts` | `EaterAffectationDefine` | `!define $var <rest of line>` -- a simple-form global assignment whose value is the rest of the line after functions/variables are applied (distinct from `EaterLegacyDefine`'s multi-arg `!define name(args) body` form). |
| `EaterAssert.ts` | `EaterAssert` | `!assert <expr>` (optionally `: <message>`). |
| `EaterDeclareProcedure.ts` | `EaterDeclareProcedure` | `!procedure` / `!unquoted procedure` / `!final procedure` declaration header line. |
| `EaterDeclareReturnFunction.ts` | `EaterDeclareReturnFunction` | `!function` / `!unquoted function` / `!final function` declaration header line (optionally with the `return <expr>` single-line shorthand). |
| `EaterDumpMemory.ts` | `EaterDumpMemory` | `!dump_memory` diagnostic directive. |
| `EaterElseIf.ts` | `EaterElseIf` | `!elseif <expr>`. |
| `EaterException.ts` | `EaterException` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/EaterException.java |
| `EaterForeach.ts` | `size`, `EaterForeach` | `!foreach $var in <expr>`. |
| `EaterFunctionCall.ts` | `EaterFunctionCall` | A call site -- `name(arg1, arg2, ...)` -- found inline in a source line by `TContext#applyFunctionsAndVariables`. |
| `EaterIf.ts` | `EaterIf` | `!if <expr>`. |
| `EaterIfdef.ts` | `EaterIfdef` | `!ifdef <boolean expr over variable/function names>`. |
| `EaterIfndef.ts` | `EaterIfndef` | `!ifndef <varname>`. |
| `EaterImport.ts` | `EaterImport` | `!import <path>`. |
| `EaterInclude.ts` | `PreprocessorIncludeStrategy`, `EaterInclude` | `!include` / `!include_once` / `!include_many` / `!includeurl <path>`. |
| `EaterIncludeDef.ts` | `EaterIncludeDef` | `!includedef <path>`. |
| `EaterIncludeSprites.ts` | `EaterIncludeSprites` | `!include_sprites <path>`. |
| `EaterIncludesub.ts` | `EaterIncludesub` | `!includesub <name>`. |
| `EaterLegacyDefine.ts` | `EaterLegacyDefine` | Legacy `!define name(args) <body>` (single line, unquoted, macro-style substitution) -- distinct from `EaterAffectationDefine`'s `!define $var <rest of line>` simple form. |
| `EaterLegacyDefineLong.ts` | `EaterLegacyDefineLong` | Legacy `!definelong name(args)` / `!enddefinelong` (multi-line macro-style substitution). |
| `EaterLog.ts` | `EaterLog` | `!log <text>` diagnostic directive. |
| `EaterOption.ts` | `OptionKey`, `optionKeyDefaultValue`, `EaterOption` | `!option <key> [<value>]`. |
| `EaterReturn.ts` | `EaterReturn` | `!return <expr>`. |
| `EaterStartsub.ts` | `EaterStartsub` | `!startsub <name>`. |
| `EaterTheme.ts` | `Theme`, `getFilename`, `themeStoreKey`, `loadTheme`, `EaterTheme` | `!theme <name>` (optionally `from <path>`), and the theme load behind it. |
| `EaterUndef.ts` | `EaterUndef` | `!undef <varname>`. |
| `EaterWhile.ts` | `EaterWhile` | `!while <expr>`. |
| `FunctionsSet.ts` | `FunctionsSet` | The TIM function registry: every builtin, every `!procedure` / `!function` / legacy `!define` / `!definelong`, plus the pending-function state machine the `CodeIterator*` chain drives while collecting a multi-line body. |
| `IncludeExecutor.ts` | `IncludeExecutor` | `TContext#executeInclude` / `#executeIncludesub` / `#executeIncludeDef` / `#executeImport` -- the four directives that reach OUTSIDE the source being interpreted. |
| `IncludeStore.ts` | `IncludeStore`, `DIRECTIVE`, `IncludeDirective`, `isUrlTarget`, `stdlibPathOf`, `stdlibBundleOf`, `MapIncludeStore`, `EMPTY_INCLUDE_STORE`, `IncludeError`, `IncludeNotFoundError`, `FailedLookup`, `PrefetchedStore`, `isPrefetched`, `StdlibNotBundledError` | The sync include seam. |
| `index.ts` | `LineLocation`, `TLineType`, `StringLocated`, `EaterException`, `TMode`, `TVariableScope`, `lazzyParse`, `TFunctionType`, `isLegacyTFunctionType`, `TFunctionArgument`, `TFunctionSignature`, `Trie`, `TrieImpl`, `ExecutionContexts`, `ExecutionContextIf`, `ExecutionContextWhile`, `ExecutionContextForeach`, `TMemory`, `TMemoryGlobal`, `TMemoryLocal`, `TContext`, `TFunction`, `TWarning`, `TPreprocessingOptionStore`, `TPreprocessingArtifact`, `TFunctionImpl`, `FunctionsSet`, `PreprocessingArtifact`, `TContextImpl`, `TContextOptions`, `getFromLineInternal`, `EaterDeclareProcedure`, `EaterFunctionCall`, `Eater`, `StringEater`, `VariableManager`, `EaterAffectation`, `EaterAffectationDefine`, `EaterAssert`, `EaterDeclareReturnFunction`, `EaterDumpMemory`, `EaterElseIf`, `EaterForeach`, `eaterForeachSize`, `EaterIf`, `EaterIfdef`, `EaterIfndef`, `EaterImport`, `EaterInclude`, `PreprocessorIncludeStrategy`, `EaterIncludeDef`, `EaterIncludeSprites`, `EaterIncludesub`, `EaterLegacyDefine`, `EaterLegacyDefineLong`, `EaterLog`, `EaterOption`, `OptionKey`, `optionKeyDefaultValue`, `EaterReturn`, `EaterStartsub`, `EaterTheme`, `EaterUndef`, `EaterWhile`, `* from ./iterator/index.js` | Barrel for `tim/`'s memory / scoping / function model (SI5a batch 2a) and the `CodeIterator` chain + `Eater*` directive parsers (SI5a batch 2b). |
| `LineLocation.ts` | `LineLocation` | Where a line of source came from: its 0-based position, the resource that produced it, and — for a line pulled in by `!include` — the location of the `!include` line that pulled it. |
| `LineLocationImpl.ts` | `LineLocationImpl` | The only `LineLocation` implementation, exactly as upstream: an immutable `(description, parent, position)` triple whose `oneLineRead()` returns the NEXT position rather than mutating. |
| `PreprocessingArtifact.ts` | `PreprocessingArtifact` | `PreprocessingArtifact` + `ConfigurationStore<OptionKey>` -- the two `net.sourceforge.plantuml.preproc` types `EaterOption` (`!option`) needs. |
| `PythonChunks-text.ts` | `OPEN`, `PUML_MODULE`, `PUML_TEXT`, `PUML_TEXT_IN_CLASS`, `PUML_ERROR`, `PUML_EMIT`, `PUML_MACRO`, `ESCAPE`, `textToPython`, `interpolationCode`, `pythonString`, `closingBrace` | The text-line half of `PythonChunks`: a PlantUML text line inside a Python block, as the `puml._text(...)` statement that emits it, with its `!{expr}` interpolations as f-string fields. |
| `PythonChunks.ts` | `closingBrace`, `interpolationCode`, `pythonString`, `textToPython`, `PythonSources`, `collapse`, `code` | Groups the Python lines of a body into chunks, as upstream does before the legacy preprocessor looks at them. |
| `PythonColorModule.ts` | `create` | The text Python module `color`: the colour functions of the legacy preprocessor (`%darken`, `%lighten`, `%is_dark`, `%is_light`, `%reverse_color`, `%reverse_hsluv_color`, `%hsl_color`), which call the same code, so that the result is the sa |
| `PythonHint.ts` | `HINT`, `hint` | The hint added to a legacy error on a line that would be a Python block opener if it ended with a colon (section 6 of PYTHON_PREPROCESSOR.md). |
| `PythonMacros.ts` | `LegacyNames`, `PythonMacros`, `splitArguments`, `closingParentheses`, `closingParenthesis` | The macros of text Python (section 5 of PYTHON_PREPROCESSOR.md): Python functions declared with `@macro` (or `@puml.macro`) and called by name from the text lines of the diagram, the way the legacy `!define` and `!unquoted procedure` are ca |
| `PythonRunner-puml.ts` | `PumlInit`, `DiagramStrings`, `PumlHooks`, `createPumlModule` | The builtin module `puml` of `PythonRunner`: the part of upstream's `PythonRunner` constructor that fills it (`PythonRunner.java:102-183`), split into one function per statement group (D4) and the helpers it calls (`putConstant`, `string`, |
| `PythonRunner.ts` | `DiagramStrings`, `PythonRunnerInit`, `EaterExceptionMessage`, `PythonRunner` | The Python state of one diagram. |
| `ReadFilterMergeLines.ts` | `endsWithBackslash`, `mergeEndingBackslashLines` | Trailing-`\` line continuation: a source line ending in a bare `\` merges with the NEXT physical line, before `@start`/`@end` block splitting or command dispatch sees the document. |
| `ReadLineReader.ts` | `SOURCE_STRING_DESCRIPTION`, `SOURCE_BLOCK_DESCRIPTION`, `readLines` | Raw text -> the `StringLocated` list the interpreter executes. |
| `ReadLineWithYamlHeader.ts` | `WithYamlHeader`, `readWithYamlHeader` | A theme, and an included text, without the YAML header that may open it. |
| `StartUtils.ts` | `isStartDirective`, `beforeStartUml`, `isEndDirective`, `isPauseDirective`, `isUnpauseDirective`, `isExit`, `possibleAppend` | What a line says of the diagram block around it: `@start...` / `@end...` (or the backslash spelling, `\startuml`), the pause family, and the comment prefix before an `@start`. |
| `stdlib-folders.ts` | `JAR_STDLIB_FOLDERS` | The stdlib folder names the jar ships -- one `stdlib/<name>/info.spm` resource per folder, the file `Stdlib`'s constructor opens first (`Stdlib.java:84-95` -> `SpmChannel#getInternalInputStream`, `SpmChannel.java:69-72`). |
| `stdlib-path.ts` | `StdlibPathParts`, `splitStdlibPath`, `splitStdlibJsonPath` | `Stdlib.java`'s stdlib-path key transform, in one place. |
| `stdlib-sprite-compile.ts` | `StdlibSpriteLineShape`, `JAR_STDLIB_LINKS`, `stdlibSpriteLineShapes`, `compileStdlibSpriteLine`, `markStdlibSprites`, `TracedLines`, `foldStdlibSprites` | The compiled form the jar's stdlib holds a sprite in. |
| `StdlibRegistry.ts` | `StdlibChunkLoadError`, `StdlibRegistry`, `stdlibRegistry` | Lazy, per-bundle registration for the `<bundle/thing>` stdlib seam. |
| `StdlibRemote.ts` | `StdlibRemoteManifest`, `RemoteBundle`, `StdlibResourceFetchError`, `remoteStdlib` | Per-RESOURCE, fetch-backed stdlib bundle source (si11a T1). |
| `StdlibStore.ts` | `BundleData`, `StdlibStore`, `stdlibStore`, `withStdlib` | The `<bundle/thing>` stdlib resolution seam. |
| `StringEater.ts` | `StringEater` | A throwaway `Eater` used only to feed a bare string through the shared `Eater` character-cursor primitives (`eatAndGetQuotedString`, etc.) without a real source-line context. |
| `StringLocated.ts` | `LineLocation`, `TLineType`, `StringLocated` | Minimal port of the surface this batch's write-set (`tim/` memory, function, and `Eater` primitives) actually calls on `net.sourceforge.plantuml.text.StringLocated` and `net.sourceforge.plantuml.utils.LineLocation`. |
| `TContext.ts` | `TContextOptions`, `TContext` | The TIM interpreter: owns the function registry (`FunctionsSet`), builds the `CodeIterator` decorator chain, executes one line at a time, and performs inline `$variable` / `%function()` substitution. |
| `TContextOptions.ts` | `TContextOptions` | Construction-time seams for {@link TContext}. |
| `TContextPython.ts` | `TContextPythonHost`, `TContextPython`, `containsWord` | The Python half of upstream's `TContext` (D7): the chunks the body is replaced by, the decision whether a chunk runs as Python or as before Python existed, and the calls into {@link PythonRunner}. |
| `TContextSubstitution.ts` | `TContextSubstitutionHost`, `applyFunctionsAndVariablesImpl`, `getFunctionNameAt`, `withStoredSpelling`, `isLegacyDefineImpl`, `isUnquotedImpl`, `extractFromResultListImpl` | The inline `%function(...)` / `$variable` substitution engine used by `TContext#applyFunctionsAndVariables`. |
| `TFunction.ts` | `TWarning`, `TPreprocessingOptionStore`, `TPreprocessingArtifact`, `TContext`, `TFunction` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TFunction.java |
| `TFunctionArgument.ts` | `TFunctionArgument` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TFunctionArgument.java |
| `TFunctionImpl.ts` | `MAX_CALL_DEPTH`, `TFunctionImpl` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TFunctionImpl.java |
| `TFunctionSignature.ts` | `TFunctionSignature` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TFunctionSignature.java |
| `TFunctionType.ts` | `TFunctionType`, `isLegacyTFunctionType` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TFunctionType.java |
| `ThemeExecutor.ts` | `ThemeMetadata`, `ThemeExecutor` | `TContext#executeTheme` and the state upstream's `TContext` keeps for it (`themeMetadata`), plus the name `preprocess()` surfaces as `PreprocessorResult.theme`. |
| `ThemeStore.ts` | `PackagedTheme`, `ThemePackage`, `ThemeStore`, `themeStore`, `withThemes` | Theme packages: themes that core does not bundle, registered by the host. |
| `TLineType.ts` | `getFromLineInternal`, `PYTHON_MARKER`, `PYTHON_START`, `isQuote`, `isLatinDigit`, `isLetterOrEmojiOrUnderscoreOrDigit` | The `TLineType` CLASSIFIER -- the regex cascade that decides which TIM directive (if any) a raw source line is. |
| `TMemory.ts` | `ExecutionContextIf`, `ExecutionContextWhile`, `ExecutionContextForeach`, `ExecutionContexts`, `TMemory` | The TIM variable-scoping contract (`TMemory`) plus the shared execution- context stack (`ExecutionContexts`) that both `TMemoryGlobal` and `TMemoryLocal` extend, plus the three `!if` / `!while` / `!foreach` execution-context value classes t |
| `TMemoryGlobal.ts` | `TMemoryGlobal` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TMemoryGlobal.java |
| `TMemoryLocal.ts` | `TMemoryLocal` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TMemoryLocal.java |
| `TMode.ts` | `TMode` | Empty marker class, ported verbatim. |
| `Trie.ts` | `Trie` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/Trie.java |
| `TrieImpl.ts` | `TrieImpl` | A character trie used to find the longest declared variable/function name starting at a given position in a source line (`$` sigils and all) -- the "longest match" lookup that lets `!$foo` and `!$foobar` coexist without one shadowing the ot |
| `TVariableScope.ts` | `TVariableScope`, `lazzyParse` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TVariableScope.java |
| `UncommentReadLine.ts` | `uncommentLines` | Removes the comment prefix of a diagram that is kept inside the comments of another language: the text before `@start` is dropped from every line that begins with it. |
| `VariableAlias.ts` | `alias`, `resolveKey`, `getAliased` | A variable written with or without its leading dollar is the same variable: `!foo = 1` and `!$foo = 2` set one variable, which keeps the spelling it was created with. |
| `VariableManager.ts` | `VariableManager` | Resolves `$varname` references inline within a source line, including JSON field/index-access suffixes (`$obj.field`, `$arr[0]`). |

## `src/core/tim/builtin/`

| Module | Exports | Purpose |
|---|---|---|
| `AlwaysFalse.ts` | `AlwaysFalse` | `%false()` -- always `false`. |
| `AlwaysTrue.ts` | `AlwaysTrue` | `%true()` -- always `true`. |
| `Backslash.ts` | `Backslash` | `%backslash()` -- returns the private-use "real backslash" sentinel, decoded by the Creole/Display layer later (out of this port's scope). |
| `BoolVal.ts` | `BoolVal` | `%boolval(s)` -- parses `s` (case-insensitive `"true"`/`"1"` or `"false"`/`"0"`) as a boolean, throwing on any other value. |
| `Breakline.ts` | `Breakline` | `%breakline()` -- returns the private-use "breakline" sentinel (distinct from `%newline()`'s sentinel -- see `Jaws#splitLine`, out of this port's scope, for how the two differ downstream). |
| `CallUserFunction.ts` | `CallUserFunction` | `%call_user_func(name, arg1, ...)` -- computes a function name at runtime and dispatches to it as a RETURN function (looked up by signature via `TContext#getFunctionSmart`, unlike `%invoke_procedure`'s name+arity lookup through `FunctionsSe |
| `Chr.ts` | `Chr` | `%chr(codePoint)` -- code point to character. |
| `color-utils.ts` | `RgbColor`, `NoSuchColorError`, `parseColorString`, `requireColor`, `colorToString`, `Hsl`, `rgbToHsl`, `hslToRgb`, `alphaPercentToAlpha255`, `lighten`, `darken`, `grayScale`, `isDark`, `reverseRgb`, `reverseHsluv` | Minimal color-math helpers for the seven color builtins (`Darken`, `Lighten`, `HslColor`, `IsDark`, `IsLight`, `ReverseColor`, `ReverseHsluvColor`). |
| `context-ext.ts` | `WithGetFunctionSmart`, `WithXargs`, `WithResultList` | Local, widened structural extensions of `TContext` (`../TFunction.js`) for the handful of builtins that need one additional lookup upstream's real (36KB) `net.sourceforge.plantuml.tim.TContext` carries but the shared narrow stand-in omits p |
| `Darken.ts` | `Darken` | `%darken(color, ratio)` -- reduces `color`'s HSL luminance by `ratio` percent (relative, not absolute). |
| `date-format.ts` | `formatDate`, `checkSimpleDateFormatPattern` | A disclosed subset of Java's `SimpleDateFormat` pattern language, used only by `DateFunction` (`%date`). |
| `DateFunction.ts` | `DateFunction` | `%date([pattern[, epochSeconds[, timeZoneId]]])` -- formats a date/time. |
| `Dec2hex.ts` | `Dec2hex` | `%dec2hex(n)` -- decimal to hex string. |
| `Dirpath.ts` | `Dirpath` | `%dirpath()` -- the source file's directory path, resolved once at construction from the injected {@link TimEnvironment} (matching upstream's constructor-injected `Defines#getEnvironmentValue("dirpath")`). |
| `Dollar.ts` | `Dollar` | `%dollar()` -- returns a literal `$`. |
| `Eval.ts` | `Eval` | `%eval(expr)` -- evaluates `expr` as a TIM expression and coerces the result to an integer. |
| `Feature.ts` | `Feature` | `%feature(name)` -- feature-flag probe. |
| `Filedate.ts` | `Filedate` | `%filedate()` -- the source file's modification date, resolved once at construction from the injected {@link TimEnvironment}. |
| `FileExists.ts` | `FileExists` | `%file_exists(path)` -- filesystem probe, routed through the injected {@link TimEnvironment} (never real `fs` access -- see that file's header). |
| `Filename.ts` | `Filename` | `%filename()` -- the source file's name, resolved once at construction from the injected {@link TimEnvironment}. |
| `FilenameNoExtension.ts` | `FilenameNoExtension` | `%filename_no_extension()` -- the source file's name without its extension, resolved once at construction from the injected {@link TimEnvironment}. |
| `FunctionExists.ts` | `FunctionExists` | `%function_exists(name)` -- true iff a function/procedure named `name` is registered. |
| `GetAllStdlib.ts` | `GetAllStdlib` | `%get_all_stdlib()` -- JSON array of stdlib folder names; with one (ignored-value) argument, a JSON object mapping folder name to `{name, version, source}`. |
| `GetAllTheme.ts` | `GetAllTheme` | `%get_all_theme()` -- JSON array of theme names. |
| `GetCurrentTheme.ts` | `GetCurrentTheme` | `%get_current_theme()` -- JSON object describing the active theme: the YAML header of the last `!theme` executed, read off the context as upstream reads it (`GetCurrentTheme.java:65`, `context.getThemeMetadata()`). |
| `Getenv.ts` | `Getenv` | `%getenv(name)` -- OS/process environment access, routed through the injected {@link TimEnvironment} (never real `process.env` access; also skips upstream's `SecurityUtils#canWeReadThisEnvironmentVariable` gate -- a host-level policy concer |
| `GetJsonKey.ts` | `GetJsonKey` | `%get_json_keys(x)` -- for a JSON object, its key names; for a JSON array of objects, the concatenated key names of every member object. |
| `GetJsonType.ts` | `GetJsonType` | `%get_json_type(x)` -- `"string"`/`"number"`/`"not_json"` for a plain `TValue`, else the JSON kind of the wrapped value (`"array"`/`"object"`/ `"boolean"`/`"number"`/`"string"`), falling back to `"json"` for a bare JSON `null`. |
| `GetStdlib.ts` | `GetStdlib` | `%get_stdlib([folderName[, key]])` -- with no arguments, a JSON object mapping every stdlib folder name to its metadata entries; with one, the metadata entries for that folder; with two, a single metadata value (key lookup falls back to the |
| `GetVariableValue.ts` | `GetVariableValue` | `%get_variable_value(name)` -- returns `$name`'s value, or `""` if unbound. |
| `GetVersion.ts` | `GetVersion` | `%version()` -- the version string, read through the injected {@link TimEnvironment}. |
| `Hex2dec.ts` | `Hex2dec` | `%hex2dec(s)` -- hex string to decimal. |
| `HslColor.ts` | `HslColor` | `%hsl_color(h, s, l[, aPercent])` -- builds a color from HSL(+alpha) components and returns its `#RRGGBB`/`#AARRGGBB` string form. |
| `index.ts` | `SimpleReturnFunction`, `CallUserFunction`, `StringFunction`, `Dollar`, `Percent`, `Lower`, `Upper`, `Backslash`, `LeftAlign`, `RightAlign`, `Strlen`, `Tabulation`, `Newline`, `NewlineShort`, `Breakline`, `Chr`, `Ord`, `Substr`, `SplitStr`, `SplitStrRegex`, `Strpos`, `Dec2hex`, `Hex2dec`, `IntVal`, `BoolVal`, `GetVersion`, `Eval`, `AlwaysFalse`, `AlwaysTrue`, `LogicalNot`, `LogicalAnd`, `LogicalOr`, `LogicalXor`, `LogicalNand`, `LogicalNor`, `LogicalNxor`, `Modulo`, `FunctionExists`, `VariableExists`, `GetVariableValue`, `SetVariableValue`, `Feature`, `Xargs`, `Size`, `Str2Json`, `GetJsonType`, `GetJsonKey`, `JsonKeyExists`, `JsonAdd`, `JsonRemove`, `JsonMerge`, `JsonSet`, `LoadJson`, `Darken`, `Lighten`, `IsDark`, `IsLight`, `ReverseColor`, `ReverseHsluvColor`, `HslColor`, `Now`, `DateFunction`, `Dirpath`, `Filedate`, `Filename`, `FilenameNoExtension`, `FileExists`, `Getenv`, `RandomFunction`, `GetAllStdlib`, `GetAllTheme`, `GetCurrentTheme`, `GetStdlib`, `InvokeProcedure`, `RetrieveProcedure`, `createDefaultTimEnvironment`, `TimEnvironment`, `TimClock`, `TimRandomSource`, `StdlibFolderMetadata`, `createStandardFunctions` | Barrel for every ported TIM builtin (`net.sourceforge.plantuml.tim.builtin`) -- all 75 upstream classes (verified via `ls .../tim/builtin/*.java \| wc -l`; the mission brief's "76" is off by one against the actual upstream count). |
| `IntVal.ts` | `IntVal` | `%intval(s)` -- parses `s` as a decimal integer, throwing on failure (unlike `%dec2hex`/`%hex2dec`, which swallow errors). |
| `InvokeProcedure.ts` | `InvokeProcedure` | `%invoke_procedure(nameExpr, arg1, arg2, ...)` -- computes a procedure name at runtime (e.g. |
| `IsDark.ts` | `IsDark` | `%is_dark(color)` -- true iff `color`'s YIQ grayscale is `< 128`. |
| `IsLight.ts` | `IsLight` | `%is_light(color)` -- negation of `%is_dark`. |
| `jaws-constants.ts` | `USE_BLOCK_E1_IN_NEWLINE_FUNCTION`, `BLOCK_E1_NEWLINE`, `BLOCK_E1_NEWLINE_LEFT_ALIGN`, `BLOCK_E1_NEWLINE_RIGHT_ALIGN`, `BLOCK_E1_BREAKLINE`, `BLOCK_E1_REAL_BACKSLASH`, `BLOCK_E1_REAL_TABULATION` | Local, minimal stand-in for the private-use Unicode sentinels `net.sourceforge.plantuml.jaws.Jaws` defines for its Creole/Display-layer newline and escape handling. |
| `json-utils.ts` | `JsonObj`, `isJsonObject`, `isJsonArray`, `setJsonMember`, `deepCloneJson`, `shallowMergeObjects`, `deepMergeObjects` | Shared JSON-value helpers for the JSON builtin family (`GetJsonKey`/`GetJsonType`/`JsonAdd`/`JsonKeyExists`/`JsonMerge`/ `JsonRemove`/`JsonSet`/`LoadJson`/`Str2Json`). |
| `JsonAdd.ts` | `JsonAdd` | `%json_add(x, ...)` -- appends to a JSON array (`json_add(arr, value)`) or adds a member to a JSON object (`json_add(obj, name, value)`), returning the mutated clone. |
| `JsonKeyExists.ts` | `JsonKeyExists` | `%json_key_exists(x, key)` -- true iff `x` is a JSON object containing `key`. |
| `JsonMerge.ts` | `JsonMerge` | `%json_merge(x, y)` -- concatenates two JSON arrays, or shallow-merges two JSON objects (`y`'s keys overwrite `x`'s on collision). |
| `JsonRemove.ts` | `JsonRemove` | `%json_remove(x, key)` -- removes an array index or object key from a clone of `x`. |
| `JsonSet.ts` | `JsonSet` | `%json_set(x, ...)` -- with 2 args, deep-merges `y` into JSON object `x` (`json_set(obj, y)`); with 3 args, sets an array index or object key (`json_set(x, keyOrIndex, value)`). |
| `LeftAlign.ts` | `LeftAlign` | `%left_align()` -- returns the private-use "newline, left-align" sentinel. |
| `Lighten.ts` | `Lighten` | `%lighten(color, ratio)` -- increases `color`'s HSL luminance by `ratio` percent (relative, not absolute). |
| `LoadJson.ts` | `LoadJson` | `%load_json(path[, defaultJson[, charset]])` -- loads JSON from a file, `http(s)://` URL, or (via `<name>`/`>name>` bracket syntax) a stdlib resource, falling back to `defaultJson` (default `"{}"`) when the source is unreachable or empty. |
| `LogicalAnd.ts` | `LogicalAnd` | `%and(x, y, ...)` -- variadic logical AND (`>= 2` args). |
| `LogicalNand.ts` | `LogicalNand` | `%nand(x, y, ...)` -- negated `%and`. |
| `LogicalNor.ts` | `LogicalNor` | `%nor(x, y, ...)` -- negated `%or`. |
| `LogicalNot.ts` | `LogicalNot` | `%not(x)` -- logical negation. |
| `LogicalNxor.ts` | `LogicalNxor` | `%nxor(x, y, ...)` -- negated `%xor`. |
| `LogicalOr.ts` | `LogicalOr` | `%or(x, y, ...)` -- variadic logical OR (`>= 2` args). |
| `LogicalXor.ts` | `LogicalXor` | `%xor(x, y, ...)` -- true iff exactly one argument is true. |
| `Lower.ts` | `Lower` | `%lower(s)` -- lowercases `s`. |
| `Modulo.ts` | `Modulo` | `%mod(dividend, divisor)` -- integer remainder; throws on division by zero. |
| `Newline.ts` | `Newline` | `%newline()` -- line break. |
| `NewlineShort.ts` | `NewlineShort` | `%n()` -- short alias for `%newline()`. |
| `Now.ts` | `Now` | `%now()` -- current Unix time in whole seconds. |
| `Ord.ts` | `Ord` | `%ord(s)` -- character to code point (first character of `s`). |
| `Percent.ts` | `Percent` | `%percent()` -- returns a literal `%`. |
| `RandomFunction.ts` | `RandomFunction` | `%random([max])` / `%random(min, max)` -- random integer, sourced from the injected {@link TimEnvironment} RNG, never `Math.random()`. |
| `RetrieveProcedure.ts` | `RetrieveProcedure` | `%retrieve_procedure(nameExpr, arg1, arg2, ...)` -- same call signature as `%invoke_procedure` (first arg is the target procedure name expression, the rest are its positional arguments), but a RETURN function: it runs the target and CAPTURE |
| `ReverseColor.ts` | `ReverseColor` | `%reverse_color(color)` -- per-channel `255 -` complement. |
| `ReverseHsluvColor.ts` | `ReverseHsluvColor` | `%reverse_hsluv_color(color)` -- HSLuv-space reversal (perceptually more balanced than `%reverse_color`'s flat RGB complement). |
| `RightAlign.ts` | `RightAlign` | `%right_align()` -- returns the private-use "newline, right-align" sentinel. |
| `SetVariableValue.ts` | `SetVariableValue` | `%set_variable_value(name, value)` -- sets `$name` globally, returns `""`. |
| `SimpleReturnFunction.ts` | `SimpleReturnFunction` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/builtin/SimpleReturnFunction.java |
| `Size.ts` | `Size` | `%size(x)` -- `0` for a number, string length for a string, element/key count for a JSON array/object. |
| `SplitStr.ts` | `SplitStr` | `%splitstr(s, separatorChars)` -- tokenizes `s` on any character in `separatorChars` (`java.util.StringTokenizer` semantics: consecutive separators produce no empty tokens, leading/trailing separators are dropped), returning a JSON array of |
| `SplitStrRegex.ts` | `SplitStrRegex` | `%splitstr_regex(s, regex)` -- `String#split(regex)` equivalent, returning a JSON array of the parts. |
| `Str2Json.ts` | `Str2Json` | `%str2json(s)` -- parses `s` as JSON. |
| `StringFunction.ts` | `StringFunction` | `%string(x)` -- coerces `x` to its string representation. |
| `Strlen.ts` | `Strlen` | `%strlen(s)` -- string length. |
| `Strpos.ts` | `Strpos` | `%strpos(full, searched)` -- index of `searched` within `full`, or `-1`. |
| `Substr.ts` | `Substr` | `%substr(s, pos[, len])` -- substring from `pos` (0-based), optionally clamped to `len` characters. |
| `Tabulation.ts` | `Tabulation` | `%tab()` -- returns the private-use "real tabulation" sentinel. |
| `TimEnvironment.ts` | `TimClock`, `TimRandomSource`, `StdlibFolderMetadata`, `TimEnvironment`, `createDefaultTimEnvironment` | The injected non-determinism / ambient-I/O seam for TIM builtins. |
| `Upper.ts` | `Upper` | `%upper(s)` -- uppercases `s`. |
| `VariableExists.ts` | `VariableExists` | `%variable_exists(name)` -- true iff `$name` is currently bound. |
| `Xargs.ts` | `Xargs` | `%xargs()` -- returns the `-xarg` command-line-equivalent string bound to this render, or `""` if none was supplied. |

## `src/core/tim/expression/`

| Module | Exports | Purpose |
|---|---|---|
| `Expression.ts` | `Expression` | Upstream is an intentionally empty placeholder class with no fields or methods, and no known callers within `tim/expression/`. |
| `index.ts` | `TValue`, `Token`, `JsonValue`, `TokenType`, `eatOneToken`, `Eater`, `TokenIterator`, `TokenStack`, `TokenOperator`, `COMMERCIAL_MINUS_SIGN`, `ShuntingYard`, `ReversePolishInterpretor`, `EaterException`, `TFunctionSignature`, `Knowledge`, `LineLocation`, `StringLocated`, `TContext`, `TMemory`, `TFunction`, `Expression` | Barrel for the TIM expression evaluator — the engine behind `!if` conditions, `!$var` assignment, `!function` return values, and TIM built-in function calls. |
| `Knowledge.ts` | `EaterException`, `LineLocation`, `StringLocated`, `TMemory`, `TContext`, `TFunction`, `TFunctionSignature`, `Knowledge` | The memory-lookup contract the expression evaluator depends on: resolving a bare identifier to a value, and resolving a call signature to a built-in/user function. |
| `ReversePolishInterpretor.ts` | `ReversePolishInterpretor` | Evaluates a reverse-Polish-notation {@link TokenStack} (the {@link ShuntingYard}'s output queue) to a single {@link TValue}. |
| `ShuntingYard.ts` | `ShuntingYard` | https://en.wikipedia.org/wiki/Shunting-yard_algorithm https://en.cppreference.com/w/c/language/operator_precedence @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/expression/ShuntingYard.java |
| `Token.ts` | `JsonValue`, `Token` | A lexical token produced by `TokenType.eatOneToken` and consumed by `ShuntingYard` / `ReversePolishInterpretor`. |
| `TokenIterator.ts` | `TokenIterator` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/expression/TokenIterator.java Both `nextToken` and `peekToken` are typed nullable, matching the Java method signatures exactly (Java's type system does not distinguish nullable |
| `TokenOperator.ts` | `COMMERCIAL_MINUS_SIGN`, `TokenOperator` | Binary infix operators recognized by the TIM expression grammar, each carrying its C-style operator precedence and its {@link TValue} evaluation behavior. |
| `TokenStack.ts` | `TokenStack` | An ordered, mutable list of {@link Token}s — the tokenizer's output, the shunting-yard's output queue, and the input to {@link ReversePolishInterpretor}. |
| `TokenType.ts` | `TokenType`, `Eater`, `eatOneToken` | The lexical categories the TIM expression tokenizer (`eatOneToken`) produces, plus the tokenizer itself. |
| `TValue.ts` | `TValue` | The typed value that flows through the TIM expression evaluator: a mutually-exclusive union of int / string / JSON, mirroring upstream's three-field-but-only-one-set representation. |

## `src/core/tim/iterator/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractCodeIterator.ts` | `AbstractCodeIterator` | Base for every directive-decorator `CodeIterator`: forwards `next()`, `getCodePosition()`, and `jumpToCodePosition()` straight through to the wrapped `source`, leaving only `peek()` for subclasses to override. |
| `buildCodeIterator.ts` | `CodeIteratorChainDeps`, `buildCodeIterator` | `TContext#buildCodeIterator` -- the `CodeIterator` decorator chain, in upstream's exact order. |
| `CodeIterator.ts` | `CodeIterator` | Pull-based line iterator over TIM source. |
| `CodeIteratorAffectation.ts` | `CodeIteratorAffectation` | Interprets `!$var = <expr>` (and `!local`/`!global`/`?=` variants): delegates to `EaterAffectation`, with a multi-line-JSON-literal retry loop -- `!$x = { ... |
| `CodeIteratorForeach.ts` | `CodeIteratorForeach` | Interprets `!foreach $var in <expr>` / `!endforeach`: on `!foreach`, evaluates the collection once and stashes an `ExecutionContextForeach`; on `!endforeach`, advances the loop counter and either jumps back to the top (rebinding `$var` to t |
| `CodeIteratorIf.ts` | `CodeIteratorIf` | Interprets `!if` / `!ifdef` / `!ifndef` / `!elseif` / `!else` / `!endif` inline as it's pulled through: each directive line is consumed and never re-emitted; ordinary lines are skipped (not emitted) while any enclosing `!if` on the stack is |
| `CodeIteratorImpl.ts` | `CodeIteratorImpl` | Base of every `CodeIterator` chain: a flat, pre-split list of `StringLocated` lines with a cursor. |
| `CodeIteratorInnerComment.ts` | `CodeIteratorInnerComment` | Strips `/' ... |
| `CodeIteratorLegacyDefine.ts` | `CodeIteratorLegacyDefine` | Interprets single-line `!define` / opens multi-line `!definelong` (delegating to `FunctionsSet#executeLegacyDefine[Long]`, which internally runs the corresponding `Eater*` and registers the resulting function). |
| `CodeIteratorLongComment.ts` | `CodeIteratorLongComment` | Consumes a `/' ... |
| `CodeIteratorProcedure.ts` | `CodeIteratorProcedure` | Collects a `!procedure` / `!definelong` declaration's multi-line body: while a PROCEDURE or LEGACY_DEFINELONG function is pending, every line up to (not including) `!endprocedure`/`!enddefinelong` is buffered onto it instead of being emitte |
| `CodeIteratorReturnFunction.ts` | `CodeIteratorReturnFunction` | Collects a `!function` declaration's multi-line body, the RETURN_FUNCTION sibling of `CodeIteratorProcedure`. |
| `CodeIteratorShortComment.ts` | `CodeIteratorShortComment` | Consumes single-line `'` comments: a `COMMENT_SIMPLE` line is logged and skipped without being emitted. |
| `CodeIteratorSub.ts` | `CodeIteratorSub` | Interprets `!startsub <name>` / `!endsub`: captures every line between the two markers into a named `Sub` (for later `!includesub` replay, elsewhere) and then, instead of resuming the outer source, replays the captured lines immediately in |
| `CodeIteratorWhile.ts` | `CodeIteratorWhile` | Interprets `!while <expr>` / `!endwhile`: on `!while`, evaluates the condition and stashes an `ExecutionContextWhile`, marking it skip-me if false from the start; on `!endwhile`, re-evaluates the condition and either jumps back to the top o |
| `CodePosition.ts` | `CodePosition` | Opaque bookmark into a `CodeIterator`'s underlying line list, used by `!while` / `!foreach` to jump back to the top of a loop body. |
| `index.ts` | `CodePosition`, `CodeIterator`, `AbstractCodeIterator`, `CodeIteratorImpl`, `Sub`, `buildCodeIterator`, `CodeIteratorChainDeps`, `CodeIteratorIf`, `CodeIteratorForeach`, `CodeIteratorWhile`, `CodeIteratorProcedure`, `CodeIteratorReturnFunction`, `CodeIteratorSub`, `CodeIteratorAffectation`, `CodeIteratorLegacyDefine`, `CodeIteratorInnerComment`, `CodeIteratorLongComment`, `CodeIteratorShortComment` | Barrel for `tim/iterator/` -- the pull-based `CodeIterator` decorator chain, ported in mission SI5a batch 2b. |
| `Sub.ts` | `Sub` | A named `!startsub` / `!endsub` block: the lines captured between the two markers, replayable later via `!includesub`. |

## `src/core/time/`

| Module | Exports | Purpose |
|---|---|---|
| `ChronoUnit.ts` | `ChronoUnit` | `java.time.temporal.ChronoUnit`, DAYS only -- the one unit gantt names (`GanttTaskTableColumn.java:116` `ChronoUnit.DAYS.getDuration()`, `data/TimeBoundsData.java:155` `ChronoUnit.DAYS.between(minDay, maxDay)`). |
| `DateTimeException.ts` | `DateTimeException` | `java.time.DateTimeException` -- thrown for a value outside a field's range or an impossible date. |
| `DayOfWeek.ts` | `DayOfWeek` | `java.time.DayOfWeek` -- immutable singleton instances, Java ordinals (MONDAY = 0 ... |
| `Duration.ts` | `Duration` | `java.time.Duration` -- seconds (number) + nano adjustment (0..999_999_999). |
| `GregorianCalendarGmt.ts` | `epochSecondsOfLenientDate`, `monthDayOfEpochSeconds` |  |
| `Instant.ts` | `Instant` | `java.time.Instant` -- epoch seconds + nano adjustment. |
| `LocalDate.ts` | `LocalDate` | `java.time.LocalDate` -- proleptic Gregorian (ISO) date, epoch-day based. |
| `LocalDateTime.ts` | `LocalDateTime` | `java.time.LocalDateTime` -- a `LocalDate` plus a `LocalTime`; no zone. |
| `LocalTime.ts` | `LocalTime` | `java.time.LocalTime` -- a time of day held as nanosecond-of-day (0 .. |
| `Month.ts` | `Month` | `java.time.Month` -- immutable singleton instances, Java ordinals (JANUARY = 0 ... |
| `TemporalField.ts` | `TemporalField` | The slice of `java.time.temporal.TemporalField` that `LocalDate.get(field)` needs: gantt only passes `WeekFields#weekOfYear()` (`time/TimePoint.java:105`). |
| `time-math.ts` | `SECONDS_PER_DAY`, `NANOS_PER_SECOND`, `NANOS_PER_DAY`, `SECONDS_PER_HOUR`, `SECONDS_PER_MINUTE`, `MILLIS_PER_SECOND`, `NANOS_PER_MILLI`, `floorDiv`, `floorMod`, `checkValid` | time-math.ts -- the `Math.floorDiv` / `Math.floorMod` pair and the range check shared by the `java.time` subset (D2). |
| `WeekFields.ts` | `WeekFields` | `java.time.temporal.WeekFields` -- locale-independent week definition (first day of week + minimal days in first week). |
| `YearMonth.ts` | `YearMonth` | `java.time.YearMonth` -- gantt uses only `YearMonth.from(LocalDateTime)` and `getYear()` (`time/TimePoint.java:177-178,136`). |
| `ZonedDateTime.ts` | `ZonedDateTime` | `java.time.ZonedDateTime` restricted to a fixed `ZoneOffset`, and to the one accessor gantt reads (`toLocalDate`, `time/TimePoint.java:50`). |
| `ZoneOffset.ts` | `ZoneOffset` | `java.time.ZoneOffset`, fixed offsets only. |

## `src/core/ubrex/`

| Module | Exports | Purpose |
|---|---|---|
| `AtomicParser.ts` | `AtomicParser` | `AtomicParser` -- parses one ubrex atom (or operator + operand) off the front of a `TextNavigator` into `Challenge`s. |
| `Capture.ts` | `Capture` | `Capture` -- immutable ordered key/value captures backed by a `SafeList`. |
| `CaptureEntry.ts` | `CaptureEntry` | `CaptureEntry` -- one key/value pair of a `Capture` (package-private upstream). |
| `CaptureLookup.ts` | `CaptureLookup` | `CaptureLookup` -- read access to captured values. |
| `CaseMode.ts` | `CaseMode`, `ensureLowercase` | `CaseMode` -- case sensitivity of a ubrex matcher. |
| `Challenge.ts` | `Challenge` | `Challenge` -- a ubrex matching step. |
| `ChallengeAlternative.ts` | `ChallengeAlternative` | `ChallengeAlternative` -- first alternative that matches wins. |
| `ChallengeCharClass.ts` | `ChallengeCharClass` | `ChallengeCharClass` -- one char matching a `CharClass`. |
| `ChallengeCharSet.ts` | `ChallengeCharSet` | `ChallengeCharSet` -- one char in (or, with `〤`, not in) a set. |
| `ChallengeEndOfText.ts` | `ChallengeEndOfText` | `ChallengeEndOfText` -- zero-width match at the end of the text. |
| `ChallengeLazzyOneOrMore.ts` | `ChallengeLazzyOneOrMore` | `ChallengeLazzyOneOrMore` -- lazy `〇l+`: repeat until the stop condition peeks true. |
| `ChallengeLookAhead.ts` | `ChallengeLookAhead` | `ChallengeLookAhead` -- zero-width positive/negative look-ahead. |
| `ChallengeLookBehind.ts` | `ChallengeLookBehind` | `ChallengeLookBehind` -- zero-width positive/negative look-behind, run on the reversed text. |
| `ChallengeOneOrMore.ts` | `ChallengeOneOrMore` | `ChallengeOneOrMore` -- greedy `〇+`. |
| `ChallengeOneOrMoreUpToOldVersion.ts` | `ChallengeOneOrMoreUpToOldVersion` | `ChallengeOneOrMoreUpToOldVersion` -- `〄+ p1 -> p2`: repeat p1 until p2 peeks true. |
| `ChallengeOptional.ts` | `ChallengeOptional` | `ChallengeOptional` -- `〇?`. |
| `ChallengeRepetition.ts` | `ChallengeRepetition` | `ChallengeRepetition` -- `〇{...}` counted repetition. |
| `ChallengeResult.ts` | `ChallengeResult` | `ChallengeResult` -- the outcome of a challenge: matched length (`Challenge.NO_MATCH` if none) plus captures. |
| `ChallengeSingleChar.ts` | `ChallengeSingleChar` | `ChallengeSingleChar` -- one literal char, ASCII case-insensitive. |
| `ChallengeUpTo.ts` | `ChallengeUpTo` | `ChallengeUpTo` -- `〄>`: advance until the origin matches (without consuming it). |
| `ChallengeZeroOrMore.ts` | `ChallengeZeroOrMore` | `ChallengeZeroOrMore` -- greedy `〇*`. |
| `CharClass.ts` | `CharClass` | `CharClass` -- a raw class plus NORMAL/NEGATIVE polarity. |
| `CharClassRaw.ts` | `isLetter`, `isLetterOrDigit`, `CharClassRaw` | `CharClassRaw` -- the raw (un-negated) character classes of ubrex. |
| `CharClassType.ts` | `CharClassType` | `CharClassType` -- whether a char class matches or negates its raw class. |
| `CharSet.ts` | `CharSet` | `CharSet` -- a 128-bit ASCII bitmap (two Java `long`s, offsets from char 32). |
| `CompositeList.ts` | `CompositeList` | `CompositeList` -- a sequence of challenges, built by parsing a ubrex definition. |
| `CompositeNamed.ts` | `CompositeNamed` | `CompositeNamed` -- a named capture group (`〶$name=...`). |
| `LookAround.ts` | `LookAround` | `LookAround` -- look-ahead / look-behind / end-of-text markers. |
| `package-info.ts` | _(none)_ | `com.plantuml.ubrex` -- PlantUML Unicode Bracketed Expression (Ubrex) engine. |
| `Repetition.ts` | `Repetition` | `Repetition` -- a `{1;3-5;7+}` repetition spec: a sorted set of exact counts plus an optional open-ended minimum. |
| `SafeList.ts` | `SafeList` | `SafeList` -- persistent append-only list: each node holds one element (data1) or a block (data2); `size` is the cumulative chain size. |
| `TextNavigator.ts` | `CharSequence`, `csLength`, `csCharAt`, `TextNavigator` | `TextNavigator` -- a mutable window over a char sequence, optionally read backwards (look-behind). |
| `UMatcher.ts` | `UMatcher`, `umatcherFindFirstValueByKey` | `UMatcher` -- matcher facade over a ubrex pattern. |
| `UnicodeBracketedExpression.ts` | `UnicodeBracketedExpression` | `UnicodeBracketedExpression` -- a compiled ubrex. |

## `src/core/ubrex/builder/`

| Module | Exports | Purpose |
|---|---|---|
| `UBrexConcat.ts` | `UBrexConcat` | `UBrexConcat` -- sequence of parts. |
| `UBrexLeaf.ts` | `UBrexLeaf` | `UBrexLeaf` -- a part parsed from one ubrex definition string. |
| `UBrexNamed.ts` | `UBrexNamed` | `UBrexNamed` -- names a part's captures. |
| `UBrexOneOrMore.ts` | `UBrexOneOrMore` | `UBrexOneOrMore` -- wraps a part in `ChallengeOneOrMore`. |
| `UBrexOptional.ts` | `UBrexOptional` | `UBrexOptional` -- wraps a part in `ChallengeOptional`. |
| `UBrexOr.ts` | `UBrexOr` | `UBrexOr` -- alternatives. |
| `UBrexPart.ts` | `UBrexPart` | `UBrexPart` -- a composable ubrex fragment wrapping one {@link Challenge}. |
| `UBrexUpto.ts` | `UBrexUpto` | `UBrexUpto` -- `what` one or more times, up to (and including) `stop`. |
| `UBrexZeroOrMore.ts` | `UBrexZeroOrMore` | `UBrexZeroOrMore` -- wraps a part in `ChallengeZeroOrMore`. |

## `src/core/url/`

| Module | Exports | Purpose |
|---|---|---|
| `Check.ts` | `Check` | Check — the url-package junit-mode flag: once `goJunit()` is called, `Url#getCoords` treats an empty visibility box as a hard error instead of silently emitting a degenerate `0,0,0,0` link region. |
| `inline-links.ts` | `resolveInlineLinks` | Inline `[[url label]]` hyperlink-token resolution (`UrlBuilder`/ `CommandCreoleUrl`) -- originally split out of `parse-helpers- strings.ts` purely to stay under the project's 500-line cap, then moved here (add3 T0b, D9) to the shared url se |
| `UbrexUrlBuilder.ts` | `UMatchNone`, `UbrexUrlBuilder` | UbrexUrlBuilder -- the ubrex-based sibling of {@link UrlBuilder}: parses the PlantUML `[[...]]` hyperlink syntax into a {@link Url}. |
| `Url.ts` | `Url`, `eventuallyRemoveStartingAndEndingDoubleQuote` |  |
| `UrlBuilder.ts` | `transform`, `URL_KEY`, `getRegexp`, `MANDATORY`, `OPTIONAL`, `UrlBuilder` |  |
| `UrlMode.ts` | `UrlMode` | UrlMode — how `UrlBuilder#getUrl` matches its patterns against the input: `STRICT` requires the whole string to be a `[[...]]` form (`Matcher#matches`), `ANYWHERE` accepts one embedded anywhere in the string (`Matcher#find`). |

## `src/core/utils/`

| Module | Exports | Purpose |
|---|---|---|
| `BlocLines.ts` | `isSpaceOrTab`, `nbStartingSpace`, `BlocLines` | `BlocLines`: the lines one command spans, immutable (every "mutator" answers a fresh copy). |
| `CharHidder.ts` | `CharHidder` | CharHidder — the '~' tile escape: `~X` (where X is a creole-active character) and `\~` are remapped into the Unicode private-use area (U+E000 + charCode) by {@link CharHidder.hide} so the creole layer never sees them as markup, then restore |
| `CharInspector.ts` | `CharInspector` | `CharInspector`: a cursor over a block's characters, one `peek`/`jump` at a time. |
| `CharInspectorImpl.ts` | `CharInspectorImpl` | `CharInspectorImpl`: walks a `BlocLines` line by line over each line's trimmed text, skipping empty lines on `jump`. |
| `i18n-bundles.ts` | `I18N_BUNDLES` | The eight `i18n*.properties` bundles `I18n.getLocalizedValue` reads through `ResourceBundle.getBundle("i18n", …)`, keyed by bundle suffix (`''` is the root bundle `i18n.properties`). |
| `I18n.ts` | `forLanguageTag`, `getCandidateLocales`, `getLocalizedValue`, `I18n` | `I18n`: a localized value from the `i18n*.properties` bundles (`i18n-bundles.ts`). |
| `I18nTimeData.ts` | `Locale`, `newLocale`, `dayOfWeekLong`, `dayOfWeekShort`, `monthShort`, `monthLong` | I18nTimeData — generated day/month name tables per language. |
| `SignatureUtils.ts` | `SignatureUtils` | SignatureUtils — hex/MD5/SHA-512 digest helpers upstream shares across `UmlSource`, `klimt/shape/UImageSvg`, `version/Version`, `version/ FutureVersion`, `version/PLSSignature` and `version/LicenseInfo`. |

## `src/core/warning/`

| Module | Exports | Purpose |
|---|---|---|
| `Warning.ts` | `Warning` | Warning — an immutable, possibly multi-line diagnostic message with value equality (two `Warning`s built from the same lines are equal), matching upstream's `equals`/`hashCode` override. |
| `WarningHandler.ts` | `WarningHandler` |  |

## `src/diagrams/activity/`

| Module | Exports | Purpose |
|---|---|---|
| `action-dispatch.ts` | `tryAction`, `tryPrefixedAction` | action-dispatch -- `CommandActivity3`, the single-line `:label;` activity, split out of `node-dispatch.ts` (500-line cap): the plain form ({@link tryAction}) and the form with the two prefixes it parses and ignores ({@link tryPrefixedAction |
| `activity-box-emoji.ts` | `isIconStereotype`, `EmojiBoxBlocks`, `emojiBoxBlocks`, `EmojiBoxGeometry`, `emojiBoxGeometry`, `emojiBoxBounder`, `EmojiBoxBlock`, `drawEmojiBox` | `FtileBoxEmoji`: the box `:<:emoji:> text; <<icon>>` draws instead of `FtileBox` -- no outline, the emoji block and the name block side by side, `MARGIN` apart. |
| `activity-box-theme.ts` | `activityBucketOf`, `withActivityBox`, `boxFontConfiguration`, `boxPadding`, `boxShadowing`, `boxDash`, `boxPaintExtras` | The one merged `Style` of a stereotyped box (`FtileBox.create`, `FtileBox.java:138-146`), as the theme its sizer and its renderer both read (mission ubt, T1b, D3). |
| `activity-composite-theme.ts` | `compositeStyleOf`, `withCompositeStyle` | A group frame's ONE merged style (`CommandPartition3.executeArg`, `CommandPartition3.java:160-161`), as the theme its sizer and its renderer both read. |
| `activity-creole-sheet.ts` | `klimtStringBounder`, `activityFontConfiguration`, `buildActionTextBlock`, `actionBoxDimension`, `drawActionTextBlock`, `boxStroke`, `renderActionLabel`, `buildNoteTextBlock`, `noteTextBlockDimension`, `renderNoteLabel` | activity-creole-sheet -- every action and note label drawn through the REAL `SheetBuilder -> SheetBlock1 -> SheetBlock2 -> stripes/atoms` pipeline upstream builds them with: `FtileBox.java:178-181` for the action box (`new SheetBlock2(new S |
| `activity-diamond-theme.ts` | `withActivityDiamond`, `diamondFontConfiguration`, `withActivityArrow`, `arrowFontConfiguration`, `withActivityDocumentArrow` | The one merged `Style` of an `if`/`while`/`repeat` diamond (`FtileFactoryDelegatorIf.java:79-80`), as the theme its sizer and its renderer both read (aar-T6b), the way `activity-box-theme.ts#withActivityBox` does it for a box. |
| `activity-draw-extent.ts` | `ActivityDrawExtent`, `withActivityDrawExtent`, `reportActivityDrawExtent` | activity-draw-extent -- the `SvgGraphics#ensureVisible` fold of every `TextBlock` an activity render draws into a throwaway graphic. |
| `activity-edge-look.ts` | `LineStroke`, `EdgeLook`, `defaultEdgeLook` | The colours and stroke an activity edge is drawn with when no inline `-[#color]->` replaces them. |
| `activity-geometry.types.ts` | `ActivityNodeGeo`, `CompositeUSymbol`, `ActivityEdgeGeo`, `SwimlaneGeo`, `SwimlaneBandGeo`, `SwimlaneDividerY`, `ActivityGeometry` | Shared geometry types for the activity diagram layout engine. |
| `activity-layout-constants.ts` | `NODE_MARGIN_Y`, `NODE_MARGIN_X`, `SEQUENTIAL_ASSEMBLY_GAP`, `START_STOP_RADIUS`, `STOP_OUTER_RADIUS`, `STOP_INNER_DELTA`, `END_OUTER_RADIUS`, `END_CROSS_THICKNESS`, `NOTE_MARGIN_X1`, `NOTE_MARGIN_X2`, `NOTE_CORNER_SIZE`, `NOTE_SPIKE_DELTA`, `NOTE_MARGIN_Y`, `NOTE_OPALE_GAP`, `BAR_HEIGHT`, `THIN_SPLIT_HEIGHT`, `JOIN_LABEL_MARGIN`, `PARALLEL_X_MARGIN`, `SPACE_AROUND_BLACK_BAR`, `DIAMOND_MIN`, `DIAMOND_LABEL_PAD`, `RECENTRED_PAD`, `RECENTRED_ENLARGE`, `ACTIVITY_DOCUMENT_MARGIN`, `DocumentMargin`, `activityDocumentMargin`, `documentMarginTheme`, `SVG_CANVAS_CEIL` | Layout constants for the activity diagram layout engine. |
| `activity-node-urls.ts` | `wrapUrlRuns` | `FtileWithUrl#drawU` over the activity node stream: `ug.startUrl(url)`, the wrapped tile's own drawing, `ug.closeUrl()` -- every node a walker marked with the same `url` (`layout/tile-coordinates.ts#markUrl`) lands inside ONE `<a>`. |
| `activity-rainbow.ts` | `WormCopy`, `EdgeDrawPlan`, `withSeparationSpace`, `separationSpaceOf`, `withColorArrowSeparationSpace`, `planEdgeDraw` | The worm copies an activity edge is drawn as: one for a plain arrow, one per `;` member for a rainbow `-[#red;#blue]->`. |
| `activity-renderer-bars.ts` | `renderBar`, `renderSplitLine` | Fork/split bar rendering, split out of `activity-renderer-shapes.ts` to keep that file (already over the 500-line cap before this mission) from growing further (mission `activity-parallel-connectors`, T3, README "Push forward" -- "equivalen |
| `activity-renderer-composite-symbols.ts` | `CompositeInk`, `TitleDim`, `compositeSymbolTitleOrigin`, `drawCompositeSymbol` | The three non-frame container symbols `FtileGroup#drawU` can draw (`type.asBig(name, align, TextBlockUtils.empty(0, 0), ...)`, `ftile/vcompact/FtileGroup.java:216-219`): `package` -> `USymbolFolder`, `card` -> `USymbolCard`, `rectangle` -> |
| `activity-renderer-composite.ts` | `compositeTitleWidth`, `compositeTitleDimension`, `renderComposite` | `group`/`partition` frame rendering (`USymbolFrame#asBig`, `decoration/symbol/USymbolFrame.java:136-170`, called by `FtileGroup#drawU`, `ftile/vcompact/FtileGroup.java:209-227` -- `USymbols.PARTITION`/`USymbols.GROUP` are both a bare `USymb |
| `activity-renderer-if-shapes.ts` | `renderIfMerge`, `renderDiamond`, `renderIfLabel`, `renderHexagonPolygon`, `renderDiamondSquarePolygon`, `renderIfSplitShape`, `renderHexagonOwnLabel`, `diamondColors` | `if-merge` and `if-label` node renderers (mission `activity-if-tile-port`, D2/D3). |
| `activity-renderer-note-shapes.ts` | `noteFillOf`, `noteLineOf`, `noteLineThickness`, `noteFoldPath`, `noteBodyNormal`, `zeroArc`, `noteBodySpikeRight`, `noteBodySpikeLeft` | Note-body polygon primitives -- split out of `activity-renderer- shapes.ts` (500-line cap, add3-T3d) purely mechanically: no behavior change, every function moved verbatim. |
| `activity-renderer-shapes.ts` | `renderStart`, `renderStop`, `renderEnd`, `renderSpot`, `renderDiamond`, `ASCENT_FRACTION`, `centeredFirstBaselineY`, `ActivityColors`, `actColors`, `actionFillOf`, `actionBorderOf`, `renderAction`, `renderNote`, `renderNode` | Activity node-shape rendering: per-shape SVG emitters (start/stop/end, action -- plain or `BoxStyle`d, `activity-renderer-signal-shapes.ts` --, bar, diamond, hexagon, note) plus the renderNode dispatcher and shared label/color helpers. |
| `activity-renderer-signal-shapes.ts` | `renderBoxStyleAction` | SDL/UML box styles (`:label; <<input>>` etc.): an `FtileBox` whose outline is `boxStyle.drawMe(ug, widthTotal, heightTotal, shadowing, roundCorner)` (`FtileBox.java:222`) instead of the PLAIN rounded rectangle, with the label drawn through |
| `activity-renderer-swimlanes.ts` | `renderSwimlaneChrome`, `renderSwimlaneTitles` | Swimlane chrome: dividers, the transparent title band, and the floating per-lane titles. |
| `activity-renderer-terminals.ts` | `renderStart`, `renderStop`, `orderedLine`, `renderEnd`, `renderSpot`, `renderNodesDispatchingGotos` | Terminal-circle renderers: `start`/`stop`/`kill`/`end`, plus the `spot` connector (mission add2-T2g). |
| `activity-scoped-colors.ts` | `svgBack`, `inlineBack`, `fontConfigurationColor`, `scopedBack`, `scopedLine`, `activityBoxLine`, `arrowLineColor`, `activityArrowHeadColor`, `stereotypeBack`, `stereotypeLine`, `stereotypeFont`, `withStereotypeFont`, `withInlineBoxColors` | What the activity readers take from `theme.colors.elements` per element: T2a's resolved `BackGroundColor` (D2) and the stereotype tier above it (`withTOBECHANGED`, `FtileBox.java:146`, re-signed at +1000, `StyleLoader.java:178-186`). |
| `activity-shadow.ts` | `activityShadowFilterDef`, `activityShadowFilter`, `activityShadowingOf`, `anyShadowed`, `noteShadowFilter` | activity-shadow.ts -- the drop-shadow `<filter>` a shadowed action box references. |
| `activity-spot-glyph-data.ts` | `ActivitySpotLetter`, `SPOT_REFERENCE_CX`, `SPOT_REFERENCE_CY`, `SPOT_GLYPH_D`, `CAPTURED_SPOT_LETTERS` | Glyph outline `d` data for the `circle,spot` connector's single character (`(A)`, `#blue:(B)`, ...) -- captured verbatim from the jar's own SVG output, the SAME scraping method `class-badge-glyph-data.ts` documents (its own module doc comme |
| `activity-spot-glyph.ts` | `spotGlyphPath`, `SPOT_TEXT_FALLBACK_NOTE` | Translates {@link SPOT_GLYPH_D}'s reference-position outline to an arbitrary spot centre -- the SAME per-token `(x, y, x, y, ...)` shift `class-badge.ts#badgeGlyphPath` uses for its own captured table (every command this letter set emits, ` |
| `activity-string-bounder.ts` | `withActivityMeasurer`, `activityMeasurer` | activity-string-bounder -- the ONE `StringBounder` an activity render measures with, layout and draw alike. |
| `activity-style-defaults-swimlane.ts` | `SWIMLANE_BORDER_COLOR`, `SWIMLANE_TITLE_FONT_COLOR`, `swimlaneBorderColor`, `swimlaneTitleFontColor`, `swimlaneBorderThickness`, `swimlaneTitleFontSize`, `swimlaneHeaderBackground` | The swimlane title/border style resolvers, split out of `activity-style-defaults.ts` (mission `activity-divergence-drive`, T2c) -- that module was 486 lines before the `fonebe-54-save009` arrow-thickness fix pushed it to 510, over this proj |
| `activity-style-defaults.ts` | `ActivitySName`, `bucketKey`, `ACTIVITY_FONT_SIZE`, `DIAMOND_FONT_SIZE`, `ARROW_FONT_SIZE`, `SWIMLANE_FONT_SIZE`, `NOTE_FONT_SIZE`, `swimlaneFontSize`, `activityFontSize`, `ARROW_LINE_THICKNESS`, `COMPOSITE_LINE_THICKNESS`, `CIRCLE_LINE_THICKNESS`, `CIRCLE_END_LINE_THICKNESS`, `SWIMLANE_LINE_THICKNESS`, `NOTE_LINE_THICKNESS`, `ELEMENT_LINE_THICKNESS`, `activityLineThickness`, `swimlaneLineThickness`, `ACTIVITY_ROUND_CORNER`, `ROOT_ROUND_CORNER`, `activityRoundCorner`, `ACTIVITY_PADDING`, `ROOT_PADDING`, `activityPadding`, `activityBoxHeight`, `CIRCLE_INK`, `ACTIVITY_BAR_FILL`, `SWIMLANE_BORDER_COLOR`, `SWIMLANE_TITLE_FONT_COLOR`, `swimlaneBorderColor`, `swimlaneTitleFontColor`, `swimlaneBorderThickness`, `swimlaneTitleFontSize`, `swimlaneHeaderBackground`, `resolveSolidBucketColor`, `activityArrowHeadColor` | The `activityDiagram { }` style-default table and its resolvers (mission `activity-style-defaults`, T2). |
| `activity-text-placement.ts` | `measureLineWidth` | Render-time line width for the activity renderer (mission `activity-min-box-width`, T5, D2). |
| `activity-text-sheet-diamond.ts` | `hexagonAsStencil`, `diamondTestBlock`, `DiamondLabelBox`, `renderDiamondTestLabel`, `IfLabelNode`, `ifLabelFontSize`, `ifLabelBlock` | activity-text-sheet-diamond -- a condition's own test label, drawn as the `SheetBlock2` `ConditionalBuilder#getShape1` builds (`vcompact/cond/ConditionalBuilder.java:240-247`): a `CreoleMode.FULL` Sheet at the diamond style's font and align |
| `activity-text-sheet.ts` | `styleFontConfiguration`, `activityTextFontConfiguration`, `ActivityDisplayParams`, `activityDisplayBlock`, `activitySheet`, `withBackColorFilters`, `drawActivityTextBlock` | activity-text-sheet -- every activity label that is NOT an action or note body, drawn through the creole `TextBlock` upstream builds it as: `Display#create0`'s `getCreole` (`Display.java:692-701`, ported at `core/klimt/creole/DisplayCreole. |
| `activity-text-style.ts` | `activityMinimumWidth`, `activityWrapWidth`, `ACTIVITY_FONT_COLOR`, `activityFontColor`, `activityHorizontalAlignment`, `activityNoteHorizontalAlignment`, `activityFontFamily`, `activityHyperlinkColor`, `linkStyleFields` | The unconsumed activity box-width, font-colour and horizontal-alignment resolvers (mission `activity-min-box-width`, T1, D1/D2/D3). |
| `activity-title-compress-ug.ts` | `withTitleShapeDeltas` | Draws a frame title block with each shape moved by its own compression delta: the draw-side half of `UGraphicCompressOnXorY#draw`, which translates every non-line shape by `ct()` of its own anchor (`klimt/compress/UGraphicCompressOnXorY.jav |
| `activity-warnings.ts` | `withSkinParamWarnings`, `activityWarnings`, `withWarningBanner` | The activity diagram's warning channel and its banner (add4-T2e, WARN-BANNER). |
| `arrows-regular.ts` | `ArrowDir`, `arrowHeadPoints`, `arrowHeadPointsTriangle`, `arrowHeadPointsFor`, `arrowHeadExtents`, `arrowDirection` | `ArrowsRegular`/`ArrowsTriangle` — the activity-diagram arrowhead decorations, selected on `skinparam style strictuml` (D4). |
| `ast-note.ts` | `ActivityNote` | The activity note node, split out of `ast.ts` (500-line cap, dss T4a); `ast.ts` re-exports it. |
| `ast.ts` | `ActivityNote`, `ActivityAction`, `ActivityStart`, `ActivityStop`, `ActivityEnd`, `ActivityKill`, `ActivityDetach`, `ActivityBreak`, `ActivityArrowLabel`, `ActivityBackward`, `ActivitySpot`, `ActivityLabel`, `ActivityGoto`, `ActivityElseIf`, `ActivityIf`, `ActivityWhile`, `ActivityRepeat`, `ActivityFork`, `ActivitySplit`, `ActivitySwitchCase`, `ActivitySwitch`, `ActivityGroup`, `ActivityNode`, `ActivityDiagramAST` | AST type definitions for PlantUML activity diagrams (new syntax). |
| `dispatch-arrow-long.ts` | `singleLineArrowLabel`, `tryArrowLong` | dispatch-arrow-long -- `CommandArrowLong3`, the multi-line arrow label: `->` (or `-[#red]->`) followed by label text with NO closing `;` on that line opens a block that ends at the first later line ending in `;`. |
| `dispatch-common-commands.ts` | `tryAnnotation`, `trySprite`, `tryScale`, `tryPragma`, `RE_PAGE`, `RE_FOOTBOX_IGNORED`, `RE_HIDE_SHOW_BY_GENDER`, `RE_LINK3`, `tryIgnoredCommonCommand`, `tryLink3` | The "tried last, right before the unknown-line fallback" common-command handlers (title/sprite/scale/pragma) -- split out of `node-dispatch.ts` (D12/T1p-b) purely to keep that file under the project's 500-line cap (it was already at the exa |
| `dispatch-multiline-body.ts` | `removeEmptyColumns`, `MultilineActionBody`, `readMultilineActionBody` | dispatch-multiline-body -- the BlocLines half of upstream's multi-line activity command (`CommandActivityLong3#executeNow`, `activitydiagram3/command/CommandActivityLong3.java:120-142`). |
| `dispatch-newline-sentinels.ts` | `displayWithNewlines` | The activity label line splitter (`Display#getWithNewlines`), split into its own file purely to keep `dispatch-support.ts`/`node-dispatch.ts` under the project's 500-line cap. |
| `dispatch-note-patterns.ts` | `RE_NOTE_SINGLE`, `RE_NOTE_MULTI`, `defaultLeftPosition`, `RE_NOTE_END` | The note commands' line shapes and their position default, split out of `dispatch-support.ts` (500-line cap, dss T4a). |
| `dispatch-paren-arrow.ts` | `parenArrowText`, `parenArrowStyle` | The `( )` link decorations of `backward`, `elseif` and `else`: `\(`, an optional `->` \| `STYLE_COLORS_MULTIPLES` arrow leaf, then the text `(.*?)`, `\)` -- the arrow is no part of the label (aar-T2a/T3a). |
| `dispatch-stereogroup.ts` | `deprecatedColorWarning`, `deprecatedRepeatColorWarning`, `splitExp4`, `ignoredLeadingColorWarning`, `stereogroupStereotype`, `stereogroupLabels`, `stereotypesSpread`, `stereogroupBackColor`, `stereogroupLineColor`, `stereogroupTextColor`, `innerColorsSpread`, `backColorSpread`, `RE_TERMINAL`, `RE_REPEAT_STEREOGROUP` | dispatch-stereogroup -- the single `stereotype` an activity keeps from its trailing stereogroup (`<<a>> <<b>>`), split out of `dispatch-support.ts` (500-line cap). |
| `dispatch-support.ts` | `RE_ACTION`, `RE_ACTION_CLOSE`, `RE_ACTIVITY_LIST`, `RE_BACKWARD`, `RE_BACKWARD_HEAD`, `RE_IF`, `RE_IF4`, `RE_IF_LEGACY`, `RE_ELSEIF`, `RE_ELSE`, `RE_ELSE_LEGACY`, `RE_ENDIF`, `RE_SWITCH`, `RE_CASE`, `RE_ENDSWITCH`, `RE_GROUP_OPEN`, `RE_CLOSE_GROUP`, `RE_CLOSE_GROUP_LEGACY`, `RE_WHILE`, `RE_ENDWHILE`, `RE_ARROW_LABEL`, `RE_REPEATWHILE`, `RE_ARROW_LONG`, `RE_ARROW_LONG_END`, `RE_REPEAT_HEAD`, `RE_REPEAT_INLINE_TERMINATOR`, `RE_PRAGMA`, `StopKeywords`, `matchesStopKeyword`, `ParseContext`, `setCurrentSwimlane`, `positionSpread`, `swimlaneSpread`, `ParseResult`, `ParseOutcome`, `isRefusal`, `DispatchResult`, `LineHandler`, `tryAssumeTransparent` | Shared regex constants, stop-keyword matching, and the mutable parse context/result shapes for the activity diagram recursive-descent parser. |
| `group-dispatch.ts` | `tryOpenGroup` | `partition\|package\|rectangle\|card\|group NAME { ... |
| `if-dispatch.ts` | `stripTrailingSemi`, `unescapeLabel`, `unescapeLabelNewlines`, `tryIf` | `if / elseif / else / endif` dispatch for the activity diagram parser. |
| `if-header.ts` | `IfHeader`, `matchIfHeader` | if-header -- the `if` opener line, split out of `if-dispatch.ts` (500-line cap): `CommandIf4`, `CommandIf2`, `CommandIfLegacy1`, each with the exp4 colour upstream parses and only warns about (443598c29ce). |
| `index.ts` | `ActivityPluginGeometry`, `hasActivityChrome`, `activityPlugin` | Activity diagram plugin — wires together parser, layout, and renderer for use with the DiagramRegistry dispatcher. |
| `label-newlines.ts` | `unescapeLabelNewlines`, `unescapeLabel` | The `\n` / `\t` / `\\` escapes of a captured activity label, the slice of `Display.getWithNewlines` (`Display.java:262-345`) the activity commands' labels reach. |
| `list-backward-dispatch.ts` | `nodeListContainsBreak`, `pushParsedNode`, `tryActivityList`, `tryBackward`, `tryCircleSpot`, `tryLabel`, `tryGoto` | `* label` / `- label` list-item activities (M1) and `backward:LABEL;` (M3) dispatch. |
| `node-dispatch.ts` | `readMultilineActionBody`, `MultilineActionBody`, `parseNodes` | Core recursive-descent line dispatch (mission G0b/T6: split out of parser.ts to stay under the 500-line file cap; behavior change limited to the annotation-matcher wiring in `tryAnnotation` below). |
| `note-dispatch.ts` | `tryNoteSingle`, `tryNoteMulti`, `redirectNoteOntoSwitch`, `redirectNoteOntoGroup`, `redirectNoteOntoWhile` | The two note line-shapes of `node-dispatch.ts`'s dispatch chain (`CommandNote3`/`CommandNoteLong3`), moved verbatim into a sibling module when add4-T1c's colour capture would have taken that file past the 500-line cap (mission convention: a |
| `parallel-dispatch.ts` | `tryFork`, `trySplit` | `fork` / `fork again` / `end fork` and `split` / `split again` / `end split` dispatch for the activity diagram parser. |
| `parser.ts` | `parseActivity` | Parser for PlantUML activity diagrams (new syntax). |
| `renderer.ts` | `renderActivity` | Activity diagram SVG renderer. |
| `repeat-dispatch.ts` | `tryRepeat` | `repeat` / `repeat while` dispatch, split out of `node-dispatch.ts` (500-line cap) with the `<<#color>>` reads of `CommandRepeat3` and `CommandRepeatWhile3` added. |
| `swimlane-dispatch.ts` | `SwimlaneArgs`, `trySwimlane`, `matchSwimlane2`, `trySwimlane2`, `isSwimlaneLine` | The lane commands of the activity diagram (swk D1, issue #231). |
| `swimlane-strategy.ts` | `SwimlaneStrategy`, `SWIMLANE_AT_START_MESSAGE`, `manageSwimlaneStrategy`, `enterSwimlane`, `isInstructionHandler` | Upstream's one-way swimlane gate: the first thing added to the diagram decides whether lanes are still legal. |
| `switch-dispatch.ts` | `extractLeadingCaseNotes`, `tryOpenSwitch` | `switch (test) / case (v) / endswitch` dispatch (mission ubrr-T10 M2). |
| `worm-mutation.ts` | `WormPoint`, `WormTranslate`, `WormMutation`, `getDirectionsCode`, `createWormMutation`, `moveFirstPoint`, `moveLastPoint` | `WormMutation` and the two `Worm` end-point moves a rainbow arrow is drawn with: each extra colour is the worm shifted sideways by one `mutation` step. |

## `src/diagrams/activity-legacy/`

| Module | Exports | Purpose |
|---|---|---|
| `activity-legacy-elk-adapter.ts` | `ActivityLegacyElkAdapter` | `ElkDiagramAdapter` over the legacy activity engine (lae D1, #158). |
| `activity-legacy-elk-cluster.ts` | `elkClusterHeader`, `elkClusterStyle`, `elkClusterStyleForMagneticBorder`, `elkClusterBackColor`, `elkPackageTitleAlignment` | The cluster half of {@link ActivityLegacyElkAdapter} (lae T2b): what `MyElkCluster` and the maker's group walk read off a legacy activity group. |
| `activity-legacy-font-param.ts` | `arrowFontConfiguration` | `FontConfiguration.create(skinParam, FontParam.ARROW, null)` for the legacy activity engine: the skin-parameter font (not the style one) the ELK maker gives a link's quantifier and role (`CucaDiagramFileMakerElk.java:257`, `:272`). |
| `activity-legacy-skin-param.ts` | `SkinParamSource`, `SkinParam`, `ActivityLegacySkinParam` | The legacy activity engine's `SkinParam` -- the slice of upstream's `skin/SkinParam.java` an `ActivityDiagram` reaches through `TitledDiagram#getSkinParam()`: the `ISkinSimple` members the creole sheets read, `getIHtmlColorSet`, the rank di |
| `ActivityDiagram.ts` | `ActivityDiagram` | `ActivityDiagram`: the legacy (`(*) --> "act"`) activity diagram, a `CucaDiagram` drawn through svek. |
| `ActivityDiagramFactory.ts` | `CommandInput`, `LegacyCommand`, `initCommandsList`, `createEmptyDiagram`, `parseActivityLegacy` | `ActivityDiagramFactory`: the legacy activity diagram's command list, in upstream's order, and `PSystemCommandFactory#createSystem`'s per-line loop over it. |
| `common-commands-1.ts` | `DispatchOutcome`, `addCommonCommands1` | `CommonCommands.addCommonCommands1` as `ActivityDiagramFactory` registers it (second, after `UBrexCommandFootboxIgnored`): the title commands, `addCommonCommands2`, the scale commands and the hides. |
| `ConditionalContext.ts` | `ConditionalContext` |  |
| `index.ts` | `ActivityLegacyLayout`, `activityLegacyPlugin` | Legacy activity diagram plugin (`(*) --> "act"`): `ActivityDiagramFactory` (parse) and the svek DOT and layout (`layout.ts`; `layout-elk.ts` under `!pragma layout elk`); and the render (`renderer.ts`), registered in `registered-plugins.ts`. |
| `layout-elk.ts` | `layoutActivityLegacyElk` | Layout of a legacy activity diagram under `!pragma layout elk` (lae D2, #158): `CucaDiagram#getTextBlock` picks `CucaDiagramFileMakerElk` (`CucaDiagram.java:478-479`), whose `getTextBlock` lays the leaves and groups out with ELK and answers |
| `layout.ts` | `ActivityLegacyTextBlock`, `layoutActivityLegacy` | Layout of a legacy activity diagram: `CucaDiagram#createImage`'s maker choice. |
| `legacy-style-dispatch.ts` | `StyleDispatch`, `createStyleDispatch`, `executeDeclarationsBefore`, `positionOf` | The `skinparam`/`<style>` commands the preprocessor pulled out of the source, executed where they occur. |
| `renderer-document.ts` | `calculateBackColor`, `muteColorMapper`, `calculateMargin` | The document-level reads of `TitledDiagram` for the legacy activity export: the back colour, the colour mapper and the exporter's margin. |
| `renderer.ts` | `ACTIVITY_LEGACY_ROUTE`, `DIAGRAM_TYPE_ACTIVITY`, `ActivityLegacyRenderInput`, `renderActivityLegacy` | Legacy activity export: `TextBlockExporter`'s export of the maker's text block (the core `SvekResult`, or the ELK drawing) on the klimt substrate (the board plugin's shape, `board/index.ts`). |

## `src/diagrams/activity-legacy/command/`

| Module | Exports | Purpose |
|---|---|---|
| `command-link-activity-entity.ts` | `removeQuotes`, `getEntity`, `ubrexGetEntityForIfOnly` | `CommandLinkActivity#getEntity` and `#ubrexGetEntityForIfOnly`, split from `CommandLinkActivity.ts` (D11): which `Entity` one end of a link names, creating the leaf (and, for `in <partition>`, the group) on the way. |
| `command-link-activity-explain.ts` | `notNull`, `describeSource`, `describeTarget`, `describeDirection`, `explainArg` | `CommandLinkActivity#explainArg` and the `describe*` helpers it calls, split from `CommandLinkActivity.ts` (D11). |
| `CommandFactoryNoteActivity.ts` | `CommandFactoryNoteActivity` | `CommandFactoryNoteActivity`: `note right: text` and the block `note right` ... |
| `CommandLinkActivity.ts` | `CommandLinkActivity` | `CommandLinkActivity`: the legacy activity link, `(*) --> A`, `A --> ===B===`, `--> "label" as C in "lane"`. |
| `CommandLinkLongActivity.ts` | `CommandLinkLongActivity` | `CommandLinkLongActivity`: a link to an activity whose quoted text spans several lines: `(*) --> "Line one` / `line two` / `line three" as code <<stereo>> in P #color`. |
| `UBrexCommandElse.ts` | `UBrexCommandElse` | `UBrexCommandElse`: `else`, which makes the enclosing `if`'s branch the last entity again, so the next link leaves the diamond a second time. |
| `UBrexCommandEndif.ts` | `UBrexCommandEndif` | `UBrexCommandEndif`: `endif` / `end if`, which closes the enclosing `if` (the context goes back to its parent). |
| `UBrexCommandEndPartition.ts` | `UBrexCommandEndPartition` | `UBrexCommandEndPartition`: `}` or `end partition`, which closes the group the last `partition` opened. |
| `UBrexCommandIf.ts` | `UBrexCommandIf` | `UBrexCommandIf`: `[source] [-->] if "test" [as code] [then]`, which opens a branch (a diamond) linked from the source, or from the last activity when none is written. |
| `UBrexCommandPartition.ts` | `UBrexCommandPartition` | `UBrexCommandPartition`: `partition Name [#color] [<<stereo>>] [{]`, which opens a `PACKAGE` group around the following activities. |

## `src/diagrams/activity/ftile/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractFtile.ts` | `FtileStyledSkin`, `AbstractFtile` |  |
| `BoxStyle.ts` | `BoxStyle` |  |
| `FtileGeometry.ts` | `FtileGeometry` |  |
| `Hexagon.ts` | `Hexagon` |  |

## `src/diagrams/activity/ftile/vcompact/`

| Module | Exports | Purpose |
|---|---|---|
| `FloatingNote.ts` | `FloatingNoteSkinParam`, `FloatingNote` | `FloatingNote`: a note drawn on its own, an `Opale` around the note's creole sheet in the `root, element, <sname>, note` style. |

## `src/diagrams/activity/ftile/vertical/`

| Module | Exports | Purpose |
|---|---|---|
| `FtileBox.ts` | `FtileBoxSkin`, `FtileBoxCreateArgs`, `FtileBox` |  |
| `FtileBoxOld.ts` | `FtileBoxOld` |  |
| `FtileCircleStart.ts` | `FtileCircleStart` |  |
| `FtileDiamond.ts` | `FtileDiamondLabels`, `FtileDiamond` |  |
| `FtileDiamondWIP.ts` | `FtileDiamondWIPArgs`, `FtileDiamondWIP` |  |

## `src/diagrams/activity/layout/`

| Module | Exports | Purpose |
|---|---|---|
| `assign-coordinates-full.ts` | `AssignCoordinatesResult`, `AssignCoordinatesInput`, `assignCoordinatesFull` | `assignCoordinatesFull` -- `assignCoordinates`'s own result (`tile-coordinates.ts`) plus the compression side-channel mission `activity-klimt-compress` T3/T4/T5 need: the reservations the if/while walkers and `placeSwimlanes` emit, and the |
| `canvas-origin-frame-tab.ts` | `extendForFrameTab` | The ink of a `USymbolFrame`'s title-tab underline in the canvas scan. |
| `canvas-origin-fudge.ts` | `FudgeSubject`, `ShapeFudge`, `RECT_FUDGE`, `POLYGON_FUDGE_X`, `NO_FUDGE`, `isInkless`, `fudgeX`, `fudgeY`, `nodeFudge` | The per-shape `LimitFinder` fudge table (`klimt/drawing/LimitFinder.java: 133-188`), split out of `canvas-origin.ts` (add4-T3c) to keep that file under the 500-line hook; see that module's doc for the mechanism. |
| `canvas-origin-group-ink.ts` | `groupInnerInkMaxX` | add4-T3c: `FtileGroup#getInnerMinMax` (`ftile/vcompact/FtileGroup.java: 150-158`) -- the frame replays its inner tile's `drawU` through a `LimitFinder` (wrapped in a fresh `UGraphicForSnake`, so the inner snakes merge and lose touching end |
| `canvas-origin-shift.ts` | `ShiftableGeometry`, `shiftAll` | The canvas-origin translate `canvas-origin.ts#finalizeGeometry` applies once it has the shift -- split out of `canvas-origin.ts` (add4-T2e) only to keep that file under the 500-line hook. |
| `canvas-origin-text-ink.ts` | `SPLIT_LINE_KINDS`, `extendForIfLabelText`, `extendForIfOwnLabelText`, `extendForLaneDivider`, `extendForEdgeLabelText`, `extendForEmojiBox` | b3/T3a (`activity-divergence-drive-2` batch 3): three `canvas-origin.ts` ink-scan corrections (families A/P/Q) split into their own sibling module purely to keep `canvas-origin.ts` under the 500-line hook (mission convention, "a sibling mod |
| `canvas-origin.ts` | `MutableInkBounds`, `edgeInkX`, `InkSource`, `inkBoundsOf`, `FinalizeInput`, `FinalizedGeometry`, `finalizeGeometry` | Canvas origin (D2, mission `activity-divergence-drive` T1a): ports `Recentred` + the document margin + `LimitFinder` -- replaces the flat `LAYOUT_MARGIN` `assign-coordinates-full.ts#computeBounds` used to add on top of its own maxX/maxY. |
| `conditional-builder-arrows.ts` | `instructionsOf`, `isEmptyBody`, `leadingArrowLabel`, `withBranchArrowLabels`, `withBranchInColor` | How a branch's leading, trailing and parens arrows read as instructions, labels and colours, split out of `conditional-builder.ts` (500-line cap, dss T4a). |
| `conditional-builder-long.ts` | `buildIfLongHorizontal`, `buildIfLongVertical` | The `elseif`-chain if-builders, split out of `conditional-builder.ts` (hook-enforced 500-line cap; add2 T3i needed the room for ELSEIFIN) -- `FtileIfLongHorizontal.create`'s per-branch hexagon row and `FtileIfLongVertical.create`'s downward |
| `conditional-builder.ts` | `IfBuilder`, `IfLayoutCtx`, `IfBuilderResult`, `ifBuilderOf`, `isMainLaneSmallerThanAllOthers`, `buildIf` | `ConditionalBuilder#create`'s dispatch (`ifBuilderOf`, T1's Q0 note) and all three builders (`buildIf`). |
| `diamond-colors.ts` | `withDiamondColors`, `colorSpread`, `ifDiamondColors`, `whileDiamondColors`, `own`, `repeatDiamondColors`, `diamondStereoBack`, `switchDiamondColors` | The `<<#color>>` fills of a compound's own diamonds, resolved once per tile the way each upstream builder falls back (`Branch#getColor`, `Colors#mergeWith`, `Stereogroup#getHColor`), so the walkers copy a value and never decide. |
| `diamond-labels.ts` | `diamondBackOf`, `emitDiamondLabels`, `emitDiamondOwnLabel` | `emitDiamondLabels` — the shared `if-label` node emission every `GtileDiamondInside` caller needs: one node per side in `sides` whose `labelAt(side)` is non-null, translated into the walk's absolute frame. |
| `diamond-wrap.ts` | `wrappedSpread` | isw-T2-act F5: a diamond's label nodes carry whether their block was built with the style `wrapWidth()` (`DiamondText`, `gtile-diamond-inside.ts`), so the draw rebuilds the block the layout measured. |
| `display-white.ts` | `nonWhiteTest` | `Display#isWhite` (`klimt/creole/Display.java:170-175`) for a parsed condition: no line, or ONE line of only `\s` (Java's `[ \t\n\x0B\f\r]`). |
| `document-margin.ts` | `applyActivityDocumentMargin`, `ActivityDocumentContext`, `activityDocumentContext`, `ActivityExportInput`, `applyActivityScale`, `applyActivityChrome` | document-margin.ts -- T3j (mission `activity-divergence-drive`, journal row 36): `TextBlockExporter#exportTo`'s outer document-margin wrap, composed AFTER chrome (title/legend/caption/header/footer) rather than baked into the body at layout |
| `edge-draw-order.ts` | `passOf`, `lanePassOrder`, `applyEdgeDrawOrder` | Rule (b) of mission `activity-edge-draw-order`: the order in which an activity diagram's edges are DRAWN, when the diagram declares swimlanes. |
| `edge-link-style.ts` | `edgeColorTokens`, `edgeLinkStyle`, `tokensLinkStyle` | The `LinkStyle` of an edge's `CommandArrow3` COLOR group (`edge.color`, e.g. |
| `edge-point-dedupe.ts` | `dedupeAdjacentPoints` |  |
| `hexagon-reservations.ts` | `HEXAGON_HALF_SIZE`, `HEXAGON_RESERVATION_WIDTH`, `Reservation`, `whileHexagonReservation`, `ifElseHexagonReservation` | `UEmpty(5, Hexagon.hexagonHalfSize)` compression reservations — small placeholders upstream draws beside a hexagon/diamond's loop-back elbow so `SlotFinder` never lets the compressor collapse the space an adjacent decoration needs. |
| `merge-rainbow.ts` | `carriesArrowRainbow`, `markMergeIn`, `markMergeOut` |  |
| `snake-merge-worm.ts` | `MergeStrategy`, `wormMerge` | `Worm#merge`'s corner-collapse fixed point (D1, T1b) -- the direction- pattern passes `Snake#merge` (`snake-merge.ts`) runs over a freshly concatenated point list, and nothing else: this module owns no notion of decorations, text, or strate |
| `snake-merge.ts` | `MergedEdges`, `mergeSnakes` | `UGraphicForSnake`'s two-pass connector-merge mechanism (D1, T1b), ported as a pure function over the lane-pass-ordered edge list `assign- coordinates-full.ts` builds AFTER `placeSwimlanes` but BEFORE `compressGeometry` runs: merging reads |
| `snake-text-position.ts` | `SnakeTextAlign`, `arrowHorizontalAlignment`, `directionsCode`, `getTextBlockPosition`, `snakeMaxX` | Pure port of `Snake#getTextBlockPosition` (`activitydiagram3/ftile/Snake.java:244-270`): where an edge label's TOP-LEFT corner is drawn, given the edge's own points and the label's measured dimension. |
| `style-position.ts` | `withStylePosition`, `stylePositionWithin`, `StampedStyle`, `themeAtOpener`, `openerOf`, `openerBuilderTheme` | Which builder a construct's diamonds read (aar-T6b): `if`, `while` and `repeat` keep the style builder current at their opener (`InstructionIf.java:104`, `ActivityDiagram3.java:398`, `InstructionRepeat.java:105`), where a `switch`, a `fork` |
| `swimlane-chrome.ts` | `SwimlaneChrome`, `SWIMLANE_BAND_INSET_X`, `computeSwimlaneChrome`, `bandReservationX` | The swimlane title band and divider Y-range, derived from the placed lane geometry. |
| `swimlane-connection-gate.ts` | `compositeLaneGate`, `nonTranslatableConnectionDrawn`, `childDrawnInLanes`, `childTileDrawn` | The per-lane `Connection` gate every swimlane pass applies to a composite tile's NON-`ConnectionTranslatable` connections, shared by the if-walkers that port it (`walk-if-long-vertical.ts`, `walk-if-long-horizontal.ts`). |
| `swimlane-context.ts` | `SwimlaneContext`, `buildSwimlaneContexts`, `LaneItem`, `LaneEdge`, `LaneExtent`, `measureLaneExtents`, `MeasureSpec`, `markMeasureSpec`, `measureSpecOf`, `specLaneItems`, `SWIMLANE_WIDTH_SAME`, `SWIMLANE_HALF_MISSING_SPACE`, `LaneWidthInput`, `LaneWidth`, `resolveSwimlaneMinWidth`, `computeLaneWidths`, `halfMissingSpace` | Per-lane content-extent measurement and content-fitted swimlane sizing. |
| `swimlane-hline.ts` | `HlineCandidate`, `HlinePayload`, `RoutedHlineMeta`, `RoutedHline`, `routeHline` | Swimlane-aware extent for the `ConnectionHline` closing bar both `FtileIfWithLinks`/`FtileIfLongHorizontal` draw for `ConditionEndStyle .HLINE`: under swimlanes, `Swimlanes#drawWhenSwimlanes` redraws the WHOLE tree once per lane (`Swimlanes |
| `swimlane-lane-origins.ts` | `LaneOrigins`, `DividerReservation`, `LaneSizing`, `computeLaneOrigins` | The per-lane origin loop, split out of `swimlane-placement.ts` (this file's own 500-line hook -- mission `activity-loop-lane-translate` T1, same pure-move precedent as `swimlane-lanes.ts`, whose own header notes why: existing importers stay |
| `swimlane-lanes.ts` | `laneAt`, `laneIn`, `laneOut` | The `laneAt`/`laneIn`/`laneOut` lane-inheritance helpers, split out of `swimlane-placement.ts` (`plans/activity-lane-capture` T2) to keep that file under the 500-line hook. |
| `swimlane-loop-translate-if-links.ts` | `routeIfLinksHThenV`, `routeIfLinksVThenH`, `routeIfLinksVThenHDirect` | `FtileIfWithLinks`'s three translatable cross-swimlane shapes (mission `activity-divergence-drive-3`, T1c), dispatched from `swimlane-loop-translate.ts#routeLoopTranslate`. |
| `swimlane-loop-translate-repeat.ts` | `routeRepeatOut`, `routeRepeatSimple1`, `routeRepeatSimple2`, `routeRepeatComplex1`, `routeRepeatBackward1`, `routeRepeatBackward2` | `repeat`'s four translatable back-edge shapes plus its exit connector (mission `activity-loop-lane-translate`, T3). |
| `swimlane-loop-translate-switch.ts` | `routeSwitchHorizontalThenVertical`, `routeSwitchVerticalThenHorizontal` | `switch`'s two translatable cross-swimlane shapes (mission `activity-divergence-drive-2`, T1p-e), dispatched from `swimlane-loop-translate.ts#routeLoopTranslate`. |
| `swimlane-loop-translate-while.ts` | `routeWhileBack` | `while`'s one translatable back-edge shape (mission `activity-loop-lane-translate`, T2). |
| `swimlane-loop-translate.ts` | `HEXAGON_HALF_SIZE`, `WhileBackLoop`, `RepeatOutLoop`, `RepeatSimple1Loop`, `RepeatSimple2Loop`, `RepeatComplex1Loop`, `SwitchHorizontalThenVerticalCrossLoop`, `SwitchVerticalThenHorizontalCrossLoop`, `RepeatBackward1Loop`, `RepeatBackward2Loop`, `IfLinksHThenVLoop`, `IfLinksVThenHLoop`, `IfLinksVThenHDirectLoop`, `LoopTranslate`, `LoopRouteResult`, `routeLoopTranslate` | D2 (`plans/activity-loop-lane-translate/decisions.md`): the tagged union of quantities each cross-lane loop connector shape needs from its own tile -- `getP1`/`getP2` UNTRANSLATED, plus the widths/heights `calculateDimension()` and the diam |
| `swimlane-measure-edges.ts` | `sameLaneEdges` | The edges `computeDrawingWidths`' per-lane `LimitFinder`s see, split out of `swimlane-placement.ts` (its 500-line hook, add4-T1b). |
| `swimlane-placement.ts` | `laneAt`, `laneIn`, `laneOut`, `EdgeMeta`, `EdgeShape`, `PlacementResult`, `TITLE_ASCENT_FRACTION`, `measureSwimlaneTitlesHeight`, `resolveSwimlaneVertical`, `SwimlaneVertical`, `computeSwimlaneChrome`, `SwimlaneChrome`, `repeatEdgeMeta`, `PlacementInput`, `placeSwimlanes` | Phase two of D1's two-phase split (`plans/activity-swimlane-rendering/decisions.md#d1`): given the per-lane content widths T4's `swimlane-context.ts` computes, assign each lane an absolute origin and shift every node/edge from `tile- coordi |
| `swimlane-reservation-lane.ts` | `pushLaneReservation`, `shiftLaneReservations`, `laneReservationItems` | Lane tags for {@link Reservation}s (add4-T2f, LANE-RESERVATION). |
| `swimlane-title.ts` | `SPECIAL_SWIMLANE_DISPLAY`, `swimlaneTitleBlock`, `swimlaneTitleDimension`, `swimlaneTitleWidth` | A swimlane title as upstream builds it: `Swimlanes#getTitle` (`Swimlanes.java:285-293`) -- `swimlane.getDisplay().create9(fc, LEFT, skinParam, wrap)`, the display's FULL creole Sheet at the swimlane style's font. |
| `swimlane-vertical.ts` | `TitledLane`, `measureSwimlaneTitlesHeight`, `SwimlaneVertical`, `resolveSwimlaneVertical`, `PlacedContent`, `translateContentY` | The swimlane title band's vertical sizing -- split out of `swimlane-placement.ts` (its 500-line hook), re-exported from there. |
| `switch-connection-points.ts` | `HexagonCorners`, `horizontalThenVerticalPoints`, `verticalTopPoints`, `oneLinkVerticalPoints`, `verticalThenHorizontalPoints`, `verticalBottomPoints`, `oneLinkBottomPoints` | Pure same-lane point-array math for the switch connectors, split out of `walk-switch.ts` purely to keep that file under the complexity hook's NLOC/CCN cap -- a direct port of `FtileSwitchWithManyLinks`'s/ `FtileSwitchWithOneLink`'s `Connect |
| `switch-cross-shapes.ts` | `DiamondHalfExtent`, `routeSwitchHorizontalThenVerticalCross`, `SwitchCrossDirection`, `SwitchVerticalThenHorizontalCrossResult`, `routeSwitchVerticalThenHorizontalCross` | Pure geometry for `FtileSwitchWithManyLinks`'s two cross-swimlane connectors (D12, mission `activity-divergence-drive-2` T1p-e). |
| `switch-swimlane-duplicate.ts` | `markBigDiamondDuplicate`, `isBigDiamondDuplicate`, `withoutBigDiamondDuplicateTag` | Marks/reads the "redraw this node once per swimlane" tag T1p-f ports from `FtileSwitchWithDiamonds#drawU`'s `Mode.BIG_DIAMOND` branch (`net/sourceforge/plantuml/activitydiagram3/ftile/vcompact/cond/ FtileSwitchWithDiamonds.java:136-138`): t |
| `tile-coordinates-group.ts` | `collectTouchedLanes`, `walkTileGroup` | `tile-coordinates.ts`'s `'gtile-group'`/`'gtile-partition'` walk -- split into its own sibling file (mission `activity-divergence-drive-3` T3i) purely to keep `tile-coordinates.ts` under the 500-line hook cap; no behavior change, a mechanic |
| `tile-coordinates.ts` | `WalkHints`, `Out`, `pushNode`, `markUrl`, `PushEdgeRouting`, `pushEdge`, `walkTile`, `assignCoordinates` |  |
| `tile-layout-backward.ts` | `extractBackward`, `withBackLabels`, `backwardExitsOnLeft`, `repeatConditionLabels`, `repeatConditionLabelsSquare`, `selectRepeatConditionLabels`, `repeatBackLabels` | Pure AST-level helpers for `FtileRepeat`/`FtileWhile`'s optional `backward:LABEL;` activity, split out of `tile-layout.ts` only to keep that file under the project's 500-line cap (mission `activity- divergence-drive` T3h, push-forward -- th |
| `tile-layout-inlabel.ts` | `PendingInLabel`, `consumeArrowLabel`, `withInLabel`, `withOutLabel`, `applyInLabel`, `applyInColor`, `applyOutColor`, `withEmptyBranchInColor`, `withOutColor`, `applyOutLabel` | T1b pass 2 (`activity-divergence-drive-3`): the generic `-> label;` mechanism, split out of `tile-layout.ts` only to keep that file under the 500-line hook (mission convention, "a sibling module when a file would cross the hook" -- the same |
| `tile-layout-leaves.ts` | `isSimpleLeaf`, `isEarlyLeafKind`, `tileEarlyLeaf`, `tileSimpleLeaf` | `tileNode`'s simple-leaf and early-leaf dispatch, split out of `tile-layout.ts` only to keep that file under the 500-line hook (mission convention, "a sibling module when a file would cross the hook" -- the same reasoning `tile-layout-backw |
| `tile-layout-structural.ts` | `tileNote`, `tileFork`, `tileSplit`, `wrapWhileNotes`, `tileSwitch`, `tileGroup` | `tileFork`/`tileSplit`/`tileSwitch`/`tileGroup` -- split out of `tile-layout.ts` (D12/T1p-b) purely to keep that file under the project's 500-line cap (threading a `pragma` parameter through every `tileX` builder, mirroring `laneOrder`'s ow |
| `tile-layout.ts` | `ActivityGeometry`, `ActivityNodeGeo`, `ActivityEdgeGeo`, `SwimlaneGeo`, `withSwimlane`, `withSwimlaneOut`, `TileNodesResult`, `tileNodes`, `layoutActivity` |  |
| `walk-fork-branches.ts` | `ForkBranchContext`, `computeSplitExtent`, `isInsideForkBody`, `walkForkBranches`, `walkForkOrSplit`, `walkMerge` |  |
| `walk-if-down.ts` | `walkIfDown` | The `'gtile-if-down'` case's full node/edge emission, split out of `tile-coordinates.ts`'s `walkTile` switch (mission `activity-if-tile-port` D5: one walker module per builder, one function per Java `Connection`). |
| `walk-if-long-horizontal.ts` | `walkIfLongHorizontal` | The `'gtile-if-long-horizontal'` case's full node/edge emission, split out of `tile-coordinates.ts`'s `walkTile` switch for the same reason `walk-if-down.ts`/`walk-if-with-links.ts` already are (mission `activity-if-tile-port` D5). |
| `walk-if-long-vertical.ts` | `walkIfLongVertical` | The `'gtile-if-long-vertical'` case's full node/edge emission, split out of `tile-coordinates.ts`'s `walkTile` switch for the same reason `walk-if-long-horizontal.ts`/`walk-if-down.ts` already are (D12/T1p-b). |
| `walk-if-with-links.ts` | `walkIfWithLinks` | The `'gtile-if-with-links'` case's full node/edge emission, split out of `tile-coordinates.ts`'s `walkTile` switch for the same reason `walk-fork-branches.ts`/`walk-while-branch.ts` already are (mission `activity-if-tile-port` D5: one walke |
| `walk-repeat-back-shapes.ts` | `pushRepeatBack` | `repeat`'s three same-lane back-connection point-list shapes (`ConnectionBackSimple1`/`Simple2`/`Complex1#drawU`) plus the dispatcher that picks one and the {@link LoopTranslate} record its cross-lane `drawTranslate` counterpart needs -- sp |
| `walk-repeat-backward.ts` | `pushRepeatBackwardConnections` | `FtileRepeat`'s `ConnectionBackBackward1`/`ConnectionBackBackward2` (`FtileRepeat.java:84,181-187,406-535`), split out of `walk-repeat.ts` only to keep that file under the project's 500-line cap (mission `activity-divergence-drive` T3h -- t |
| `walk-repeat-weldings.ts` | `pushRepeatWeldings` | `FtileFactoryDelegatorRepeat.repeat()`'s own break-weld connections (`:132-165`): the first weld (`i == 0`) runs `asToRight` through the tile's own LEFT-margin rail down into the weld diamond's own `WEST_HOOK`; every SUBSEQUENT weld runs `a |
| `walk-repeat.ts` | `RepeatFrame`, `pushEdgeFlagged`, `walkRepeat` | The `'gtile-repeat'` case's full node/edge emission, split out of `tile-coordinates.ts`'s `walkTile` switch only to keep that already- oversized function (`#lizard forgives`, faithful port of the upstream tile-kind dispatch) from growing fu |
| `walk-switch.ts` | `walkSwitch` | The `'gtile-switch'` case's full node/edge emission, split out of `tile-coordinates.ts`'s `walkTile` switch only to keep that already- oversized function (`#lizard forgives`, faithful port of the upstream tile-kind dispatch) from growing fu |
| `walk-while-backward.ts` | `pushWhileBackwardConnections` | `FtileWhile`'s `ConnectionBackBackward1`/`ConnectionBackBackward2` (`FtileWhile.java:85,154-161,313-408`), split out of `walk-while- branch.ts` only to keep that file under the project's 500-line cap (mission `activity-divergence-drive` T3h |
| `walk-while-branch.ts` | `WhileFrame`, `childHook`, `walkWhile` | The `'gtile-while'` case's node/edge/reservation emission, split out of `tile-coordinates.ts`'s `walkTile` switch to keep that file under the 500-line cap (the `walk-fork-branches.ts` precedent). |
| `walk-while-special.ts` | `whileLaneGate`, `walkWhileSpecialOut`, `pushWhileOutSpecial` | `FtileWhile`'s `specialOut` child and its `ConnectionOutSpecial`, split out of `walk-while-branch.ts` (500-line cap) with the swimlane gate they need. |
| `walk-with-notes.ts` | `walkNoteOpale`, `walkWithNotes` | The `'gtile-with-notes'` case's full node emission, split out of `tile-coordinates.ts`'s `walkTile` switch for the same reason the if-down/if-with-links/switch walkers already are (one walker module per builder) -- that file sits at the pro |

## `src/diagrams/activity/layout/compress/`

| Module | Exports | Purpose |
|---|---|---|
| `compress-geometry.ts` | `CompressInput`, `CompressResult`, `compressGeometry` | `compressGeometry` -- `klimt/compress/CompressionXorYBuilder.java:52-69` and `UGraphicCompressOnXorY.java:86-135`, ported over `ActivityGeometry` instead of a live `UGraphic` redraw (D1). |
| `compression-transform.ts` | `PiecewiseAffineTransform`, `CompressionTransform` | compression-transform.ts — `klimt/compress/PiecewiseAffineTransform.java`, `CompressionTransform.java` (mission `activity-klimt-compress` T2, `decisions.md` D6). |
| `edge-label-anchor.ts` | `EdgeLabelLayout`, `LabelAnchor`, `edgeLabelBlock`, `edgeLabelBlockSize`, `edgeLabelInk`, `edgeLabelDrawnTopLeft`, `edgeLabelLayout`, `labelAnchors`, `labelDrawPoints`, `withLabelShapeDeltas`, `transformAnchors`, `withLabelDeltas` | Edge-label placement through compression (add4-T3a, R2). |
| `frame-title-deltas.ts` | `FrameTitleMove`, `withFrameTitleDeltas` | The per-shape move `UGraphicCompressOnXorY` gives a `USymbolFrame` title drawn as a plain block (`USymbolFrame .java:153-154`): every non-line shape the title draws goes to `ct()` of its own draw point, not rigidly with the frame (`UGraphic |
| `shapes-of-boxes.ts` | `hexagonBox`, `diamondBox`, `conditionBox`, `noteBox`, `boxStyleBox` | `shapes-of.ts`'s pure node-box geometry helpers -- split into their own sibling file (mission `activity-divergence-drive-3` T3i) purely to keep `shapes-of.ts` under the 500-line hook cap; no behavior change, a mechanical extraction of four |
| `shapes-of-emoji.ts` | `emojiBoxShapes` | The compression slots an `<<icon>>` box leaves: every shape `FtileBoxEmoji#drawU` draws under the `SlotFinder` (`klimt/compress/SlotFinder.java:84-160`) -- the emoji's SVG ellipses and paths and the name's `UText`s -- not the node's box. |
| `shapes-of-frame-title.ts` | `TitleDrawnShapes`, `titleDrawnShapes` | The compression slots a `USymbolFrame` title drawn as a plain block leaves (`USymbolFrame.java:153-154`: `title.drawU(ug.apply(new UTranslate(3, 1)))` under the `SlotFinder`): every shape the title block draws, each through `SlotFinder#draw |
| `shapes-of-frame.ts` | `frameTabShape`, `frameTitleShapes`, `plainFrameTitle`, `frameShapes` | The `USymbolFrame#asBig` shapes a `group`/`partition` frame contributes to compression, beyond its own ignored rect (`shapes-of.ts#shapeForNode`): the title-tab underline and the title itself. |
| `shapes-of-hexagon-label.ts` | `ifOwnLabelShapes` | `if-own-label`'s text slots (add4-T3a, HEX-LABEL-SLOT; split out of `shapes-of.ts`, which sits near its 500-line cap). |
| `shapes-of-swimlane-title.ts` | `titleShapes` | The swimlane titles' compression shapes -- split out of `shapes-of.ts` (its 500-line hook) by isw-T2b-ca when the title became the drawn creole block (wrapped by `skinparam swimlaneWrapTitleWidth`). |
| `shapes-of-terminal.ts` | `edgeDecorationVector`, `terminalDecorationVector` | The direction of an edge's END decoration, shared by the renderer (`renderer.ts#renderEdge`'s terminal `arrowTip`) and the compressor's shape adapter (`shapes-of.ts#terminalArrowhead`) so both see the same arrowhead. |
| `shapes-of.ts` | `Reservation`, `CompressShape`, `ShapesOfInput`, `ifLabelTextAnchor`, `shapesOf` | `shapesOf` -- D2's shape adapter. |
| `slot-finder.ts` | `TEXT_LIMIT_SHIFT`, `occupiesOn`, `collectSlots`, `overlaps` | `collectSlots` -- `klimt/compress/SlotFinder.java:70-140`'s `draw` dispatch, ported line for line over the flat `CompressShape[]` `shapesOf` (`shapes-of.ts`) produces (D2). |
| `slot.ts` | `CompressionMode`, `compareSlotByStart`, `Slot`, `SlotSet` | slot.ts — `klimt/compress/Slot.java`, `SlotSet.java`, `CompressionMode.java` (mission `activity-klimt-compress` T2, `decisions.md` D2/D5). |

## `src/diagrams/activity/routing/`

| Module | Exports | Purpose |
|---|---|---|
| `gconnection-horizontal.ts` | `GConnectionHorizontal` |  |
| `gconnection-side-then-vertical-then-side.ts` | `GConnectionSideThenVerticalThenSide` |  |
| `gconnection-vertical-down.ts` | `GConnectionVerticalDown` |  |
| `gconnection.ts` | `GConnection` |  |
| `index.ts` | `GConnection`, `GConnectionVerticalDown`, `GConnectionHorizontal`, `GConnectionSideThenVerticalThenSide` |  |

## `src/diagrams/activity/tiles/`

| Module | Exports | Purpose |
|---|---|---|
| `gtile-action.ts` | `ACTION_TEXT_MIN_HEIGHT`, `floorActionLineHeight`, `ACTIVITY_HR_HEIGHT`, `measurerAdapterOf`, `boxStyleName`, `DELTA_INPUT_OUTPUT`, `boxStyleOutlineX`, `boxStyleShield`, `GtileAction` |  |
| `gtile-break.ts` | `GtileBreak` |  |
| `gtile-diamond-empty.ts` | `GtileDiamondEmpty` |  |
| `gtile-diamond-inside.ts` | `DiamondSide`, `DiamondInsideLabels`, `DiamondConditionTile`, `DiamondText`, `CONDITIONAL_TEXT`, `CREATE_TEXT`, `LabelDim`, `measureSide`, `measureCondition`, `GtileDiamondInside` |  |
| `gtile-diamond-inside2.ts` | `DiamondInside2Side`, `DiamondInside2Labels`, `GtileDiamondInside2` |  |
| `gtile-diamond-square.ts` | `GtileDiamondSquare` |  |
| `gtile-diamond.ts` | `GtileDiamond` |  |
| `gtile-end.ts` | `GtileEnd` |  |
| `gtile-fork.ts` | `GtileFork` |  |
| `gtile-goto.ts` | `GtileGoto`, `markDecoratedSoleChild` |  |
| `gtile-group.ts` | `frameTitleWidth`, `frameTitleDimension`, `frameTitleBlock`, `frameTitleBounder`, `GtileGroupOptions`, `GtileGroup` |  |
| `gtile-if-down.ts` | `GtileIfDown` |  |
| `gtile-if-long-horizontal.ts` | `BranchLayout`, `GtileIfLongHorizontal` |  |
| `gtile-if-long-vertical.ts` | `VerticalInlabel`, `VerticalBranchLayout`, `GtileIfLongVertical` |  |
| `gtile-if-with-links-merge-labels.ts` | `MergeLabels`, `ydeltaForLabels`, `mergeLabelsOf` | The west/east labels of `FtileIfWithLinks`'s merge rhombus (`diamond2`), split out of `gtile-if-with-links.ts` (500-line cap, aar-T6b). |
| `gtile-if-with-links-notes.ts` | `IfOwnNoteGeometry`, `computeIfOwnNoteGeometry` | `FtileIfWithDiamonds`'s own constructor (`:79-111`): processes AT MOST one LEFT and one RIGHT note from the if's own `notes` (any further note on an already-filled side is silently dropped -- `if (opaleLeft != EMPTY) continue;`/`:85-86,96-9 |
| `gtile-if-with-links.ts` | `IfWithLinksBranch`, `IfLinksFlags`, `BranchGeo`, `NudeAndMerge`, `computeNudeAndMerge`, `IfWithLinksCreateOptions`, `GtileIfWithLinks` |  |
| `gtile-label.ts` | `GtileLabel` |  |
| `gtile-merge.ts` | `MERGE_DIAMOND_SIZE`, `GtileMerge` |  |
| `gtile-note.ts` | `OpaleBox`, `IfOwnNote`, `measureIfOwnNote`, `measureOpaleText`, `measureOpaleCreole`, `GtileNote`, `NoteVerticalAlignment`, `GtileNoteOpale` |  |
| `gtile-partition.ts` | `GtilePartition` |  |
| `gtile-repeat-entry.ts` | `GtileRepeatEntry` |  |
| `gtile-repeat.ts` | `RepeatConditionEmpty`, `RepeatConditionTile`, `RepeatBackConnection`, `GtileRepeatContext`, `GtileRepeat` |  |
| `gtile-split.ts` | `GtileSplit` |  |
| `gtile-spot.ts` | `GtileSpot` |  |
| `gtile-start.ts` | `GtileStart` |  |
| `gtile-stop.ts` | `GtileStop` |  |
| `gtile-switch-geometry.ts` | `CaseDim`, `caseDimOf`, `SWITCH_X_SEPARATION`, `SWITCH_SUPP15`, `SWITCH_YDELTA1B`, `leftOf`, `rightOf`, `SwitchMode`, `computeSwitchMode`, `NudeDimensions`, `computeNudeDimensions`, `Ydelta1aParams`, `computeYdelta1a`, `CaseXOffsets`, `computeBigDiamondCaseX`, `computeSmallDiamondCaseX` |  |
| `gtile-switch.ts` | `GtileSwitch` |  |
| `gtile-top-down.ts` | `GtileTopDown` |  |
| `gtile-while.ts` | `GtileWhileContext`, `GtileWhile` |  |
| `gtile-with-notes.ts` | `WithNotesEntry`, `StackedNote`, `NoteStack`, `GtileWithNotes` |  |
| `index.ts` | `GPoint`, `HookName`, `NORTH_HOOK`, `SOUTH_HOOK`, `EAST_HOOK`, `WEST_HOOK`, `NORTH_BORDER`, `SOUTH_BORDER`, `gpoint`, `StringBounder`, `Tile`, `TileLeaf`, `TileComposite` |  |
| `points.ts` | `GPoint`, `NORTH_HOOK`, `SOUTH_HOOK`, `EAST_HOOK`, `WEST_HOOK`, `NORTH_BORDER`, `SOUTH_BORDER`, `HookName`, `gpoint` |  |
| `tile.ts` | `StringBounder`, `DiamondColors`, `Tile`, `TileLeaf`, `TileComposite` |  |

## `src/diagrams/board/`

| Module | Exports | Purpose |
|---|---|---|
| `Activity.ts` | `Activity` | Activity — one column group of a board: its root card (stage 0) and the releases under it, placed on a grid of `PostIt` cells. |
| `BArray.ts` | `BArray` | BArray — the cards of one activity, keyed by `"x;stage"` in a default `HashMap<String, BNode>`. |
| `BNode.ts` | `AtomicInteger`, `BNode` | BNode — one card of a board activity: its label, its stage (the number of `+` that introduced it, 0 for the activity's root) and the column `x` that `computeX` assigns. |
| `board-skin-param.ts` | `SkinParamSource`, `SkinParam` | The board engine's `SkinParam` — the slice of upstream's `skin/SkinParam.java` a `BoardDiagram` reaches through `TitledDiagram#getSkinParam()`: the `ISkinSimple` members the creole sheets read, `getIHtmlColorSet`, and the real style engine' |
| `BoardDiagram.ts` | `BoardDiagram` | BoardDiagram — one `@startboard` block: the activities side by side, each a grid of cards, with a dashed separator under every stage row. |
| `BoardDiagramFactory.ts` | `parseBoard` | `BoardDiagramFactory`: `CommonCommands.addCommonCommands1` first, then `CommandBoardPlus`, then `checkFinalError`. |
| `CardBox.ts` | `CardBox` | CardBox — one board card: a fixed 150×70 shadowed rectangle, black on light gray, and its label as a creole sheet at `(3, 3)`. |
| `index.ts` | `BoardGeometry`, `calculateBackColor`, `muteColorMapper`, `calculateMargin`, `renderBoard`, `boardPlugin` | Board diagram plugin — `BoardDiagramFactory` (parse), then `TextBlockExporter`'s export of `BoardDiagram#getTextBlock` on the klimt substrate: canvas = the text block's `calculateDimension` (BoardDiagram.java:71-84) plus `calculateMargin`, |
| `PostIt.ts` | `PostIt` | PostIt — the grid pitch of a board: every card cell is 170 wide and 90 high. |

## `src/diagrams/board/command/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandBoardPlus.ts` | `BOARD_PLUS_RE`, `applyBoardPlus` | `CommandBoardPlus`: a run of `+` (empty starts an activity), optional spaces, then the label. |

## `src/diagrams/bpm/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractConnectorPuzzle.ts` | `AbstractConnectorPuzzle` |  |
| `bpm-export.ts` | `renderBpm` | `BpmDiagram`'s export: `TitledDiagram`'s `TextBlockExporter` path with no chrome (no annotation command exists in `BpmDiagramFactory`) and no scale (no `scale` command): the warnings banner, the `{root, document}` margin (else `getDefaultMa |
| `BpmBranch.ts` | `BpmBranch` |  |
| `BpmDiagram.ts` | `BpmDiagram` | BpmDiagram — `@startbpm`: the recorded events replay into a grid of lines and columns, three cleaners simplify it, and `GridArray` draws it. |
| `BpmDiagramFactory.ts` | `initCommandsList`, `parseBpm` | `BpmDiagramFactory`: a `PSystemCommandFactory` with exactly the seven BPM commands and no `CommonCommands` (D3, D5), so a blank line, `title`, `skinparam`, `<style>`, `scale` or `sprite` is not a command here. |
| `BpmElement.ts` | `BpmElement` |  |
| `BpmElementType.ts` | `BpmElementType` | BpmElementType — what a `BpmElement` draws. |
| `BpmEvent.ts` | `BpmEvent` | BpmEvent — a marker for one recorded BPM command, replayed by `BpmDiagram#createGrid`. |
| `BpmEventAdd.ts` | `BpmEventAdd` |  |
| `BpmEventGoto.ts` | `BpmEventGoto` |  |
| `BpmEventResume.ts` | `BpmEventResume` |  |
| `Cell.ts` | `Cell` |  |
| `Chain.ts` | `Chain` |  |
| `ChainImpl.ts` | `ChainImpl` |  |
| `CleanerEmptyLine.ts` | `CleanerEmptyLine` |  |
| `CleanerInterleavingLines.ts` | `CleanerInterleavingLines` |  |
| `CleanerMoveBlock.ts` | `CleanerMoveBlock` |  |
| `Col.ts` | `Col` | Col — an identity token for one column of the BPM grid; `Coord` and `ChainImpl` compare it by reference. |
| `CommandDockedEvent.ts` | `CommandDockedEvent` | `CommandDockedEvent`: `:label;`, a docked event box in a new column. |
| `CommandElseBranch.ts` | `CommandElseBranch` | `CommandElseBranch`: `else`, the next arm of the innermost branch. |
| `CommandEndBranch.ts` | `CommandEndBranch` | `CommandEndBranch`: `end branch`, close the innermost branch at its exit merge. |
| `CommandGoto.ts` | `CommandGoto` | `CommandGoto`: `goto id`, connect to `id` and continue on a new line under it. |
| `CommandMerge.ts` | `CommandMerge` | `CommandMerge`: `id:<+>`, a merge diamond in a new column; the regex allows no space before `<+>`. |
| `CommandNewBranch.ts` | `CommandNewBranch` | `CommandNewBranch`: `new branch`, open a branch at an entry merge. |
| `CommandResume.ts` | `CommandResume` | `CommandResume`: `resume id`, continue on a new line under `id`. |
| `ConnectorPuzzle.ts` | `Where`, `WHERE_VALUES`, `toShortString`, `getCoding`, `ConnectorPuzzle` |  |
| `ConnectorPuzzleEmpty.ts` | `ConnectorPuzzleEmpty` |  |
| `Coord.ts` | `Coord` |  |
| `Grid.ts` | `Grid` |  |
| `GridArray.ts` | `GridArray` |  |
| `GridCleaner.ts` | `GridCleaner` |  |
| `index.ts` | `BpmGeometry`, `bpmPlugin` | `BpmDiagramFactory` as a plugin: a `PSystemCommandFactory` on `@startbpm`, typed `BPM` (`BpmDiagramFactory.java:51`), registered at its upstream position right after `ActivityDiagramFactory3` (`PSystemBuilder.java:141`). |
| `Line.ts` | `Line` | Line — an identity token for one row of the BPM grid; `Coord` and `ChainImpl` compare it by reference. |
| `Navigator.ts` | `Navigator` | Navigator — a cursor over a `Chain`. |
| `Navigators.ts` | `Navigators` |  |
| `Placeable.ts` | `BpmSkinParam`, `Placeable` |  |

## `src/diagrams/chart/`

| Module | Exports | Purpose |
|---|---|---|
| `AreaRenderer.ts` | `AreaRendererParams`, `AreaRenderer` | AreaRenderer — each run of present values is a polygon, top then bottom, drawn with no stroke set, so it inherits the outer 1.0; then its top line at 2.0; then labels at `y - 8`. |
| `BarRenderer.ts` | `BarRendererParams`, `BarSlice`, `BarRenderer` | BarRenderer — single, grouped and stacked bars, vertical or horizontal. |
| `CartesianChart.ts` | `CartesianChartFields`, `CartesianChart` | CartesianChart — a bar, line, area or scatter chart once every line is parsed and every implicit value resolved: the categories (1, 2, ..., n when none is given), the value axes fitted to the data, the series as plotted. |
| `chart-checks.ts` | `ERROR_PAIRS_NEED_NUMERIC`, `ERROR_SAME_FORMAT`, `ERROR_KEYS_NEED_CATEGORIES`, `checkRange`, `CartesianCheckState`, `checkCartesianKey`, `checkCartesianKeys`, `checkCoordinatePairs`, `checkSameFormat` | `ChartDiagram`'s checks on cartesian data as it is written: keys against the category axis, coordinate pairs against the h-axis, one data format for every series. |
| `chart-modes.ts` | `LegendPosition`, `GridMode`, `StackMode`, `Orientation` | `ChartDiagram`'s nested enums, apart from the diagram so the renderers can read them without an import cycle. |
| `chart-polar.ts` | `Kind`, `ChartKind`, `kindOf`, `keywordOf`, `isPolar`, `checkKeys`, `errorOnePie`, `RadialAxisSettings`, `PolarAxes`, `checkFinalPie` | `ChartDiagram`'s pie and radar side (e8ef39dd55c): the kind a keyword belongs to and the check that keeps the kinds apart, the radar's categories, values and radial scale, and the checks on pie values and radar keys. |
| `chart-ranges.ts` | `TOO_LARGE`, `AutomaticRangeState`, `checkAutomaticRanges` | `ChartDiagram.checkFinalError`'s range checks (3a4d96cb3, plantuml/plantuml#3030): an automatic range is fitted to the values (`ChartAxis#withNiceRange`), and values near the limits of a double can make it infinite (a stack of 1e308 + 1e308 |
| `chart-resolve.ts` | `ValueAxisContext`, `getValueAxis`, `keyCategories`, `getCategories`, `alignKeys`, `getHAxis`, `getPlottedSeries`, `hasCoordinatePairs`, `CartesianSource`, `resolveCartesian` | `ChartDiagram`'s resolution of a cartesian chart once every line is parsed: the fitted value axes, the categories, the keyed values aligned on them, the numeric h-axis of coordinate pairs and the values spread over an h-axis range. |
| `chart-skin-param.ts` | `SkinParamSource`, `SkinParam` | The chart engine's `SkinParam` — the slice of upstream's `skin/SkinParam.java` a `ChartDiagram` reaches through `TitledDiagram#getSkinParam()`: the `ISkinSimple` members the creole sheets read, `getIHtmlColorSet`, and the real style engine' |
| `ChartAnnotation.ts` | `ChartAnnotation` | ChartAnnotation — text at a data coordinate, with an optional arrow. |
| `ChartAxis.ts` | `LabelPosition`, `ChartTick`, `isInfinite`, `ChartAxis` | ChartAxis — one numeric axis: title, range, autoscale, custom ticks, tick spacing and label position. |
| `ChartDiagram.ts` | `GridMode`, `LegendPosition`, `Orientation`, `StackMode`, `Kind`, `RadialAxisSettings`, `ChartDiagram` | ChartDiagram — one `@startchart` block: the axes, the series and the plot annotations the commands fill. |
| `ChartDiagramFactory.ts` | `parseChart` | `ChartDiagramFactory`: the chart commands first, the common commands last ("so they don't override chart-specific ones"). |
| `ChartLegendBlock.ts` | `ChartLegendBlock` | ChartLegendBlock — the legend of a pie (one entry per slice) or a radar (one per series): a coloured square and a name per entry, one under the other on the left or right of the chart, side by side above or below it. |
| `ChartRenderer.ts` | `ChartRenderer` | ChartRenderer — the frame: `calculateDimension`, `drawU`, `drawSeries`. |
| `ChartRendererAnnotations.ts` | `drawAnnotations` | `drawAnnotations`. |
| `ChartRendererAxes.ts` | `YAxisArgs`, `getYAxisSpace`, `drawYAxis`, `drawXAxis`, `drawCategoriesVerticallyOnLeft`, `drawYAxisHorizontally`, `drawGridLines` | `ChartRenderer`'s axes and grid: `drawYAxis`, `drawVerticalText`, `drawHorizontalAxisTitle`, `drawXAxis`, `drawCategoriesVerticallyOnLeft`, `drawYAxisHorizontally` and `drawGridLines`, split out under the hooks (D5). |
| `ChartRendererLegend.ts` | `calculateLegendDimension`, `LegendFrame`, `drawLegend` | `calculateLegendDimension`, `drawLegend` and `drawLegendScatterMarker`. |
| `ChartSeries.ts` | `SeriesType`, `MarkerShape`, `ChartValue`, `ChartSeries` | ChartSeries — one `bar`, `line`, `area` or `scatter`, index-based or by coordinate pairs, or a `pie` or `radar` (e8ef39dd55c). |
| `ChartStyles.ts` | `StyleFontConfiguration`, `ChartRendererState`, `MARGIN`, `AXIS_LABEL_SPACE`, `TITLE_SPACE`, `TICK_SIZE`, `LEGEND_MARGIN`, `LEGEND_SYMBOL_SIZE`, `LEGEND_TEXT_SPACING`, `LEGEND_ITEM_SPACING`, `SMALL_FONT_SIZE`, `fore`, `back`, `asNullable`, `mergedStyle`, `lineColorOf`, `lineThicknessOf`, `getStyleQuery`, `getBarStyleQuery`, `getLineStyleQuery`, `getAreaStyleQuery`, `getScatterStyleQuery`, `getPieStyleQuery`, `getSquareStyleQuery`, `getRadarStyleQuery`, `getPolarAxisStyleQuery`, `getAxisStyleSignature`, `getGridStyleSignature`, `getLegendStyleSignature`, `getAnnotationStyleSignature`, `stereotypedStyle`, `getBarStyle`, `getLineStyle`, `getAreaStyle`, `getScatterStyle`, `formatValue`, `getDefaultColor`, `displayBlock`, `plainFontConfiguration`, `valueLabelFontConfiguration`, `drawLabel`, `plotY` | The merged styles and small drawing helpers `ChartRenderer` and its series renderers share (D5). |
| `ChartTicks.ts` | `Tick`, `valueTicks`, `horizontalValueTicks`, `numericTicks`, `formatValue` | ChartTicks — the ticks of a chart's axes and how their values are written. |
| `index.ts` | `ChartGeometry`, `calculateBackColor`, `muteColorMapper`, `calculateMargin`, `renderChart`, `chartPlugin` | Chart diagram plugin — `ChartDiagramFactory` (parse), then `TextBlockExporter`'s export of `ChartDiagram#getTextBlock` on the klimt substrate: canvas = the renderer's `calculateDimension` (ChartRenderer.java:135-153) plus `calculateMargin`, |
| `LineRenderer.ts` | `LINE_THICKNESS`, `LineRendererParams`, `LineRenderer`, `drawThickSegment` | LineRenderer — one `ULine` per segment at the style's `LineThickness` (a0b2949242b), a natural spline for `interpolate` (b42fd8313ee), one segment across each missing value for `connect` (52426da82b1), else a gap at a missing value (f44b054 |
| `PieChart.ts` | `Slice`, `PieChart`, `formatPercent` | PieChart — a pie (or a donut) once resolved: one slice per value above 0, named by its key or by the a-axis label at its index, with its share of the total. |
| `PieRenderer.ts` | `POLAR_RADIUS`, `POLAR_MARGIN`, `POLAR_LEGEND_MARGIN`, `polar`, `outside`, `Bounds`, `include`, `polarDimension`, `drawPolarFrame`, `PieRenderer` | PieRenderer — a pie (or a donut). |
| `RadarChart.ts` | `RadarChart` | RadarChart — a radar once resolved: its categories around the circle, each series' value per category (`undefined` when missing), and its radial scale fitted to the data. |
| `RadarRenderer.ts` | `RadarRenderer` | RadarRenderer — one spoke per category (a-axis), clockwise from 12 o'clock, rings at the ticks of the radial scale (r-axis), and one filled polygon per series (e8ef39dd55c). |
| `ScatterRenderer.ts` | `ScatterRendererParams`, `markerShapeOf`, `ScatterRenderer`, `MarkerArgs`, `drawMarker` | ScatterRenderer. |
| `SquareRenderer.ts` | `getCells`, `SquareRenderer` | SquareRenderer — a square pie (a waffle chart): a grid of 10 x 10 cells, each slice taking a number of cells proportional to its share. |
| `StackLayout.ts` | `StackLayout` | StackLayout — where each value of stacked series lies, in values: for the i-th value of the s-th series, the segment from its base to its top. |

## `src/diagrams/chart/command/`

| Module | Exports | Purpose |
|---|---|---|
| `chart-command-text.ts` | `SP0`, `SP1`, `TITLE_PART`, `RANGE_PART`, `bracketGroup`, `LABELS_PART`, `V2_PART`, `seriesHead`, `seriesOf`, `addOrOpen`, `javaSplitComma`, `parseLabels`, `decorateSeries`, `withBadColor` | The regex fragments and Java text helpers the chart commands share. |
| `ChartCartesianData.ts` | `ChartCartesianData`, `parseCartesianData` | ChartCartesianData — the data of a bar, line, area or scatter between brackets (22ed6b6b822): values, optionally keyed (`[Jan: 10, Feb: 20]`), or coordinate pairs for a line or a scatter (`[(1, 2), (3, 4)]`). |
| `ChartDataItems.ts` | `BRACKETED`, `ChartDataItem`, `ChartDataItemResult`, `ChartDataItems`, `parseDataItems`, `applyTo`, `parseLabels`, `parseSingle`, `checkDelimiters`, `stripDelimiters`, `isOpening`, `unquote` | ChartDataItems — the bracket, quote and item helpers the chart data parsers share, and the single list item `CommandChartItem` reads (5ee1a051948). |
| `ChartNumber.ts` | `parse` | ChartNumber — reads the numbers written in a chart. |
| `ChartSeriesName.ts` | `seriesNameRegex`, `seriesNameOf` | ChartSeriesName — a series' optional name, shown in the legend: quoted, and then may hold spaces (`"Revenue 2024"`), or one word of letters, digits, `_`, `.` and `-` (`Revenue_2024`), separated from the keyword by a blank (31d6742f27f, #263 |
| `CommandChartAAxis.ts` | `CHART_A_AXIS_RE`, `applyChartAAxis` | `CommandChartAAxis` — the categories around a pie or a radar (e8ef39dd55c): `a-axis [Dev, "Ops, Run", QA]`. |
| `CommandChartAnnotation.ts` | `CHART_ANNOTATION_RE`, `applyChartAnnotation` | `CommandChartAnnotation`: `annotation "text" at (x, y) [<<arrow>>]`. |
| `CommandChartArea.ts` | `CHART_AREA_RE`, `applyChartArea` | `CommandChartArea`: values only, no coordinate pairs (22ed6b6b822). |
| `CommandChartBar.ts` | `CHART_BAR_RE`, `applyChartBar` | `CommandChartBar`: no `V2` group, so `bar [1,2] v2` is a syntax error, and no coordinate pairs (22ed6b6b822). |
| `CommandChartGrid.ts` | `CHART_GRID_RE`, `applyChartGrid` | `CommandChartGrid`. |
| `CommandChartHAxis.ts` | `CHART_H_AXIS_RE`, `applyChartHAxis` | `CommandChartHAxis`: `h-axis` or `x-axis`. |
| `CommandChartItem.ts` | `CHART_ITEM_RE`, `applyChartItem` | `CommandChartItem` — a value of a series written without data, on a line of its own, as a Markdown list item or as in Mermaid (5ee1a051948): `* Jan : 10`, `- Feb : 20`, `"Mar": 30`. |
| `CommandChartLegend.ts` | `CHART_LEGEND_RE`, `applyChartLegend` | `CommandChartLegend`: `legend left\|right\|top\|bottom`. |
| `CommandChartLine.ts` | `CHART_LINE_RE`, `applyChartLine` | `CommandChartLine`: values or coordinate pairs (22ed6b6b822), and the trailing `v2`, `labels`, `interpolate` (b42fd8313ee) and `connect` (52426da82b1) keywords. |
| `CommandChartOrientation.ts` | `CHART_ORIENTATION_RE`, `applyChartOrientation` | `CommandChartOrientation`: `orientation vertical\|horizontal`. |
| `CommandChartPie.ts` | `CHART_PIE_RE`, `applyChartPie` | `CommandChartPie` — a pie, its data between brackets or as the list items that follow (e8ef39dd55c, 5ee1a051948). |
| `CommandChartRadar.ts` | `CHART_RADAR_RE`, `applyChartRadar` | `CommandChartRadar` — one series of a radar, its data between brackets or as the list items that follow (e8ef39dd55c, 5ee1a051948). |
| `CommandChartRAxis.ts` | `CHART_R_AXIS_RE`, `applyChartRAxis` | `CommandChartRAxis` — the radial scale of a radar (e8ef39dd55c): `r-axis 0 --> 5 spacing 1 grid circle`, `r-axis 0 --> 100 ticks [50: "Mid"]`. |
| `CommandChartScatter.ts` | `CHART_SCATTER_RE`, `applyChartScatter` | `CommandChartScatter`: only the trailing `MARKER` group sets the shape, so `scatter <<triangle>> [1]` is a stereotype named triangle and draws a circle. |
| `CommandChartStackMode.ts` | `CHART_STACK_MODE_RE`, `applyChartStackMode` | `CommandChartStackMode`: `stackMode grouped\|stacked`. |
| `CommandChartVAxis.ts` | `CHART_V_AXIS_RE`, `parseCustomTicks`, `applyChartVAxis` | `CommandChartVAxis`: `v-axis`, `y-axis`, `v2-axis` or `y2-axis`. |

## `src/diagrams/cheneer/`

| Module | Exports | Purpose |
|---|---|---|
| `cheneer-elk-adapter.ts` | `ChenEerElkAdapter` | `ElkDiagramAdapter` over the Chen engine (ceep T3d). |
| `cheneer-skin-param.ts` | `SkinParamSource`, `SkinParam`, `ChenEerSkinParam` | The Chen EER engine's `SkinParam` -- the slice of upstream's `skin/SkinParam.java` a `ChenEerDiagram` reaches through `TitledDiagram#getSkinParam()`: the `ISkinSimple` members the creole sheets read, `getIHtmlColorSet`, the rank direction ` |
| `cheneer-style-dispatch.ts` | `StyleDispatch`, `createStyleDispatch`, `executeDeclarationsBefore`, `positionOf` | The `skinparam`/`<style>` commands the preprocessor pulled out of the source, executed where they occur. |
| `ChenEerDiagram.ts` | `ChenEerDiagram` | `ChenEerDiagram`: the Chen entity-relationship diagram (`@startchen`), a `CucaDiagram` drawn through svek. |
| `ChenEerDiagramFactory.ts` | `CommandInput`, `ChenCommand`, `initCommandsList`, `createEmptyDiagram`, `parseChen` | `ChenEerDiagramFactory`: the Chen diagram's command list, in upstream's order, and `PSystemCommandFactory#createSystem`'s per-line loop over it. |
| `common-commands-1.ts` | `DispatchOutcome`, `addCommonCommands1` | `CommonCommands.addCommonCommands1` as `ChenEerDiagramFactory` registers it (first, java:58): the title commands, `addCommonCommands2`, the scale commands and the hides. |
| `index.ts` | `ChenLayout`, `chenPlugin` | Chen EER diagram plugin (`@startchen`): `ChenEerDiagramFactory` (parse). |
| `layout-elk.ts` | `layoutChenElk` | Layout of a Chen diagram under `!pragma layout elk`: `CucaDiagram#getTextBlock` picks `CucaDiagramFileMakerElk` (`CucaDiagram.java:478-479`), whose `getTextBlock` (`CucaDiagramFileMakerElk.java:477-499`) lays the leaves out with ELK and mea |
| `layout.ts` | `ChenTextBlock`, `layoutChen` | Layout of a Chen EER diagram: `CucaDiagram#createImage`'s maker choice. |
| `renderer-document.ts` | `calculateBackColor`, `muteColorMapper`, `calculateMargin` | The document-level reads of `TitledDiagram` for the Chen export: the back colour, the colour mapper and the exporter's margin, over this diagram. |
| `renderer.ts` | `CHEN_EER_ROUTE`, `ChenRenderInput`, `renderChen` | Chen EER export: `TextBlockExporter`'s export of the maker's text block (the core `SvekResult`, its degenerated or empty images, or the ELK drawing) on the klimt substrate (the board plugin's shape, `board/index.ts`). |

## `src/diagrams/cheneer/command/`

| Module | Exports | Purpose |
|---|---|---|
| `chen-command-support.ts` | `NO_SUCH_ENTITY`, `NAME_PATTERN`, `PARTICIPATION_PATTERN`, `DOUBLE_PARTICIPATION`, `plainLinkType`, `entityNamed`, `javaSplitComma`, `LinkEnds`, `newLink` | What the Chen commands repeat between Java files: the error text of a missing entity, the `NAME` leaf grammar of `CommandAssociate`, `CommandSimpleSubclass` and `CommandMultiSubclass`, the entity lookup they each inline, and `String#split(" |
| `CommandAssociate.ts` | `CommandAssociate` | `CommandAssociate`: `NAME1 -[CARDINALITY]- NAME2 [#color]`, a length-3 link between two existing leaves; `=` on the first participation draws it bold. |
| `CommandCreateAttribute.ts` | `CommandCreateAttribute` | `CommandCreateAttribute`: `[ "display" as ] CODE [<<stereo>>] [#color] [{]`, an attribute of the entity, relationship or composite attribute on top of the owner stack. |
| `CommandCreateEntity.ts` | `CommandCreateEntity` | `CommandCreateEntity`: `entity [ "display" as ] CODE [<<stereo>>] [#color] {` and the `relationship` form. |
| `CommandEndGroup.ts` | `UNBALANCED_BRACKETS`, `CommandEndGroup` | `CommandEndGroup`: the `}` that closes an entity, relationship or attribute body. |
| `CommandMultiSubclass.ts` | `CommandMultiSubclass` | `CommandMultiSubclass`: `SUPER ->- d\|o\|U { A, B }`, a circle between a superclass and its subclasses. |
| `CommandSimpleSubclass.ts` | `CommandSimpleSubclass` | `CommandSimpleSubclass`: `NAME1 -<- NAME2` / `NAME1 ->- NAME2`, a length-3 link whose middle decor is the subset (`<`) or superset (`>`) sign; `=` on the first participation draws it bold. |

## `src/diagrams/chronology/`

| Module | Exports | Purpose |
|---|---|---|
| `ast.ts` | `ChronologyEvent`, `ChronologyDiagramAST`, `EventGeometry`, `DayTick`, `ChronologyGeometry` |  |
| `index.ts` | `chronologyPlugin` |  |
| `layout.ts` | `layoutChronology` |  |
| `parser.ts` | `parseChronology` |  |
| `renderer.ts` | `renderChronology` |  |

## `src/diagrams/class/`

| Module | Exports | Purpose |
|---|---|---|
| `ast.ts` | `Member`, `Visibility`, `UrlInfo`, `MAP_POINT_SENTINEL`, `MapRow`, `JsonNode`, `ClassifierKind`, `Classifier`, `RelationshipType`, `LinkDecor`, `MiddleDecor`, `Relationship`, `NotePosition`, `ClassNote`, `Namespace`, `ClassTogether`, `ClassDiagramAST` | AST type definitions for PlantUML class diagrams. |
| `class-arrow-decor-map.ts` | `parseArrowDecors` | Arrow head glyph -> `LinkDecor` mapping, split out of class-arrow-grammar.ts (pure move, no behavior change) to keep that file under the repo's 500-line-per-file cap. |
| `class-arrow-grammar.ts` | `parseArrowDecors`, `ArrowInfo`, `ARROW_DIR`, `ARROW_STYLE`, `canonicalizeArrow`, `arrowLength`, `splitCanonicalHeads`, `MiddleDecor`, `extractMiddleDecor`, `invertMiddleDecor`, `resolveArrow`, `extractArrowStyleRaw`, `ArrowStyleOverrides`, `parseArrowStyleOverrides` | Arrow-token decoration/type resolution for PlantUML class-diagram relationships. |
| `class-arrow-middle-decor.ts` | `MiddleDecor`, `extractMiddleDecor`, `invertMiddleDecor` | T5/M6: the INSIDE middle-circle marker (CommandLinkClass's separate INSIDE regex group, `(0\|\(0\)\|\(0\|0\))(?=[-=.~])`, CommandLinkClass.java:137, 498-507) -- a LinkMiddleDecor, NOT a LinkDecor: it sits BETWEEN the two body runs (`-0)-`), ne |
| `class-assoc-entities.ts` | `ASSOC_COUPLE_RE`, `ASSOC_DOUBLE_COUPLE_RE`, `coupleArrowOf`, `CoupleLine`, `executeCouple`, `DoubleCoupleLine`, `executeDoubleCouple` | Association classes through `ClassDiagram` (cmc T5, D6): `(A,B) .. |
| `class-ast-from-diagram.ts` | `classAstFromDiagram`, `stampPhantomGroups` | cmc D4: the `ClassDiagramAST` layout, ELK and render read, projected from the page's `ClassDiagram`. |
| `class-badge-glyph-data.ts` | `BadgeLetter`, `REFERENCE_CX`, `REFERENCE_CY`, `BADGE_GLYPH_D` | Glyph outline `d` data for each badge letter, captured verbatim from the jar's own SVG output (`getCircledChar` -> `CircledCharacter`'s AWT glyph-outline path) at the reference badge center `(22, 23)`. |
| `class-badge-leaftype.ts` | `SPOT_ROOT_BACKGROUND_FALLBACK`, `leafTypeBadgeLetter`, `leafTypeSpotFill`, `leafTypeSpotSname` | `EntityImageClassHeader.java#getCircledChar`/`#spotStyleQuery`'s LeafType-specific badge letter/fill arms that `class-badge.ts`'s own `badgeLetter`/`badgeFill` do not themselves distinguish -- split into their own module (not just a sibling |
| `class-badge-sized-glyphs.ts` | `lookupSizedGlyph` | G2 N38: per-`circledCharacterFontSize` badge glyph captures. |
| `class-badge.ts` | `BADGE_RADIUS`, `BADGE_LEFT_MARGIN`, `NAME_MARGIN_TOTAL`, `NAME_LEFT_MARGIN`, `BADGE_BOX_WIDTH`, `BADGE_BOX_HEIGHT`, `DEFAULT_CIRCLED_CHARACTER_FONT_SIZE`, `resolveBadgeRadius`, `badgeBoxWidth`, `badgeBoxHeight`, `computeHeaderSlack`, `hasBadge`, `badgeFill`, `resolveBadgeFill`, `resolveBadgeBorder`, `resolveBadgeGlyphColor`, `spotSnameForKind`, `badgeLetter`, `badgeGlyphPath`, `resolveBadgeLetter` | EntityImageClassHeader kind-badge geometry + glyph data (G2/N3). |
| `class-body-blank-filter.ts` | `filterPendingBodyBlanks` | Close-time blank-member filtering for a classic (class/interface/enum/...) body, split out of parser.ts purely to keep that file within the repo's 500-line hook cap -- pure move, no behavior change (same precedent as class-line-merge.ts's o |
| `class-body-enhanced-embeds.ts` | `EmbeddedBlockGeo`, `extractEmbeds`, `wrapEmbeddedSource`, `renderEmbed`, `EmbedStackingContext`, `stackEmbeds` | class-body-enhanced-embeds.ts — the embedded-`{{ }}`-diagram half of `class-body-enhanced-layout.ts#buildRowsBlockRows`, split out purely to stay under this project's 500-line file cap (mirrors `class-body- enhanced-geometry.ts`'s own ident |
| `class-body-enhanced-geometry.ts` | `ELEMENT_DEFAULT_LINE_THICKNESS`, `BODY_ENHANCED_MARGIN_X`, `DecorateHeightOffsets`, `ClassifierBodyGeometry`, `memberLineCount` | class-body-enhanced-geometry.ts — ADR-7's "one owner" bridge: derives `BodyEnhancedAbstract#decorate`'s Y-axis geometry (content top, divider y, total height) for `class-body-enhanced-layout.ts`'s plain/titled divider branches by running th |
| `class-body-enhanced-layout.ts` | `EmbeddedBlockGeo`, `EnhancedLayoutCtx`, `EnhancedDividerPart`, `EnhancedRowsPart`, `EnhancedTreePart`, `EnhancedTablePart`, `EnhancedBodyPart`, `EnhancedBodyGeo`, `BlockLayoutResult`, `measureEnhancedBody` | class-body-enhanced-layout.ts — assembles a classifier's `EnhancedBodyBlock` list (`class-body-enhanced.ts#splitEnhancedBlocks`) into absolute, LOCAL- to-body draw geometry: `ClassifierGeo['rows']`-shaped text rows (reusing the SAME `render |
| `class-body-enhanced-ports.ts` | `EnhancedPortMemberInput`, `buildPortMembers`, `translatePortMembers`, `enhancedBodyPortRows` | class-body-enhanced-ports.ts — CDD B7FU-R2 item (a) (coordinator, journal row 161): the enhanced-body half of the `::member` port-election seam `class-port-rows.ts` already ports for the CLASSIC (fields/methods) path. |
| `class-body-enhanced-special-blocks.ts` | `layoutTreeBlock`, `layoutTableBlock` | The blocks `BodyEnhanced1#getArea` builds from a tree or table run (java:133-147), apart from the rows and dividers `class-body-enhanced-layout.ts` lays out. |
| `class-body-enhanced.ts` | `BlockSeparatorSpec`, `EnhancedRowsBlock`, `EnhancedTreeCell`, `EnhancedTreeBlock`, `RunMargin`, `EnhancedTableBlock`, `EnhancedBodyBlock`, `isEnhancedBody`, `splitEnhancedBlocks`, `dedentRawLines` | class-body-enhanced.ts — pure raw-line splitting for a classifier's "enhanced body" (upstream `BodyEnhancedAbstract`/`BodyEnhanced1`): the alternate render strategy upstream uses whenever a classifier body contains a `--`/`==`/`..`/`__` blo |
| `class-body-refusal.ts` | `consumeRefusedBodyLine` | A refused class block (`ParseState.pendingBodyRefusal`): its body lines are discarded, and the refusal lands on the block's closing line, where upstream reports a multi-line command's `EXECUTION_ERROR` (`command/PSystemCommandFactory.java:2 |
| `class-body-tree.ts` | `TreeCellRow`, `TreeLayout`, `measureTreeCells`, `TreeConnector`, `computeTreeConnectors` | class-body-tree.ts — `AtomTree`/`Skeleton2` port: measures a `\|_` tree-list run's cells (one creole text row per cell, indented by level) and computes the bullet/hline/vline tree-connector geometry that draws beside them. |
| `class-classifier-ast.ts` | `ClassifierKind`, `Classifier` | Class-diagram Classifier AST types. |
| `class-classifier-ink-reservation.ts` | `HeaderBlockDims`, `InkReservation`, `headerInkReservation`, `compartmentReservationWidth`, `GenericClassifierInkGeo`, `genericClassifierInkFields` | cdd2-T17: what `LimitFinder` sees of one `EntityImageClass` besides its bordered `URectangle` -- the invisible `UEmpty` reservations its header and body blocks draw, in `EntityImageClass#drawInternal` order (`svek/image/EntityImageClass.jav |
| `class-classifier-kind.ts` | `ClassifierKind` | `Classifier.kind`'s union, moved out of `class-classifier-ast.ts` (cdd7 T2b) when `Classifier.stereotypeSprite` pushed that file past the 500-line hook cap -- a pure move, re-exported from there so no import path changed. |
| `class-cluster-header.ts` | `ClusterHeaderStereo`, `visibleNamespaceStereotypeLabels`, `buildClusterHeaderStereo`, `buildDrawnClusterHeaderStereo`, `placedClusterHeaderBody`, `clusterHeaderStereoTextBlock` | `ClusterHeader#getStereoBlock` for a class/object package cluster (cdd2-T19b): the group's DISPLAYED stereotype merged with the group's OWN legend into the one block `ClusterDecoration` draws as the cluster's "stereotype" and `ClusterHeader |
| `class-cluster-levels.ts` | `ClusterWrapperLevel`, `isLinkFromOrToGroup`, `clusterWrapperLevel` | Class/object package cluster wrapper level. |
| `class-command-containers.ts` | `CONTAINER_COMMANDS` | Container/creation commands for the class diagram dispatch table (rules 4-5g of the original class-commands.ts COMMANDS array): brace close, `together {`, namespace/package blocks, descriptive containers, the `()` lollipop declaration, diam |
| `class-command-declarations.ts` | `DECLARATION_COMMANDS` | Classifier declaration commands for the class diagram dispatch table (rules 7-7c of the original class-commands.ts COMMANDS array): the `class`/`interface`/`enum`/`annotation`/`entity`/`circle` declaration, plus the already-split `object`/` |
| `class-command-directives.ts` | `DIRECTIVE_COMMANDS` | Directive-style commands for the class diagram dispatch table (rules 1-3b of the original class-commands.ts COMMANDS array): comment/no-op lines, rankdir, skinparam/allowmixing no-ops, `scale` (cdd-T29: captured into `ClassDiagramAST.scale` |
| `class-command-notes.ts` | `NOTE_COMMANDS` | Note-declaration commands for the class diagram dispatch table (rules 6b-6e of the original class-commands.ts COMMANDS array): the attached multi-line note opener, the attached single-line note, and both freestanding-note forms. |
| `class-command-package.ts` | `COMMAND_PACKAGE_RE`, `CommandPackageRaw`, `commandPackageRaw`, `CommandPackageArgs`, `commandPackageArgs` | `CommandPackage`'s line regex and its CODE/DISPLAY reads -- the `package Name {` opening form of the class diagram (registered by `ClassDiagramFactory` only; the description family opens `package` groups through `CommandPackageWithUSymbol`) |
| `class-command-relationships.ts` | `RELATIONSHIP_COMMANDS` | Member and relationship commands for the class diagram dispatch table (rules 6-pre, 6, 6a of the original class-commands.ts COMMANDS array): the standalone-member shorthand, the general relationship dispatch, and the interface-lollipop rela |
| `class-command-types.ts` | `Command` | Shared `Command` shape for the class diagram dispatch table. |
| `class-commands.ts` | `COMMANDS` | Command dispatch table for the class diagram parser. |
| `class-container.ts` | `setNamespaceUrl`, `setNamespaceColor`, `openNamespaceBlock`, `closeContainer`, `closeEmptyBlock`, `HEADER_STEREO_CAPTURE`, `setNamespaceStereotype`, `setNamespaceTags`, `NAMESPACE_COMMANDS` | Descriptive-container helpers for the class parser. |
| `class-creation-order.ts` | `applyClassLinkOrder`, `creationOrderedDotParts`, `printGroupsOrderOf` | cdd3-T14 (E1-1, E1-4, C-14 = E3-7): the class DOT graph's node and edge lists in upstream's creation order. |
| `class-declaration-extractors.ts` | `EMPTY_BODY_TAIL`, `CLASS_BODY_TAIL_GUARD`, `extractBody`, `DeclarationColors`, `parseDeclarationColors`, `extractDecorations`, `extractInheritance`, `parseIdDisplay` | Classifier-declaration field extractors (body / decorations / inheritance / generic / id-display) for the class parser. |
| `class-declaration-parser.ts` | `ClassifierDecl`, `parseClassifierDecl`, `InheritanceParent`, `resolveInheritance`, `parseTagTokens`, `applyClassifierDecl`, `ClassCommandDecl`, `DeclaredLeaf`, `refusedClassCommand` | Classifier declaration line parsing for PlantUML class diagrams. |
| `class-description-legacy.ts` | `LegacyLeaf`, `legacyDescriptionLooks` | What a class diagram's description leaf read off the theme before csq T10: the answer under a caller theme for a property the document left at the skin's (D4, `class-description-looks.ts`), and for a hand-built classifier with no core entit |
| `class-description-looks.ts` | `DescriptionLooks`, `descriptionLooks`, `descriptionSizing`, `descriptionSizingOpts` | What a class diagram's description leaf is measured and drawn with (csq T10): the values `EntityImageDescription`'s constructor reads from its three merged styles (`class-description-style.ts`), in the layout's units. |
| `class-description-style.ts` | `ClassDescriptionStyles`, `isClassUSymbolEntity`, `classUSymbolKeyword`, `annotateDescriptionStyles` | The merged styles of a class diagram's description leaves (csq T10): `GeneralImageBuilder` builds `EntityImageDescription` for `CIRCLE`, `DESCRIPTION`, `USECASE` and `USECASE_BUSINESS` whatever the diagram (`GeneralImageBuilder.java:162-180 |
| `class-descriptive-leaf-command.ts` | `ALLOW_MIXING_ERROR`, `ELEMENT_FULL2_BEFORE_LINKS_COMMAND`, `DESCRIPTIVE_LEAF_COMMANDS` | Descriptive-element leaf declaration command (`database X`, `mix_actor Y`). |
| `class-descriptive-leaf-keywords.ts` | `DESCRIPTIVE_LEAF_KEYWORDS`, `USECASE_LEAF_KEYWORDS`, `STATE_LEAF_KEYWORD`, `ALL_DESCRIPTIVE_LEAF` | Class-engine descriptive-leaf keyword tables — upstream `CommandCreateElementFull2`'s full leaf set (`(state\|` + descdiagram's shared `CommandCreateElementFull.ALL_TYPES` + `)`). |
| `class-dot-clusters.ts` | `nonEmptyNamespaceIds`, `buildDotClusters` | Class diagram DOT-cluster construction -- split out of ./class-dot-graph.ts (cdd-T22b, pure relocation, no logic change) to keep that file under the repo's 500-line-per-file cap, same split rationale as ./class-dot-width-floors.ts's own mov |
| `class-dot-edge-order.ts` | `HIERARCHICAL`, `dotEdgeRunsReversed`, `LinkEnds`, `getOrderedLinks` | Which direction and document position a relationship's dot edge is emitted in -- two related "which order/direction does a class-diagram edge get emitted in" concerns sharing this file (T2 file-name note, `plans/class-divergence-drive/batch |
| `class-dot-edges.ts` | `EdgeDecoration`, `EDGE_DECORATION_MAP`, `ARROW_LABEL_FONT_SIZE`, `buildDotEdges` | Class diagram DOT-edge construction -- split out of ./class-dot-graph.ts (S-A, pure relocation, no logic change) to keep that file under the repo's 500-line-per-file cap, same split rationale as ./class-object-fields.ts's own module doc (sp |
| `class-dot-graph-assembly.ts` | `assembleDotInputGraph` | Class diagram `DotInputGraph` attribute-bag assembly -- split out of ./class-dot-graph.ts (T2, `plans/class-divergence-drive/batch-1/ T2-ordered-links.md`) purely to keep that file under the repo's 500-line-per-file cap once the SB2 `getOrd |
| `class-dot-graph.ts` | `applyKalWidthFloor`, `applySameClassWidthFloor`, `ThemeSameClassWidth`, `inNodeMapOrder`, `DotGraphParts`, `PROTECTED_BORDER`, `protectedInnerBox`, `ThemeGroupInheritance`, `buildDotGraph` | Class diagram DOT-graph construction. |
| `class-dot-together.ts` | `applyClassTogethers` | cdd3-T18: the class parser's `together { }` membership (`ClassDiagramAST.togethers`) projected onto the `DotInputGraph`: the together list itself, `DotInputNode.together` on each member leaf, and `DotInputCluster.together` on each member gr |
| `class-dot-width-floors.ts` | `ThemeSameClassWidth`, `applySameClassWidthFloor`, `applyKalWidthFloor` | cdd-T15: the class DOT-graph builder's two pre-DOT WIDTH FLOORS, split off `./class-dot-graph.ts` when `applyKalWidthFloor` pushed that file past the repo's 500-line cap (a pre-authorised split; the moved code is verbatim, its provenance co |
| `class-driver-text-placement.ts` | `PlacedRun`, `plainRowRender`, `placeDriverRun` | class-driver-text-placement.ts -- `DriverTextSvg.java:113-126` for the class emitters that draw a plain `<text>` run (row text, edge-label runs, namespace titles): each leading space moves `x` by one space width, the emitted text is the NBS |
| `class-edge-constraint.ts` | `constraintSquare`, `sampleEdgePath`, `constraintAnchor` | cdd-T6 (A2a/M9): `constraint on links: text`. |
| `class-edge-geo.ts` | `EdgeGeoTextContext`, `SvekEdgeGeos`, `buildEdgeGeos` | Class-diagram edge geometry: edge-label / magic-arrow / port-label anchors, stroke override, point normalization, and buildEdgeGeos. |
| `class-edge-group-inheritance.ts` | `EDGE_DECORATION_MAP`, `recordIdsByEntity`, `LinkEndIds`, `linkEndIds`, `LineStroke`, `buildStrokeOverride`, `MissingSametailContactError`, `groupInheritanceOverride`, `computeLeafContacts`, `ResolvedEdgeDecor`, `resolveEdgeDecor` | cdd-T16/T16b (M7/E11): `skinparam groupInheritance` decor/dashed/ stroke-override resolution + the `allButSametails` contact-point computation. |
| `class-edge-label-anchor.ts` | `multiLineLabelAnchor`, `LabelAnchorContext`, `LabelLineGeo`, `guideLinesAnchor`, `portLabelAnchor`, `PortLabelContext`, `measureLabelLines`, `labelLinesFromTopLeft`, `placeQuantifierBox`, `quantifierLineAnchors`, `roleLabelAnchors`, `attachPortLabels`, `spriteLabelAnchor` | Edge-label anchoring for the class engine: converting the CENTER points `core/graph-layout.ts` extracts into the left/baseline anchors jar's `<text>` elements carry, and applying the port-label collision pass that sits between the two. |
| `class-edge-label-attach.ts` | `EdgeGeoTextContext`, `attachEdgeLabel` | Class-diagram edge LABEL attachment: the main label's plain, multi-line, guide-line and magic-arrow arms, plus the text context every anchor shares. |
| `class-edge-label-embed.ts` | `EmbedLabelSegment`, `splitEmbedLabelLines`, `EmbedLabelItem`, `EmbedLabelLayout`, `EmbedLabelOptions`, `layoutEmbedLabel`, `PlacedEmbedLabel`, `placeEmbedLabel` | A class edge label that holds a `{{ }}` block: the embedded diagram is one image atom stacked with the label's other lines. |
| `class-edge-label-lines.ts` | `wrapPlainTextLine`, `splitPlainTextAtoms`, `stripCreoleShorthand`, `UNDERLINE_TAG`, `stripLabelLines`, `WrappedRow`, `wrappedLabelRows`, `multiLineLabelAnchorWrapped`, `rowOffset`, `RowFlags`, `rowFlags`, `drawnLabelLines` | Per-line word-wrap for class-engine edge labels: `wrapPlainTextLine`, and (cdd7 T2b) the multi-line main label's wrapped rows/anchors (`wrappedLabelRows`, `multiLineLabelAnchorWrapped`) plus the shared creole-shorthand strip they and the re |
| `class-edge-label-measure.ts` | `resolveLoneSpriteLabel`, `resolveMagicArrowText`, `stripCreoleShorthand`, `MeasuredLabelOptions`, `computeMeasuredLabelAttrs`, `spriteLabelAnchor` | The plain (non-note, non-constraint-spot) MEASURED label arm of `class-layout-edge-labels.ts#computeRelLabelAttrs` -- split out purely to keep that file under the project's 500-line hook cap (cdd-T17, pushed over by the role-label reservati |
| `class-edge-label-sprite-runs.ts` | `EdgeLabelRun`, `EdgeLabelRuns`, `resolveSpriteLabelRuns`, `spriteRunsLabelAnchor` | class-edge-label-sprite-runs — a single-line relationship label that mixes text with creole `<$sprite>` atoms (unwind2-S11, `c-edge`: `A --> B : e <$foo>`). |
| `class-edge-note-box.ts` | `labelOperandCenter`, `computeEdgeNoteBox` | cdd-T6 (A2a/M5): the `note on link` operand of a class link's merged label block. |
| `class-edge-role-label-anchor.ts` | `RoleLine`, `RolePlacement`, `RoleLabelInput`, `placeRoleLabel`, `roleLabelAnchors`, `attachPortLabels` | cdd-T17 (M8): the ADDITIVE role-label mirror geometry, plus `attachPortLabels` itself -- split out of `class-edge-label-anchor.ts` (500-line hook cap; the role mirror pushed that file over) purely to keep both files under the cap. |
| `class-edge-visibility.ts` | `VisibilityIconGeo`, `EdgeLabelVisibility`, `stripEdgeLabelVisibility`, `VisibilityBlockAnchor`, `visibilityBlockAnchor` | cdd-T6 (A2a/M2): the visibility-modifier block a link LABEL carries when its first line starts with `-`/`#`/`+`/`~`/`*`. |
| `class-elk-adapter.ts` | `CLASS_ELK_ROOT_GROUP`, `ClassElkModel`, `ClassElkLeafDrawer`, `createClassElkAdapter`, `withClassElkLeafDrawer` | The class engine's {@link ElkDiagramAdapter} (cdd8 T3a, D13): upstream's `CucaDiagram` + `Entity` + `Link` + `printEntityInternal`, as `CucaDiagramFileMakerElk`/`MyElkDrawing`/`MyElkCluster`/`MyElkEdge` read them, over the class engine's ow |
| `class-elk-layout.ts` | `layoutClassElk` | The class layout under `!pragma layout elk` (cdd8 T3a, D3/D13): `CucaDiagram.java:478-479` picks `CucaDiagramFileMakerElk` for such a diagram, and its `getTextBlock` (`CucaDiagramFileMakerElk.java:477-499`) lays the entities out with ELK an |
| `class-elk-text.ts` | `classElkLinkLabel`, `classElkEndLabel`, `classElkRoleLabel`, `classElkClusterTitle` | The klimt text blocks the class ELK path hands `MyElkDrawing`/`MyElkEdge`/ `MyElkCluster` (cdd8 T3a): the link label, the quantifier and role labels, and the cluster title. |
| `class-elk-usymbol-cluster.ts` | `classElkGroupUSymbol`, `classElkRoundCorner`, `classElkUSymbolClusterStyle`, `classElkGroupBackColor` | A class group that carries a USymbol (`component c1 { ... |
| `class-embedded-block.ts` | `EmbeddedElementBlock`, `scanEmbeddedElementBlock` | `PSystemCommandFactory#addOneSingleLineManageEmbedded2` (`:288-307`) for `CommandCreateElementMultilines`' TYPE0/TYPE1 body (`class-multiline- element.ts`'s `continueMultilineElement`): while an open multi-line element block is accumulating |
| `class-empty-package.ts` | `EmptyPackageStereoLine`, `EmptyPackageLeafDim`, `EmptyPackageLeafInputs`, `measureEmptyPackageLeafDim`, `EmptyPackageLeafExtras`, `renderEmptyPackageIcon` | class-empty-package.ts — `EntityImageEmptyPackage`: a collapsed-empty `package`/`namespace` leaf (G2 N33, `class-magma.ts#isCollapsedGroup`). |
| `class-ensure-classifier.ts` | `classifierAt`, `ensureClassifier`, `quarkAt`, `quarkFor`, `boundEntityOf`, `entityAt`, `leafAt`, `EndpointPair`, `resolveEndpointPair`, `existingEntityOf` | `ensureClassifier` — the class parser's leaf-reference chokepoint, through `ClassDiagram` (cmc T4a): resolve the reference to a quark with core `quarkInContext` (`quarkInContextSafe` at the two sites upstream keeps it), reuse `quark.getData |
| `class-entity-attributes.ts` | `VISIBILITY_PROBE_SUFFIX`, `BAD_COLOR`, `WrittenAttributes`, `classStereotypeOf`, `classColorsOf`, `addUrl`, `colorAccepted`, `ClassAttributes`, `applyClassAttributes`, `applyElementAttributes`, `addBodyLine`, `refuseBadColor`, `DeclMode`, `applyDeclAttributes`, `feedClosedBody`, `GroupAttributes`, `applyGroupAttributes` | cmc T6: what the class commands set on the entity after creating or finding it, in the Java's order. |
| `class-entity-port.ts` | `entityPortRank`, `clusterPortRanks`, `applyEntityPortShapes`, `mergePortAnchorNodes` | cdd6-T3d (bonaco-71-xefu608): the DOT-input half of the class engine's PORTIN/PORTOUT leaves. |
| `class-final-error.ts` | `copyFinalErrorToRecords`, `packedGroupRanksField` | cmc T7 (D9): `ClassDiagram#checkFinalError` runs on the model, and the projection copies what it changed onto the records layout reads (D6): a link it shortened to length 1 shortens its record, and a group `packSomePackage` packed marks its |
| `class-geo-builders-degenerate-ink.ts` | `degenerateEnsureVisibleInk` | class-geo-builders-degenerate-ink.ts — the `symbolInk` -> `ensureVisible` translation for the degenerate-single-classifier canvas, split out of `class-geo-builders.ts` purely to keep that file under the project's 500-line cap (cdd6-T2c, mir |
| `class-geo-builders-degenerate-note.ts` | `DEGENERATE_NEAR_MARGIN`, `degenerateNoteGeo` | class-geo-builders-degenerate-note.ts — the single-freestanding-note branch of the degenerate-diagram skip, split out of `class-geo- builders.ts` purely to keep that file under the project's 500-line cap (cdd5-T4a, mirrors the existing `cla |
| `class-geo-builders-fields.ts` | `inkBodyFields`, `badgeFields`, `protectedBorderField`, `assocCircleBookkeepingFields`, `shadowingField` | class-geo-builders-fields.ts — small pure `Partial<ClassifierGeo>` field-builder helpers used by `buildClassifierGeos`/ `degenerateSingleClassifier` (`class-geo-builders.ts`), split out purely to keep that file under the project's per-file |
| `class-geo-builders-port.ts` | `PortBox`, `PortFrontierInput`, `portFrontierBox`, `clusterTitleAndAttributeWidth`, `graphvizClusterBoxes`, `ClusterFrontierCtx`, `clusterFrontierBox`, `entityPortUpPosition`, `entityPortSymbolInk`, `stampEntityPortLeaves` | class-geo-builders-port.ts -- the port-leaf branch of `buildNamespaceGeos` (cdd7-T2a, bonaco-71-xefu608, D4), split out of `class-geo-builders.ts` (at its 500-line cap). |
| `class-geo-builders.ts` | `ClassifierGeoOptions`, `buildClassifierGeos`, `NamespaceGeoInputs`, `buildNamespaceGeos`, `buildEdgeGeos`, `degenerateSingleClassifier` | class-geo-builders.ts — pure `ClassifierGeo`/`NamespaceGeo`/`EdgeGeo` builders + the degenerate single-classifier skip, split out of `layout.ts` to keep that file under the project's per-file size cap (mirrors the existing `class-layout-hel |
| `class-geo-edge-extras.ts` | `VisibilityIconGeo`, `EdgeKalBoxes`, `EdgeNoteLine`, `EdgeNoteBoxGeo`, `EdgeConstraintGeo`, `QuantifierLineGeo`, `QuantifierLinesGeo`, `RoleLinesGeo`, `SametailGeo` | cdd-T6: the four geometry shapes `EdgeGeo` grew for A2a's render-only link mechanisms (M2 visibility icon, M5 `note on link` box, M9 `constraint on links`, M10 multi-line quantifier). |
| `class-geo-edge-types.ts` | `EdgeGeo` | `EdgeGeo`, moved out of `class-geo-types.ts` (cdd7 T2b) when `ClassifierGeo.stereotypeSprite` pushed that file past the 500-line hook cap -- a pure move (same precedent as `NamespaceGeo`/`ClassGeometry`/ `JsonBodyItem`), re-exported from th |
| `class-geo-geometry-types.ts` | `ClassGeometry`, `ClassPageBoundary`, `JsonBodyItem` | `ClassGeometry` -- split out of `class-geo-types.ts` (500-line hook cap, cdd-T17: the `EdgeGeo.roleLines` field pushed it back over after the cdd-T6 split already once cleared it). |
| `class-geo-json-types.ts` | `JsonBodyItem` | `JsonBodyItem` -- split out of `class-geo-types.ts` (500-line hook cap, cdd-T6). |
| `class-geo-namespace-types.ts` | `NamespaceGeo` | `NamespaceGeo` -- split out of `class-geo-types.ts` (500-line hook cap, cdd-T6). |
| `class-geo-row-types.ts` | `ClassifierRowGeo` | cdd3-T7: `ClassifierGeo['rows'][number]`'s element type, split out of `class-geo-types.ts` when the new `bodyInkHeight` field pushed that file past the project's 500-line hook cap -- a pure move (every consumer keys off `ClassifierGeo['rows |
| `class-geo-types.ts` | `ClassifierRowGeo`, `isNoteGeo`, `isClassifierGeo`, `classifierLeaves`, `noteLeaves`, `ClassLeafGeo`, `EdgeConstraintGeo`, `EdgeNoteBoxGeo`, `EdgeNoteLine`, `QuantifierLineGeo`, `QuantifierLinesGeo`, `RoleLinesGeo`, `SametailGeo`, `VisibilityIconGeo`, `ClassifierGeo`, `EdgeGeo`, `NamespaceGeo`, `EdgeKalBoxes`, `KalBox`, `ClassGeometry`, `ClassPageBoundary`, `ClassElkGeometry`, `JsonBodyItem` | Public geometry types for the class-diagram layout engine. |
| `class-group-entities.ts` | `EmptyBlockForm`, `isEmptyGroup`, `openNamespaceBlock`, `setGroupSymbol`, `collapseIfEmpty` | The class commands' groups through `ClassDiagram` (cmc T4b): a `package`/`namespace`/container opener resolves its quark with `quarkInContext(false, ...)` and calls core `gotoGroup`, which creates the group, re-enters an existing one, or mu |
| `class-group-extent.ts` | `DrawnCanvas`, `groupCanvases` | How far the drawn groups push the document's canvas: `SvgGraphics#ensureVisible` sees each point of a path plus twice its shadow, and an arc's end plus its radii (`SvgGraphics.java:135-141,870-903`), where `LimitFinder` takes the path's bar |
| `class-group-legacy.ts` | `GROUP_STROKE_WIDTH`, `PACKAGE_STROKE_WIDTH`, `usymbolFrame`, `legacyClusterLooks`, `legacyEmptyPackageLooks`, `callerFrontierFloor` | What a class diagram's group read off the theme before csq T11: the answer under a caller theme for a property the document left at the skin's (D4, `class-group-looks.ts`), and for a hand-built group with no core entity. |
| `class-group-looks.ts` | `GroupLooks`, `GroupSubject`, `clusterLooks`, `namespaceLooks`, `emptyPackageLooks`, `scaleGroupLooks`, `clusterGeoLooks`, `drawnClusterLooks`, `drawnEmptyPackageLooks` | What a class diagram's group is measured and drawn with (csq T11), in the layout's units: the values `Cluster#drawFrameAndHeader`, `ClusterHeader` and `EntityImageEmptyPackage`'s constructor read from their merged styles (`class-group-style |
| `class-group-style.ts` | `GroupStyles`, `EmptyPackageStyles`, `annotateGroupStyles` | The merged styles a class diagram's groups draw with (csq T11), stored on the AST once per render so the sizer and the renderer read one answer (csq D3). |
| `class-group-title.ts` | `GroupTitle`, `MARGIN_TITLE_X1`, `MARGIN_TITLE_X2`, `MARGIN_TITLE_X3`, `alignedX`, `rectTitleX`, `getHTitle`, `getWTitle`, `getTitleBaselineOffset` | A group title as it is measured and drawn, and the folder tab's metrics over it (`USymbolFolder#getWTitle` and `#getHTitle`). |
| `class-header-line-stacking.ts` | `headerLineY`, `headerLineTops` | Vertical placement of a classifier NAME's physical lines -- split out of `class-stereotype-layout.ts#buildHeaderRows` (500-line cap) when cdd4-T12 replaced the flat `i * fontSize` step with upstream's per-stripe running sum. |
| `class-header-visibility-geo.ts` | `HEADER_VISIBILITY_TOP_MARGIN`, `HeaderVisibilityBlock`, `headerVisibilityBlock`, `mergeNameWithVisibility`, `MergedNameGeo`, `attachHeaderVisibilityIcon` | cdd5-T4b (entity-visibility-icon-dropped): the class header's visibility icon block. |
| `class-hexagon-leaf.ts` | `isHexagonLeaf`, `hexagonPolygonPoints`, `stampHexagonLeaves` | class-hexagon-leaf.ts -- a class-routed `hexagon` leaf's svek polygon (cdd8 T1e, `unknown/xagomi-49-caki729`). |
| `class-hide-commands.ts` | `runHideShowCommand`, `runRemoveRestoreCommand` | cmc T8: the class diagram's hide/show and remove/restore commands, calling the core method the Java command calls with the arguments it builds. |
| `class-hideshow-dispatch.ts` | `executeHideShow` | `hide`/`show` dispatch (rule 3 of class-commands.ts's COMMANDS table): the class hide/show commands run on the diagram (`class-hide-commands.ts`, cmc T8); the stereotype-label filter asks core too (cmc T10). |
| `class-hidetext-shield.ts` | `hideTextShieldMarginsByEntity` | cdd-T22b: `SvekNode.java:220-267`'s `shield()`/`appendLabelHtml` -- reserves DOT-node margins around a `hideText` leaf's icon cell (jar: `EntityImageDescription#getShield`, `EntityImageDescription.java:239-262`) so graphviz ranks around the |
| `class-image-fonts.ts` | `ClassFontSpec`, `styledFontSpec`, `styledFontColor`, `styledWrapWidth` | The fonts of a class-like leaf's texts (csq T7), each read once from the merged style its block is built with: the name's from `EntityImageClassHeader`'s `styleHeader`, the members' from `EntityImageClass#getStyle`. |
| `class-image-style.ts` | `ClassImageStyles`, `annotateClassImageStyles`, `paintOf`, `relativePaint`, `styledPaint`, `styledNumber`, `styledShadowing`, `styledDash` | The merged styles a class-like leaf's image reads (csq D3): `EntityImageClass`'s two on the entity's builder and `EntityImageClassHeader`'s on the diagram's. |
| `class-ink-box.ts` | `InkBox`, `DOCUMENT_MARGIN_TOP`, `DOCUMENT_MARGIN_RIGHT`, `DOCUMENT_MARGIN_BOTTOM`, `DOCUMENT_MARGIN_LEFT`, `INK_DELTA`, `JAR_INK_MARGIN`, `InkBoxOptions`, `buildInkBox` | Ink-extent accumulation (InkBox + per-shape ink adders + buildInkBox) for class-diagram document sizing. |
| `class-ink-dot-path.ts` | `drawnEdgePoints` | class-ink-dot-path.ts — the link path `LimitFinder` actually walks. |
| `class-ink-edge-label-margin.ts` | `addEdgeLabelMarginInk`, `addMultiLineLabelMarginInk` | cdd-T35/cdd-B10FU: an edge label's `TextBlockMarged` ink term -- split out of `class-ink-box.ts` (500-line hook cap) purely to keep that file under the cap; a pure move plus the new multi-line sibling, no behavior change to the single-line |
| `class-ink-namespace.ts` | `addNamespaceInk`, `addEmptyPackageInk` | A class group's (namespace cluster's) ink term -- split out of `class-ink-box.ts` (500-line cap, cdd3-T31) when the title/USymbol walk terms landed. |
| `class-ink-note.ts` | `addNoteInk` | class-ink-note.ts — the note-leaf ink term of `buildInkBox`'s `LimitFinder`-shaped walk. |
| `class-ink-shapes.ts` | `HACK_X_FOR_POLYGON`, `InkBox`, `newInkBox`, `addPoint`, `addRectInk`, `addRectInkEmptyShownBody`, `addEllipseInk`, `addPlainInk`, `addFolderPolygonInk`, `addNamespaceNodeInk`, `addNamespaceDatabaseInk`, `addNamespaceRectInk`, `addNamespaceStackInk`, `addClassicRectInk`, `addJsonBodyInk`, `addDiamondInk` | `LimitFinder` shape rules for the class ink walk — the primitive `InkBox` and one function per klimt shape the class engine draws, split out of `class-ink-box.ts` when that module passed the 500-line cap. |
| `class-json-commands.ts` | `JSON_COMMANDS`, `isPendingJsonBodyComplete` | `json` declaration commands for the class diagram parser — thin adapter over the shared port in `core/command/CommandCreateJson.ts` (mission shared-seam-extraction T9; D7). |
| `class-json-sizing.ts` | `JsonCellContext`, `splitJsonCell`, `measureJsonClassifier` | `json` classifier sizing — `kind:'json'` leaves in the class diagram layout engine (./layout.ts), mission object-dot-sync Phase L. |
| `class-kal-overlap.ts` | `LineOfSegments`, `kalX1`, `kalX2`, `kalOverlapX`, `KalDotPathInit`, `PlacedKal`, `computeKal` | cdd2-T12 (Q-7) — spreading apart the qualifier boxes on one side of one entity. |
| `class-kal.ts` | `KAL_STROKE_THICKNESS`, `KAL_TEXT_DX`, `KAL_TEXT_DY`, `KAL_WIDTH_FACTOR`, `KalPosition`, `Kal`, `KalMargins`, `KalBox`, `kalMargins`, `kalTranslateForDecoration`, `kalTextDelta`, `computeKals`, `kalMarginsByEntity`, `kalWidthByEntity`, `kalBoxAt` | cdd-T15 (A2a/M1, decisions.md D6) — the qualified-association box. |
| `class-layout-description-leaf-ink.ts` | `descriptionLeafSymbolInk` | `symbolInk` for a `class-layout-generic-classifier.ts#tryMeasureDescriptionLeaf` leaf — split out purely to keep that file under the project's 500-line cap (cdd3-T8, R-LEAF); a pure move plus the new gate/call, zero behavior change to anyth |
| `class-layout-edge-labels.ts` | `CARDINALITY_FONT_SIZE`, `wrapPlainTextLine`, `LabelAttrs`, `SELF_LINK_LABEL_MARGIN`, `LINK_LABEL_MARGIN`, `labelMarginOf`, `NoteBoxContext`, `edgeLabelAttrs` | Relationship (edge) label sizing helpers for the class diagram layout engine (src/diagrams/class/layout.ts). |
| `class-layout-fonts.ts` | `resolveAttributeFont`, `resolveHeaderFont`, `resolveGuillemetOption`, `resolveStereoFont` | Classifier font resolvers for the class sizing pipeline (`class-layout-helpers.ts#measureClassifier`) — attribute (member-row), header, and stereotype fonts, plus the guillemet wrapper option. |
| `class-layout-generic-classifier-sections.ts` | `computeMemberSectionsGeo`, `computeEnhancedBodyGeo` | Member-section (fields/methods compartment) geometry for the generic classifier box — `computeMemberSectionsGeo` (classic split) and `computeEnhancedBodyGeo` (upstream's enhanced-body render strategy). |
| `class-layout-generic-classifier-types.ts` | `ClassFontSpecs`, `MeasureGenericClassifierOptions` | Types shared between class-layout-generic-classifier.ts and class-layout-header-geo.ts (a one-way types-leaf so neither file has to import a type back from the other). |
| `class-layout-generic-classifier.ts` | `genericClassifierInkFields`, `ClassFontSpecs`, `tryMeasureDescriptionLeaf`, `MeasureGenericClassifierOptions`, `widenMeasuredClassifier`, `measureGenericClassifier` | Generic name+members classifier box sizing for the class diagram layout engine (src/diagrams/class/layout.ts) -- the member-section half of `measureGenericClassifier`. |
| `class-layout-header-creole.ts` | `BadgeSpriteImage`, `PlainRowRender`, `computeBadgeSpriteBox`, `buildBadgeCharFields`, `HeaderLineMetrics`, `HeaderLineMetricsOptions`, `buildHeaderLineMetrics` | class-layout-header-creole.ts — the A2s R2i creole-routing + badge- decoration helpers `class-layout-header-geo.ts#computeHeaderNameGeo` composes. |
| `class-layout-header-geo.ts` | `ClassFontSpecs`, `CommonHeaderFields`, `StereoGeoOptions`, `computeHeaderNameGeo`, `StereoAndTagGeo`, `computeStereoAndTagGeo`, `HeaderGeoBundle`, `computeHeaderRowsGeo` | Generic classifier header geometry: badge decision + header display-text sizing, `<<stereotype>>` block dimensions, `class Foo<T>` generic-tag box, and the resulting stacked stereo/name rows -- the pieces `class-layout-generic-classifier.ts |
| `class-layout-header-rows-geo.ts` | `HeaderSlack`, `buildStereoAndHeaderRowsGeo` | The classifier header's stacked rows: `<<stereotype>>` labels above the name, then the name line(s). |
| `class-layout-helpers.ts` | `ROW_TEXT_LEFT_MARGIN`, `isMethodMember`, `CARDINALITY_FONT_SIZE`, `wrapPlainTextLine`, `edgeLabelAttrs`, `NoteBoxContext`, `formatMemberText`, `MeasuredClassifier`, `MemberSuppression`, `measureClassifier` | Classifier sizing/measurement helpers for the class diagram layout engine (src/diagrams/class/layout.ts). |
| `class-layout-leaf-shapes.ts` | `measureUsecaseOrActor`, `measureLollipop`, `measureAssociationDiamond`, `measureCircleInterface`, `measureCircleInterfaceShield` | The usecase/actor USymbol box and the lollipop-interface circle+label — the two classifier kinds whose svek box is NOT the generic name+members rect (`class-layout-generic-classifier.ts#measureGenericClassifier`). |
| `class-layout-multipage.ts` | `layoutMultiPage`, `sliceClassGeometryPage`, `classPageCount`, `classPageAst` | class-layout-multipage.ts — `newpage` page-stacking combinator (T7), split out of `layout.ts` (already at the project's 500-line hook cap before cdd-T29 added its scale-wiring lines) -- a pure move, exported `layoutSinglePage` is the only n |
| `class-layout-scale-resolve.ts` | `resolveClassScaleFactor` | `layoutClass`'s `scale ...` factor resolution (cdd3-T34, C-10) -- split out of `layout.ts` (already at the project's 500-line hook cap) so the mechanism below has room for its own doc comment; a pure move of the one call site's arithmetic, |
| `class-layout-shift.ts` | `shiftClassifierGeo`, `shiftNamespaceGeo`, `shiftEdgeGeo`, `shiftNoteGeo` | Ink-shift helpers for the class layout -- the five per-geo translate functions, split out of `layout.ts` (500-line hook cap, cdd-T6). |
| `class-leaf-geo.ts` | `ClassLeafGeo`, `isNoteGeo`, `isClassifierGeo`, `classifierLeaves`, `noteLeaves` | `ClassGeometry`'s single leaf collection — mission `leaf-draw-order` T3: folds `ClassGeometry.classifiers`/`.notes` into one `leaves` array, mirroring jar's own single leaf collection (`Bibliotekon#allNodes()`, `net/atmp/CucaDiagram.java`) |
| `class-leaf-magnetic-border.ts` | `leafMagneticRects` | class-leaf-magnetic-border.ts -- the LEAF arm of `SvekEdge#drawU`'s magnetic force. |
| `class-leaf-order.ts` | `sortByRank`, `buildLeafRankMap`, `computeLeafDrawOrder`, `computePrintGroupsOrder` | `computeLeafDrawOrder` -- the jar's leaf-print order (D1/D2, `plans/leaf-draw-order/decisions.md`), computed purely from the parsed AST: no geometry, no new parse-time tick. |
| `class-like-kinds.ts` | `LIKE_CLASS_KINDS` |  |
| `class-line-merge.ts` | `LineTrace`, `MergedLines`, `mergeStandaloneBraces`, `advanceBodyEmbed` | Standalone-`{` line merging for the class parser's pre-dispatch pass. |
| `class-link-entities.ts` | `ClassLinkShape`, `classLinkShapeOf`, `ClassLinkArgs`, `newClassLink`, `addClassLink`, `NO_CLASS`, `addLinkKept`, `keepRelationship`, `newExtendsLink`, `newMapLink`, `newNoteLink`, `newTipLink` | Class links as core `Link`s (cmc T5, D6): `CommandLinkClass#executeArg` builds the link in its argument order, then `CucaDiagram#addLink` keeps it or drops a `single` duplicate. |
| `class-link-legacy.ts` | `LinkSubject`, `LegacyLinkLooks`, `legacyLinkLooks`, `QualifierLook`, `legacyQualifierLook` | What a class link and its qualifier box read off the theme before csq T12: the answer under a caller theme for a property the document left at the skin's (D4, `class-link-looks.ts`), and for a hand-built link with no core object. |
| `class-link-looks.ts` | `LinkLooks`, `linkWrapWidth`, `linkLooks`, `qualifierLook`, `constraintFont` | What a class link is measured and drawn with (csq T12), in the layout's units: the values `SvekEdge` and `GraphvizImageBuilder` read from its merged styles (`class-link-style.ts`). |
| `class-link-order.ts` | `dotEdgeId`, `relIndexOfDotEdgeId`, `ClassLinkOrder`, `orderClassLinks`, `InterleavedLink`, `interleaveNoteLinks` | cdd3-T14 (C-14 = E3-7, E1-4): a class diagram's links in upstream's ONE `getLinks()` order -- the list `GraphvizImageBuilder.java:229` walks to build every `SvekEdge`, which fixes both the DOT edge order (and each edge's ColorSequence value |
| `class-link-style.ts` | `LinkStyles`, `QualifierStyles`, `annotateArrowStrokes`, `annotateLinkStyles`, `annotateQualifierStyles` | The merged styles a class diagram's links read (csq T12), stored on the records before layout, so the DOT reservation, the ink walk and the renderer read one answer (`class-link-looks.ts`). |
| `class-link-type.ts` | `ArrowGroups`, `arrowGroupsOf`, `getLinkType`, `getDirection`, `getQueue`, `isInvertedDirection`, `arrowStyleOf` | `CommandLinkClass`'s arrow groups and the three answers it derives from them (cmc T5): the `LinkType` (`getLinkType`), the direction (`getDirection`) and the queue length (`getQueueLength`). |
| `class-lollipop.ts` | `LOLLIPOP_SIZE`, `ASSOC_POINT_SIZE`, `LOLLIPOP_RE`, `LollipopOutcome`, `executeLollipop` | Interface lollipop shorthand: `Name ()-- Existing` / `Existing --() Name`. |
| `class-magic-arrow.ts` | `MagicArrowDirection`, `MagicArrowLabel`, `parseMagicArrowLabel`, `hasSeveralGuideLines`, `GuideLine`, `splitGuideLines`, `computeGuideLinesBox`, `ARROW_GLYPH_SIZE`, `magicArrowTriSize`, `isBareMagicArrowLabel`, `magicArrowAngle`, `splineStartAngle`, `magicArrowGlyphPoints` | class-magic-arrow.ts — G2 item 44 / M4 cause D: the "magic arrow" edge-label glyph (`StringWithArrow.java`, `TextBlockArrow2`, `SvekEdge #getArrowDirectionInRadian`). |
| `class-magma.ts` | `isCollapsedGroup`, `buildClassMagmaEdges` | Class-engine binding for the shared cucadiagram "Magma" standalone-chaining feature (`src/core/magma.ts`). |
| `class-map-commands.ts` | `MAP_MULTILINE_DECL_RE`, `MAP_BARE_DECL_RE`, `applyMapBodyLine`, `applyMemberToMapOrJson`, `MAP_COMMANDS` | `map` declaration command for the class diagram parser (mission object-dot-sync T3 — `CommandCreateMap` + `BodierMap`). |
| `class-map-port-rows.ts` | `mapPortRows`, `mapPortName`, `shouldMarkPort` | `map`/`json` row-port PRODUCERS -- split out of ./class-port-rows.ts (S-B, pure relocation, no logic change) to keep that file under the repo's 500-line-per-file cap, same split rationale as ./class-object-fields.ts's own module doc (split |
| `class-map-sizing.ts` | `MAP_CELL_MARGIN_X`, `measureMapClassifier` | `map` classifier sizing — `kind:'map'` leaves in the class diagram layout engine (./layout.ts). |
| `class-member-ast.ts` | `Visibility`, `Member` | `Member`/`Visibility` types for class/interface/enum/object leaves. |
| `class-member-atom-resolve.ts` | `ResolvedMemberAtom`, `resolveInlineAtom`, `resolveEmojiAtom`, `resolveOpenIconicAtom`, `resolveLatexAtom` | class-member-atom-resolve.ts — the non-text atom resolvers backing `class-member-creole.ts#resolveOneAtom` (inline img/sprite, OpenIconic vector, emoji, latex). |
| `class-member-creole-render-text.ts` | `TextRenderFields`, `textRenderFields`, `resolveTabbedTextRuns` | class-member-creole-render-text.ts — the DRAWN-text side of `DriverTextSvg.java:113-126`'s RENDER-time-only preamble, plus the TAB-STOP expansion `AtomText.java:210-256` applies to a member row's `'text'` atom before any of that. |
| `class-member-creole-sea.ts` | `atomFontSpec`, `mutedAtomFontSpec`, `seaLineHeightAndSpan`, `textAtomDy`, `atomTopDy`, `noteLineAtomDy`, `noteImageAtomTop` | class-member-creole-sea.ts — the `Sea`-placement math `class-member- creole.ts#resolveMemberAtoms` consumes (SI30 `decisions.md#D2/#D3`), split out purely to keep that file under the project's 500-line cap (same precedent as `class-member-d |
| `class-member-creole.ts` | `MemberRenderAtom`, `MemberRowBuild`, `memberBaseFont`, `buildMemberAtoms`, `resolveMemberAtoms`, `resolveOneAtom`, `buildMemberRow`, `buildWrappedMemberRows`, `splitMemberDisplayLines`, `atomsToPlainText` | class-member-creole.ts — routes ONE classifier member row's display text through the shared creole atom engine (`core/klimt/creole/`, built for description by mission E2r) instead of drawing it as a single plain `<text>` element. |
| `class-member-display.ts` | `splitMemberDisplayLines`, `atomsToPlainText` | class-member-display.ts — the physical-line splitter + plain-text projection for classifier member rows. |
| `class-member-icon-style.ts` | `MemberIconStyles`, `annotateMemberIconStyles`, `memberIconColors` | The merged style of a member row's visibility icon: `modifier.getStyleSignature()` on the diagram's builder. |
| `class-member-parser.ts` | `parseMemberLine` | Member (attribute/method) line parsing for PlantUML class diagrams. |
| `class-member-render-atom.ts` | `MemberRenderAtom`, `MemberRowBuild` | class-member-render-atom.ts — `MemberRenderAtom`/`MemberRowBuild`, the render-ready shapes `class-member-creole.ts#resolveMemberAtoms` produces. |
| `class-member-rows.ts` | `SECTION_MARGIN_TOP`, `ROW_TEXT_LEFT_MARGIN`, `rowIconZoneWidth`, `sectionHeight`, `isMethodMember`, `SectionRowContext`, `buildSectionRows`, `sectionWidth`, `FlatMemberRows`, `buildWrappedSectionRowBuilds`, `annotateWrappedMembers` | Member-row/compartment sizing helpers for the generic class/interface/ enum/annotation classifier box (`class-layout-helpers.ts# measureGenericClassifier`). |
| `class-member-sprite-render.ts` | `renderMemberRowDrawable`, `imageAtomMarkup` | class-member-sprite-render.ts — draws a member row's `'drawable'` atom (C-4, cdd3-T23): the `DrawablePrimitive[]` decomposition `class-member-atom-resolve.ts#resolveSpriteAtom` already resolved at LAYOUT time, placed at the row's own RENDER |
| `class-multiline-element.ts` | `continueMultilineElement`, `tryOpenMultilineElement` | Mechanism A (unknown-bucket-routing-repair, T7): `CommandCreateElementMultilines` ported into the class engine — a multi-line descriptive-leaf declaration, UNGATED by `allowmixing` (unlike the single-line `CommandCreateElementFull2` this po |
| `class-namespace-colors.ts` | `groupBorderColor`, `groupTitleColor`, `packageFillValue` | The per-group `Colors` a cluster reads beside its styles: `LINE` for the border and `TEXT` for the title. |
| `class-namespace-decorations.ts` | `setNamespaceUrl`, `setNamespaceColor` | `Namespace.url` / `Namespace.color` setters, split out of `class-container.ts` to keep that file under the project's 500-line cap (T11) -- re-exported there so `import { setNamespaceUrl } from './class-container.js'` call sites are unaffect |
| `class-namespace-folder-outline.ts` | `FolderTabGeo`, `folderPathD`, `folderPolygonPoints`, `FolderPolygonPaint`, `FolderTabPaint`, `groupOutlinePaint`, `renderFolderPolygon`, `renderFolderTabShape`, `renderGroupRect` | class-namespace-folder-outline.ts — the folder-tab OUTLINE shape builders (`USymbolFolder#drawFolder`'s two branches: the default rounded-arc `UPath`, and the `skinparam style strictuml` sharp-corner `UPolygon`). |
| `class-namespace-ink-shape.ts` | `resolveNamespaceInkShape` | class-namespace-ink-shape.ts -- `buildNamespaceGeos`'s per-namespace `LimitFinder` ink-rule selection, moved verbatim out of `class-geo-builders.ts` (cdd7-T2a file-cap move; no behaviour change). |
| `class-namespace-resolve.ts` | `GENERIC_BODY_PATTERN`, `GENERIC_CLAUSE_RE`, `splitTopLevelCommas` | The generic-clause grammar for class diagrams. |
| `class-namespace-shape.ts` | `PACKAGE_ROUND_CORNER`, `titleFontColor`, `getHTitle`, `getWTitle`, `getTitleBaselineOffset`, `PACKAGE_STROKE_WIDTH`, `measureEmptyPackageLeafDim`, `renderEmptyPackageIcon`, `EmptyPackageLeafDim`, `EmptyPackageLeafExtras`, `renderNamespaceFolder`, `renderNamespaceRect` | class-namespace-shape.ts — a class diagram's package cluster as SVG strings: `USymbolFolder#asBig`'s tab-notch folder and `USymbolRectangle#asBig`'s plain rectangle (`skinparam packageStyle rect`). |
| `class-namespace-title-image.ts` | `TitleRunsDraw`, `titleImage` | class-namespace-title-image -- a cluster title's image run and the draw context it needs (unwind2-S11), split out of `class-namespace-title- runs.ts` to keep that file under the repo's 500-line cap. |
| `class-namespace-title-ink.ts` | `TitleInkPlacement`, `namespaceTitleInk`, `folderTitlePlacement`, `rectTitlePlacement`, `namespaceDrawnInk` | cdd3-T31 (E1-2 = E2-8): the `LimitFinder` ink of a class group title drawn through the plain-string paths (`class-namespace-shape.ts #renderNamespaceFolder`/`#renderNamespaceRect`, `class-empty-package.ts #renderEmptyPackageIcon`). |
| `class-namespace-title-runs.ts` | `TitleRunsDraw`, `TITLE_LOCAL_TOP_OFFSET`, `TITLE_LOCAL_LEFT_OFFSET`, `NamespaceTitleRun`, `namespaceTitleRuns`, `NamespaceTitleLine`, `namespaceTitleLines`, `namespaceTitleWidth`, `namespaceTitleHeight`, `namespaceTitleLineBaselines`, `renderNamespaceTitleBlock`, `renderNamespaceTitleRuns`, `NamespaceTitleRenderInput`, `NamespaceTitleFallback`, `renderNamespaceTitleAuto` | class-namespace-title-runs.ts — cdd-T26: resolves a namespace/package folder-tab or rect title's `<img:>`/`<$sprite>` markup, split out of `class-namespace-shape.ts` purely to keep that file under the repo's 500-line cap (same precedent as |
| `class-namespace-title-table.ts` | `NamespaceVisibilityBlock`, `namespaceVisibilityBlock`, `namespaceTitleTableDimsFor`, `namespaceFolderTitle` | `ClusterHeader`'s title-table sizing for a class/object package cluster -- split out of ./class-dot-graph.ts (T4, namespace-cluster-box mission, 500-line file-cap compliance; pure move, no behavior change from the split itself, mirroring st |
| `class-namespace-title-wrap.ts` | `TitleRunAssets`, `atomRuns`, `wrappedTitleRuns` | A class group title's creole atoms -> drawn runs, wrapped at the title style's `MaximumWidth`: upstream 927f7531ddf builds a cluster title with `label.create9(fontConfiguration, alignment, g.getSkinParam(), style.wrapWidth())` (`ClusterHead |
| `class-namespace-usymbol-shape.ts` | `resolveKeywordUSymbol`, `namespaceUSymbolInk`, `DrawnNamespaceUSymbol`, `renderNamespaceUSymbol` | class-namespace-usymbol-shape.ts — cdd-T12 (diagnosis A2b E3): a NON-EMPTY `package X <<Node>>` / `<<Database>>` / `<<cloud>>` / `<<Rectangle>>` container draws its USymbol's own `asBig` chrome, not the default folder-tab outline. |
| `class-namespace.ts` | `makeClassifier`, `collapseEmptyNamespace`, `collapseEmptyNamespacesFinal`, `splitTopLevelCommas`, `GENERIC_BODY_PATTERN`, `GENERIC_CLAUSE_RE`, `packedGroupRanksField` | Namespace-splitting helpers for class diagrams. |
| `class-nested-diagram-renderer.ts` | `EmbeddedDiagramDepthError`, `MAX_NESTED_DIAGRAM_DEPTH`, `RenderNestedDiagramFn`, `RenderedEmbeddedImage`, `EmbeddedRenderer`, `createNestedDiagramRenderer`, `registerClassNestedDiagramRenderer`, `getClassNestedDiagramRenderer`, `registerNestedDiagramRenderers` | class-nested-diagram-renderer.ts — CDD T27: a real `NestedDiagramRenderer` (`core/EmbeddedDiagram.ts`'s injected seam, `EmbeddedDiagram.ts:195-197`) built in the class engine's own code, per that file's own doc comment ("never inside `Embed |
| `class-node-map-order.ts` | `inNodeMapOrder` | `Bibliotekon#allNodes` (`svek/Bibliotekon.java:54,74,182-184`): the `LinkedHashMap` of every `SvekNode` in `createNode` order — the order `GraphvizImageBuilder#printGroups`/`printEntities` construct them, which is the ColorSequence order `c |
| `class-note-columns.ts` | `removeEmptyColumns` | class-note-columns.ts -- `BlocLines#removeEmptyColumns`, the only normalisation upstream applies to a multi-line note body: drop the leading column while EVERY non-empty line starts with a space or tab. |
| `class-note-decl-ast.ts` | `NotePosition`, `ClassNote` | Class-diagram Note AST types (NotePosition, ClassNote). |
| `class-note-entities.ts` | `NoteDecorations`, `addAttachedNote`, `addMemberTip`, `addFreeNote`, `addNoteOn` | The class note commands' entities through `ClassDiagram` (cmc T4, D6): an attached note is a `NOTE` leaf on a `GMN` quark, a member tip shares one `TIPS` leaf per (host, side), a free note is a `NOTE` leaf on its alias's quark. |
| `class-note-link-box.ts` | `LinkNoteDim`, `measureLinkNoteDim` | `note on link`'s own note-image dimension -- split out of class-layout-edge-labels.ts purely to keep that file under the project's 500-line cap (T10 addition). |
| `class-note-on-link.ts` | `NOTE_ON_LINK_RE`, `NOTE_ON_LINK_MULTI_RE`, `NoteOnLinkColors`, `parseNoteOnLinkColors`, `resolveLinkNotePosition`, `applyNoteOnLink`, `CONSTRAINT_ON_LINKS_RE`, `applyConstraintOnLinks` | `note on link` + `constraint on links` — split out of `class-notes.ts` (500-line file cap, cdd5-T3c) to make room for the namespace-qualification fix in that file; re-exported from `class-notes.ts`. |
| `class-note-target.ts` | `refuseUnknownNoteTarget` | Whether a note command's target exists when the command runs. |
| `class-notes.ts` | `NOTE_STEREO`, `NOTE_STEREO_CAPTURE`, `NOTE_COLOR`, `NOTE_URL`, `NOTE_TARGET`, `PendingNote`, `isNoteCloser`, `finalizePendingNote`, `handlePendingNoteLine`, `NOTE_ON_LINK_RE`, `NOTE_ON_LINK_MULTI_RE`, `parseNoteOnLinkColors`, `resolveLinkNotePosition`, `applyNoteOnLink`, `CONSTRAINT_ON_LINKS_RE`, `applyConstraintOnLinks`, `NoteOnLinkColors` | Note-block accumulation + note AST construction for the class parser. |
| `class-object-commands.ts` | `parseObjectField`, `OBJECT_COMMANDS` | `object` declaration commands for the class diagram parser. |
| `class-object-display.ts` | `CANONICAL_OBJECT_SEPARATOR`, `objectDisplayText` | An object leaf's DISPLAY text, as the jar draws it. |
| `class-object-fields.ts` | `formatObjectMemberText`, `methodOrFieldHeight`, `objectFieldWrapWidth`, `measureObjectFields` | Object member-row measurement group -- the field/row math consumed by ./class-object-sizing.ts's field-based `object` leaf branch. |
| `class-object-header-ink.ts` | `HeaderText`, `headerInkField` | How far an `object`, `map` or `json` header's text reaches above its box. |
| `class-object-header-split.ts` | `objectHeaderSplitPaint`, `objectRoundCorner`, `headerSplitDrawsPath` | Whether an `object`, `map` or `json` box draws its header as a second shape, and in what paint. |
| `class-object-map-header.ts` | `Dim`, `NameMargin`, `FIXED_NAME_MARGIN`, `marginedNameDim`, `HeaderRowsOptions`, `stereoFace`, `wrapGuillemet`, `baselineOffsetFor`, `stereotypeLabelsShown`, `titleDimension`, `measureStereo`, `headerRows`, `nameRowCountFields` | Header-row math (name + optional stereotype, stacked, centered) SHARED by object/map/json (`kind:'object'`) leaves in the class diagram layout engine (./layout.ts). |
| `class-object-map-sizing.ts` | `Dim`, `measureNameBlock`, `titleDimension`, `measureStereo`, `headerRows`, `baselineOffsetFor`, `nameRowCountFields`, `marginedNameDim`, `FIXED_NAME_MARGIN`, `floorAtMinimumWidth`, `cellWrapWidth`, `objectBodyReportsPorts`, `objectShadowing` | `skinparam minClassWidth` floor — SHARED by object/map/json (`kind:'object'` boxed leaves) in the class diagram layout engine (./layout.ts). |
| `class-object-member-creole.ts` | `ObjectMemberRun`, `ObjectMemberRow`, `ObjectMemberLayout`, `buildObjectMemberRows` | An object leaf's member rows, built through the creole engine — with tab stops preserved. |
| `class-object-name-block.ts` | `measureNameBlock` | An object, map or json name as its creole sheet. |
| `class-object-sizing.ts` | `measureObjectClassifier` | Object classifier sizing — the `kind:'object'`-SPECIFIC field/body math for the class diagram layout engine (./layout.ts). |
| `class-object-style.ts` | `annotateObjectStyles` | The merged styles an `object`, `map` or `json` leaf's image reads (csq D3), all on the diagram's builder (`getSkinParam().getCurrentStyleBuilder()`). |
| `class-object-value.ts` | `ObjectImageStyles`, `FlatValue`, `objectValue`, `objectWrapWidth`, `objectPaint`, `objectFontColor` | One property of an `object`, `map` or `json` leaf, read from its merged style (csq D3) with the theme's answer below it. |
| `class-package-style.ts` | `PACKAGE_ROUND_CORNER`, `PACKAGE_SYMBOL`, `DEFAULT_GROUP_FONT_COLOR`, `usymbolClusterBucket`, `isFolderFamilyUSymbol`, `byStereo`, `isNoPaint`, `titleFontColor`, `packageTitleFontColor`, `elementTitleFontColor`, `elementStereoFontColor`, `elementLineStyle`, `packageBorderColor`, `packageBorderThickness`, `emptyPackageThickness`, `emptyPackageBorder`, `clusterStereoFontColor`, `emptyPackageStereoFontColor`, `packageTitleFaces`, `packageTitleFontFamily`, `packageTitleFontSize`, `namespaceColorFill` | The theme's tiers for a class diagram's package: what a cluster (`Cluster#drawU`) and a collapsed-empty package leaf (`EntityImageEmptyPackage`) read before csq T11. |
| `class-page-finish.ts` | `ClassPage`, `pageDiagramFactory`, `beginPage`, `finishPage` | A finished class page (cmc T4, D4/D7): `ClassDiagram#checkFinalError` on the model (T7, D9), the model projected to the `ClassDiagramAST` layout reads with what `checkFinalError` changed, then `getTextBlock`'s closing phantom sweep, then th |
| `class-paint.ts` | `BLACK`, `SKIN_ROUND_CORNER`, `resolvedPaint`, `fontAttrs` | Paint, corner and font values several class modules share. |
| `class-parse-entities.ts` | `tickOf`, `idOfQuark`, `groupIdOfQuark`, `parentIdOfQuark`, `quarkOf`, `leafTypeOfKind`, `usymbolOf`, `newClassifierRecord`, `LeafCreation`, `createLeafRecord`, `namespaceRecordOf`, `recordIdOf`, `fileUnder`, `recordOfEntity` | The class commands' entity creation through `ClassDiagram` (cmc T4a/T4b, D4/D6): every leaf and group a command names resolves its quark with core `quarkInContextSafe` and is created with `reallyCreateLeaf` or `gotoGroup`, in the order the |
| `class-parse-state.ts` | `ParseState`, `PendingMultilineElement`, `pendingBodyRecord`, `recordById`, `currentRefusedAt`, `refuseExecution`, `refuseSyntax` | Mutable class-parser state (local to each `parseClass` call). |
| `class-port-rows.ts` | `edgePortAttrs`, `applyShapeAndPorts`, `PortRowMemberInput`, `PortRowCompartmentInput`, `classPortRows`, `classifierPortShortNames`, `classPortShortNamesById` | `Ports` production for the class engine's `RECTANGLE_HTML_FOR_PORTS` leaves — the DOT-input half of `SvekNode#appendLabelHtmlSpecialForLink`'s `((WithPorts) image).getPorts(stringBounder)` call (svek/SvekNode.java:269). |
| `class-port-style.ts` | `PORT_SNAME`, `annotatePortStyles`, `portFont` | The merged style a class diagram's port leaf reads (csq T10): `AbstractEntityImageBorder#getStyle`, `PORT` with the diagram's name and the stereotype, on the diagram's builder. |
| `class-relationship-ast.ts` | `MiddleDecor`, `RelationshipType`, `LinkDecor`, `Relationship` | Class-diagram Relationship AST types. |
| `class-relationship-colors.ts` | `RelColors`, `parseRelColors` | cdd3-T10 (S-4t): the colour half of a relationship's trailing `#color[;key:color]` spec (`CommandLinkClass.java:368`'s `link.setColors(color().getColor(...))`, `color()` = `ColorParser.simpleColor(ColorType.LINE)` at `:173-174`). |
| `class-relationship-decor-ast.ts` | `RelationshipType`, `LinkDecor` | `RelationshipType`/`LinkDecor` — split out of class-relationship-ast.ts (pure move, no behavior change) to keep that file under the repo's 500-line-per-file cap; re-exported from there for existing import sites. |
| `class-relationship-field-builder.ts` | `resolveRelationshipEndpoints`, `resolveRelationshipLabel`, `buildRelOptionalFields` | `parseRelationshipWithArrow`'s per-section field resolution — split out of class-relationship-parser.ts (mechanical extraction: identical logic and Java citations, purely relocated) to keep that function under the repo's per-function NLOC/C |
| `class-relationship-id-grammar.ts` | `CLASS_ID`, `stripQuotes`, `QuarkNames`, `splitLinkEndpoint`, `splitEndpointPort` | Relationship-endpoint identifier grammar (`CLASS_ID`) plus the two small endpoint-string helpers built on it (`stripQuotes`, `splitEndpointPort`), split out of class-relationship-parser.ts to keep that file under the repo's 500-line-per-fil |
| `class-relationship-label-decompose.ts` | `decomposeLabel` | `decomposeLabel` — split out of class-relationship-parser.ts (pure move, no behavior change) to keep that file under the repo's 500-line-per-file cap. |
| `class-relationship-parser.ts` | `CLASS_ID`, `stripQuotes`, `splitEndpointPort`, `REL_DISPATCH_RE`, `pickDirectional`, `OptionalRelFields`, `WrittenLinkArgs`, `sidedRelFields`, `decomposeLabel`, `parseRelationshipWithArrow` | Relationship (arrow) line parsing for PlantUML class diagrams. |
| `class-role-label-box.ts` | `reservedLabelBox` | The DOT box reserved for one end's quantifier-or-role, split out of `class-layout-edge-labels.ts` (500-line cap). |
| `class-role-margins.ts` | `mergeMarginMaps`, `mergeMargins`, `roleMarginsByEntity`, `entityMarginsByEntity` | Node margins reserving room for association role labels. |
| `class-scale-geo-body.ts` | `scaleEmbeddedBlock`, `scaleEnhancedBody`, `scaleJsonBody` | class-scale-geo-body.ts — enhanced-body/json-body scaling helpers for `class-scale-geo.ts` (cdd-T29, D4). |
| `class-scale-geo-edge.ts` | `scaleEdgeGeo` | class-scale-geo-edge.ts — `EdgeGeo` scaling helpers for `class-scale- geo.ts` (cdd-T29, D4). |
| `class-scale-geo-note.ts` | `scaleLineTable`, `scaleNoteGeo` | class-scale-geo-note.ts — `NoteGeo` scaling for `class-scale-geo.ts` (cdd-T29, D4). |
| `class-scale-geo-row.ts` | `scaleAtom`, `scaleRow`, `scaleGenericTag`, `scaleFolderTab`, `scaleSymbolInk`, `scaleBadgeSpriteImage`, `scaleDashArrayString` | class-scale-geo-row.ts — row/atom/chrome-level pure scaling helpers for `class-scale-geo.ts` (cdd-T29, D4). |
| `class-scale-geo.ts` | `ScaleSpec`, `scaleClassGeometry`, `ScaledTheme`, `scaleClassTheme` | class-scale-geo.ts — the `scale ...` directive for the class engine, applied at the layout->render boundary (cdd-T29, D4 -- `plans/class-divergence-drive/decisions.md`). |
| `class-shadow.ts` | `CLASS_SHADOW_FILTER_ID`, `buildClassShadowFilterDef`, `classShadowFilterUrl` | class-shadow.ts — mission skin-file-loading (deferred D3 item, CLASS- scoped): the `<filter>` def markup for a class diagram's drop shadow, as a plain STRING (class's own renderer emits SVG strings directly, not via klimt's `XmlNode`-based |
| `class-shape-leaf.ts` | `ShapeLeafStyle`, `isBranchLeaf`, `isShapeLeaf`, `annotateShapeLeafStyles`, `shapePaint`, `shapeShadowing`, `lollipopFont`, `lollipopDesc`, `drawLollipopDesc` | What a class diagram's three shape leaves are measured and drawn with (csq T13): the interface lollipop, the diamond of an association (`<> X`, and `diamond X`, a branch) and the point of an association class. |
| `class-shield-helpers.ts` | `ClipRect`, `isRowPortKind`, `clipClusterEdgeEnds`, `MagneticClusterBox`, `clusterMagneticBorder`, `clusterClipRect`, `applyClusterMagneticBorders`, `packageEndpointAnchors`, `shieldedClassifierIds` | Port/qualifier "shield" helpers for the class diagram DOT-graph builder (./class-dot-graph.ts). |
| `class-skin-param.ts` | `ClassSkinParam` | The skin param `ClassDiagram` and its commands read (cmc D3): description's skin param (the cuca skin param plus the three symbol styles `CommandCreateElementFull2` and `CommandPackageWithUSymbol` read through `USymbols`), plus `classAttrib |
| `class-sprite-back.ts` | `classifierRowBack`, `atomsOverBack` | class-sprite-back.ts — the `Back` a classifier's text is drawn on, so a creole `<$sprite>` atom tints from it as upstream does at draw time (`SpriteMonochrome.java:215-217`, `ug.getParam().getBackcolor()`; unwind2-S7). |
| `class-state-leaf.ts` | `measureStateLeaf`, `stateLeafDrawsNoGroup`, `renderStateLeaf`, `annotateStateLeafStyles` | A `state` leaf in a class document (`allow_mixing`). |
| `class-stereotype-command.ts` | `STEREOTYPE_STATEMENT_RE`, `applyStereotypeStatement` | The standalone `<Name> <<stereotype>>` statement — sets the stereotype of an ALREADY-DECLARED classifier (upstream `CommandStereotype`, G2 N24). |
| `class-stereotype-layout.ts` | `atomTextLineHeight`, `HeaderInfo`, `computeHeaderInfo`, `buildHeaderRows`, `GenericTagDim`, `measureGenericTagDim`, `GenericTagGeo`, `buildGenericTagGeo` | Class header-row + generic type-parameter-tag layout. |
| `class-stereotype-style.ts` | `StereotypeFontValues`, `STEREOTYPE_FONT_DEFAULTS`, `stereotypeOf`, `annotateStereotypeFonts`, `mergedStyleFields`, `styledStereoFace` | The font of a classifier's `<<stereotype>>` label (and, for classes, of the generic box that shares it): the `stereotype` style of the leaf's own query, `forStereotypeItself(stereotype)` (upstream 53fba993513 for classes, e7e3d8063b5 / #301 |
| `class-stereotype.ts` | `CLASS_STEREOTYPE_FONT_SIZE`, `DEFAULT_GUILLEMET`, `wrapGuillemet`, `splitStereotypeLabels`, `splitStereotypeStyleTags`, `parseCircledCharDecoration`, `parseCircledSpriteDecoration`, `GuillemetPair`, `CircledCharDecoration`, `CircledSpriteDecoration`, `measureStereoLabelWidths`, `stereoLineHeight`, `stereoBlockDim`, `StereoRowsInput`, `buildStereoRows`, `computeHeaderInfo`, `buildHeaderRows`, `measureGenericTagDim`, `buildGenericTagGeo`, `HeaderInfo`, `GenericTagDim`, `GenericTagGeo`, `rawStereotypeLabels`, `coreVisibleLabels`, `applyStereotypeHideShow`, `resolveVisibleStereotypeLabels`, `leafStereotypeSizing`, `resolveStyleStereotypeTags`, `stereotypeLabelFields`, `StereotypeLabelFields` | Classifier header stereotype row(s) — `HeaderLayout#getDimension`/`#drawU`'s `stereoDim`/`xStereo`/`yStereo` terms (G2 N24; the mechanism N21/N22/N23 repeatedly named and deferred as an explicit DOT-gate/width-formula risk — N23's own Mecha |
| `class-style-annotate.ts` | `annotateStyles` | The merged styles stored on a class AST before it is laid out, so the sizer and the renderer read one answer (csq D3). |
| `class-style-builders.ts` | `CLASS_STYLE_NAME`, `entityBuilderOf`, `diagramBuilderOf`, `linkBuilderOf`, `pageBuilderOf` | The style builder each class element's image reads (csq D2, the table in `plans/class-style-queries/decisions.md#upstream-query-sites`): - the *entity*'s, `getEntity().getCurrentStyleBuilder()` (`Entity.java:760-773`): the one current when |
| `class-svek-pass0.ts` | `ConstraintLink`, `SvekDrawState`, `svekPass0`, `runSvekPass1` | cdd4-T10 — the draw state `SvekResult#drawU` carries from its first pass into its second. |
| `class-tag-legacy.ts` | `legacyTagEntry` | The per-stereotype class values a caller's `RenderOptions.theme` can set (`graph.classTagCascade`), for the caller tier (csq D4). |
| `class-together.ts` | `openTogetherBlock`, `closeBraceScope` | `together { }` and `}` for the class parser, through `ClassDiagram` (cmc T4b). |
| `class-url-command.ts` | `URL_STATEMENT_RE`, `applyUrlStatement` | The standalone `url [of\|for] <Code> [is] [[url]]` statement — attaches a url to an already-declared classifier (`classdiagram/command/ CommandUrl.java`). |
| `class-url.ts` | `UrlInfo`, `applyTopUrl`, `parseUrlBracket`, `URL_BRACKET_RE`, `applyTopUrlToClassifiers` | `[[url]]` link grammar — G2 N15 (README item #7, deferred since N6). |
| `class-visibility-icon-shapes.ts` | `STROKE_WIDTH`, `IconShapeCtx`, `drawIconShape` | The visibility icon's shape primitives (`VisibilityModifier#drawSquare`/ `drawCircle`/`drawDiamond`/`drawTriangle`) -- moved out of ./class-visibility-icon.ts unchanged (cdd6-T3d, 500-line cap) when the caller's ambient stroke was threaded |
| `class-visibility-icon.ts` | `VISIBILITY_ICON_SIZE`, `iconSizeOf`, `colorsFor`, `visibilityModifierName`, `renderVisibilityIcon`, `renderMemberVisibilityIcon`, `VisibilityIconAmbient`, `renderVisibilityIconAt`, `renderVisibilityUrlBackground`, `visibilityIconOriginY`, `memberIconBlockHeight`, `visibilityMemberStep`, `visibilityIconOriginYFromTop`, `rowIconTopOriginY` | Member-row visibility icon shape/color (G2 N6). |
| `class-visibility.ts` | `hiddenClassIds`, `removedClassIds`, `isRelationshipRemoved`, `withoutRemoved`, `portionShown`, `circleShown`, `stereotypeShown`, `memberShown`, `shownMembers`, `shownRawBodyLines`, `computeRemovedRanks`, `ExportVisibility`, `exportVisibility` | cmc T8: the hidden, removed and portion answers class layout, ELK and the member rows read, from core through the projection's back-pointers: `Entity#isHidden`/`isRemoved` (the parent chain, `CucaDiagram#isHidden`/`isRemoved` with the singl |
| `class-warnings.ts` | `withSkinParamWarnings`, `withClassWarningBanner` | Class diagram skinparam warnings: `CommandSkinParam#executeArg` adds a `Warning` for some line-form assignments (`ParticipantPadding`, `handwritten`, `padding`), `TitledDiagram#getWarnings` collects them and `DiagramChromeFactory#addWarning |
| `ClassDiagram.ts` | `ClassDiagram`, `parentOf`, `createClassDiagram` | `ClassDiagram`: the class diagram (class, object, map, json, and descriptive leaves under `allowmixing`), an `AbstractClassOrObjectDiagram` whose commands build its model through core's quark namespace, entity factory, group stack and link |
| `index.ts` | `classPlugin` | Class diagram plugin — wires together parser, layout, and renderer for use with the DiagramRegistry dispatcher. |
| `layout-ink-extent.ts` | `ClassInkOptions`, `ClassDocumentDims`, `computeClassBorderRectDims`, `computeClassRawInkDims`, `applyClassDocumentMargin`, `classDocumentMargin`, `documentMarginField`, `computeClassDocumentDims`, `InkShift`, `computeClassInkShift`, `assembleShiftedGeometry` | layout-ink-extent.ts — G2/N5: the `SvekResult`/`TextBlockExporter` document-dimension recipe (svek/SvekResult.java:126-133, core/TextBlockExporter.java:200-202,751-753), ported for CLASS's own pure-string layout (no klimt `UGraphic`, so `co |
| `layout.ts` | `formatMemberText`, `ROW_TEXT_LEFT_MARGIN`, `isNoteGeo`, `isClassifierGeo`, `classifierLeaves`, `noteLeaves`, `ClassifierGeo`, `EdgeGeo`, `NamespaceGeo`, `ClassGeometry`, `JsonBodyItem`, `ClassLeafGeo`, `preMeasureClassifiers`, `layoutSinglePage`, `layoutMultiPage`, `classPageAst`, `classPageCount`, `sliceClassGeometryPage`, `layoutClass` | Class diagram layout engine. |
| `note-freestanding.ts` | `findFreestandingNoteRelationshipIndices`, `findFreestandingNoteConnectors` | note-freestanding.ts — G2/N16 Kind B: a freestanding note (`note "text" as N1`, no host classifier/position) connected to a REAL classifier via a plain relationship line (`N1 .. |
| `note-hidden.ts` | `markHiddenNotes` | hnh T2a (#204, D1): a class/object `NOTE` or `TIPS` leaf's hidden flag, carried onto its {@link NoteGeo} so the renderer can draw it under `UHidden` (nothing). |
| `note-layout-groups.ts` | `OPALE_Y_SPACING`, `NoteGroup`, `groupNotes`, `buildNoteGraphParts` | Same-side/same-host note grouping + the seam nodes/edges that go into the svek dot graph. |
| `note-layout-measure-list.ts` | `buildPlainRows`, `matchNumberedLine`, `buildNumberedListRows` | `buildPlainRows` + C-2's `#`-prefixed numbered-list row builder — split out of `note-layout-measure.ts` purely to keep that file under this project's 500-line cap (T26; mirrors that file's own `note-layout- measure-rows.ts` split precedent, |
| `note-layout-measure-rows.ts` | `NoteRow`, `NoteDividerDraw`, `NoteDividerTitle`, `buildDividerDraw`, `NoteTableCell`, `NoteTableDraw`, `buildTableRow`, `NoteLineBuildContext`, `noteLineHeight`, `consumeEmbeddedRow` | Row builders split out of `note-layout-measure.ts` (500-line module cap): the shared row/context types + per-row height rule, the A12 creole-table grid row (`StripeTable`/`AtomTable` geometry), and the R2b `{{ ... |
| `note-layout-measure-table.ts` | `NoteTableCell`, `NoteTableDraw`, `buildTableRow`, `TableCellLine` | The A12 creole-table grid row (`StripeTable`/`AtomTable` geometry), split out of `note-layout-measure-rows.ts` (500-line module cap, T2d) -- a pure move for every symbol except the `<#color>` capture the module doc comment on {@link NoteTab |
| `note-layout-measure.ts` | `NoteMeasurement`, `measureNote` | Note text measurement — a clean leaf of the note-layout module family. |
| `note-layout-tip.ts` | `mapNoteGeos` | Note geo building: maps a completed dot layout back to `NoteGeo[]` for the two draw passes (`mapNoteGeos`, the entry point), one geo per ORIGINAL note, stacked within its group's laid-out box. |
| `note-layout-types.ts` | `NoteLeafType`, `NoteGeo`, `TipRequest`, `ClassifierAnchor` | Shared types for the note-on-entity layout module family (`note-layout.ts` + siblings). |
| `note-layout.ts` | `NoteGeo`, `NoteLeafType`, `TipRequest`, `ClassifierAnchor`, `buildNoteGraphParts`, `mapNoteGeos` | Note-on-entity layout for class diagrams. |
| `note-opale.ts` | `opalePolygonLeft`, `opalePolygonRight`, `opalePolygonUp`, `opalePolygonDown`, `opaleCorner`, `getOpaleStrategy`, `resolveOpaleConnector`, `OpalePoint`, `OpaleBox`, `OpaleConnector`, `OpaleDirection`, `buildOpaleNoteGeo`, `matchScore`, `getBestMatchRow` | The fuzzy member-line matcher and the class engine's own opalisable-note geo builder — `cucadiagram/BodierAbstract.java#getBestMatch`/`matchScore`, used to resolve a member-tip's `::member` against a classifier's rendered row text. |
| `note-tips-resolve.ts` | `TipShape`, `TipResolution`, `resolveTips` | Draw-time resolution of a `'TIPS'` leaf against its host -- the port of `EntityImageTips#drawU`'s per-tip loop as a PURE function of the finished geometry, consumed by both draw passes: `class-ink-box.ts#buildInkBox` (this port's `LimitFind |
| `object-kind-style.ts` | `ObjectKind`, `isObjectKind`, `ObjectKindFont`, `HeaderFontOverride`, `resolveObjectBodyFont`, `resolveHeaderFontOverride`, `headerFontSpec` | Style resolution for the three object-diagram entity images -- `object` (`EntityImageObject`), `map` (`EntityImageMap`) and `json` (`EntityImageJson`). |
| `parser.ts` | `ensureClassifier`, `ParseState`, `startNewPage`, `parseClass` | Parser for PlantUML class diagrams. |
| `renderer-arrowhead-contact.ts` | `ContactRect`, `resolveContactSide` | renderer-arrowhead-contact.ts — cdd3-T33 (C-11): the class engine's own `nodeContact` resolution for `SvekEdge#getExtremitySimplier`'s `side` lookup (`SvekEdge.java:544-546` — `if (nodeContact != null) side = nodeContact.getRectangleArea(). |
| `renderer-arrowhead-ink.ts` | `EdgeExtremityInk`, `edgeExtremityInk` | renderer-arrowhead-ink.ts — `edgeExtremityInk`, split out of `renderer- arrowhead.ts` when cdd-T29 round 2's `scaleK` threading pushed that file back over the 500-line hook cap (pre-authorised split, same precedent as this round's other spl |
| `renderer-arrowhead-middle.ts` | `MiddleDecorColors`, `buildMiddleDecorMarkup` | renderer-arrowhead-middle.ts — cdd-T7 (A5/M4, A2a/M6): mid-link decoration (`-0)-` etc.), `MiddleCircle`/`MiddleCircleCircled#drawU`. |
| `renderer-arrowhead-move.ts` | `movePointsStart`, `movePointsEnd`, `kalEndTranslate`, `plus` | renderer-arrowhead-move.ts — `DotPath#moveStartPoint`/`#moveEndPoint` on the flat `EdgeGeo.points` list, split out of `renderer-arrowhead.ts` (cdd2-T12, pre-authorised split, re-exported from there) so the three class-side callers of the SA |
| `renderer-arrowhead.ts` | `decorName`, `EdgeArrowheads`, `EdgeArrowheadOptions`, `buildEdgeArrowheads`, `applyDecorTrim`, `movePointsStart`, `movePointsEnd`, `kalEndTranslate`, `EdgeExtremityInk`, `edgeExtremityInk`, `buildMiddleDecorMarkup`, `MiddleDecorColors` | renderer-arrowhead.ts — mission G2 N1, mechanism 2 ("SVG root shell"), part C: replaces `class/renderer.ts`'s SVG-`<marker>`-reference arrowheads (`arrowHeadRef` + `markerEnd`/`markerStart`) with the SAME inline-polygon extremity shapes the |
| `renderer-assoc-lollipop.ts` | `renderAssocPoint`, `renderAssociationDiamond`, `renderAssociationLeaf`, `renderLollipopCircle`, `renderLollipopLabel` | The draws of a class diagram's three shape leaves: the point of an association class (`(A, B) .. |
| `renderer-body-enhanced.ts` | `buildEnhancedBodyPrimitives` | renderer-body-enhanced.ts — draws a classifier's `EnhancedBodyGeo` (`class-body-enhanced-layout.ts`) primitives in EXACT jar draw order — NOT the classic path's Y-sort merge (`renderer-classifier-box.ts #buildBodyPrimitives`'s own doc comme |
| `renderer-bullet-atom.ts` | `renderBulletAtom` | `renderBulletAtom` -- the creole bullet marker (`klimt/creole/atom/ Bullet.java`), split out of `renderer-note.ts` purely to keep that file under this project's 500-line cap. |
| `renderer-classifier-badge-tag.ts` | `renderBadge`, `renderBadgeSpriteImage`, `renderGenericTag` | `renderBadge` (the kind badge in a classifier's header) and `renderGenericTag` (`class Foo<T>`'s generic type-parameter tag box) -- split out of `renderer-classifier-box.ts` purely to keep that file under this project's 500-line cap. |
| `renderer-classifier-box.ts` | `renderRow`, `pushIconRowPrimitives`, `renderClassifierBox` | renderer-classifier-box.ts — the generic name+members/rows classifier box (every classifier kind not handled by `renderer.ts#tryRenderUSymbol`). |
| `renderer-classifier-colors.ts` | `classDefaultBackground`, `resolveElementBackground`, `resolveElementFont`, `resolveElementHeaderBackground`, `resolveElementHeaderFont`, `resolveClassBackgroundByStereo`, `resolveClassBorderByStereo`, `resolveClassFontColorByStereo`, `classStereotypeBackground`, `classifierFill`, `classBorder`, `classBorderLine`, `CLASS_BORDER_STROKE_WIDTH_DEFAULT`, `classBorderStrokeWidth`, `classStyleLineThickness`, `classBorderStrokeDasharray`, `classDividerDasharray`, `MAP_JSON_DIVIDER_STROKE_WIDTH` | Classifier-box color/border resolution: default + element-scoped background and font lookups, classifier fill, and border stroke. |
| `renderer-classifier-dash.ts` | `classBorderStrokeDasharray`, `classDividerDasharray` | The dash of an object-family or class box's stroke and of its body divider. |
| `renderer-classifier-header-icon.ts` | `renderHeaderVisibilityIcon` | renderer-classifier-header-icon.ts -- the header's visibility icon, split out of `renderer-classifier-box.ts` (500-line cap) when the member rows' icons took their own entry point (`renderMemberVisibilityIcon`, T3g). |
| `renderer-classifier-header-split.ts` | `resolveInlineHeaderColor`, `resolveClassHeaderFill`, `ClassHeaderSplitInput`, `classHeaderSplitRects` | renderer-classifier-header-split.ts — CDD T20 (E1): the `class`/`enum`/ `interface`/`abstract` header-background split (`EntityImageClass #drawInternal`'s four-element form). |
| `renderer-classifier-map-dividers.ts` | `mapColumnDividerEntries` | renderer-classifier-map-dividers.ts — `mapColumnDividerEntries`, split out of `renderer-classifier-box.ts` when cdd-T29 round 2's `scaleK` threading pushed that file back over the 500-line hook cap (pre- authorised split, same precedent as |
| `renderer-classifier-row-font-color.ts` | `isStereotypeLabelRow`, `stereotypeLabelFontColor`, `classifierCascadeFontColor` | `classifierCascadeFontColor` and its own cascade/tier helpers -- split out of `renderer-classifier-rows.ts` purely to keep that file under this project's 500-line cap (T26; mirrors that file's own pre-existing `renderer-classifier-header-sp |
| `renderer-classifier-rows.ts` | `attributeFontSize`, `wrappedVisibilityIconOriginY`, `renderRow`, `renderRowText`, `renderRowAtoms` | Classifier-box row rendering: attribute font sizing, row + row-text emitters, member atom decoration, and row-atom layout. |
| `renderer-classifier-scoped-colors.ts` | `objectDefaultBackground`, `CLASS_BUCKET`, `CLASS_HEADER_BUCKET`, `scopedPaint`, `classScopedColor`, `classHeaderScopedBackground` | The class and object colour tiers that read the style engine's merged values (dss T3b, D2): the buckets `style-element-scope.ts` writes into `theme.colors.elements`. |
| `renderer-document.ts` | `ClassDocument`, `ClassDocumentBody`, `beginClassDocument`, `finishClassDocument` | The class document's composition around its body: the scaled theme, the colour mapper, the document background and `<defs>` preamble, and the returned `RenderFragment`'s fields. |
| `renderer-edge-extras.ts` | `renderEdgeVisibilityIcon`, `renderEdgeNoteBox`, `renderEdgeConstraint`, `renderEdgeCardinalityLabels`, `renderEdgeKalBoxes`, `EdgeDotPathStroke`, `renderEdgeDotPath` | cdd-T7: `renderer-edge.ts`'s overflow — visibility-modifier icon, note-on-link body, and constraint line+text. |
| `renderer-edge-label.ts` | `arrowLabelTextAttrs`, `magicArrowPolygon`, `renderEdgeMainLabel`, `renderEdgeSingleLabel` | renderer-edge-label.ts — a relationship's plain text label, its magic- arrow glyph, and the shared arrow-label font resolution. |
| `renderer-edge.ts` | `hiddenLinkMarkup`, `linkIdForSvg`, `uniqLinkId`, `RenderEdgeContext`, `renderEdge` | Class-diagram edge SVG rendering (path data, link-id escaping, renderEdge). |
| `renderer-elk.ts` | `renderClassElk` | The class document body under `!pragma layout elk` (cdd8 T3a): the `MyElkDrawing` the maker returned (`CucaDiagramFileMakerElk.java:498`), drawn in place of the svek body inside the same document (`renderer-document.ts`). |
| `renderer-empty-package-leaf.ts` | `renderEmptyPackageLeaf` | The collapsed-empty package leaf's draw -- moved out of `renderer.ts` (cdd3-T9, 500-line cap) when S-12 added its BACK colour carry. |
| `renderer-entity-port.ts` | `EntityImagePortParams`, `EntityImagePort`, `isClassEntityPort`, `entityPortDisplay`, `entityPortDesc`, `buildEntityImagePort`, `renderClassEntityPort` | `EntityImagePort` -- the image class upstream instantiates for a class-engine `portin`/`portout` leaf (`LeafType.PORTIN`/`PORTOUT`, `GeneralImageBuilder.java:122-127`, checked BEFORE the `DESCRIPTION` branch), in place of the class box / `E |
| `renderer-group.ts` | `leafPortion`, `entityImageCommentKind`, `entityCommentName`, `hiddenEntityMarkup`, `wrapEntity`, `wrapCluster`, `WrapLinkInfo`, `wrapLink`, `renderGroupInheritanceNeighborhood` | renderer-group.ts — G2 N2 (mechanism 3): the per-element `<g class= "entity"\|"cluster"\|"link">` wrapper + `<!--...-->` comment every jar class-diagram fixture stamps around each drawn classifier/namespace/ edge (verified against `bedogi-86- |
| `renderer-leaf.ts` | `ClassLeafRenderContext`, `ClassLeafSink`, `renderClassLeaf` | One class leaf's draw: `renderClass`'s leaf loop body (`renderer.ts`), moved here unchanged so the ELK drawing (cdd8 T3a, `renderer-elk.ts`) draws each node through the SAME code the svek path does — upstream's ELK maker reuses the very ent |
| `renderer-list-number-atom.ts` | `renderListNumberAtom` | `renderListNumberAtom` -- the creole numbered-list header glyph (C-2, `klimt/creole/legacy/AtomTextUtils.java:145-159`'s `createListNumber`/ `ListNumberAtom`), split into its own file mirroring `renderer-bullet- atom.ts`'s identical "own fi |
| `renderer-note-background.ts` | `resolveNoteBackground` | `resolveNoteBackground` -- a note's own fill-color cascade, split out of `renderer-note.ts` purely to keep that file under this project's 500-line cap (T26; mirrors that file's own `renderBulletAtom` split precedent, same reason). |
| `renderer-note-connector.ts` | `renderNoteConnectorPath`, `noteIsConnectorSource`, `noteGmnName`, `NoteConnectorEndpoints`, `resolveNoteConnectorEndpoints`, `renderNoteConnectorLink` | cdd-T9b — a plain note's dashed connector to its host is upstream's OWN ordinary `Link`, not part of the note's own `EntityImageNote` styling (`command/note/CommandFactoryNoteOnEntity.java:342`: `new LinkType (LinkDecor.NONE, LinkDecor.NONE |
| `renderer-note-dispatch.ts` | `NoteRenderContext`, `NoteConnector`, `NoteDrawResult`, `renderOneNote` | One note leaf's draw dispatch -- split out of `renderer.ts` (500-line cap, cdd-T9) so `renderClass`'s single ordered `geo.leaves` loop keeps calling one function per note/tips leaf without growing that file past the complexity-hook line lim |
| `renderer-note-lines.ts` | `FREESTANDING_TABLE_STROKE_WIDTH`, `TableAmbient`, `renderCreoleTable`, `NoteRowExtraPosition`, `renderNoteRowExtra` | renderer-note-lines.ts — draws the two note/label draw-metadata kinds `note-layout-measure(-rows).ts` MEASURES (T10, diagnosis `E13` + `jovigo-38-tuni063`): a block-separator's `<line>` (`----`/`==`/`..`, `BodyEnhancedAbstract#decorate`/`Te |
| `renderer-note-link-box.ts` | `LinkNoteColors`, `renderLinkNoteBox` | `note on link`'s own box — `ComponentRoseNote`, split out of `renderer-note.ts` (500-line hook cap, pre-authorised split re-export; mirrors that file's own header precedent for `renderer-note-lines.ts`/ `renderer-note-connector.ts`/`rendere |
| `renderer-note-stroke.ts` | `NOTE_STROKE_WIDTH`, `NoteStroke`, `resolveNoteStroke`, `resolveNoteFontColor` | cdd3-T24 (E3-8): a class note's own stroke -- `EntityImageNote`'s `borderColor` (`:108`, `style.value(PName.LineColor)`) and `style .getStroke()` thickness (`:283-292` `applyStroke`), which the note renderer used to hard-code as `theme.colo |
| `renderer-note.ts` | `renderBulletAtom`, `NOTE_STROKE_WIDTH`, `noteBodyPathData`, `renderNoteText`, `renderNote`, `renderPlainNote`, `renderTipNote`, `renderOpaleNote` | Note rendering — folded-corner box + dashed connector, or the Opale zigzag-notch member-tip shape (G2/N13). |
| `renderer-openiconic.ts` | `renderOpenIconicAtom`, `renderOpenIconicAtomAtTop`, `renderRowOpenIconicAtom` | Renders one OpenIconic `<&glyph>` `MemberRenderAtom` (G2 N41) -- split out of `renderer-classifier-box.ts#renderRowAtoms` purely to keep that function's own NLOC under this project's complexity cap and to avoid growing `renderer-classifier- |
| `renderer-uid.ts` | `ClassUidPlan`, `ClassUidPlanInput`, `classUidPlanInputFromAst`, `buildClassUidPlan` | renderer-uid.ts — G2 N2 (mechanism 3): entity/cluster/link uid assignment for the class renderer (description reads its uids off the core model, `core/plasma/Plasma.ts`), over class's THREE geometry categories (classifiers, namespaces, edge |
| `renderer-url.ts` | `UrlTaggedPrimitive`, `wrapClassifierBody` | renderer-url.ts — G2 N15 (README item #7): the classifier-level `[[url]]` `<a>`-wrap render decision. |
| `renderer-usymbol-entity.ts` | `buildUSymbolEntityParams`, `usesClassUSymbolEntity`, `renderClassUSymbolEntity` | renderer-usymbol-entity.ts — SI14 T4: draws a class-diagram `usecase`/ `actor` leaf through the SAME faithful `EntityImageDescription.drawU` path the description engine's `renderer-entity.ts#drawEntity` already uses, replacing the hand-roll |
| `renderer.ts` | `renderClass`, `renderClassPage` | Class diagram SVG renderer. |

## `src/diagrams/crash/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandCrashAny.ts` | `CommandCrashAny` | `CommandCrashAny` — any line at all (`〴.` zero or more times), accepted and ignored. |
| `CommandSelectCrash.ts` | `PARSING_CRASH`, `CommandSelectCrash` | `CommandSelectCrash` — `crash when parsing\|finalizing\|drawing`: sets the diagram's crash type, and for `parsing` throws at once from `executeArg` (which `ProtectedCommand` turns into an execution error). |
| `crash-export.ts` | `renderCrash` | `CrashDiagram`'s export: `TitledDiagram`'s `TextBlockExporter` path with no chrome (no annotation command exists in `CrashDiagramFactory`) and no scale: the warnings banner, the `{root, document}` margin (else `getDefaultMargins()`, `Titled |
| `CrashDiagram.ts` | `DRAWING_CRASH`, `FINALIZING_CRASH`, `CrashDiagram` | `CrashDiagram` — the page `@startcrash` draws: an 18-line explanation, sans serif 14, unless a `crash when …` line has set a crash type. |
| `CrashDiagramFactory.ts` | `initCommandsList`, `parseCrash` | `CrashDiagramFactory`: a `PSystemCommandFactory` on `DiagramType.CRASH` (`@startcrash` alone carries it, `DiagramType.java:113-114`) with exactly two commands and no `CommonCommands`, so `CommandCrashAny` swallows every line `CommandSelectC |
| `CrashType.ts` | `CrashType`, `valueOf` | `CrashType` — the phase a `crash when …` line crashes in. |
| `index.ts` | `CrashGeometry`, `crashPlugin` | `CrashDiagramFactory` as a plugin: a `PSystemCommandFactory` on `DiagramType.CRASH`, which `@startcrash` alone carries (`DiagramType.java:113-114`) and the `@startuml` candidate set omits (`DiagramType.java:198-200`), tried last (`PSystemBu |

## `src/diagrams/definition/`

| Module | Exports | Purpose |
|---|---|---|
| `PSystemDefinition.ts` | `PSystemDefinition` | `@startdef`: the page draws only its start line (`@startdef(id=macro)`), sans-serif 14 in black through `Display.getWithNewlines`, so a `\n` breaks and creole markup applies. |
| `PSystemDefinitionFactory.ts` | `PSystemDefinitionFactory`, `parseDefinition`, `DefinitionGeometry`, `definitionPlugin` | `PSystemDefinitionFactory`: a `PSystemBasicFactory` (decisions.md D3). |

## `src/diagrams/description/`

| Module | Exports | Purpose |
|---|---|---|
| `annotation-line-trim.ts` | `trimLineForAnnotationMatch` | `matchAnnotationCommand`'s single-line matchers (`matchTitle` et al., `core/annotations/commands.ts`'s `ORDERED_MATCHERS`) read `lines[i]` verbatim, no internal trim — they require an already-trimmed line, like `state/parser.ts:147-149`'s ` |
| `ast-link.ts` | `DescriptiveLinkStyle`, `DescriptiveLink` | The `DescriptiveLink` half of `ast.ts`, split out (a pure move) to keep that file under the 500-line cap when dei T2b added `DescriptiveNode.leafType`; `ast.ts` re-exports both names, so every import path is unchanged. |
| `ast-stereotype-sprite.ts` | `StereotypeSpriteRef` | `StereotypeSpriteRef` -- moved out of `./ast.ts` (cdd3-T18, pure move, to keep that file under the 500-line cap); re-exported from there. |
| `ast.ts` | `StereotypeSpriteRef`, `DescriptionLeafType`, `DescriptiveNode`, `DescriptiveLink`, `DescriptiveLinkStyle`, `DescriptionDiagramAST` | AST type definitions for PlantUML descriptive diagrams (component / use-case / deployment). |
| `command-archimate.ts` | `tryArchimate` | `CommandArchimate.java`'s single-line leaf form, moved out of `parser.ts` (file cap) by cdd8-T1c when it gained the `<<$archimate/icon>>` rewrite. |
| `command-create-element-full.ts` | `keywordLineSymbol`, `tryColonDisplayForm`, `tryKeywordAsCodeForm`, `ELEMENT_FULL_COMMAND` | `CommandCreateElementFull` as one command: the Java's regex and `executeArg`, which the rules before this one approximate shape by shape. |
| `command-domain.ts` | `tryDomainLine` | `CommandCreateDomain` (`DescriptionDiagramFactory.java:137`, registered last): `domain` and `requirement`, as a leaf (`LeafType.DOMAIN`/`REQUIREMENT`, drawn by the `descdiagram` images, `GeneralImageBuilder.java:235-255`) or, with a trailin |
| `command-entity-image-block.ts` | `GatheredBlock`, `gatherMultilineBlock` | The line gathering `CommandMultilines2` does for the description factory's `map` and `json` blocks: from the header, every following line joins the block until one matches `END` (`^\s*\}\s*$`, trimmed both sides) and `finalVerification` ans |
| `command-json.ts` | `tryJsonBlock`, `tryJsonSingleLine` | `CommandCreateJson` and `CommandCreateJsonSingleLine` in the description factory (`DescriptionDiagramFactory.java:130-131`): a `json` leaf (`LeafType.JSON`, usymbol `null`) whose body is `BodierJSon`'s value, drawn by `EntityImageJson` (`Ge |
| `command-map.ts` | `MapLink`, `mapLinkOf`, `tryMapBlock` | `CommandCreateMap` in the description factory (`DescriptionDiagramFactory.java:129`, the first of the three leaf-type commands): a `map` leaf (`LeafType.MAP`, usymbol `null`) whose body is `BodierMap`'s table, drawn by `EntityImageMap` (`Ge |
| `command-table-containers.ts` | `CONTAINER_COMMANDS` | Bracket/paren shorthand, container-block, and generic keyword-dispatch commands for the descriptive diagram dispatch table (rules 10-15 of the original command-table.ts COMMANDS array): `[Name]` bracket shorthand, `(Name)` use-case shorthan |
| `command-table-directives.ts` | `DIRECTIVE_COMMANDS` | Directive-style commands for the descriptive diagram dispatch table (rules 1-4 of the original command-table.ts COMMANDS array): comment lines, `newpage`, direction directives, `skinparam linetype`, `set separator`, `!pragma kermor`, `scale |
| `command-table-helpers.ts` | `SHORTHAND_TRAILER`, `BRACKET_TRAILER`, `shorthandNode` | Shared helpers for the descriptive diagram dispatch table (command-table.ts and its command-group modules). |
| `command-table-links.ts` | `LINK_COMMANDS` | Link-line command for the descriptive diagram dispatch table (rule 9 of the original command-table.ts COMMANDS array). |
| `command-table-shorthand.ts` | `SHORTHAND_COMMANDS` | Bare shorthand declaration commands for the descriptive diagram dispatch table (rules 5-8b of the original command-table.ts COMMANDS array): business-actor `:Name:/`, actor `:Name:`, business-usecase `(Name)/`, interface `()Name`, and the b |
| `command-table-types.ts` | `Command` | Shared `Command` shape for the descriptive diagram dispatch table. |
| `command-table.ts` | `Command`, `COMMANDS` | Command dispatch table for the descriptive diagram parser (component / use-case / deployment). |
| `description-ast-from-diagram.ts` | `descriptionAstFromDiagram` | cmde D4: the `DescriptionDiagramAST` layout, ELK and render read, projected from the page's `DescriptionDiagram`. |
| `description-caller-links.ts` | `withCallerLinkLooks`, `applyCallerLinkFonts` | dsd T13: the caller tier of a description line, as state's (`state-svek-caller-theme.ts`). |
| `description-caller-note.ts` | `callerNoteBuilder`, `callerNoteSkinParam` | The caller tier of a `note on link` and of a kermor group note, which core draws as `EntityImageNoteLink` from the document's style builder (`EntityImageNoteLink.java:61-66`). |
| `description-elk-adapter.ts` | `ROOT_GROUP`, `DescriptionElkAdapter`, `layoutDescriptionElk` | `ElkDiagramAdapter` over the description engine (cdd8 T3b, D13; core's model since dsd T16). |
| `description-elk-label.ts` | `nestedRenderer`, `labelSkinSimple`, `ElkDisplayStyle`, `elkDisplayBlock`, `addVisibilityModifier` | The creole `TextBlock` the ELK maker builds for a link's label, quantifier and role (`Display.getWithNewlines(...).create0(font, CENTER, skinParam, wrapWidth, CreoleMode.SIMPLE_LINE, null, null)`: `CucaDiagramFileMakerElk.java:213-215`, `:2 |
| `description-elk-links.ts` | `DescriptionElkInput`, `DescriptionElkLinks` | The link half of description's `ElkDiagramAdapter`: each member is the `Link` read the ELK maker and `MyElkEdge` make, answered from the core diagram's links (label, quantifiers, colours, note, visibility icon). |
| `description-entity-attributes.ts` | `colorsOrRefusal`, `writtenColors`, `commandColors`, `applyLeafAttributes`, `applyGroupAttributes` | cmde T6: the attributes a description command sets on the entity after creating or finding it, in the Java's order, from the record the command parsed (D6: the record keeps the written text layout reads). |
| `description-entity-image.ts` | `LeafImageEnv`, `EntityImageSubject`, `LeafTypeImage`, `leafImageEnv`, `jsonImageFor`, `mapImageFor`, `leafTypeImageFor`, `ProblemFramesImage`, `problemFramesImageFor` | The leaf images description draws for a `leafType` (decisions D2): the one factory both the sizer (`description-leaf-image.ts`) and the renderer (`renderer-entity.ts#drawEntity`) call, so they measure and draw the same object (`planning/siz |
| `description-entity-style.ts` | `linkStylesOf`, `styleFont`, `stylePaint`, `DescriptionEntityStyle`, `portStyleQuery`, `descriptionEntityStyle`, `readsDiagramBuilder`, `annotateEntityStyles`, `LeafStyles`, `leafStylesOf`, `annotateLinkStyles` | The merged styles `EntityImageDescription` and `Cluster` read for one entity (D2 of description-divergence-drive): the values the flat `theme.colors.elements` tiers have no surface for, per stereotype and per symbol. |
| `description-leaf-image.ts` | `DescriptionLeafImage`, `descriptionLeafImageOf` | dsd D2: description's leaf images for the core svek driver, through the port-only `leafImageOf` seam (`svek-driver-seams.ts#LeafImageOf`) until #303 moves them into core. |
| `description-node-geo.ts` | `NodeGeoContext`, `nodeGeoContext`, `descriptionSkinParamOf`, `transitionLabelImageOf`, `nodeGeoOf` | One drawn entity of a description layout as the `DescriptionNodeGeo` description's renderer draws (dsd D3): the identity core gave it (uid, name, qualified name), its box, and what the parse recorded about its looks. |
| `description-node-style.ts` | `shouldUseNodeStyle`, `isNodeStyleLink`, `createLabelNode`, `NodeLinks`, `nodeLinks`, `nodeLinkRecord` | A link label drawn as a node (#236): `skinparam componentDiagramEdgeLabelStyle node` and the `node` / `nonode` arrow-style keywords. |
| `description-packed-groups.ts` | `hoistPackedGroups` | cmde D4: the projection of the groups `AbstractEntityDiagram#packSomePackage` packed (`!pragma useIntermediatePackages false`, run by `DescriptionDiagram#checkFinalError`). |
| `description-skin-param.ts` | `DescriptionSymbolStyles`, `DescriptionSkinParam` | The skin param `DescriptionDiagram`, its commands and the core svek driver read (cmde D3, dsd T8): the cuca one state uses (`StateDiagram.ts#createStateDiagram`), plus the three symbol-style members upstream's `ISkinParam` declares and the |
| `description-svek-lines.ts` | `DescriptionSvekLines`, `drawLines`, `drawGroupNotes` | dsd T13 (D3): a description pass's lines, drawn by core `SvekEdge` as `SvekResult#drawU`'s line loop draws them (`SvekResult.java:96-100`, core `drawEdges`). |
| `description-svek-pass.ts` | `SvekPassInput`, `SvekPass`, `layoutSvekPass` | dsd T12 (D3, D4): description laid out through the core svek maker. |
| `description-svek-read.ts` | `drawnClusters`, `fitClusters`, `indexPass`, `readNodes` | The solved svek pass read back as the tree description's renderer draws (dsd D3): every opened cluster and every node of the `Bibliotekon`, each where core holds it when this is called. |
| `DescriptionDiagram.ts` | `DescriptionDiagram`, `createDescriptionDiagram` | `DescriptionDiagram`: the description diagram (component, use case, deployment, archimate, C4), an `AbstractEntityDiagram` whose commands build its model through core's quark namespace, entity factory, group stack and link list (cmde D2). |
| `element-embedded-block.ts` | `EmbeddedElementBlock`, `scanEmbeddedElementBlock` | `PSystemCommandFactory#addOneSingleLineManageEmbedded2` (`:288-307`) for `CommandCreateElementMultilines`' TYPE1 element body (`parser.ts`'s `continueElementBlock`): while an open element block is accumulating body lines, a line that OPENS |
| `element-grammar-nosymbol.ts` | `RE_BARE_AS_DECORATED`, `BareAsDecorated`, `parseBareAsDecorated`, `RE_BARE_QUOTED_DECL`, `RE_BARE_DECORATED_DECL`, `RE_CODE_AS_QUOTED_DISPLAY`, `CodeAsQuotedDisplay`, `parseCodeAsQuotedDisplay` | `CommandCreateElementFull`'s declaration alternatives with the leading SYMBOL keyword OMITTED (`getRegexConcat:84`, `(?:(ALL_TYPES\|\(\))[%s]+)?` — the group is optional). |
| `element-grammar.ts` | `BracketDeclaration`, `parseBracketDeclaration`, `removeMatching`, `removeMatchingLinks`, `visibleStereotypeLabels`, `nodeWithVisibleStereotype` | Element-declaration helpers split out of parser.ts to stay under 500 lines (CommandCreateElementFull.java, net.sourceforge.plantuml.descdiagram .command) — the bracket-shorthand declaration form and the id/tag-based `remove`/`hide`/`show` ( |
| `index.ts` | `descriptionPlugin` | Description diagram plugin — the consolidated engine for component, use-case, and deployment diagrams (upstream `DescriptionDiagramFactory`). |
| `layout-helpers-types.ts` | `DescriptionElkDrawing`, `DescriptionNodeGeo`, `Bbox`, `DescriptionGeometry` | The geometry description's layout hands its renderer: types and constants only. |
| `layout-package-style.ts` | `applyPackageStyle`, `applyCallerPackageSymbols` | `skinparam packagestyle` -> the `package` keyword's group symbol. |
| `layout.ts` | `DescriptionNodeGeo`, `DescriptionGeometry`, `diagramOf`, `layoutDescription` | The layout of a descriptive diagram (component, use case, deployment): the core svek maker's pass (`description-svek-pass.ts`, from `CucaDiagram.java:462-494`), as the geometry description's renderer draws. |
| `leaf-sizing-ctx.ts` | `LeafSizingCtx`, `leafSizingCtx` | What every leaf of one description layout is sized with: the theme reads the sizers (`leaf-sizing.ts`, `description-entity-image.ts`) take in place of upstream's `Style` and `ISkinParam` lookups. |
| `leaf-sizing-opts.ts` | `leafSizingOpts` | dsq T5: the sizer's per-symbol inputs for a description leaf (`BoxSizingOpts`). |
| `link-colors.ts` | `LinkColors`, `parseLinkColors` | link-colors.ts -- the trailing `#color` of a description link line (`A --> B #aaa`, `#line:blue;text:red`). |
| `link-entities.ts` | `addDescriptionLink`, `executeLinkLine`, `newMapLink`, `newNoteLink` | Description links as core `Link`s (cmde T5): `CommandLinkElement#executeArg`'s endpoints, link type, label and inversion, then `CucaDiagram#addLink` (its `single` dedup). |
| `link-grammar-endpoints.ts` | `EndpointShape`, `classifyEndpointShape`, `EndpointPair` | Endpoint shape classification (`CommandLinkElement.getDummy`) -- split out of `link-grammar.ts` purely to keep that file under this project's 500-line cap. |
| `link-grammar-regex.ts` | `DECOR_ESCAPE_RE`, `escapeDecorToken`, `buildDecorAlt`, `DECORS1_TOKENS`, `DECORS2_TOKENS`, `DECORS1_ALT`, `DECORS2_ALT`, `TAIL_TO_HEAD_TOKEN`, `HEAD_TO_TAIL_TOKEN`, `STYLE_KEY1`, `STYLE_KEY2`, `LINE_STYLE`, `LINE_STYLE_MULTIPLES`, `LINK_ENT_ALT`, `COLOR_TOKEN`, `COLOR_KEY_ALT`, `COLOR_PART2`, `COLORS_BODY_ALT`, `LINK_LINE_SOURCE`, `LINK_LINE_RE`, `LinkGroups` | Descriptive link-line regex construction (LINK_LINE_RE + its decor/style/ color/token building blocks). |
| `link-grammar.ts` | `LINK_LINE_RE`, `classifyEndpointShape`, `EndpointShape`, `ParsedLink`, `parseLinkLine` | Link grammar for the descriptive-diagram parser — a faithful port of `CommandLinkElement.java` (`net.sourceforge.plantuml.descdiagram.command`), `LinkDecor.java` (`net.sourceforge.plantuml.decoration`), and `StringUtils.getQueueDirection` ( |
| `link-labels.ts` | `LabelGroups`, `Labels` | Labels: what a link line's `: label` gives. |
| `namespace-groups.ts` | `splitNamespacePath`, `leafDisplayName`, `SCOPE_KEY_SEP`, `scopedKey` | The written-id half of `set separator` for descriptive diagrams: splitting a dotted id, its default display, and the scoped key a colliding name is recorded under. |
| `note-columns.ts` | `removeEmptyColumns` | description/note-columns.ts -- `BlocLines#removeEmptyColumns`, the only normalisation upstream applies to a multi-line note body: drop the leading column while EVERY non-empty line starts with a space or tab. |
| `note-dispatch.ts` | `NoteLineOutcome`, `tryNoteHandling` | The note-command dispatch phase of the descriptive-diagram parser's line loop — split out of `parser.ts` (T8b, unknown-bucket-routing-repair) purely to keep that file under the project's 500-line cap once the "Nothing to note to" refusal (` |
| `note-grammar.ts` | `NotePosition`, `NoteTerminator`, `isNoteTerminator`, `resolvePosition`, `noteAttachment`, `NoteDecor`, `NoteOpenMatch`, `classifyNoteOpen` | Note-command grammar for the descriptive-diagram parser — a faithful port of `CommandFactoryNote`, `CommandFactoryNoteOnEntity`, and `CommandFactoryNoteOnLink` (`net.sourceforge.plantuml.command.note`), as wired by `DescriptionDiagramFactor |
| `parse-helpers-stereotype.ts` | `StereotypeResult`, `carryRawStereotypeLabels`, `rawStereotypeLabels`, `writtenStereotypeRun`, `extractNodeStereotype`, `stereotypeOfRun` | The stereotype half of the descriptive parser's string helpers, split out of `parse-helpers-strings.ts` (500-line cap): the labels a `<<...>>` run holds, as `Stereotype#getLabels` cuts them, and the sprite it names. |
| `parse-helpers-strings.ts` | `resolveInlineLinks`, `StereotypeSpriteRef`, `ColorResult`, `LinkStereoResult`, `TagsResult`, `stripFullWrap`, `cleanId`, `resolveTextEscapes`, `resolveNewlineEscapes`, `finalizeDisplay`, `stripUrl`, `extractUrlToken`, `splitLeadingQuote`, `stripTrailingUrl`, `extractColor`, `extractTags`, `extractLinkStereotype` | Pure, stateless STRING-LEVEL primitives for the descriptive-diagram parser: quote/wrap stripping, id cleaning, url/link token resolution, and the stereotype/color/tag extractors that operate on a raw remainder string. |
| `parse-helpers.ts` | `ELEMENT_MULTILINE_END0_RE`, `ELEMENT_MULTILINE_END1_RE`, `ELEMENT_MULTILINE_OPEN_RE`, `ELEMENT_MULTILINE_OPEN_TYPE0_RE`, `stripFullWrap`, `cleanId`, `resolveTextEscapes`, `resolveNewlineEscapes`, `finalizeDisplay`, `stripUrl`, `extractUrlToken`, `resolveInlineLinks`, `extractColor`, `extractTags`, `extractLinkStereotype`, `extractNodeStereotype`, `rawStereotypeLabels`, `carryRawStereotypeLabels`, `stereotypeOfRun`, `StereotypeResult`, `StereotypeSpriteRef`, `ColorResult`, `LinkStereoResult`, `TagsResult`, `CONTAINER_SYMBOLS`, `NameSection`, `makeNode`, `parseNameSection`, `parseInlineBody`, `CONTAINER_INLINE_RE`, `CONTAINER_OPEN_RE`, `KEYWORD_RE`, `trySkinparamBlock` | Pure, stateless helpers for the descriptive-diagram parser. |
| `parse-state-entities.ts` | `tickOf`, `leafTypeOf`, `existsWithBadType3`, `quarkOf`, `LeafOptions`, `createLeafEntity`, `enterGroupEntity`, `getDummy`, `ResolvedEndpoint`, `resolveEndpointNamespace`, `recordsByName` | The description commands' entity creation through `DescriptionDiagram` (cmde T4a/T4b, D4/D6): every element and group a command declares resolves its quark with core `quarkInContextSafe` and is created with `reallyCreateLeaf` or `gotoGroup` |
| `parse-state-notes.ts` | `executeNoteOpen`, `closePendingNote` | parse-state-notes.ts -- the note commands' state mutation, split out of `parse-state.ts` (500-line cap, dss T3a added `note on link` colours). |
| `parse-state.ts` | `ParseState`, `ElementBlockTerminator`, `PendingElementState`, `PendingNoteState`, `makeDefaultAST`, `nextCreationIndex`, `declareNode`, `finalizePage`, `startNewPage` | Mutable parse state + entity/note mutation helpers for the descriptive diagram parser (component / use-case / deployment). |
| `parser.ts` | `CONTAINER_SYMBOLS`, `parseDescription` | Parser for PlantUML descriptive diagrams (component / use-case / deployment). |
| `port-label-width.ts` | `portLabelWidthOf` | A port leaf's label width, which `SvekNode` pads its DOT table with. |
| `renderer-cluster.ts` | `HeaderOptions`, `buildHeader`, `buildStyleDefaults`, `buildCluster` | renderer-cluster.ts — T17: assembles `Cluster` (T12) for one container `DescriptionNodeGeo` (`children.length > 0`). |
| `renderer-color-override.ts` | `ColorOverride`, `parseColorOverride`, `lineStyleStroke` | renderer-color-override.ts -- per-entity inline `#color;line:..` parsing, split out of `renderer-entity.ts` (already at the 500-line cap) so the note renderer (`renderer-note.ts`) can share it without an import cycle. |
| `renderer-draw-sequence.ts` | `DescriptionBody`, `drawBody` | `SvekResult#drawU`'s sequence over a laid-out description diagram: every cluster, every leaf, every line, each in the order the solved pass holds them (`SvekResult.java:69-102`). |
| `renderer-entity-looks.ts` | `ENTITY_STROKE_WIDTH`, `LeafLooks`, `leafLooks`, `stereotypeAlignmentOf` | dsq T5: what an `EntityImageDescription` leaf draws its box and text with. |
| `renderer-entity.ts` | `buildEntityParams`, `drawEntity` | renderer-entity.ts — T17: assembles `EntityImageDescription` (T14) for one leaf `DescriptionNodeGeo` and draws it through klimt, translated to its absolute layout position (`SvekResult.java:87`'s `image.drawU(ug2.apply(new UTranslate(minX, |
| `renderer-hidden-graphic.ts` | `UGraphicHidden` | cmde T9 (#272): what a hidden leaf writes. |
| `renderer-note-opale.ts` | `NOTE_STROKE_WIDTH`, `NotePaints`, `drawNoteShape`, `opalesOf` | renderer-note-opale.ts — T1e (opale note port): draws a `symbol === 'note'` leaf's Opale fold-outline + corner triangle instead of a plain box, when `DescriptionNodeGeo.opale` resolved ({@link opalesOf}, off the solved pass, with the SAME ` |
| `renderer-note.ts` | `noteFont`, `resolveNotePaints`, `drawNote` | renderer-note.ts -- `EntityImageNote#drawU` for a description `note` leaf, split out of `renderer-entity.ts` (at the 500-line cap). |
| `renderer.ts` | `degenerateBlockDims`, `renderDescription`, `unwrapKlimtSvg` | The klimt-backed renderer of the description (component, use case, deployment) engine (T17): a laid-out body drawn into a real `UGraphicSvg` document. |

## `src/diagrams/donors/`

| Module | Exports | Purpose |
|---|---|---|
| `PSystemSkinparameterList.ts` | `getCols`, `PSystemSkinparameterList` | `PSystemSkinparameterList` -- the `skinparameters` page: every `SkinParam.getPossibleValues()` key in 5 columns. |
| `PSystemSkinparameterListFactory.ts` | `acceptsSkinparametersLine`, `executeLine`, `skinparameterListPlugin` | `PSystemSkinparameterListFactory` -- accepts the single line `skinparameters` (any case, trailing whitespace allowed), as a `singleLinePlugin` (decisions.md D2). |
| `skinparameter-names.ts` | `SKINPARAMETER_NAMES` | `SKINPARAMETER_NAMES` -- `SkinParam.getPossibleValues()` (`SkinParam.java:567-641`), the table `PSystemSkinparameterList.java:99-102` prints: a `TreeSet` of literal keys plus keys derived from the FontParam/ColorParam/LineParam/AlignmentPar |

## `src/diagrams/dot/`

| Module | Exports | Purpose |
|---|---|---|
| `ast.ts` | `DotDiagramAST`, `DotGeometry` | `@startdot` is a PASSTHROUGH, not a diagram model. |
| `index.ts` | `dotPlugin` |  |
| `layout.ts` | `DOT_SVG_SUPPRESSED`, `layoutDot` |  |
| `parser.ts` | `parseDot` |  |
| `renderer.ts` | `renderDot` |  |

## `src/diagrams/ebnf/`

| Module | Exports | Purpose |
|---|---|---|
| `Brace.ts` | `Brace` | `Brace`: a horizontal curly brace `width` wide, drawn at stroke 0.5 from four 5 px corners and two lines. |
| `CommandCommentMultilines.ts` | `CommandCommentMultilines` | `CommandCommentMultilines`: a `(* … *)` comment over several lines, added as a note without its two-character delimiters (`removeFewChars(2)`). |
| `CommandCommentMultilines2.ts` | `CommandCommentMultilines2` | `CommandCommentMultilines2`: a `(** … **)` documentation comment over several lines, added as a note without its three-character delimiters (`removeFewChars(3)`). |
| `CommandEBnfSingleLine.ts` | `CommandEBnfSingleLine` | `CommandEBnfSingleLine`: a rule on one line, `[(* above *)] id [(* below *)] = … ;`, handed to `PSystemEbnf#addBlocLines` as `id + "=" + line`. |
| `CommandNoteMultilines.ts` | `CommandNoteMultilines` | `CommandNoteMultilines`: `note [#color]` … `end note`, added as a note with its colour. |
| `CornerCurved.ts` | `CornerCurved` | `CornerCurved`: a quarter-turn of the track as one cubic, optionally with an arrow on its vertical end. |
| `ebnf-common-commands.ts` | `DispatchOutcome`, `addCommonCommands1` | `CommonCommands.addCommonCommands1` as `PSystemEbnfFactory#initCommandsList` registers it (first): the title commands, `addCommonCommands2`, the scale commands and the hides. |
| `ebnf-klimt.ts` | `paintOf`, `fore`, `back` | PORT-ONLY: the `HColor` → paint casts the EBNF tiles need where Java applies a colour straight to a `UGraphic` (`ug.apply(color)`, `ug.apply(color.bg())`). |
| `ebnf-skin-param.ts` | `SkinParamSource`, `SkinParam` | The EBNF engine's `SkinParam` — the slice of upstream's `skin/SkinParam.java` a `PSystemEbnf` reaches through `TitledDiagram#getSkinParam()`: the `ISkinSimple` members the creole sheets read, `getIHtmlColorSet`, and the real style engine's |
| `ebnf-style-dispatch.ts` | `StyleDispatch`, `createStyleDispatch`, `executeDeclarationsBefore`, `positionOf` | The `skinparam`/`<style>` commands the preprocessor pulled out of the source, executed where they occur. |
| `EbnfEngine.ts` | `ebnfStyleOf`, `EbnfEngine` | `EbnfEngine`: replays a rule's postfix queue on a stack of tiles. |
| `EbnfExpression.ts` | `EbnfExpression` | `EbnfExpression`: one rule — tokenised from a `CharInspector` at construction, drawn as the bold name over its railroad (`withMargin(main, 0, 0, 10, 15)`), with the comments written before and after the name as notes. |
| `ETile.ts` | `ArrowPlacement`, `ETile` | `ETile`: a railroad tile. |
| `ETileAlternation.ts` | `ETileAlternation` | `ETileAlternation`: `a \| b \| …`, each branch stacked 10 apart between two vertical rails `marginx` in from each side; the first branch is the straight track. |
| `ETileBox.ts` | `ETileBoxArgs`, `ETileBox` | `ETileBox`: one box on the track — a terminal (square, stroke 0.5, no fill), a special sequence (dashed), or a non-terminal (rounded 10, filled, stroke 1.5) — with an optional linked note above and below, centred in its width. |
| `ETileConcatenation.ts` | `ETileConcatenation` | `ETileConcatenation`: tiles side by side on one track, 20 apart, joined by directed lines. |
| `ETileEmpty.ts` | `ETileEmpty` | `ETileEmpty`: the empty rule body (`a = ;`), zero by zero, drawing nothing. |
| `ETileLookAheadOrBehind.ts` | `ETileLookAheadOrBehind` | `ETileLookAheadOrBehind`: a regex lookaround `(?=x)`, `(?!x)`, `(?<=x)`, `(?<!x)` — `x` inside a dotted rounded frame, the lookaround's sign (`type`) at its left. |
| `ETileNamedGroup.ts` | `ETileNamedGroup` | `ETileNamedGroup`: a regex named group `(?<name>x)` — a #E8E8FF panel behind `x`, with the name on a tab above. |
| `ETileNot.ts` | `ETileNot` | `ETileNot`: `- x`, the text `NOT` before the tile, on its track. |
| `ETileOneOrMore.ts` | `ETileOneOrMore` | `ETileOneOrMore`: a loop — `x` on the track with a return path above it, arrowed right to left. |
| `ETileOptional.ts` | `ETileOptional` | `ETileOptional` (`@Deprecated` upstream): an optional bypass drawn *above* the tile with corners, superseded by `ETileOptional2`. |
| `ETileOptional2.ts` | `ETileOptional2` | `ETileOptional2`: `[ x ]`, the straight track above with `x` below it, joined by two zigzags; comments above and below sit as unlinked notes. |
| `ETileRegexGroup.ts` | `getTextDim`, `ETileRegexGroup` | `ETileRegexGroup`: a regex character class `[abc]` — its elements stacked in one dashed box, a 0.3 rule between two, centred in the tile. |
| `ETileRegexGroupAllBut.ts` | `ETileRegexGroupAllBut` | `ETileRegexGroupAllBut`: a negated character class `[^abc]` — the first element (the `^` marker the regex engine puts first) in an open bracket at the left, the rest stacked in a dashed box at the right. |
| `ETileWithCircles.ts` | `ETileWithCircles` | `ETileWithCircles`: a rule's body between its start circle (open, stroke 2) and end circle (filled, stroke 1), 30 px of directed track each side. |
| `ETileZeroOrMore.ts` | `ETileZeroOrMore` | `ETileZeroOrMore`: `{ x }`, an optional bypass around a loop — `ETileOptional2` over `ETileOneOrMore`. |
| `index.ts` | `EbnfGeometry`, `calculateBackColor`, `muteColorMapper`, `calculateMargin`, `renderEbnf`, `ebnfPlugin` | EBNF plugin — `PSystemEbnfFactory` (parse), then `TextBlockExporter`'s export of `PSystemEbnf#getTextBlock` on the klimt substrate: canvas = the text block's `calculateDimension` plus `calculateMargin` (`TitledDiagram`'s `same(10)` by defau |
| `PSystemEbnf.ts` | `PSystemEbnf` | `PSystemEbnf`: one `@startebnf` block — rules and notes in source order, stacked left-aligned. |
| `PSystemEbnfFactory.ts` | `initCommandsList`, `parseEbnf` | `PSystemEbnfFactory`: `CommonCommands.addCommonCommands1` first, then the five EBNF commands in upstream order, and `PSystemCommandFactory#createSystem`'s per-line loop over them. |
| `ShuntingYard.ts` | `ShuntingYard` | `ShuntingYard`: Dijkstra's shunting yard over a rule's tokens, producing the postfix queue `EbnfEngine` replays. |
| `Symbol.ts` | `Symbol`, `getPriority`, `isOperator`, `isFunction` | `Symbol`: the EBNF token kinds (Wikipedia's EBNF table) plus `REGEX_GROUP` for the regex engine. |
| `TextBlockable.ts` | `TextBlockable` | `TextBlockable`: what `PSystemEbnf` draws one entry through — a rule (`EbnfExpression`) or a note. |
| `TitleBox.ts` | `TitleBox` | `TitleBox`: a rule's name in bold, its text drawn on the baseline (`height - descent`). |
| `Token.ts` | `Token` | `Token`: one lexeme — a {@link Symbol} and, for literals, strings and comments, its text (`null` otherwise). |
| `UBrexCommandComment.ts` | `UBrexCommandComment` | `UBrexCommandComment`: a standalone `(* … *)` on one line, added as a note (the text trimmed). |
| `UBrexCommandEbnfMultilines.ts` | `getRegexConcat`, `UBrexCommandEbnfMultilines` | `UBrexCommandEbnfMultilines`: a rule over several lines, from `id =` to the first line ending in `;`, the whole block handed to `PSystemEbnf#addBlocLines` with no comments. |
| `Zigzag.ts` | `Zigzag` | `Zigzag`: the S-shaped track between two heights, down or up, as two cubics through the midpoint. |

## `src/diagrams/eggs/`

| Module | Exports | Purpose |
|---|---|---|
| `GraphicsPath.ts` | `GraphicsPath` | `GraphicsPath` — the `path` egg's drawing: a `UMotif` drawn once, in black, from (20, 20), on a fixed 50×50 white canvas. |
| `PSystemColors.ts` | `PSystemColors` | `PSystemColors` — the `colors` page: every named colour as a 175x28 swatch in 21-row columns, or, given a colour, a 19-hexagon palette of the names closest to it (http://www.redblobgames.com/grids/hexagons/). |
| `PSystemColorsFactory.ts` | `PSystemColorsFactory`, `colorsPlugin` | `PSystemColorsFactory` — `colors`, `color`, optionally followed by a colour name or hex value: the `@startuml` single-line factory for {@link PSystemColors}. |
| `PSystemPath.ts` | `PSystemPath` | `PSystemPath` — the `path` egg: a `DirectOsDiagram` whose export is `GraphicsPath#writeImage` (an SVG page in the port, ipe D2). |
| `PSystemPathFactory.ts` | `PSystemPathFactory`, `pathPlugin` | `PSystemPathFactory` — `path <motif>`, registered only under `SecurityProfile.INSECURE` (`PSystemBuilder.java:178-179`; ipe D1). |
| `PSystemWelcomeFactory.ts` | `createSystem`, `welcomePlugin` | `PSystemWelcomeFactory` — the FIRST factory `PSystemBuilder` tries (`PSystemBuilder.java:133`). |

## `src/diagrams/emoji/`

| Module | Exports | Purpose |
|---|---|---|
| `PSystemListEmoji.ts` | `PSystemListEmoji` | `PSystemListEmoji` — the `emoji <block>` page: a header naming the Unicode block, then every {@link getAll} entry whose key starts with the block, as `<:code:>` artwork, `<#0:code:>` monochrome and the shortcut, in three columns (dx 0 / 500 |
| `PSystemListEmojiFactory.ts` | `executeLine`, `listEmojiPlugin` | `PSystemListEmojiFactory` — accepts `emoji` (code `26`) or `emoji <block>`. |

## `src/diagrams/files/`

| Module | Exports | Purpose |
|---|---|---|
| `ast.ts` | `FilesType`, `FEntry`, `FilesDiagramAST` |  |
| `files-extensions.ts` | `markJarCompatible`, `isExtended`, `styleDirectivesOf`, `hasStyleDirective`, `isHandwrittenRequested` | The files engine's documented skinparam extensions (DIVERGENCES.md "Extensions", ddc D8, user ruling 2026-10-23): styling the jar's `StyleExtractor` path discards, honoured in the default (extended) mode and left out of the jar-compatible o |
| `files-icons.ts` | `DEFAULT_FOLDER`, `DEFAULT_FILE`, `toCreole`, `FilesIcons` |  |
| `files-parser.ts` | `normalize`, `FilesParser` |  |
| `files-row.ts` | `INDENT`, `ROW_SPACING`, `CONNECTOR_GAP`, `BOX_MARGIN`, `FilesRow` |  |
| `files-skin-param.ts` | `SkinParamSource`, `SkinParam` | The files engine's `SkinParam` — the slice of upstream's `skin/SkinParam.java` a `FilesDiagram` reaches through `TitledDiagram#getSkinParam()`: the `ISkinSimple` members the creole sheets read, `getIHtmlColorSet`, and the real style engine' |
| `files-style-input.ts` | `filesStyleInput` |  |
| `flabel.ts` | `isColor`, `FLabel` |  |
| `index.ts` | `FilesGeometry`, `calculateBackColor`, `calculateMargin`, `renderFiles`, `filesPlugin` | Files diagram plugin -- `FilesDiagramFactory` (parse), then `TextBlockExporter`'s export of `FilesDiagram#getTextBlock` (the `FilesListing`, FilesDiagram.java:107-110) on the klimt substrate: canvas = the listing's `calculateDimension` plus |
| `parser.ts` | `FilesDiagram`, `parseFiles` |  |
| `renderer.ts` | `FilesListing` |  |
| `tree-prefix.ts` | `TreePrefix` |  |

## `src/diagrams/flow/`

| Module | Exports | Purpose |
|---|---|---|
| `ActivityBox.ts` | `ActivityBox` | `ActivityBox`: a flow box — the label in serif 14, black, inside a 25-rounded `MY_YELLOW` rectangle stroked `MY_RED` at 1.5, inset 10. |
| `CommandLineSimple.ts` | `CommandLineSimple` | `CommandLineSimple`: `[orientation ]id "label"`, a new box `orientation` of the last one (`SOUTH` by default). |
| `CommandLink.ts` | `CommandLink` | `CommandLink`: `[orientation ]id`, a path from the last box's `orientation` side to box `id` (`SOUTH` by default). |
| `flow-export.ts` | `renderFlow` | `FlowDiagram`'s export: `TitledDiagram`'s `TextBlockExporter` path with no chrome (no annotation command exists in `FlowDiagramFactory`) and no scale (no `scale` command): the warnings banner, the `{root, document}` margin (else `getDefault |
| `FlowDiagram.ts` | `FlowDiagram` | FlowDiagram — `@startflow`: each `CommandLineSimple` adds an `ActivityBox` on a golem `TilesField`, each `CommandLink` adds a path, and the diagram is its own `TextBlock`. |
| `FlowDiagramFactory.ts` | `initCommandsList`, `parseFlow` | `FlowDiagramFactory`: a `PSystemCommandFactory` with exactly the two flow commands and no `CommonCommands` (flp D3, D5), so a blank line, `title`, `skinparam` or `scale` is not a command here and yields `Syntax Error?`. |
| `index.ts` | `FlowGeometry`, `flowPlugin` | `FlowDiagramFactory` as a plugin: a `PSystemCommandFactory` on `@startflow`, typed `FLOW` (`FlowDiagramFactory.java:51`), registered at its upstream position after `GanttDiagramFactory` and the commented-out `ChronologyDiagramFactory` (`PSy |

## `src/diagrams/font/`

| Module | Exports | Purpose |
|---|---|---|
| `PSystemListFonts.ts` | `PSystemListFonts` | `PSystemListFonts` — `listfonts`: a 16-pt bold header, a blank line, then one line per host font family, each naming the family and drawing `text` in it. |
| `PSystemListFontsFactory.ts` | `PSystemListFontsFactory`, `listFontsPlugin` | `PSystemListFontsFactory` — `listfont`/`listfonts`, optionally followed by a space and the sample text: the `@startuml` single-line factory for {@link PSystemListFonts}, registered at `PSystemBuilder.java:148`. |

## `src/diagrams/gantt/`

| Module | Exports | Purpose |
|---|---|---|
| `Completion.ts` | `Completion` | Completion — a task completion percentage. |
| `DaysAsDates.ts` | `DaysAsDates` |  |
| `DayStatus.ts` | `DayStatus` | DayStatus — as-const object + type (memberless Java enum). |
| `gantt-skin-param.ts` | `SkinParamSource`, `SkinParam` | The gantt engine's `SkinParam` — the slice of upstream's `skin/SkinParam.java` a `GanttDiagram` reaches through `TitledDiagram#getSkinParam()`: the `ISkinSimple` members the creole sheets read, `getIHtmlColorSet`, and the real style engine' |
| `GanttArrow.ts` | `GanttArrow` |  |
| `GanttConstraint.ts` | `GanttConstraint` |  |
| `GanttConstraintMode.ts` | `GanttConstraintMode` | GanttConstraintMode — as-const object + type (memberless Java enum). |
| `GanttDiagram.ts` | `GanttDiagram` |  |
| `GanttDiagramConfig.ts` | `GanttDiagramConfig` |  |
| `GanttDiagramFactory.ts` | `ParsedGantt`, `parseGantt` |  |
| `GanttDiagramMainBlock.ts` | `GanttDiagramMainBlock` |  |
| `GanttI18n.ts` | `GanttI18n` |  |
| `GanttLayout.ts` | `GanttLayout` |  |
| `GanttStyle.ts` | `GanttStyle` |  |
| `GanttTaskTable.ts` | `currentStyleBuilder`, `GanttTaskTable` |  |
| `GanttTaskTableColumn.ts` | `Context`, `GanttTaskTableColumn` |  |
| `GArrows.ts` | `GArrows` |  |
| `index.ts` | `GanttGeometry`, `calculateBackColor`, `muteColorMapper`, `isHandwritten`, `calculateMargin`, `renderGantt`, `ganttPlugin` | Gantt diagram plugin -- `GanttDiagramFactory` (parse), then `TextBlockExporter`'s export of `GanttDiagram#getTextBlock` on the klimt substrate (decision D4): canvas = the text block's `calculateDimension` plus `calculateMargin`, the block d |
| `LabelPosition.ts` | `LabelPosition` | LabelPosition — as-const object + type (memberless Java enum). |
| `LabelStrategy.ts` | `LabelStrategy` |  |
| `OpenClose.ts` | `OpenClose` | Open/closed calendar of a project, a resource or a task: per-weekday and per-date statuses, working time ranges and an optional active date window, convertible to a {@link PiecewiseConstant}. |
| `PValue.ts` | `PValue` | Marker interface for the values a gantt expression can hold (`Instant`, `Load`, ...). |
| `Today.ts` | `Today` | Today — an empty marker class upstream. |

## `src/diagrams/gantt/command/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandColorTask.ts` | `COMMAND_COLOR_TASK_RE`, `applyCommandColorTask`, `CommandColorTask` |  |
| `CommandFootboxGantt.ts` | `COMMAND_FOOTBOX_GANTT_RE`, `applyCommandFootboxGantt`, `CommandFootboxGantt` |  |
| `CommandGanttArrow.ts` | `COMMAND_GANTT_ARROW_RE`, `applyCommandGanttArrow`, `CommandGanttArrow` |  |
| `CommandGanttArrow2.ts` | `COMMAND_GANTT_ARROW2_RE`, `applyCommandGanttArrow2`, `CommandGanttArrow2` |  |
| `CommandGroupEnd.ts` | `COMMAND_GROUP_END_RE`, `applyCommandGroupEnd`, `CommandGroupEnd` |  |
| `CommandGroupStart.ts` | `COMMAND_GROUP_START_RE`, `applyCommandGroupStart`, `CommandGroupStart` |  |
| `CommandHideClosed.ts` | `COMMAND_HIDE_CLOSED_RE`, `applyCommandHideClosed`, `CommandHideClosed` |  |
| `CommandHideResourceFootbox.ts` | `COMMAND_HIDE_RESOURCE_FOOTBOX_RE`, `applyCommandHideResourceFootbox`, `CommandHideResourceFootbox` |  |
| `CommandHideResourceName.ts` | `COMMAND_HIDE_RESOURCE_NAME_RE`, `applyCommandHideResourceName`, `CommandHideResourceName` |  |
| `CommandHideShowColumns.ts` | `CommandHideShowColumns` |  |
| `CommandLabelOnColumn.ts` | `COMMAND_LABEL_ON_COLUMN_RE`, `applyCommandLabelOnColumn`, `CommandLabelOnColumn` |  |
| `CommandLanguage.ts` | `COMMAND_LANGUAGE_RE`, `applyCommandLanguage`, `CommandLanguage` |  |
| `CommandNoteBottom.ts` | `COMMAND_NOTE_BOTTOM_RE`, `COMMAND_NOTE_BOTTOM_END_RE`, `CommandNoteBottomBlock`, `collectCommandNoteBottomBlock`, `applyCommandNoteBottom`, `CommandNoteBottom` |  |
| `CommandPrintBetween.ts` | `CommandPrintBetween` |  |
| `CommandPrintScale.ts` | `COMMAND_PRINT_SCALE_RE`, `applyCommandPrintScale`, `CommandPrintScale` |  |
| `CommandSeparator.ts` | `COMMAND_SEPARATOR_RE`, `applyCommandSeparator`, `CommandSeparator` |  |
| `CommandTaskCompleteDefault.ts` | `COMMAND_TASK_COMPLETE_DEFAULT_RE`, `applyCommandTaskCompleteDefault`, `CommandTaskCompleteDefault` |  |
| `CommandWeekNumberStrategy.ts` | `COMMAND_WEEK_NUMBER_STRATEGY_RE`, `applyCommandWeekNumberStrategy`, `CommandWeekNumberStrategy` |  |
| `NaturalGanttCommand.ts` | `NaturalGanttCommand` |  |

## `src/diagrams/gantt/core/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractTask.ts` | `unsupportedOperation`, `AbstractTask` |  |
| `GArrowType.ts` | `GArrowType` | GArrowType -- Java enum without members, as an as-const object. |
| `GSide.ts` | `GSide` | GSide -- which side of a task bar an arrow attaches to. |
| `Moment.ts` | `Moment`, `getEndMinusOneDayTOBEREMOVED` |  |
| `MomentImpl.ts` | `MomentImpl` |  |
| `PrintScale.ts` | `PrintScale` | PrintScale -- the timeline compression presets. |
| `Resource.ts` | `Resource` |  |
| `Task.ts` | `Task` |  |
| `TaskAttribute.ts` | `TaskAttribute` | TaskAttribute -- START, END, LOAD. |
| `TaskCode.ts` | `TaskCode` | TaskCode -- a task's identity (`id`) and what is drawn (`display`). |
| `TaskGroup.ts` | `TaskGroup` |  |
| `TaskImpl.ts` | `TaskImpl` |  |
| `TaskInstant.ts` | `TaskInstant` |  |
| `TaskSeparator.ts` | `TaskSeparator` |  |
| `TimeRange.ts` | `TimeRange` |  |
| `TimeRanges.ts` | `TimeRanges` |  |

## `src/diagrams/gantt/data/`

| Module | Exports | Purpose |
|---|---|---|
| `DayCalendarData.ts` | `DayCalendarData` |  |
| `DisplayConfigData.ts` | `DisplayConfigData` | DisplayConfigData -- footbox / resource-name display flags. |
| `GanttModelData.ts` | `GanttModelData` |  |
| `TaskDrawRegistryData.ts` | `TaskDrawRegistryData` |  |
| `TimeBoundsData.ts` | `TimeBoundsData` |  |
| `TimelineStyleData.ts` | `TimelineStyleData` |  |
| `TimeScaleConfigData.ts` | `TimeScaleConfigData` |  |
| `WeekConfigData.ts` | `WeekConfigData` | Value object containing week-related configuration and locale. |
| `WorkingHours.ts` | `WorkingHours` |  |

## `src/diagrams/gantt/draw/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractTaskDraw.ts` | `mergedStyleOf`, `startUrl`, `closeUrl`, `AbstractTaskDraw` |  |
| `FingerPrint.ts` | `FingerPrint` |  |
| `PathUtils.ts` | `PathUtils` |  |
| `RectangleTask.ts` | `RectangleTask` |  |
| `ResourceDraw.ts` | `ResourceDraw` |  |
| `ResourceDrawNumbers.ts` | `ResourceDrawNumbers` |  |
| `TaskDraw.ts` | `TaskDraw`, `taskDrawLabelOverflow` |  |
| `TaskDrawDiamond.ts` | `TaskDrawDiamond` |  |
| `TaskDrawGroup.ts` | `TaskDrawGroup` |  |
| `TaskDrawRegular.ts` | `TaskDrawRegular` |  |
| `TaskDrawSeparator.ts` | `TaskDrawSeparator` |  |
| `WeeklyHeaderStrategy.ts` | `WeeklyHeaderStrategy` | Weekly header numbering mode (upstream enum, ordinal order). |

## `src/diagrams/gantt/draw/header/`

| Module | Exports | Purpose |
|---|---|---|
| `HeaderPiece.ts` | `HeaderPiece` |  |
| `TimeHeader.ts` | `paintOf`, `applyForeColor`, `hColorEquals`, `createLeftTextBlock`, `emojiStoreOf`, `TimeHeader`, `Pending` |  |
| `TimeHeaderCalendar.ts` | `TimeHeaderCalendar` |  |
| `TimeHeaderDaily.ts` | `TimeHeaderDaily` |  |
| `TimeHeaderFactory.ts` | `TimeHeaderFactory` |  |
| `TimeHeaderMonthly.ts` | `TimeHeaderMonthly` |  |
| `TimeHeaderQuarterly.ts` | `TimeHeaderQuarterly` |  |
| `TimeHeaderSimple.ts` | `TimeHeaderSimple` |  |
| `TimeHeaderVariant.ts` | `TimeHeaderVariant` |  |
| `TimeHeaderWeekly.ts` | `TimeHeaderWeekly` |  |
| `TimeHeaderYearly.ts` | `TimeHeaderYearly` |  |

## `src/diagrams/gantt/lang/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractComplementTaskInstant.ts` | `AbstractComplementTaskInstant` |  |
| `CenterBorderColor.ts` | `GanttColor`, `CenterBorderColor` |  |
| `ComplementAnything.ts` | `ComplementAnything` |  |
| `ComplementBeforeOrAfterOrAtTaskStartOrEnd.ts` | `ComplementBeforeOrAfterOrAtTaskStartOrEnd` |  |
| `ComplementClose.ts` | `ComplementClose` |  |
| `ComplementCompleted.ts` | `ComplementCompleted` |  |
| `ComplementDate.ts` | `ComplementDate` |  |
| `ComplementDayOfWeek.ts` | `ComplementDayOfWeek` |  |
| `ComplementDeleted.ts` | `ComplementDeleted` |  |
| `ComplementDuration.ts` | `ComplementDuration` |  |
| `ComplementFromTo.ts` | `ComplementFromTo` |  |
| `ComplementHappensAlone.ts` | `ComplementHappensAlone` |  |
| `ComplementInColors.ts` | `ComplementInColors` |  |
| `ComplementInColors2.ts` | `ComplementInColors2` |  |
| `ComplementInColorsFromTo.ts` | `ComplementInColorsFromTo` |  |
| `ComplementIntervals.ts` | `ComplementIntervals` |  |
| `ComplementIntervalsSmart.ts` | `ComplementIntervalsSmart` |  |
| `ComplementNamed.ts` | `ComplementNamed` |  |
| `ComplementOpen.ts` | `ComplementOpen` |  |
| `ComplementTask.ts` | `ComplementTask` |  |
| `ComplementTimePoint.ts` | `ComplementTimePoint` |  |
| `ComplementUrl.ts` | `ComplementUrl` |  |
| `ComplementWithColorLink.ts` | `ComplementWithColorLink` |  |
| `ComplementWorkingHours.ts` | `ComplementWorkingHours` |  |
| `DayPattern.ts` | `DayPattern` |  |
| `PairOfSomething.ts` | `PairOfSomething` |  |
| `Something.ts` | `Something` |  |
| `Subject.ts` | `Subject` |  |
| `SubjectDayAsDate.ts` | `SubjectDayAsDate` |  |
| `SubjectDayOfWeek.ts` | `SubjectDayOfWeek` |  |
| `SubjectDaysAsDates.ts` | `SubjectDaysAsDates` |  |
| `SubjectGantt.ts` | `SubjectGantt` |  |
| `SubjectResource.ts` | `SubjectResource` |  |
| `SubjectSeparator.ts` | `SubjectSeparator` |  |
| `SubjectTask.ts` | `SubjectTask` |  |
| `SubjectTaskVerbs.ts` | `buildSubjectTaskVerbPhrases` |  |
| `SubjectToday.ts` | `SubjectToday` |  |
| `SubjectWorkingHours.ts` | `SubjectWorkingHours` |  |
| `TimeResolution.ts` | `toUbrexA_DD_MONTH_YYYY`, `toUbrexB_YYYY_MM_DD`, `toUbrexC_MONTH_DD_YYYY`, `TimeResolution` | Ubrex date-shape builders (day-month-year, year-month-day, month-day-year). |
| `TwoNames.ts` | `TwoNames` | TwoNames — an immutable pair of names. |
| `Verbs.ts` | `Verbs` |  |
| `Words.ts` | `Words` |  |

## `src/diagrams/gantt/ngm/`

| Module | Exports | Purpose |
|---|---|---|
| `Load.ts` | `Load` | Intrinsic amount of work for a task, in seconds of person-time. |
| `NGMAllocation.ts` | `NGMAllocation` | The resource allocation applied to a task over time, as a time-varying {@link PiecewiseConstant} FTE function. |
| `NGMTask.ts` | `NGMTask` | An abstract scheduled task in the New Gantt Model (NGM): total effort, allocation and duration kept independent, with two concrete behaviours (fixed duration, fixed total effort) built by the static factories. |
| `NGMTaskBase.ts` | `NGMTaskBase` | The abstract task contract of the New Gantt Model. |
| `NGMTaskFixedDuration.ts` | `NGMTaskFixedDuration` | A fixed-duration task: the calendar span is intrinsic, the effort derived. |
| `NGMTaskFixedTotalEffort.ts` | `NGMTaskFixedTotalEffort` | A fixed-total-effort task: the effort is intrinsic, the end derived by integrating the allocation's load function. |
| `package-info.ts` | _(none)_ | Upstream `package-info.java` for the NGM scheduling core: carries only the package javadoc ("a clean, reusable scheduling core that can later be integrated or tested in isolation") and declares no symbol. |

## `src/diagrams/gantt/ngm/math/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractPiecewiseConstant.ts` | `AbstractPiecewiseConstant` | Base class for {@link PiecewiseConstant} implementations whose value is constant over contiguous time segments. |
| `Combiner.ts` | `Combiner` | Utilities to combine multiple {@link PiecewiseConstant} functions; a Combiner is itself a {@link PiecewiseConstant}. |
| `Fraction.ts` | `Fraction` | Immutable reduced rational number. |
| `LoadIntegrator.ts` | `LoadIntegrator` | Integrates a load function until a total load is consumed. |
| `PiecewiseConstant.ts` | `SegmentIterator`, `PiecewiseConstant` | A piecewise constant function defined on a {@link LocalDateTime} axis. |
| `PiecewiseConstantHours.ts` | `PiecewiseConstantHours` | Intra-day piecewise constant profile (a `TreeMap<LocalTime, Fraction>` of boundaries). |
| `PiecewiseConstantSpecificDays.ts` | `PiecewiseConstantSpecificDays` | Immutable {@link PiecewiseConstant} defined by specific dates, each mapped to a constant {@link Fraction}; other dates get the default value. |
| `PiecewiseConstantTimeWindow.ts` | `PiecewiseConstantTimeWindow` | {@link PiecewiseConstant} that is ONE inside `[offBefore, offAfter)` and ZERO before and after. |
| `PiecewiseConstantUtils.ts` | `PiecewiseConstantUtils` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/gantt/ngm/math/PiecewiseConstantUtils.java:42 |
| `PiecewiseConstantWeekday.ts` | `PiecewiseConstantWeekday` | Immutable weekly workload pattern: each `DayOfWeek` maps to a constant {@link Fraction}. |
| `Segment.ts` | `Segment` | A constant workload segment over a time interval; both bounds exclusive, `]start, end[`, FORWARD (start before end) or BACKWARD (start after end). |
| `TimeDirection.ts` | `TimeDirection`, `adjustBySeconds` | Direction of time travel for a {@link Segment}. |

## `src/diagrams/gantt/solver/`

| Module | Exports | Purpose |
|---|---|---|
| `ImpossibleSolvingException.ts` | `ImpossibleSolvingException` | ImpossibleSolvingException — thrown when the task solver has no solution. |
| `Solver.ts` | `Solver` | Holds at most two of a task's START / END / LOAD values and derives the missing START or END from them through a fixed-total-effort task. |

## `src/diagrams/gantt/time/`

| Module | Exports | Purpose |
|---|---|---|
| `DayOfWeekUtils.ts` | `getRegexString`, `getUbrex`, `fromString`, `DayOfWeekUtils` | Day-of-week name matching for gantt (regex string, ubrex part, lookup). |
| `Instant.ts` | `Instant` | Gantt's own millisecond instant (distinct from `java.time.Instant`, which is `src/core/time/Instant.ts`). |
| `MonthUtils.ts` | `getRegexString`, `getUbrex`, `fromString`, `MonthUtils` | Month name matching for gantt dates (regex string, ubrex part, lookup). |
| `TimePoint.ts` | `MILLISECONDS_PER_DAY`, `TimePoint` | A UTC date-time on the gantt axis. |
| `TimePointFormat.ts` | `TimePointFormat` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/gantt/time/TimePointFormat.java:40 |
| `WeekNumberStrategy.ts` | `WeekNumberStrategy` | First day of week + minimal days in the first week (week-number rules). |

## `src/diagrams/gantt/timescale/`

| Module | Exports | Purpose |
|---|---|---|
| `PiecewiseTimeProjection.ts` | `PiecewiseTimeProjection` |  |
| `PiecewiseTimeType.ts` | `PiecewiseTimeType` | PiecewiseTimeType — as-const object + type (memberless Java enum). |
| `PixelInstant.ts` | `PixelInstant` |  |
| `TimeScale.ts` | `TimeScale` |  |
| `TimeScaleCompressed.ts` | `TimeScaleCompressed` |  |
| `TimeScaleDaily.ts` | `TimeScaleDaily` |  |
| `TimeScaleDailyHideClosed.ts` | `TimeScaleDailyHideClosed` |  |
| `TimeScaleWink.ts` | `TimeScaleWink` |  |
| `VariantTimeScale.ts` | `VariantTimeScale` |  |

## `src/diagrams/gantt/ulang/`

| Module | Exports | Purpose |
|---|---|---|
| `ParsedSentence.ts` | `ParsedSentence` |  |
| `VerbPhraseAction.ts` | `VerbPhraseAction` |  |
| `VerbPhraseMatcher.ts` | `VerbPhraseMatcher` |  |

## `src/diagrams/git/`

| Module | Exports | Purpose |
|---|---|---|
| `Commit.ts` | `Commit` |  |
| `CursorPosition.ts` | `DownRule`, `DOWN_RULES`, `CursorPosition` |  |
| `git-export.ts` | `renderGit` | `GitDiagram`'s export: `TitledDiagram`'s `TextBlockExporter` path with no chrome (no annotation command exists in `GitDiagramFactory`) and no scale (no `scale` command): the warnings banner, the `{root, document}` margin (else `getDefaultMa |
| `git-klimt.ts` | `back` |  |
| `GitCurve.ts` | `GitCurve` |  |
| `GitDiagram.ts` | `GitDiagram` |  |
| `GitDiagramFactory.ts` | `parseGit` |  |
| `GitTextArea.ts` | `GitTextArea` |  |
| `GNode.ts` | `GNode` |  |
| `GNodeBuilder.ts` | `GNodeBuilder` |  |
| `index.ts` | `GitGeometry`, `gitPlugin` | `GitDiagramFactory` as a plugin: a `PSystemAbstractFactory` on `@startgit`, typed `GIT` (`GitDiagramFactory.java:52`), registered at its upstream position (`PSystemBuilder.java:191`). |
| `MagicBox.ts` | `GitSkinParam`, `gitStyleOf`, `MagicBox` |  |
| `SmetanaForGit.ts` | `SmetanaForGit` |  |

## `src/diagrams/hcl/`

| Module | Exports | Purpose |
|---|---|---|
| `index.ts` | `hclPlugin` | HCL diagram plugin — wires together parser, layout, and renderer for use with the DiagramRegistry dispatcher. |
| `parser.ts` | `parseHcl` |  |

## `src/diagrams/help/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandHelpColor.ts` | `CommandHelpColor` | `help color`: three header lines, then one creole list item per name. |
| `CommandHelpFont.ts` | `CommandHelpFont` | `help font`: three header lines, then one creole list item per name. |
| `CommandHelpKeyword.ts` | `CommandHelpKeyword` | `help keyword`: three header lines, then one creole list item per name. |
| `CommandHelpTheme.ts` | `getAllThemeNames`, `CommandHelpTheme` | `help theme`: three header lines, then one creole list item per name. |
| `CommandHelpType.ts` | `CommandHelpType` | `help type`: three header lines, then one creole list item per name. |
| `help-export.ts` | `renderHelp` | `Help`'s export: `TitledDiagram`'s `TextBlockExporter` path with no chrome (no annotation command exists in `HelpFactory`) and no scale (no `scale` command): the warnings banner, the `{root, document}` margin (else `getDefaultMargins()`, `s |
| `Help.ts` | `Help` | `help colors\|fonts\|keywords\|types\|themes`: a `TitledDiagram` of type `HELP` whose page is its accumulated lines, as creole serif 16, margin 0. |
| `HelpFactory.ts` | `initCommandsList`, `parseHelp` | `HelpFactory`: a `PSystemCommandFactory` with exactly the five `help` commands and no `CommonCommands`, so a `title`, `scale`, `skinparam`, `<style>` or blank line anywhere in the block is `Syntax Error?` here (`cov-help-title`, `cov-help-s |
| `index.ts` | `HelpGeometry`, `helpPlugin` | `HelpFactory` as a plugin: a `PSystemCommandFactory` on `@startuml`, typed `HELP` (`HelpFactory.java:51`), tried at its upstream position after every UML engine (`PSystemBuilder.java:188`). |

## `src/diagrams/json/`

| Module | Exports | Purpose |
|---|---|---|
| `Arrow.ts` | `Arrow` |  |
| `ast.ts` | `HighlightDirective`, `JsonDiagramAST` | AST types for PlantUML JSON diagrams (@startjson / @endjson). |
| `color-form.ts` | `canonicalColor`, `canonicalColorOpt` | The FORM a color takes in the emitted SVG, as distinct from which color it is. |
| `document-dimensions.ts` | `DocumentDimensions`, `documentDimensions` | The json block's own width/height -- `JsonDiagram#calculateDimension`. |
| `Fission.ts` | `NeutronType`, `Neutron`, `getNeutrons`, `splitStripe` | Line wrapping, as upstream does it — by splitting a line into ATOMS and breaking between them, not by re-joining words into strings. |
| `index.ts` | `jsonPlugin` | JSON diagram plugin — wires together parser, layout, and renderer for use with the DiagramRegistry dispatcher. |
| `json-cell-creole.ts` | `CellRunStyle`, `CreoleCellRun`, `CreoleCellLine`, `creoleCellLines` | The inline creole of a json/yaml cell: `<color:..>`, `<b>`, `**bold**`, `""mono""`, ... |
| `json-diagram-factory.ts` | `JsonFamilyHeader`, `headerOf` | What the three json-family factories (`JsonDiagramFactory`, `YamlDiagramFactory`, `HclDiagramFactory`) and the `JsonDiagram` constructor take from a {@link StyleExtractor} besides the payload: the title and the `scale` line. |
| `json-family-style-input.ts` | `isExtended`, `jsonFamilyStyleInput`, `hclStyleInput` | The style sources a json-family diagram's theme is built from -- the `SyncPlugin.styleInput` of `@startjson` / `@startyaml` / `@starthcl`. |
| `json-layout-prep.ts` | `ValueType`, `DisplayValue`, `getDisplayValue`, `JsonContainer`, `FlatNode`, `containerEntries`, `walkTree`, `EMPTY_MAP`, `Highlighted`, `upOneLevel`, `isHighlighted`, `buildHighlightMap`, `wordWrapLine`, `BuildRowsOptions` | JSON diagram pre-layout: value display formatting, container tree flattening, highlight-map construction, and string wrapping. |
| `json-node-position.ts` | `JsonEngineNode`, `JsonNodePosition`, `JsonNodePositions`, `jsonNodePositions` | Where the jar puts each json node: `SmetanaForJson#drawMe`'s `max` and `#getPosition`, over the engine's raw node frame. |
| `json-renderer-highlight.ts` | `highlightRect` | The highlighted row's backing rect for the JSON renderer — split out of renderer.ts (cdd-T30, 500-line file-size cap). |
| `json-skin-param.ts` | `JsonFamilyType`, `JsonSkinParam`, `jsonFamilyJarStyleSource`, `createJsonSkinParam` | The json family's `SkinParam` slice: the style engine `TextBlockJson` and `SmetanaForJson` read through `skinParam.getCurrentStyleBuilder()` and `getIHtmlColorSet()` (`TextBlockJson.java:112`, `SmetanaForJson.java:119-120`). |
| `json-style-resolve.ts` | `JsonStyleInput`, `JsonStyleSet`, `resolveJsonStyles`, `styleToUse` | resolveJsonStyles — the json family's styles at the jar's six signatures. |
| `JsonCurve.ts` | `CurvePoint`, `VERY_FIRST_LINE`, `supp`, `veryFirstPoint`, `buildArrowHeadPath`, `buildArrowHeadSegments`, `buildCurveSegments`, `buildCurvePath`, `segmentsToPathData` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/jsondiagram/JsonCurve.java The path a json edge draws, built from the layout engine's OWN spline rather than re-derived. |
| `JsonNumber.ts` | `JsonNumber` | minimal-json's `JsonNumber`: a number is kept as the TEXT it was written with, never as a parsed value -- `JsonNumber(String string)` stores the literal and `toString()` returns it (`JsonNumber.java:32-44`), and `TextBlockJson#getShortStrin |
| `JsonObject.ts` | `JsonObject` | minimal-json's `JsonObject` -- the object value every json-family diagram draws. |
| `JsonParser.ts` | `ParseException`, `jsonParse` | A port of minimal-json's `JsonParser` driving `Json.DefaultHandler`: a strict JSON reader, plus the one extension PlantUML added -- `//` comments between object members. |
| `layout.ts` | `JsonRowGeo`, `JsonNodeGeo`, `JsonEdgeGeo`, `JsonGeometry`, `layoutJson` | JSON diagram layout engine. |
| `Mirror.ts` | `setMirrorBadValueHandler`, `Mirror` | @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/jsondiagram/Mirror.java Upstream lays a json diagram out on a TRANSPOSED graph and rotates the answer back. |
| `parser.ts` | `jsonSpriteRegistryFor`, `parseJson` | Parser for PlantUML JSON diagrams (@startjson / @endjson). |
| `record-label.ts` | `recordLabelFor` | The graphviz record label a json-family node is laid out with -- the port of `SmetanaForJson#getDotLabelArray` / `#getDotLabelMap`. |
| `renderer-pen.ts` | `PenInk`, `JsonPen`, `penFor` | The seam between "which shapes this diagram draws" and "how they are drawn". |
| `renderer-style.ts` | `BoxStyleJson`, `TextStyleJson`, `CellPaint`, `ArrowStyleJson`, `NodeStyleJson`, `SVG_CORNER_DIVISOR`, `JSON_SKIN_BLACK`, `resolveNodeStyle` | The json family's styles, read once per diagram into plain values the renderer only draws with. |
| `renderer.ts` | `renderJson` | JSON diagram SVG renderer. |
| `StyleExtractor.ts` | `StyleExtractor`, `extractStyle`, `payloadOf`, `upstreamSourceLines`, `skinErrorOf`, `applyDeclarations`, `AppliedStyles`, `applyStyles` | Port of upstream's `StyleExtractor` -- the json family's ONLY directive handling. |
| `tab-stops.ts` | `tabString`, `tabStopWidth`, `TabToken`, `splitOnTabs`, `hasTab`, `tabAwareWidth`, `TabRun`, `walkTabs` | `\t` inside a drawn cell — tab-stop expansion, ported from `AtomText` (`klimt/creole/legacy/AtomText.java`). |
| `text-block-style.ts` | `CellFont`, `CellMeasure`, `RowMeasure`, `cellMeasureOf`, `rowMeasureOf` | The measuring half of `TextBlockJson#getTextBlock`: the font and wrap width a cell is built with come from the cell's own merged `Style` (`getStyleToUse`), not from one diagram-wide font. |
| `TextBlockJson.ts` | `JsonRowGeo`, `CellAtom`, `MeasuredNode`, `buildRows`, `measureNode` | Node sizing for the json family — the port of upstream's `TextBlockJson`. |

## `src/diagrams/math/`

| Module | Exports | Purpose |
|---|---|---|
| `PSystemLatex.ts` | `PSystemLatex` | `@startlatex`: as `@startmath`, with the formula passed to JLaTeXMath as LaTeX (`ScientificEquationSafe.fromLatex`). |
| `PSystemLatexFactory.ts` | `PSystemLatexFactory`, `parseLatexDiagram`, `latexPlugin` | `PSystemLatexFactory`: a `PSystemBasicFactory` (decisions.md D3) whose every body line is `doCommandLine`. |
| `PSystemMath.ts` | `COLOR_PARAM`, `BACK_PARAM`, `SCALE_PARAM`, `DPI_PARAM`, `parseJavaFloat`, `getColor`, `MathSettings`, `defaultMathSettings`, `doMathCommandLine`, `PSystemMath` | `@startmath`: the last non-directive line is an AsciiMath formula, exported through `TextBlockExporter` with its scale (`ScientificEquationSafe#export`, upstream `aa79d2d80ee`). |
| `PSystemMathFactory.ts` | `PSystemMathFactory`, `parseMathDiagram`, `mathPlugin` | `PSystemMathFactory`: a `PSystemBasicFactory` (decisions.md D3) whose every body line is `doCommandLine`. |

## `src/diagrams/mindmap/`

| Module | Exports | Purpose |
|---|---|---|
| `Branch.ts` | `Branch` |  |
| `CommandMindMapDirection.ts` | `MINDMAP_DIRECTION_RE`, `applyMindMapDirection` |  |
| `CommandMindMapOrgmode.ts` | `ORGMODE_RE`, `applyMindMapOrgmode` |  |
| `CommandMindMapOrgmodeMultiline.ts` | `ORGMODE_MULTILINE_START_RE`, `ORGMODE_MULTILINE_END_RE`, `OrgmodeMultilineBlock`, `collectOrgmodeMultilineBlock`, `applyMindMapOrgmodeMultiline` |  |
| `CommandMindMapPlus.ts` | `PLUS_RE`, `applyMindMapPlus` |  |
| `CommandMindMapRoot.ts` | `ROOT_RE`, `applyMindMapRoot` |  |
| `Finger.ts` | `Finger` |  |
| `FingerImpl.ts` | `FingerImpl` |  |
| `Idea.ts` | `IdeaContent`, `IdeaDecoration`, `Idea` |  |
| `IdeaShape.ts` | `IdeaShape`, `fromDesc` | IdeaShape — whether a mindmap node draws a box around its label, no box at all ("boxless"), or a pseudo shape. |
| `index.ts` | `MindMapGeometry`, `calculateMargin`, `renderMindMap`, `mindmapPlugin` | Mindmap diagram plugin — `MindMapDiagramFactory` (parse, with the style engine built from the block's own skin/skinparam/`<style>` sources, D2), then `TextBlockExporter`'s export of `MindMapDiagram#getTextBlock` on the klimt substrate (D3): |
| `mindmap-skin-param.ts` | `SkinParamSource`, `SkinParam` | The mindmap engine's `SkinParam` — the slice of upstream's `skin/SkinParam.java` a `MindMapDiagram` reaches through `TitledDiagram#getSkinParam()`: the `ISkinSimple` members the creole sheets read, `getIHtmlColorSet`, the real style engine' |
| `MindMap.ts` | `MindMapSkinParam`, `MindMap` |  |
| `MindMapDiagram.ts` | `MindMapDiagram` |  |
| `MindMapDiagramFactory.ts` | `createMindMapDiagram` |  |
| `Stripe.ts` | `Stripe` | A single stripe of a `StripeFrontier`: a horizontal x-range `[x1, x2]` (inclusive both ends, per `contains`) holding the highest y the packed `Tetris` frontier has reached across that range. |
| `StripeFrontier.ts` | `StripeFrontier` |  |
| `SymetricalTee.ts` | `SymetricalTee` | The packing shape `Tetris.add` places: a "tee" of two rectangular arms — (`thickness1`, `elongation1`) then (`thickness2`, `elongation2`) — laid end to end along x, each arm's own thickness centred on the tee's y. |
| `SymetricalTeePositioned.ts` | `SymetricalTeePositioned` |  |
| `Tetris.ts` | `Tetris` |  |

## `src/diagrams/nwdiag/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandComment.ts` | `COMMENT_RE`, `applyComment` | `CommandComment`: a `//` line, ignored. |
| `CommandElement.ts` | `ELEMENT_RE`, `applyElement` | `CommandElement`: a server name, an optional `[definition]`, an optional `;`. |
| `CommandEndSomething.ts` | `END_SOMETHING_RE`, `applyEndSomething` | `CommandEndSomething`: `}` closes the innermost open block. |
| `CommandGroup.ts` | `GROUP_RE`, `applyGroup` | `CommandGroup`: `group`, an optional name, then `{`. |
| `CommandLink.ts` | `LINK_RE`, `applyLink` | `CommandLink`: `a -- b`, an optional `;`. |
| `CommandNetwork.ts` | `NETWORK_RE`, `applyNetwork` | `CommandNetwork`: `network`, an optional name, then `{`. |
| `CommandNwDiagInit.ts` | `NWDIAG_INIT_RE`, `applyNwDiagInit` | `CommandNwDiagInit`: an optional `nwdiag`, then an optional `{`. |
| `CommandProperty.ts` | `PROPERTY_RE`, `applyProperty` | `CommandProperty`: `address`, `color`, `width` or `description`, `=`, then a value. |
| `index.ts` | `NwdiagGeometry`, `calculateBackColor`, `muteColorMapper`, `calculateMargin`, `renderNwdiag`, `nwdiagPlugin` | Nwdiag plugin — `NwDiagramFactory` (parse), then `TextBlockExporter`'s export of `NwDiagram#getTextBlock` on the klimt substrate: canvas = the text block's `calculateDimension` (NwDiagram.java:334-340) plus `calculateMargin` (`none()` by de |
| `nwdiag-command-text.ts` | `SP0`, `concat`, `group` | The regex leaves the nwdiag commands share. |
| `nwdiag-klimt.ts` | `NwdiagSName`, `nwdiagStyle`, `fore`, `back`, `paintOf`, `symbolContextOf`, `SpriteSeam`, `createDisplay` | PORT-ONLY — the three klimt seams every nwdiag class crosses, kept in one place so each ported method reads as its Java line does: - `skinParam.getCurrentStyleBuilder().getMergedStyle(StyleQueries.NWDIAG.add(sname))` (`NServer.java:153-155` |
| `nwdiag-skin-param.ts` | `SkinParamSource`, `SkinParam` | The nwdiag engine's `SkinParam` — the slice of upstream's `skin/SkinParam.java` a `NwDiagram` reaches through `TitledDiagram#getSkinParam()`: the `ISkinSimple` members the creole sheets read, `getIHtmlColorSet`, and the real style engine's |
| `NwDiagram.ts` | `NwDiagram` | NwDiagram — one `@startnwdiag` block: networks (one stage each), servers joined to them, groups of servers, and the stack of open `network`/`group` blocks the commands push and pop. |
| `NwDiagramFactory.ts` | `parseNwdiag` | `NwDiagramFactory`: `CommonCommands.addCommonCommands1` first, then the nwdiag commands and `CommandFootboxIgnored` in `initCommandsList` order, then `finalizeDiagram`'s `makeDiagramReady`. |
| `VerticalLine.ts` | `VerticalLine` | VerticalLine — a vertical `UPath` from `y1` to `y2` at x = 0, broken by an arc around each `skip` ordinate (a network bus crossing it). |

## `src/diagrams/nwdiag/core/`

| Module | Exports | Purpose |
|---|---|---|
| `Network.ts` | `Network` | Network — one horizontal bus: its stage, its name or description, its own address, its colour and the x range the grid fills in at draw time. |
| `NServer.ts` | `NServer` | NServer — one element: its connections (network → address, in `LinkedHashMap` order), its shape, description and colour, and the bar that spans the stages it joins. |
| `NStackable.ts` | `NStackable` | NStackable — what `NwDiagram`'s open-block stack holds: a network or a group. |
| `NwGroup.ts` | `NwGroup` | NwGroup — a named set of servers drawn as one box behind them, with an optional description as its header. |

## `src/diagrams/nwdiag/next/`

| Module | Exports | Purpose |
|---|---|---|
| `BooleanGrid.ts` | `BooleanGrid` | BooleanGrid — the burned cells of a Tetris packing, keyed `x + (y << 16)`. |
| `GridTextBlockDecorated.ts` | `NETWORK_THIN`, `GridTextBlockDecorated` | GridTextBlockDecorated — the grid with its decoration drawn first: every group's box, every network's tube, then every server's links. |
| `GridTextBlockSimple.ts` | `GridTextBlockSimple` | GridTextBlockSimple — the networks × columns grid of server cells: a column as wide as its widest cell, a line as tall as its tallest (at least 50). |
| `NBar.ts` | `NBar` | NBar — a server's vertical extent: the stages of the networks it joins. |
| `NBox.ts` | `NBox` | NBox — bars packed together as one block: a single server, or a group. |
| `NPlayField.ts` | `NPlayField` | NPlayField — the stages (one per network) and the boxes packed across them. |
| `NServerDraw.ts` | `NServerDraw` | NServerDraw — one server in one grid cell: its box centred, the link up to its main network with that link's address, and one link down to each other network it joins, spaced `seven` apart. |
| `NStage.ts` | `NStage` | NStage — one row of the nwdiag play field: a network's ordinal. |
| `NTetris.ts` | `NTetris` | NTetris — packs `Staged` elements into the leftmost free column run. |
| `NwArray.ts` | `NwArray` | NwArray — the networks × columns grid of server cells. |
| `Staged.ts` | `Staged` | Staged — anything that spans a range of stages and a number of columns. |

## `src/diagrams/openiconic/`

| Module | Exports | Purpose |
|---|---|---|
| `openiconic-all.ts` | `OPENICONIC_ALL` | `OPENICONIC_ALL` -- upstream `openiconic/all.txt`, line by line in file order: the list `PSystemListOpenIconic#getTextBlock` reads (`PSystemListOpenIconic.java:66-73`, resource opened at java:79). |
| `PSystemListOpenIconic.ts` | `getCols`, `PSystemListOpenIconic` | `PSystemListOpenIconic` — the `listopeniconic` page: a header, then one `<&name> name` creole line per icon of `all.txt`, in 7 columns. |
| `PSystemListOpenIconicFactory.ts` | `executeLineListOpenIconic`, `listOpenIconicPlugin` | `PSystemListOpenIconicFactory` — the single-line factory for `listopeniconic`. |
| `PSystemOpenIconic.ts` | `retrieve`, `PSystemOpenIconic` | `PSystemOpenIconic` — the `openiconic <name>` page: one OpenIconic glyph, black, at `factor`, with a 5px margin all round. |
| `PSystemOpenIconicFactory.ts` | `executeLineOpenIconic`, `openIconicPlugin` | `PSystemOpenIconicFactory` — the single-line factory for `openiconic <name>`. |

## `src/diagrams/packetdiag/`

| Module | Exports | Purpose |
|---|---|---|
| `index.ts` | `PacketGeometry`, `calculateBackColor`, `muteColorMapper`, `calculateMargin`, `renderPacket`, `packetdiagPlugin` | Packet diagram plugin — `PacketDiagramFactory` (parse), then `TextBlockExporter`'s export of `PacketDiagram#getTextBlock` on the klimt substrate: canvas = the text block's `calculateDimension` (PacketDiagram.java:151-180) plus `calculateMar |
| `packet-skin-param.ts` | `SkinParamSource`, `SkinParam` | The packet engine's `SkinParam` — the slice of upstream's `skin/SkinParam.java` a `PacketDiagram` reaches through `TitledDiagram#getSkinParam()`: the `ISkinSimple` members the creole sheets read, `getIHtmlColorSet`, and the real style engin |
| `PacketBlock.ts` | `OpenSides`, `PacketBlock` | PacketBlock — one drawn field of a packet row: `width` bit columns by `height` bit rows, its label centred inside. |
| `PacketDiagram.ts` | `DEFAULT_COL_WIDTH`, `ScaleDirection`, `PacketItem`, `PacketDiagram` | PacketDiagram — one `@startpacketdiag` block: the fields in declaration order, laid out by `build()` into rows of `colWidth` bits, and drawn as one `TextBlock`: the bit scale across the top, then the block grid row by row. |
| `PacketDiagramFactory.ts` | `parsePacket` | `PacketDiagramFactory`: `CommonCommands.addCommonCommands1` first, then the packet commands in `initCommandsList` order, then `checkFinalError` (which runs `build()`). |
| `PacketIndicator.ts` | `PacketIndicator` | PacketIndicator — one tick of the bit scale above the grid: a full or short vertical line through `nwdiag.VerticalLine`, and the bit number centred above it when numbered. |

## `src/diagrams/packetdiag/command/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandColWidth.ts` | `COL_WIDTH_RE`, `applyColWidth` | `CommandColWidth`: `colwidth = N` (1 to 3 digits), the bits per row. |
| `CommandNodeHeight.ts` | `NODE_HEIGHT_RE`, `applyNodeHeight` | `CommandNodeHeight`: `node_height = N` (1 to 3 digits), one bit row's pixel height. |
| `CommandNumRange.ts` | `NUM_RANGE_RE`, `applyNumRange` | `CommandNumRange`: a field as `N: desc`, `A-B: desc` or `* desc`, with an optional `[attributes]`. |
| `CommandPacketDiagEnd.ts` | `PACKET_DIAG_END_RE`, `applyPacketDiagEnd` | `CommandPacketDiagEnd`: an optional `}` alone on its line, accepted anywhere. |
| `CommandPacketDiagStart.ts` | `PACKET_DIAG_START_RE`, `applyPacketDiagStart` | `CommandPacketDiagStart`: an optional `packetdiag`, then an optional `{`. |
| `CommandSameHeight.ts` | `SAME_HEIGHT_RE`, `applySameHeight` | `CommandSameHeight`: `same_height = true\|false`. |
| `CommandScaleDirection.ts` | `SCALE_DIRECTION_RE`, `applyScaleDirection` | `CommandScaleDirection`: `scale_direction = ltr\|rtl`. |
| `CommandScaleInterval.ts` | `SCALE_INTERVAL_RE`, `applyScaleInterval` | `CommandScaleInterval`: `scale_interval = N`, how often a bit is numbered. |
| `packet-command-text.ts` | `SPACE`, `JAVA_DOT`, `SP0`, `parseJavaInt`, `directive` | The regex fragments and Java text helpers the packet commands share. |

## `src/diagrams/regex/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandRegexfSingleLine.ts` | `CommandRegexfSingleLine` | `CommandRegexfSingleLine`: any line, handed to `PSystemRegex#addBlocLines` as one `StringLocated`. |
| `GroupSplitter.ts` | `GroupSplitter` | `GroupSplitter`: splits the text of a `[…]` group into the items `ETileRegexGroup` draws — a range `a-z`, an escape (`\s` kept, `\]` reduced to `]`), or one character. |
| `index.ts` | `RegexGeometry`, `calculateBackColor`, `muteColorMapper`, `calculateMargin`, `renderRegex`, `regexPlugin` | Regex plugin — `PSystemRegexFactory` (parse), then `TextBlockExporter`'s export of `PSystemRegex#getTextBlock` on the klimt substrate: canvas = the text block's `calculateDimension` plus `calculateMargin` (`TitledDiagram`'s `same(10)` by de |
| `PSystemRegex.ts` | `PSystemRegex`, `parseBracedMin`, `parseBracedMax`, `isBracedMaxUnbounded` | `PSystemRegex`: one `@startregex` block. |
| `PSystemRegexFactory.ts` | `initCommandsList`, `parseRegex` | `PSystemRegexFactory`: `CommonCommands.addCommonCommands1` first, then `CommandRegexfSingleLine`, and `PSystemCommandFactory#createSystem`'s per-line loop over them. |
| `regex-common-commands.ts` | `DispatchOutcome`, `addCommonCommands1` | `CommonCommands.addCommonCommands1` as `PSystemRegexFactory#initCommandsList` registers it (first): the title commands, `addCommonCommands2`, the scale commands and the hides. |
| `regex-skin-param.ts` | `SkinParam`, `SkinParamSource`, `tileStyleBuilder` | The regex engine's `SkinParam`, and the style its tiles freeze in `PSystemRegex`'s constructor. |
| `regex-style-dispatch.ts` | `StyleDispatch`, `createStyleDispatch`, `executeDeclarationsBefore`, `positionOf` | The `skinparam`/`<style>` commands the preprocessor pulled out of the source, executed where they occur. |
| `RegexExpression.ts` | `parse`, `RegexExpression` | `RegexExpression`: the regex tokenizer. |
| `RegexParsingException.ts` | `RegexParsingException` | `RegexParsingException`: a checked exception in Java, a named `Error` here so `PSystemRegex#addBlocLines` can tell it from any other throw (an `Error parsing: …` result rather than `ProtectedCommand`'s message). |
| `ReToken.ts` | `ReToken` | `ReToken`: one regex lexeme, a {@link ReTokenType} and its text. |
| `ReTokenType.ts` | `ReTokenType`, `isNamedGroupOrLookAheadOrLookBehind`, `needImplicitConcatenation` | `ReTokenType`: the kinds of regex token, in Java's declaration order. |
| `ShuntingYard.ts` | `ShuntingYard` | `ShuntingYard`: the regex engine's own shunting yard (not ebnf's), from the implicitly concatenated tokens to the postfix queue `PSystemRegex#addBlocLines` replays. |

## `src/diagrams/salt/`

| Module | Exports | Purpose |
|---|---|---|
| `Cell.ts` | `Cell` | Cell — the grid span (rows `minRow..maxRow`, columns `minCol..maxCol`) an element occupies in a salt pyramid; built by `Positionner2`, widened to the right by `mergeLeft`. |
| `CommandAnything.ts` | `COMMAND_ANYTHING_PATTERN`, `CommandAnythingTarget`, `executeArg` |  |
| `DataSource.ts` | `DataSource` |  |
| `DataSourceImpl.ts` | `DataSourceImpl` |  |
| `index.ts` | `SaltGeometry`, `renderSalt`, `saltPlugin` | Salt diagram plugin — `PSystemSaltFactory` (parse), then `TextBlockExporter`'s export of `PSystemSalt#getTextBlock` on the klimt substrate: canvas = the text block's dimension plus `same(5)` (`PSystemSalt#getDefaultMargins`), the block draw |
| `Position.ts` | `Position` | Position — an immutable (row, col) pair with Java value semantics. |
| `Positionner2.ts` | `Positionner2` |  |
| `PSystemSalt.ts` | `SaltSkinSource`, `SaltSkinParam`, `PSystemSalt` |  |
| `PSystemSaltFactory.ts` | `createSaltDiagram` |  |
| `SaltDictionary.ts` | `SaltDictionary`, `atomOpsFor` |  |
| `Terminated.ts` | `Terminated` |  |
| `Terminator.ts` | `Terminator` | Terminator — what ends a salt token: the end of its source line (`NEWLINE`) or a column/structure delimiter after it on the same line (`NEWCOL`). |

## `src/diagrams/salt/element/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractElement.ts` | `AbstractElement` |  |
| `AbstractElementText.ts` | `AbstractElementText` |  |
| `Element.ts` | `Element`, `mayDrawBeyondPreferredDimension` |  |
| `ElementBorder.ts` | `ElementBorder` |  |
| `ElementButton.ts` | `ElementButton` |  |
| `ElementDroplist.ts` | `ElementDroplist` |  |
| `ElementEmpty.ts` | `ElementEmpty` |  |
| `ElementImage.ts` | `ElementImage` |  |
| `ElementLine.ts` | `ElementLine` |  |
| `ElementMenuBar.ts` | `ElementMenuBar` |  |
| `ElementMenuEntry.ts` | `ElementMenuEntry` |  |
| `ElementMenuPopup.ts` | `ElementMenuPopup` |  |
| `ElementPyramid.ts` | `ElementPyramid` |  |
| `ElementPyramidScrolled.ts` | `ElementPyramidScrolled` |  |
| `ElementRadioCheckbox.ts` | `ElementRadioCheckbox` |  |
| `ElementTabBar.ts` | `ElementTabBar` |  |
| `ElementText.ts` | `ElementText` |  |
| `ElementTextField.ts` | `ElementTextField` |  |
| `ElementTree.ts` | `ElementTree` |  |
| `ElementTreeEntry.ts` | `ElementTreeEntry` |  |
| `Grid.ts` | `Grid` | Grid — the `{#`/`{+`/`{^`/`{!`/`{-` pyramid table lines: one unit segment per cell edge, collected per `TableStrategy` (the outline at construction, each cell's edges on `addCell`), drawn as horizontals then verticals, then the pyramid titl |
| `Grid2.ts` | `Grid2` | Grid2 — the `{T` tree-table lines over the given row and column starts, per `TableStrategy`: the outline for `DRAW_OUTSIDE`/ `DRAW_OUTSIDE_WITH_TITLE`, every row line for `DRAW_HORIZONTAL`/ `DRAW_ALL`, every column line for `DRAW_VERTICAL`/ |
| `LeftFirst.ts` | `LeftFirst` |  |
| `ListWidth.ts` | `ListWidth` | ListWidth — one width per "other" column of a `{T` tree row; `ElementTree#getWidthOther` folds every row's list with `mergeMax` (`ElementTree.java:100-107`). |
| `Segment.ts` | `Segment` | Segment — a (row, col) cell edge `Grid` collects in its `horizontals` / `verticals` hash sets (`Grid.java:57-58`). |
| `Skeleton.ts` | `Skeleton` | Skeleton — the `{T` tree-guide lines: a 2x2 bullet under every entry that has a deeper next entry, and an L-shaped vertical + horizontal guide from each entry's parent down and across to it. |
| `Skeleton2.ts` | `Skeleton2` | Skeleton2 — the `\|_` creole tree guides. |
| `TableStrategy.ts` | `TableStrategy`, `fromChar` | TableStrategy — which lines a salt table/tree draws: none, the outline, the outline under a title, every row line, every column line, or all. |
| `TopFirst.ts` | `TopFirst` |  |
| `WrappedElement.ts` | `WrappedElement` |  |

## `src/diagrams/salt/factory/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractElementFactoryComplex.ts` | `AbstractElementFactoryComplex` |  |
| `ElementFactory.ts` | `ElementFactory` |  |
| `ElementFactoryBorder.ts` | `ElementFactoryBorder` |  |
| `ElementFactoryButton.ts` | `ElementFactoryButton` |  |
| `ElementFactoryCheckboxOff.ts` | `ElementFactoryCheckboxOff` |  |
| `ElementFactoryCheckboxOn.ts` | `ElementFactoryCheckboxOn` |  |
| `ElementFactoryDroplist.ts` | `ElementFactoryDroplist` |  |
| `ElementFactoryImage.ts` | `ElementFactoryImage` |  |
| `ElementFactoryLine.ts` | `ElementFactoryLine` |  |
| `ElementFactoryMenu.ts` | `ElementFactoryMenu` |  |
| `ElementFactoryPyramid.ts` | `ElementFactoryPyramid` |  |
| `ElementFactoryRadioOff.ts` | `ElementFactoryRadioOff` |  |
| `ElementFactoryRadioOn.ts` | `ElementFactoryRadioOn` |  |
| `ElementFactoryRetrieveFromDictonnary.ts` | `ElementFactoryRetrieveFromDictonnary` |  |
| `ElementFactoryScroll.ts` | `ElementFactoryScroll` |  |
| `ElementFactoryTab.ts` | `ElementFactoryTab` |  |
| `ElementFactoryText.ts` | `ElementFactoryText` |  |
| `ElementFactoryTextField.ts` | `ElementFactoryTextField` |  |
| `ElementFactoryTree.ts` | `ElementFactoryTree` |  |
| `ScrollStrategy.ts` | `ScrollStrategy`, `fromDesc` | ScrollStrategy — which scroll bars a `{S` scrolled pyramid draws: both, vertical only (`{SI`) or horizontal only (`{S-`); read by `ElementPyramidScrolled.java:64`. |

## `src/diagrams/sequence/`

| Module | Exports | Purpose |
|---|---|---|
| `ast-frame.ts` | `FrameEvent` | Frame (grouping / `ref`) event of the sequence AST. |
| `ast-message.ts` | `MessageExoType`, `AbstractMessageEvent`, `MessageEvent`, `MessageExoEvent` | Message events of the sequence AST: the shared `AbstractMessage` fields and its two subclasses. |
| `ast-note.ts` | `NoteShape`, `NoteEvent` | Note event of the sequence AST. |
| `ast.ts` | `ParticipantUrl`, `MessageExoType`, `AbstractMessageEvent`, `MessageEvent`, `MessageExoEvent`, `NoteShape`, `NoteEvent`, `FrameEvent`, `ParticipantType`, `StereotypeRule`, `Participant`, `ActivationEvent`, `DividerEvent`, `DelayEvent`, `SpaceEvent`, `NewpageEvent`, `SequenceEvent`, `BoxGroup`, `LinkAnchor`, `SequenceDiagramAST`, `* from ./geo.js` | AST type definitions for PlantUML sequence diagrams — the output of the parse stage. |
| `command-arrow-endpoints.ts` | `Groups`, `Endpoint`, `endpointOf`, `getMulticasts` | `CommandArrow`'s endpoint helpers (`getOrCreateParticipant` per PART, `getMulticasts`), split out of `command-arrow.ts` to keep it under the 500-line file cap (sdd1 T1b). |
| `command-arrow.ts` | `returnCommand`, `ARROW_SOURCE`, `UNDRESSED_ARROW_SOURCE`, `DRESSED_ARROW_SOURCE`, `UNDRESSED_ARROW_RE`, `DRESSED_ARROW_RE`, `getInclination`, `applyStyle`, `withPart`, `arrowCommand`, `decoratedArrowCommand` | `CommandArrow` (`SequenceDiagramFactory.java:111`) — ONE upstream command, rebuilt here from the composed named groups of `sequence-arrow-regex.ts` rather than from an enumerated token table (`->`, `-->>`, `->>`, `-->`). |
| `command-autonumber.ts` | `autonumberCommand`, `autonumberStopCommand`, `autonumberResumeCommand`, `autonumberIncrementCommand` | The autonumber block: `CommandAutonumber` (`SequenceDiagramFactory .java:146`), `CommandAutonumberStop` (`:147`), `CommandAutonumberResume` (`:148`) and `CommandAutonumberIncrement` (`:149`), registered as four consecutive entries. |
| `command-common.ts` | `skinParamMessageAlignCommand`, `pragmaCommand`, `assumeTransparentCommand`, `rotateCommand`, `hideStereotypeCommand`, `hideUnlinkedCommand`, `scaleCommand` | The `CommonCommands.addCommonCommands1(cmds)` block — the VERY FIRST thing `SequenceDiagramFactory#initCommandsList` registers (`:100`), ahead of every sequence-specific command — plus `CommandHideUnlinked` (`:101`), the single command regi |
| `command-exo-arrow-activation.ts` | `activationEventOf`, `autoActivationEventOf` | `CommandExoArrowAny`'s two life-event arms (`:148-166` explicit, `:174-180` `autoactivate`), split out of `command-exo-arrow.ts` to keep it under the 500-line file cap (sdd1 T1b). |
| `command-exo-arrow.ts` | `EXO_ARROW_LEFT_SOURCE`, `EXO_ARROW_RIGHT_SOURCE`, `exoArrowLeftCommand`, `exoArrowRightCommand` | `CommandExoArrowLeft` (`SequenceDiagramFactory.java:113`) and `CommandExoArrowRight` (`:114`) over the shared `CommandExoArrowAny` base — an **exogenous** message, one endpoint on a participant and the other on the diagram border: `[-> Bob` |
| `command-grouping.ts` | `boxStartCommand`, `boxEndCommand`, `groupingCommand`, `elseCommand`, `endCommand`, `drainOpenFrames` | The box/grouping block: `CommandBoxStart` (`:124`), `CommandBoxEnd` (`:125`) and `CommandGrouping` (`:126`), registered consecutively as one group between the single-line note factories and the `CommandActivate2`/`CommandReturn` pair. |
| `command-lifeline.ts` | `activateCommand`, `deactivateCommand`, `destroyCommand`, `createLifelineCommand`, `deactivateShortCommand`, `activate2Command` | The life-line block: `CommandActivate` (`SequenceDiagramFactory.java:103`) and `CommandDeactivateShort` (`:104`), registered as their own group immediately after `addCommonCommands1`/`CommandHideUnlinked` and before the participant declarat |
| `command-link-anchor.ts` | `linkAnchorCommand` | `CommandLinkAnchor` -- `{a1} <-> {a2} : label`, the duration link between two anchored messages. |
| `command-misc.ts` | `hideFootboxCommand`, `hideEmptyDescriptionCommand`, `dividerCommand`, `delayWithTextCommand`, `bareDelayCommand`, `spaceCommand`, `autoactivateCommand`, `setSeparatorCommand`, `refOverCommand`, `refOverMultilineCommand`, `handlePendingRef`, `urlCommand` | The individually-registered commands of `initCommandsList`'s trailing run that are neither pagination nor autonumber: `CommandDivider` (`:142`), `CommandHSpace` (`:143`), `CommandReferenceOverSeveral` (`:144`), `CommandReferenceMultilinesOv |
| `command-note-factory.ts` | `noteCommand`, `endNoteCommand`, `noteOnArrowCommand`, `styledNoteCommand`, `noteAcrossCommand` | The note-command factories. |
| `command-page.ts` | `newpageCommand`, `minwidthOrPagingCommand` | The pagination block: `CommandNewpage` (`:139`), `CommandIgnoreNewpage` (`:140`) and `CommandAutoNewpage` (`:141`), the three commands that open `initCommandsList`'s trailing run. |
| `command-participant.ts` | `participantCommand`, `createCommand`, `matchParticipantMultilineCommand` | The participant-declaration family: `CommandParticipantA` (`:106`), `CommandParticipantA2` (`:107`), `CommandParticipantA3` (`:108`), `CommandParticipantA4` (`:109`) and `CommandParticipantMultilines` (`:110`) — four single-line arities of |
| `command-return.ts` | `returnCommand` | `CommandReturn` (`SequenceDiagramFactory.java:129`) -- split out of `command-arrow.ts` to keep that file under its size cap; see that file's header for why it is filed beside the arrow rules. |
| `display-lines.ts` | `displayLines`, `AlignedDisplayLines`, `displayLinesAligned` | display-lines.ts -- a sequence display's LINES (`Display#getWithNewlines`). |
| `divider-style.ts` | `DIVIDER_PADDING`, `DIVIDER_HEIGHT_ALLOWANCE`, `DIVIDER_WIDTH_ALLOWANCE`, `DIVIDER_LABEL_DELTA_X`, `DIVIDER_BAND_HEIGHT`, `dividerPreferredHeight`, `dividerPreferredWidth` | The sequence-diagram divider's (`== label ==`, and the empty `====` form) component GEOMETRY: the constants `ComponentRoseDivider` hard-codes rather than reads from its style. |
| `frame-style.ts` | `HEADER_PADDING`, `CORNER_SIZE`, `groupingHeaderDisplay` | The grouping frame's header-tab constants that are NOT style: the padding and corner size `ComponentRoseGroupingHeader` hard-codes, and the tab's `Display` split `GroupingTile` makes. |
| `geo-annotation.ts` | `NoteConnector`, `NoteGeo`, `DividerGeo`, `SpaceGeo`, `NewpageGeo`, `BoxGeo`, `DelayGeo`, `LifelineSegment`, `LinkAnchorGeo` | The geometry `renderer.ts` draws ITSELF — notes, dividers, the `newpage` separator, explicit vertical space, and the `box` group background. |
| `geo-frame.ts` | `FrameGeo`, `ElseGeo` | FRAME geometry — `alt`/`opt`/`loop`/`group`/`ref` boxes, their header tab and their `else` branch bands. |
| `geo-message.ts` | `LabelPadderGeo`, `MessageGroupGeo`, `MessageGeo`, `MulticastGeo`, `ActivationGeo`, `DestroyCross`, `DestroyGeo` | MESSAGE geometry — an arrow, its label runs, and the activation bars a message opens and closes. |
| `geo-participant.ts` | `ParticipantBadge`, `ParticipantGeo` | PARTICIPANT geometry — the head/foot boxes and their stereotype badges. |
| `geo.ts` | `TextRun`, `* from ./geo-participant.js`, `* from ./geo-message.js`, `* from ./geo-frame.js`, `* from ./geo-annotation.js`, `EventGeo`, `SequenceGeometry` | GEOMETRY for PlantUML sequence diagrams — the output of the layout stage and the sole input of the renderer. |
| `index.ts` | `sequencePlugin` | Sequence diagram plugin — wires together parser, layout, and renderer for use with the DiagramRegistry dispatcher. |
| `layout.ts` | `layoutSequence` | Sequence diagram layout engine. |
| `newpage-style.ts` | `NEWPAGE_MARGIN_Y`, `NEWPAGE_LINE_HEIGHT`, `NEWPAGE_TILE_HEIGHT` | Size constants for the sequence-diagram page separator (`newpage`). |
| `parser.ts` | `parseSequence` | Parser for PlantUML sequence diagrams. |
| `ref-body-geo.ts` | `REF_PADDING`, `REF_HEIGHT_FOOTER`, `REF_X_MARGIN`, `REF_HEADER_EXTRA_WIDTH`, `REF_HEADER_TEXT`, `ReferencePaints`, `referencePaints`, `refBodyLines`, `refTextInk`, `refBodyBlock`, `refHeaderHeight`, `refHeaderWidth`, `refBodyHeight`, `refComponentWidth` | ref-body-geo.ts — the `ref over` frame's own geometry and paint (`ComponentRoseReference`), split out of `text-block-geo.ts` when that file reached the project's 500-line cap; `text-block-geo.ts` re-exports the names it carried. |
| `remove-empty-columns.ts` | `removeEmptyColumns` | `BlocLines.removeEmptyColumns`: strips the leading whitespace column common to every non-empty line, one column at a time, while one remains. |
| `renderer-arrowhead-glyph.ts` | `niceArrowOf`, `HeadInk`, `arrowFore`, `drawArrowHead` | Arrow-head GLYPH drawing: the paint, the polygon, the async lines and the decoration circle that one arrow END draws. |
| `renderer-arrowhead.ts` | `reverseArrowConfiguration`, `drawFlatMessageArrow` | renderer-arrowhead.ts — the sequence engine's arrow EMISSION layer. |
| `renderer-divider.ts` | `drawDivider` | `== label ==` / `====` divider rendering, drawn through the page's `UGraphic` (cdd-T30 split it out of renderer.ts for the 500-line cap; sdd3 T8e moved it onto the seam). |
| `renderer-document.ts` | `drawnExtentSeed`, `preChromeDims`, `ExporterPlacement`, `exporterPlacement`, `exporterMarginFields`, `documentChromeOf` | renderer-document.ts -- the document-level fields of the sequence fragment: canvas size, the margin-less block chrome composes around, and the document chrome `TextBlockExporter` draws (background, border). |
| `renderer-events.ts` | `drawEventPass` | The event walk of a sequence page, drawn through the page's `UGraphic`: a pure-move split of `renderer.ts` (500-line cap; sdd3 T8e) holding every tile kind that is not a lifeline, a participant head or a link anchor -- messages, notes, fram |
| `renderer-frame-blotter.ts` | `drawFrameBlotter` | The grouping-frame BACKGROUND pass -- the coloured band(s) a `loop`/`alt`/ `opt`/`par`/`break`/`critical`/`group`/`ref` frame paints behind its body, split at each `else` branch boundary so each branch can carry its own fill. |
| `renderer-frame-header.ts` | `FramePaintPair`, `framePaintsOf`, `svgFixColor`, `outline`, `frameHeaderCorner`, `drawGroupingHeaderBackground`, `drawnRuns`, `drawGroupingHeaderForeground` | A grouping frame's type tab -- background pass (the plain outline) and foreground pass (the clipped-corner tab + its text), drawn through the page's `UGraphic` (sdd3 T8e). |
| `renderer-frame-partition.ts` | `drawPartitionBackground`, `drawPartitionForeground` | A `partition` frame, drawn through the page's `UGraphic`: `PartitionTile`'s `getComponent` (`teoz/PartitionTile.java:93-148`) and `drawCompBackground` (`:236-247`). |
| `renderer-lifeline.ts` | `LiveboxItem`, `drawLifeline`, `lifelineOf`, `drawLifelineSegments`, `drawLifelinePass`, `drawLifelinesOf` | The lifeline component a sequence participant owns, and the lifeline pass that draws it together with the livebox bars (`renderer-livebox.ts`). |
| `renderer-line-component.ts` | `titledGroup`, `strokeOf`, `lineColor`, `drawEmptyGroup` | What every "line" component of the lifeline pass shares: the `<g><title>` group it opens, and the stroke and colour it applies (`skin/rose/ComponentRoseLine.java`, `ComponentRoseActiveLine.java`, `ComponentRoseDelayLine.java`, `ComponentRos |
| `renderer-link-anchor.ts` | `drawLinkAnchors` | Draw pass for `{a1} <-> {a2} : label`, through the page's `UGraphic` (sdd3 T8e). |
| `renderer-livebox.ts` | `drawActivation`, `drawCross`, `drawDestroyCrosses`, `LiveboxItem`, `drawLiveboxes` | The livebox side of the lifeline pass: the activation bars (`skin/rose/ComponentRoseActiveLine.java`, drawn by `teoz/LiveBoxes.java` through `LiveBoxesDrawer`) and the destroy crosses (`skin/rose/ComponentRoseDestroy.java`) `LiveBoxes` owns |
| `renderer-message-self.ts` | `drawSelfMessageRight`, `drawSelfMessageLeft` | `drawRightSide`'s two horizontal insets, from the component origin, in upstream's unscaled units: `x1` the outgoing segment, `x2` the returning one, and `x2Head` where its head sits once the ASYNC pixel is given back. |
| `renderer-message.ts` | `drawMessageLabel`, `drawLabelPadder`, `drawMessage`, `drawMulticast` | Sequence diagram message-drawing path. |
| `renderer-note.ts` | `drawNote`, `drawNoteBackground`, `drawConnector`, `drawBoxBackground` | The note and box (englober) shapes, drawn through the page's `UGraphic` from their resolved style paint (sdd1 T2e; sdd3 T8e). |
| `renderer-participant-shapes.ts` | `drawCreatedHead`, `drawParticipantBox`, `drawFooterBox` | renderer-participant-shapes.ts — one participant's head or footer BLOCK: its glyph, its label, and the dispatch between them. |
| `renderer-participant-symbol.ts` | `SymbolParticipantType`, `GlyphParticipantType`, `ParticipantSymbolGeo`, `ParticipantSymbolOpts`, `COLLECTIONS_DELTA`, `measureParticipantSymbol`, `drawParticipantSymbol` | renderer-participant-symbol.ts — the sequence engine's participant GLYPH seam: a sequence-local mirror of upstream's `ComponentRose*` family (`skin/rose/Rose.java#createComponentParticipant`, `:137-190`) that drives the SHARED, already-port |
| `renderer-text.ts` | `RunAmbient`, `RunUrl`, `fontConfigurationOf`, `withUrl`, `drawRun` | renderer-text.ts -- one carried label run, drawn through a `UGraphic` (sdd3 batch 8, T8c; `plans/sequence-divergence-drive-3/diagnosis/ handwritten.md`, "The seam design", the Text paragraph). |
| `renderer-ug.ts` | `PageTheme`, `pageThemeOf`, `SequenceFinish`, `SequenceGraphic`, `driverBounderOf`, `normaliseMintedIds`, `openSequenceGraphic`, `startGroup`, `closeGroup` | renderer-ug.ts -- the sequence engine's `UGraphic` seam (sdd3 batch 8, `plans/sequence-divergence-drive-3/diagnosis/handwritten.md`, "The seam design"). |
| `renderer.ts` | `renderSequencePage`, `renderSequence` | Sequence diagram SVG renderer. |
| `run-draw-metrics.ts` | `RunDrawMetrics`, `runDrawMetrics`, `drawnLeftX`, `drawnWidth` | run-draw-metrics.ts — what `DriverTextSvg#draw` does to a run's text BEFORE it measures and emits it, resolved in layout (D1: the renderers hold no measurer). |
| `sequence-arrow-color.ts` | `isKnownColorToken` | `isKnownColorToken` — split out of `command-arrow.ts` to stay under the 500-line file cap; `command-arrow.ts`'s `applyStyle` is the only caller. |
| `sequence-arrow-compose.ts` | `ARROW_SOURCE`, `UNDRESSED_ARROW_SOURCE`, `DRESSED_ARROW_SOURCE`, `UNDRESSED_ARROW_RE`, `DRESSED_ARROW_RE` | The `CommandArrow` regex, fully composed -- split out of `command-arrow.ts` purely to stay under the 500-line file cap (the file's own doc comment on "what T3's skeleton leaves out" is unaffected; this is a location move, not a scope change |
| `sequence-arrow-paint.ts` | `applyStroke`, `applyStrokeDeprecated`, `labelFont`, `messagePaint`, `messagePaintOf`, `defaultMessageFont`, `ArrowDirectionKind`, `arrowDirectionOf`, `messagePosition`, `LabelPlacement`, `labelTextPos` | The message arrow's style (sdd1 T2c): the merged `arrow` style every message, self message and exo message strokes from, and the stroke `ArrowConfiguration` applies to its shaft. |
| `sequence-arrow-regex.ts` | `ANCHOR`, `anchor`, `COLOR_OR_STYLE_PATTERN`, `colorOrStylePattern`, `ARROW_DRESSING1`, `ARROW_DRESSING2`, `ARROW_BODY_OR`, `PART1`, `PART2`, `ARROW_SUPPCIRCLE2_LEFT`, `ARROW_SUPPCIRCLE1_LEFT`, `ARROW_SUPPCIRCLE1_RIGHT`, `ARROW_SUPPCIRCLE2_RIGHT`, `MULTICAST`, `ACTIVATION`, `LIFECOLOR`, `ARROW_SKELETON_SOURCE`, `ARROW_SKELETON_RE` | Shared regex fragments behind the sequence-diagram arrow commands. |
| `sequence-arrowhead-self.ts` | `configurationPart`, `headGeometrySelf`, `selfAsyncLines1` | The self message's head geometry, split out of `sequence-arrowhead.ts` for the 500-line cap (T7a, sdd2). |
| `sequence-arrowhead.ts` | `ArrowHeadKind`, `ArrowPart`, `ArrowDecoration`, `ArrowDressing`, `ArrowConfiguration`, `ArrowSegment`, `ArrowCircle`, `HeadGeometry`, `ARROW_DELTA_X`, `ARROW_DELTA_Y`, `NICE_ARROW_INSET`, `DIAM_CIRCLE`, `THIN_CIRCLE`, `SPACE_CROSS_X`, `inclination1Of`, `inclination2Of`, `inclinationAngle1`, `inclinationAngle2`, `headGeometryNormalSide`, `headGeometryReverseSide` | sequence-arrowhead.ts — the sequence engine's arrow SHAPE vocabulary. |
| `sequence-autonumber.ts` | `DEFAULT_AUTONUMBER_FORMAT`, `applyAutonumber`, `formatAutonumber`, `DottedStart`, `parseDottedStart` | Autonumber helpers: message number formatting and dotted `autonumber START` values. |
| `sequence-block-align.ts` | `PlacedBlock`, `BlockOrigin`, `BlockContext`, `alignedBlockRuns` | A sequence component's text BLOCK at its style's font and alignment (sdd1 T3a; sdd2 T6b: through core creole). |
| `sequence-color-grammar.ts` | `SEQUENCE_COLOR_ATOM`, `SEQUENCE_COLOR_COMPOUND`, `SEQUENCE_COLOR` | `ColorParser`'s two grammars (`COLOR_REGEXP`/`PART2`, combined as `COLORS_REGEXP`), shared by every sequence command that carries a `ColorParser.exp1()`/`simpleColor(...)` tail: the note-command family (`command-note-factory.ts`) AND the pa |
| `sequence-command-registry.ts` | `SequenceCommand`, `SEQUENCE_COMMANDS` | THE sequence command list — one registration-ordered array, tried top-to-bottom with first match winning, mirroring `PSystemCommandFactory#getCandidate` (`:225-246`), which walks the single `cmds` list `SequenceDiagramFactory#initCommandsLi |
| `sequence-creole-sheet.ts` | `atomFontSpec`, `offsetRun`, `primitiveKind`, `sequenceStringBounder`, `SequencePrimitiveKind`, `SequenceRunShape`, `SequenceTextPrimitive`, `LabelBlock`, `LabelInk`, `strokeOfPaint`, `symbolInk`, `LabelStereotype`, `LabelOptions`, `LabelStencil`, `sequenceSkinSimple`, `sequenceTextBlock`, `sequenceLabelBlock`, `EMPTY_LABEL_BLOCK`, `componentLabelBlock` | sequence-creole-sheet.ts — every sequence label sized and drawn through the REAL core creole pipeline (sdd2 T6b, decision D5). |
| `sequence-delay.ts` | `Span`, `LinePiece`, `delayPaint`, `layoutDelay`, `delaySpansOf`, `lifelineSegments`, `delayContentRight`, `cutSegmentIfNeed`, `cutActivationsAtDelays` | The `...` / `...text...` DELAY: its tile, and the two cuts it makes in the drawing around it. |
| `sequence-dolls.ts` | `boxPaddingOf`, `BakedMargins`, `LivingSpaceMargins`, `ParticipantRow`, `DollFrame`, `Doll`, `DollsEnv`, `Dolls`, `EngloberLayout`, `createEngloberLayout` | The teoz englober layout: `Doll` (one `box`) and `Dolls` (all of them), ported with upstream's names. |
| `sequence-frame-component.ts` | `PARTITION_TITLE_VPAD`, `HeaderComponent`, `createHeaderComponent`, `groupHeaderWidth` | A grouping frame's header component, the seam `PartitionTile` overrides (`getComponent`, `teoz/PartitionTile.java:93-148`) over `GroupingTile`'s `ComponentRoseGroupingHeader` (`teoz/GroupingTile.java:251-255`). |
| `sequence-frame-metrics.ts` | `FRAME_MARGIN_X`, `FRAME_EXTERNAL_MARGIN_X1`, `FRAME_EXTERNAL_MARGIN_X2`, `TextEnv`, `FramePaints`, `groupingColor`, `groupingPaints`, `groupingTypeOf`, `HeaderTab`, `computeHeaderTab`, `buildTabRuns`, `headerWidth`, `headerHeight`, `elsePaint`, `ELSE_PADDING_X1`, `conditionLines`, `ELSE_PADDING_X2`, `elseComponentWidth` | A group frame's measurements that need no layout (sdd2 T3c2), split out of `sequence-layout-frame.ts` so the participant row's frame clearance (`sequence-layout-group-clearance.ts`) can read them without importing the event walk: `GroupingT |
| `sequence-groups.ts` | `groupTypeTail`, `groupTypeHead`, `groupTypeLifeline`, `groupTypeMessage` | The SVG groups teoz draws a participant's head, tail and lifeline, and a message's arrow, in (plantuml#2935, upstream `0862a60af19`). |
| `sequence-hide-passes.ts` | `linkedParticipantIds`, `applyHideStereotype`, `displayedStereotypeLines`, `displayedBadgeOf`, `applyHideUnlinked` | The post-parse `hide unlinked` / `hide stereotype` passes, split out of `sequence-parse-helpers.ts` (which re-exports them) to keep that file under the 500-line cap (sdd1 T1b). |
| `sequence-label-primitives.ts` | `SequenceTextPrimitive`, `SequencePrimitiveKind`, `primitiveKind`, `atomFontSpec`, `offsetRun`, `sequenceStringBounder`, `SequenceRunShape`, `RecordingEnv`, `recordDrawing`, `NO_TEXT_BOUNDER`, `plainDimension` | sequence-label-primitives.ts — what a sequence label's core `TextBlock` DRAWS, recorded as geometry: the primitive half of `sequence-creole-sheet.ts` (split off for the 500-line cap). |
| `sequence-layout-activation.ts` | `ACTIVATION_HALF_WIDTH`, `ActivationStack`, `newActivationStack`, `activationLevel`, `pushActivation`, `popActivation`, `openActivation`, `emitActivation`, `StepContext`, `ArrowEnds`, `recordMessageStep`, `setOwnTileMax`, `recordLifeStep`, `flushOpenActivations` | Sequence diagram layout — activation (livebox) bars: each participant's `LiveBoxes` (`sequence-live-boxes.ts`), the steps the event walk records into them as its tiles land, and the {@link ActivationGeo} every bar `LiveBoxes#drawBoxes` draw |
| `sequence-layout-box.ts` | `boxPaint`, `EngloberDimension`, `engloberDimension`, `BoxFrame`, `boxLabelRuns` | A `box`/`end box` englober's style paint and its placed title (sdd1 T2e). |
| `sequence-layout-create.ts` | `createEndpointX`, `createTileHeight`, `createdHeadOf`, `withCreateEnd`, `markCreated` | A `create` message: the message that took a pending `CREATE` life event (`MessageEvent.create`, `AbstractMessage#isCreate`). |
| `sequence-layout-divider.ts` | `handleDividerEvent` | Sequence diagram layout — the `== label ==` / `====` divider tile. |
| `sequence-layout-events.ts` | `activationLevel`, `emitActivation`, `flushOpenActivations`, `newActivationStack`, `openActivation`, `pushActivation`, `ActivationStack`, `EventProcessingContext`, `EventCursor`, `processEvents`, `blockWidthOf` | Sequence diagram layout — event geometry (Step 2 of layoutSequence). |
| `sequence-layout-exo.ts` | `exoTileMetrics`, `handleMessageExoEvent`, `exoRightExtent`, `anchorExoBorders` | Sequence diagram layout — EXO message geometry (`[-> Bob`, `Bob ->]`, …). |
| `sequence-layout-frame-extent.ts` | `XSpan`, `FrameSpanInput`, `resolveFrameSpan`, `EndNotesWidth`, `registerGroupTile`, `frameXOrigin`, `childTileSpans`, `selfDrawnWidth`, `selfDrawnSpan` | A group frame's horizontal extent (sdd2 T3c), split out of `sequence-layout-frame.ts` (500-line cap). |
| `sequence-layout-frame.ts` | `TileRecord`, `computeBodyHeight`, `handleFrameEvent` | A grouping frame's geometry and paint (sdd1 T3a): `GroupingTile` drawing `ComponentRoseGroupingHeader`, and each `ElseTile` drawing `ComponentRoseGroupingElse`. |
| `sequence-layout-group-clearance.ts` | `Reach`, `GroupTiles`, `tilesOf`, `indexOf`, `touchedOf`, `wrapperOf`, `lifeReach`, `messageLifeReaches`, `wrapperSide`, `wrapperAnchor`, `wrapperLevel`, `groupClearance` | The participant row's group-frame clearance (sdd2 T3c2) -- `GroupingTile#addConstraints` (`teoz/GroupingTile.java:367-373`): the participants either side of a group are pushed clear of its frame, which a child tile alone does not reserve (i |
| `sequence-layout-life-event.ts` | `DESTROY_CROSS_SIZE`, `handleActivateEvent`, `handleDeactivateEvent`, `destroyPaint`, `handleDestroy`, `stepIndent`, `messageDestroyCrosses`, `clampDestroySteps` | Sequence diagram layout — the `activate` / `deactivate` / `destroy` life events (`teoz/LifeEventTile.java`), and the destroy cross (`skin/rose/ComponentRoseDestroy.java`) each destroy leaves. |
| `sequence-layout-lifeline.ts` | `endOfParseStyleBuilder`, `mutingLinePaint`, `lifelineTitle`, `LifelineBody`, `lifelinesOf` | Sequence diagram layout — the lifelines: `LivingSpace#drawLineAndLiveboxes` (`teoz/LivingSpace.java:151-167`) handing each alive span to `MutingLine` (`teoz/MutingLine.java`), which cuts it at the delays (`sequence-delay.ts#lifelineSegments |
| `sequence-layout-link-anchor.ts` | `layoutLinkAnchors` | Layout of the `{a1} <-> {a2} : label` duration links. |
| `sequence-layout-message-label.ts` | `labelLeftOf` | A message's label block: where `ComponentRoseArrow#drawInternalU` puts it (`textPos`, alignment per `Rose#createComponentArrow`), split out of `sequence-layout-message.ts` to keep that file under the size cap. |
| `sequence-layout-message-self.ts` | `MessageEndpoints`, `SELF_ARROW_X_RIGHT`, `selfLabelLeft`, `liveOffsetSelf`, `leftSideInsets` | Sequence diagram layout -- the self-message half of message geometry, split out of sequence-layout-message.ts the way upstream splits `CommunicationTile` from `CommunicationTileSelf`. |
| `sequence-layout-message.ts` | `PlacedTile`, `messageTileMetrics`, `selfArrowYPoint`, `handleMessageEvent`, `messageTileAdvance`, `messageGroupOf` | Sequence diagram layout — message-arrow geometry, split out of sequence-layout-events.ts to keep both files under the size cap. |
| `sequence-layout-note.ts` | `notePaint`, `ResolvedNote`, `resolveNote`, `noteTileExtent`, `noteTileMetrics`, `emitNote`, `handleNoteEvent`, `notesGroupMetrics`, `handleNotesGroup`, `WrappedTile`, `shiftDrawn`, `layoutNotesOnMessage` | The `note` event handler: measure the body, resolve the tile (`sequence-note-tile.ts`), push the `NoteGeo`. |
| `sequence-layout-parallel-disjoint.ts` | `parallelDisjoint` | `PlayingSpace#addParallelSiblingDisjointConstraints` (sdd2 T3c2, `teoz/PlayingSpace.java:169-342`): a top-level `&` tile and every tile of its cluster are pushed apart in x -- whichever starts further right clears the other's whole footprin |
| `sequence-layout-participant-constraints.ts` | `SpanConstraint`, `PointAnchor`, `MiddleAnchor`, `Anchor`, `DisjointConstraint`, `NotePoint`, `NotePointConstraint`, `RowConstraint`, `MessageLevels`, `ScanContext`, `Scan`, `scanMessageLabels` | Sequence diagram layout — the participant-row spacing-constraint scan. |
| `sequence-layout-participant-label.ts` | `ParticipantLayoutCtx`, `visibleStereotypeLines`, `HeadDisplay`, `underlineLine`, `headRowsOf`, `labelRows`, `BADGE_GAP`, `anyBadgeFor`, `buildLabelRuns` | sequence-layout-participant-label.ts — a participant head's LABEL: its stereotype rows, its creole runs (sprites included, cdd7 T1f), its badge and the paints its box is filled and stroked with. |
| `sequence-layout-participant-sizing.ts` | `DB_TEXT_PADDING_X`, `symbolPreferredWidth`, `symbolPreferredHeight`, `ParticipantLabelMetrics`, `participantLabelMetricsOf`, `participantLabelCy`, `participantBadgeGeo`, `participantMinWidth` | sequence-layout-participant-sizing.ts — one function per participant family's own `getPreferredWidth` / `getPreferredHeight`, split out of `sequence-layout-participants.ts` when the citations pushed that file past the repo's 500-line cap (t |
| `sequence-layout-participants.ts` | `LEFT_MARGIN`, `MessageLevels`, `ParticipantLayoutResult`, `computeParticipantLayout`, `computeParticipantWidths`, `reservedShadowOf`, `participantBoxOf`, `headSlackOf` | Sequence diagram layout — participant column geometry (Step 1 of layoutSequence). |
| `sequence-layout-ref-notes.ts` | `RefSpan`, `layoutRefNotes` | The notes a `ReferenceTile` draws beside its box (sdd2 T5h), split out of `sequence-layout-note.ts` (500-line cap). |
| `sequence-layout-ref.ts` | `handleRefEvent` | A `ref over` frame's geometry: `ReferenceTile` drawing `ComponentRoseReference` (unwind2-S9b). |
| `sequence-layout-self-reach.ts` | `selfLoopOffset`, `selfWrapperOffset` | A self message's drawn edges in the participant row, as offsets from its participant's `posC`: the bare loop's `CommunicationTileSelf#getDrawnMinX`/ `#getDrawnMaxX`, and the outermost note wrapper's once notes fold onto it (`TileBuilder.jav |
| `sequence-layout-shared.ts` | `fontSpecOf`, `LIVE_DELTA_SIZE`, `ARROW_PADDING_X`, `TOP_MARGIN`, `PLAYING_SPACE_STARTING_Y`, `PLAYING_SPACE_TAIL_Y`, `BOTTOM_MARGIN`, `preSolvePosB`, `PreSolveRow`, `overSeveralUsedWidth` | Small shared leaf utilities for sequence diagram layout. |
| `sequence-layout-simple-tiles.ts` | `handleDelayEvent`, `handleNewpageEvent`, `handleSpaceEvent` | The three tiles of `sequence-layout-events.ts#dispatchEvent` that need no participant geometry beyond the running cursor: `DelayTile`, `NewpageTile` and `HSpaceTile`. |
| `sequence-layout-width.ts` | `RIGHT_MARGIN`, `WidthEnv`, `computeTotalWidth`, `messageGeosOf` | Sequence diagram document width (the right edge of the drawing space). |
| `sequence-life-state.ts` | `AbstractMessageEvent`, `LifeEventType`, `LastEventWithDeactivate`, `LifeState`, `AFTER_DELAY_ERROR`, `newLifeState`, `createUid`, `addMessage`, `activate`, `getActivatingMessage`, `manageActivations`, `autoActivate`, `exoLifeEvents` | The life-event bookkeeping `SequenceDiagram` keeps while it parses: the pending `create`, the last delay, the event a bare life event binds to, and the stack of activating messages `return` and a bare `deactivate` read, and the two uid coun |
| `sequence-live-boxes.ts` | `flattenLiveEvents`, `isParallelWith`, `LiveEvent`, `LiveEvents`, `LiveLifeEvent`, `LiveMessage`, `LifeEventType`, `ACTIVATION_HALF_WIDTH`, `EventsHistoryMode`, `Step`, `Stairs`, `LiveBox`, `LiveBoxes` | `teoz/LiveBoxes.java`: one participant's activation history, the `Step`s its tiles record as their gauges resolve, and the `Stairs` the lifeline pass draws the activation bars from. |
| `sequence-live-events.ts` | `LifeEventType`, `LiveMessage`, `LiveLifeEvent`, `LiveNote`, `LiveOther`, `LiveEvent`, `LiveEvents`, `isParallelWith`, `flattenLiveEvents` | The diagram's event list as `SequenceDiagram#events` holds it, rebuilt from this port's AST for `sequence-live-boxes.ts` -- every event `LiveBoxes` walks, in source order, each life event bound the way `SequenceDiagram#activate` binds it. |
| `sequence-message-padder.ts` | `MessagePadder`, `PadderLayout`, `sequenceDiagramPadder`, `layoutPadder`, `PaddedLabelBlock`, `applyPadder`, `padderGeoAt` | The sequence message padder: the box `skinparam SequenceMessage{Padding, Margin,BorderColor,BackGroundColor}` draws behind each message label, and the room it reserves around it. |
| `sequence-note-anchor.ts` | `SELF_ARROW_MIN_WIDTH`, `NoteAnchor`, `selfCompWidth`, `selfMaxX`, `selfMinX`, `noteAnchor`, `LayoutExtent`, `TileExtent`, `WrapperSide`, `noteWrapperSide`, `WRAPPER_NOTE_COMPONENT`, `wrapLayoutExtent`, `wrapExtent`, `messageExtent` | Which lifeline a note on a message hangs from, and where a `right` note on a `create` or self message starts (a `left` one on a self message ends) -- the inputs `TileBuilder.buildOne` (`teoz/TileBuilder.java:102-121`) and the `Communication |
| `sequence-note-folding.ts` | `NoteOwner`, `RefOwner`, `notesOnMessages`, `elseLeafNotes`, `ignoredNoteWarnings`, `exoNoteSide` | Which notes `TileBuilder` folds into a message's wrapper tiles (sdd2 T3c2), split out of `sequence-layout-events.ts` so the participant row's frame clearance can read the wrapper a message builds without importing the event walk. |
| `sequence-note-placement.ts` | `manageVariable`, `manageMessageLabel`, `emitOnArrowNote` | What the note commands read from the diagram built so far: the text a note's display is rewritten to (`SequenceDiagram#manageVariable`) and the event list an arrow note lands in (`SequenceDiagram#getLastEventWithNote`). |
| `sequence-note-stacking.ts` | `noteFootprint`, `stacksInRun`, `grownAnchors`, `noteTileGauge`, `anchorsAfter` | Same-footprint `&` notes stack (plantuml#2883, upstream `2c679666164`): `NoteTile`'s constructor (`teoz/NoteTile.java:100-133`) aligns a `& note` on the run's contact line unless an earlier note in the same `&` run already claimed its footp |
| `sequence-note-text-alignment.ts` | `legacyNoteTextAlignment`, `applyNoteTextAlignment` | The post-parse `skinparam noteTextAlignment` pass: upstream's `Rose.createComponentNote` reads the legacy params map ONLY (`param.getHorizontalAlignment(AlignmentParam.noteTextAlignment, null, false, null)`, `Rose.java:110`), when the tile |
| `sequence-note-tile.ts` | `NOTE_COMPONENT_PADDING_X`, `NOTE_COMPONENT_PADDING_Y`, `NotePadding`, `notePadding`, `NoteTileInput`, `NoteTile`, `noteTile`, `legacyOverTile` | A sequence note's tile: `NoteTile` (teoz) over the three `ComponentRoseNote*` components -- the component's padding, the tile's x, and the extent the note contributes to the document. |
| `sequence-note-width.ts` | `NoteWidthEnv`, `NoteComponent`, `notePaint`, `noteBodyBlock`, `noteComponentWidth`, `noteTiles`, `noteLiveEntries`, `noteLevel`, `noteTileFootprint`, `notesGroupConstraints` | Note widths and `NotesTile#addConstraints` for the participant row (sdd2 T5d). |
| `sequence-page.ts` | `newpageTilesOf`, `sequencePageCount`, `paginateSequence`, `sequencePageAst` | `newpage` PAGINATION: one `SequenceGeometry` in, one page's `SequenceGeometry` out. |
| `sequence-paint.ts` | `SequencePaint`, `paintOf` | {@link paintOf}: the reads the `skin/rose/ComponentRose*` classes make off a resolved sequence `Style`. |
| `sequence-parse-helpers.ts` | `ParseState`, `Command`, `SequenceCommandRefusal`, `makeDefaultAST`, `currentEvents`, `ensureParticipant`, `putParticipantInLast`, `emit`, `setLastEventWithNoteSpan`, `DEFAULT_AUTONUMBER_FORMAT`, `applyAutonumber`, `formatAutonumber`, `parseDottedStart`, `DottedStart`, `ArrowSpec`, `arrowConfigurationOf`, `ParticipantDeclaration`, `ParticipantUrl`, `parseParticipantDeclaration`, `participantUrlOf`, `urlOf`, `autoActivationFlags`, `activationFlags`, `applyHideStereotype`, `applyHideUnlinked`, `linkedParticipantIds`, `sourceLineOf`, `blockBodyLocation`, `NOTE_END_RE` | Mutable parse state and shared helpers for the sequence diagram parser. |
| `sequence-participant-declaration.ts` | `ParticipantDeclaration`, `ParticipantUrl`, `parseParticipantDeclaration`, `participantUrlOf` | The `participant`-family declaration grammar shared by `CommandParticipantA`/`A2`/`A3`/`A4` (`SequenceDiagramFactory.java:106`) -- split out of `sequence-parse-helpers.ts` purely to stay under the 500-line file cap (the same reason that fil |
| `sequence-participant-paints.ts` | `ParticipantPaints`, `participantStereotype`, `withTextColorFor`, `participantPaintsOf`, `paintOfGeo` | sequence-participant-paints.ts — a participant's merged styles, read the way `Rose#createComponentParticipant` and the `ComponentRose*` it builds read them (sdd1 T2a, D1/D2/D5). |
| `sequence-real-force.ts` | `RowForcesEnv`, `DollFloor`, `solveParticipantRow` | The participant row's `Real` graph and its forces, registered in the order `SequenceDiagramFileMakerTeoz#createMainTile` registers them (`teoz/SequenceDiagramFileMakerTeoz.java:88-123`), then settled by {@link RealLine.compile} (`:116`). |
| `sequence-real-line.ts` | `MAX_PASSES`, `Real`, `RealOrigin`, `ulp`, `RealLine`, `lineOf`, `AbstractReal`, `RealMoveable`, `RealImpl`, `RealDelta`, `RealDeltaLive`, `RealMiddle2`, `RealMax`, `RealMin`, `PositiveForce`, `createOrigin`, `withLiveOffset`, `middle`, `max`, `min` | The `real` package: upstream's lazily-resolved coordinates and the Gauss-Seidel solver that settles them. |
| `sequence-refusal.ts` | `PendingBlock`, `refuseBadColor`, `executionRefusal`, `unclosedBadColorRefusal` | How a sequence command that matched and failed is reported (`PSystemCommandFactory.java:218-227`). |
| `sequence-response-below.ts` | `applyResponseMessageBelowArrow`, `isBelowForResponse`, `belowLabelAnchorY` | The post-parse `skinparam ResponseMessageBelowArrow` pass: upstream hands `param.responseMessageBelowArrow()` to every `ComponentRoseArrow` as `belowForResponse` (`Rose.java:339-340`), read when the tile builds its component, i.e. |
| `sequence-shadow.ts` | `sequenceShadowFilterDef`, `sequenceShadowFilter`, `frameShadowDelta`, `sequenceShadowDefs`, `withNoteShadow`, `activationShadowFilter` | sequence-shadow.ts -- the drop-shadow `<filter>` a shadowed sequence shape references (unwind2-S9, S9b), and which elements need it (sdd1 T3b). |
| `sequence-skin-param.ts` | `SequenceDeclaration`, `SequenceColorParam`, `SequenceLegacyParams`, `SequenceStyleDispatch`, `createSequenceStyleDispatch`, `executeDeclarationsBefore`, `currentStyleBuilder`, `SequenceComponentType`, `SequenceParticipantSName`, `SequenceNoteStyle`, `GroupingType`, `componentTypeStyleQuery`, `messageStyleQuery`, `participantTypeStyleQuery`, `participantStyleQuery`, `noteStyleQuery`, `groupingStyleQuery`, `groupingHeaderStyleQuery`, `referenceStyleQuery`, `referenceHeaderStyleQuery`, `componentStyle`, `newpageStyle`, `delayStyle`, `dividerStyle`, `messageStyle`, `participantStyle`, `noteStyle`, `groupingStyle`, `referenceStyle`, `dollStyle`, `paintOf`, `SequencePaint` | The sequence engine's style seam (sdd1 D1-D4): the style half of upstream's `SkinParam` replayed per command, each sequence element's `getStyleQuery`/`getUsedStyles`, and {@link paintOf}, the reads the `skin/rose/ComponentRose*` classes mak |
| `sequence-text.ts` | `SequenceRunImage`, `creoleAmbientOf`, `drawCreoleRuns` | sequence-text.ts — the carried creole label runs a sequence component draws at the ENGINE's ambient font (mission `sequence-text-and-y-convergence`, D3; sdd3 T8e). |
| `sequence-tile-margins.ts` | `TileScanEnv`, `addTileMargins` | The margins a TILE grows on its own participant's box (sdd2 T5i, M1d). |
| `sequence-warnings.ts` | `SequencePluginGeometry`, `withSkinParamWarnings`, `sequenceWarnings`, `withGeometryWarnings`, `withSequenceWarningBanner` | The sequence diagram's warning channel and banner (sdd2-T7e). |
| `sequence-y-gauge.ts` | `YGauge`, `withNoteAnchorsInRun`, `TileMetrics`, `createGauge`, `createWithContact`, `createParallel`, `createPropagating`, `wrapGauge`, `MessageTileGauge`, `messageTileGaugeOf`, `MessageTileGaugeSource`, `messageTileGauge` | A teoz tile's vertical extent: `sequencediagram/teoz/YGauge.java`, resolved to numbers. |
| `text-block-geo.ts` | `displayLines`, `displayLinesAligned`, `AlignedDisplayLines`, `TextRun`, `refBodyLines`, `refBodyHeight`, `numberTextOf`, `ARROW_LABEL_PADDING_X1`, `ARROW_LABEL_HEAD_CLEARANCE`, `MessageLabelBlock`, `MessageLabelEnv`, `messageLabelLayout`, `MessageLabelMeasureEnv`, `arrowMaxWidth`, `messageLabelBlock`, `MessageLabelSpec`, `labelDrawOf`, `placeMessageLabel`, `TRANSPARENT_SVG`, `messageLabelHeight`, `messageLabelWidth` | text-block-geo.ts — how a sequence-diagram `Display` becomes POSITIONED text runs. |

## `src/diagrams/state/`

| Module | Exports | Purpose |
|---|---|---|
| `ast-notes.ts` | `NotePosition`, `StateNote` | Note nodes of the state-diagram AST -- split out of ./ast.ts (which re-exports them, keeping every import path) when that file passed the repo's 500-line cap (stdd T6c). |
| `ast.ts` | `JsonNode`, `StateKind`, `HistoryPseudostate`, `Separator`, `State`, `TransitionDirection`, `Transition`, `NotePosition`, `StateNote`, `StateDiagramAST` | AST type definitions for PlantUML state diagrams. |
| `index.ts` | `statePlugin` | State diagram plugin — wires together parser, layout, and renderer for use with the DiagramRegistry dispatcher. |
| `layout-ink-extent.ts` | `computeStateInkBox`, `StateDocumentDims`, `computeStateDocumentDims`, `StateInkShift`, `computeStateInkShift`, `SvekResultGeometry`, `computeSvekResultGeometry` | layout-ink-extent.ts — mission G4 S1, mechanism 4 ("document-margin / ink-extent computation gap"): the `SvekResult`/`TextBlockExporter` document-dimension recipe (svek/SvekResult.java:126-133, core/ TextBlockExporter.java:200-202,751-753), |
| `layout-ink-transition.ts` | `InkBox`, `newInkBox`, `addPoint`, `InkLines`, `addLinesInk` | layout-ink-transition.ts — the `InkBox` accumulator primitives `layout-ink-extent.ts`'s per-shape node adders share, and the fold of a pass's line ink. |
| `layout.ts` | `StateNodeGeo`, `StateGeometry`, `layoutState` | State diagram layout engine (ssd T10): the core svek driver lays every pass of the parsed diagram out (`CucaDiagramFileMakerSvek`), flat or composite alike, and `./state-svek-composite.ts` reads the solved passes back in state's ids; `./sta |
| `parser.ts` | `parseState` | `parseState`: a state source through `StateDiagramFactory`, then projected onto the AST layout reads. |
| `renderer-border-point.ts` | `renderBorderPoint` | `EntityImageStateBorder` — the image class upstream instantiates for a border point (`<<entrypoint>>`/`<<exitpoint>>`/`<<inputPin>>`/ `<<outputPin>>`), instead of the ordinary state box. |
| `renderer-box-runs.ts` | `faceAttrs`, `renderStateRuns`, `TableRuleStroke`, `renderStateTable` | The per-run and table emitters every state text path shares (`renderStateRuns`, `renderStateTable`), split out of `renderer-box.ts` (stdd T5a, 500-line cap): `AtomText#drawU`'s runs with `Sea`'s baseline, and `AtomTable#drawU`'s cells and r |
| `renderer-box-symbol.ts` | `isOOSymbolStereotype`, `renderOOSymbol` | The `<<O-O>>` symbol of a state box (G8), split out of `renderer-box.ts` (500-line cap, dss T3c). |
| `renderer-box-zones.ts` | `ZonedLeafGeometry`, `roundedZone`, `renderZonedLeafBox`, `nameBlockLeft`, `leafSouthZoneDrawn` | A leaf state whose `name` and `description` zones differ (dss T3c), drawn the way `EntityImageState#drawU` does it: through `RoundedContainer`. |
| `renderer-box.ts` | `renderStateRuns`, `renderStateTable`, `isOOSymbolStereotype`, `renderOOSymbol`, `renderStateTextLines`, `zoneTextOpts`, `renderSdlReceive`, `renderNormal` | Simple-state (`kind:'normal'`) leaf box renderer — mission G4 S2, mechanism 5. |
| `renderer-composite-box.ts` | `renderComposite` | Composite-state (`children.length > 0`) box renderer — mission G4 S3, mechanism 6. |
| `renderer-composite-title.ts` | `textBlockWidth`, `stateNameAlignment`, `clusterTitleBlockX`, `titleLineX` | stdd T5a: a composite title's placement by the `state.name` style's `HorizontalAlignment` (`ClusterHeader.java:181-183`, `InnerStateAutonom.java:91`, `HorizontalAlignment.java:79-90`), split out of `renderer-composite-box.ts` (500-line cap) |
| `renderer-frame-cluster.ts` | `renderFrameCluster` | `Cluster#drawU` for a group with a `USymbol` (`Cluster.java:353-374`): `drawUState` is skipped and `new ClusterDecoration(packageStyle, usymbol, title, stereo, rectangleArea, stroke).drawU(ug, backColor, borderColor, shadowing, rounded, tit |
| `renderer-group.ts` | `wrapEntity`, `wrapCluster`, `wrapStartEntity`, `wrapEndEntity`, `WrapLinkInfo`, `wrapLink` | renderer-group.ts — mission G4 S1, mechanism 2: the per-element `<g class="entity"\|"start_entity"\|"end_entity"\|"link">` wrapper every jar state-diagram fixture stamps around each drawn state/pseudostate/ transition (verified against `jocela |
| `renderer-json.ts` | `renderJsonLeaf` | stdd T5a: a `json Name { ... |
| `renderer-map.ts` | `mapImageOf`, `MapLeafContent`, `mapLeafContent`, `addMapInk`, `measureMapState`, `renderMap` | clst T10: a `map Name { key => value }` leaf in a state diagram. |
| `renderer-note.ts` | `NoteEdgePosMap`, `materializeNoteSpec`, `renderStateNoteFreestanding`, `renderStateNoteOpale`, `renderStateNote` | State-diagram note materialization + rendering (mission G4 S10 — "notes never render", the largest remaining zero-diff family named in S9's own queue). |
| `renderer-pseudostate.ts` | `renderInitial`, `renderFinal`, `renderForkJoin`, `renderChoiceJunction`, `renderHistory` | Pseudostate shape renderers (initial/final/fork/join/syncBar/choice/ history/deepHistory) — mission G4 S2, mechanism 5. |
| `renderer-uid.ts` | `StateUidPlan`, `buildStateUidPlan` | renderer-uid.ts — mission G4 S1, mechanism 2: node uid assignment for the state renderer, mirroring `class/renderer-uid.ts#buildClassUidPlan` (G2 N2 precedent — the `ent%04d` counter). |
| `renderer.ts` | `renderState` | State diagram SVG renderer. |
| `sdl-receive.ts` | `isSdlReceive` | Whether `EntityImageState2` draws the leaf: the label `sdlreceive`, whatever its case (`GeneralImageBuilder.java:138-141`). |
| `state-arrow-style.ts` | `StateArrowLook`, `legacyLabelColor`, `legacyTagLabelColor`, `stateArrowFont`, `transitionLabelFont`, `stateArrowLookOf`, `arrowLookField` | ssq T9 (#292): a transition's arrow style and its label font, read off the link's own merged style as upstream reads them: - the query is `StyleQueries.ARROW.add(stateDiagram).withStereotype(link.getStereotype())` (`SvekEdge#getDefaultStyle |
| `state-ast-from-diagram.ts` | `ProjectionTables`, `stateAstFromDiagram` | The `StateDiagramAST` layout and render read, projected from the finished `StateDiagram` (cms D3). |
| `state-ast-walk.ts` | `allStates`, `statesByEntity`, `topStates`, `rootOwnerOf`, `passTransitions`, `rootPassTransitions`, `rankdirOf`, `tbLrOf` | Port-only reads of the state AST that the parser and the layout share: every state record, the records by entity, and the diagram's rankdir. |
| `state-box-style.ts` | `StateZoneText`, `StateBoxZones`, `StateBoxStyle`, `readOf`, `styleColor`, `colorsOrStyle`, `legacyOf`, `familyOf`, `sizeOf`, `zoneFont`, `hyperlinkOf`, `zoneText`, `strokeOf`, `roundCornerOf`, `textFill`, `boxStyleOf`, `boxStyleFields`, `StateZoneContext`, `zoneContexts`, `LegacyBoxNode`, `fallbackBoxStyle` | ssq T7 (#244): a state leaf box's paints and fonts, read off its own images' merged styles through the entity (`entity.getSkinParam().getCurrentStyleBuilder()`), as upstream's images read them: - `EntityImageState` (a plain leaf): the `stat |
| `state-bucket-colors.ts` | `StateBucketRole`, `STATE_CIRCLE_START_BUCKET`, `STATE_CIRCLE_END_BUCKET`, `STATE_CHOICE_DIAMOND_BUCKET`, `STATE_NOTE_BUCKET`, `STATE_ACTIVITY_BAR_BUCKET`, `STATE_HISTORY_BUCKET`, `STATE_BUCKET`, `STATE_ARROW_BUCKET`, `STATE_NAME_BUCKET`, `STATE_DESCRIPTION_BUCKET`, `STATE_BODY_BUCKET`, `stateBucketPaint`, `stateBucketColor` | State readers of the scoped element colours (dss T3c, D2, D2a). |
| `state-cluster-style.ts` | `StateClusterAlignment`, `StateClusterStyle`, `StateFrameStyle`, `clusterStyleOf`, `StateClusterText`, `clusterFonts`, `clusterCreoleOpts`, `clusterTextLines`, `frameStyleOf`, `clusterGeoFields`, `fallbackClusterStyle`, `fallbackFrameStyle` | ssq T8 (#244): a state composite's paints and fonts, read off its own merged styles through the entity (`entity.getSkinParam().getCurrentStyleBuilder()`), as the two images that draw a group read them: - `InnerStateAutonom` (a group with no |
| `state-colors.ts` | `StateLineStroke`, `StateColors`, `hcolorToPaint`, `stateColorsOf` | state-colors.ts — a state's `Colors` (stdd T3a, D6). |
| `state-composite-autonom.ts` | `shiftDotLayoutResult`, `buildPlainAutonomPass`, `buildAutonomSpec` | Autonom-composite pass building (`buildAutonomSpec`, `buildPlainAutonomPass`) — split out of ./state-composite-pass.ts (mission G4 S3, 500-line file-cap compliance; pure move, PLUS the mechanism-6 `headerLines`/`bodyLines`/`color` threading |
| `state-composite-classify.ts` | `CompositeKind`, `FiringUnit`, `ClassifyResult`, `classifyDiagram`, `zaentId`, `resolveEndpoint` | Whole-diagram composite classification (mission A4/T4) — computed ONCE up front so any pass, at any depth, can resolve a transition endpoint without re-walking the tree. |
| `state-composite-cluster.ts` | `regionLeafItems`, `resolveClusterComposite` | Non-autonom `Cluster` composite pass building — split out of ./state-composite-pass.ts (mission A4 Phase L iter 16, 500-line file-cap compliance; pure move, only the CONC-region-leaf mechanism is new — see its own doc below). |
| `state-composite-concurrent.ts` | `ConcurrentRegionPassResult`, `regionsResolved`, `resolvedRegionOf`, `regionInkGeometry`, `regionInk`, `concurrentOwnPassKey`, `buildConcurrentOwnPass`, `buildConcurrentAutonomSpec`, `buildConcurrentRegionPass` | Concurrent-region (`--` separator) composite pass building — split out of ./state-composite-pass.ts (mission A4 Phase L, 500-line file-cap compliance; pure move, zero behavior change). |
| `state-composite-description-block.ts` | `nestedRenderer`, `stateSkinSimple`, `stringBounderFor`, `stateDescriptionBlockWidth` | state-composite-description-block -- the composite header's attribute block measured the way the jar builds it: `ClusterHeader.java:78` `g.getStateDescription(skinParam).calculateDimension(..)`, where `Entity.java:610-632` ends in `display. |
| `state-composite-detect.ts` | `noteScopesOf`, `noteFlatLinks`, `hasLocalContent`, `hasBorderPointDescendant`, `hasDirectBorderPointChild`, `hasNonBorderEeContent`, `collectAllTransitions`, `isGroupTouched` | Composite-classification helpers around the autonom ("autarkic") decision -- mission A4/T4, mechanisms.md §3. |
| `state-composite-frontier.ts` | `Box`, `toRect`, `fromRect` | `Box` ({x,y,width,height}) <-> `RectangleArea` conversion for the state engine (`StateNodeGeo`/`DotLayoutResult['clusters']` entries use `Box`; `core/svek/FrontierCalculator.ts` operates in upstream's `RectangleArea` shape). |
| `state-composite-geo-shift.ts` | `shiftGeo`, `boundingBox` | Coordinate-shifting helpers (`shiftGeo`/`resliceRegions`) and the flat-bounding-box fallback (`boundingBox`) -- split out of `state-composite-geo.ts` purely to keep that file under this project's 500-line cap (a pure move, zero behavior cha |
| `state-composite-geo.ts` | `PosMap`, `ClusterPosMap`, `edgePosMapOf`, `clusterPosMapOf`, `clusterTitleBaselineMargin`, `materializeSpecs`, `layoutComposite` | GeoSpec → StateGeometry materialization (mission A4/T4). |
| `state-composite-header.ts` | `measureLines`, `measureClusterTitle`, `titleAndAttributeWidth` | `ClusterHeader`'s title/stereotype/attribute-text sizing formula — split out of ./state-composite-cluster.ts (G7 T11, 500-line file-cap compliance; pure move of the header-measurement primitives, no behavior change from the split itself). |
| `state-composite-pass-edges.ts` | `nextClusterId`, `resetClusterCounter`, `addScopeNotes` | The cluster-id counter (`nextClusterId`/`resetClusterCounter`) and the note accumulation (`addScopeNotes`) of the composite svek-pass pipeline -- split out of ./state-composite-pass.ts (500-line file-cap compliance) mirroring that file's OW |
| `state-composite-pass-types.ts` | `PassAccumulator`, `DrawnClusterRect`, `CorePassLinesOf`, `DiagramCtx`, `GeoSpec`, `ExtractAutonomSpec` | Shared types for the composite (non-flat) svek-pass pipeline -- split out of ./state-composite-pass.ts (G5 C3, 500-line file-cap compliance; pure move, no behavior change) mirroring this file's OWN established split precedent (state-composi |
| `state-composite-pass.ts` | `scopedPseudoIds`, `sortSpecsByCreationIndex`, `sortSpecsByDocumentOrder`, `addLocalPseudoNodes`, `levelEndpointId`, `DiagramCtx`, `GeoSpec`, `PassAccumulator`, `ANCHOR_SIZE`, `newAccumulator`, `resolveMember`, `runPass`, `passInkLines`, `newDiagramCtx`, `buildTopLevelPass` | Svek-pass builder (mission A4/T4) — walks the composite tree, building one `DotInputGraph` per "pass boundary" (the top-level diagram, or an autonom composite). |
| `state-composite-pseudo.ts` | `scopedPseudoIds`, `sortSpecsByCreationIndex`, `sortSpecsByDocumentOrder`, `CreationOrdered`, `runInCreationOrder`, `pseudoNodeItems`, `addLocalPseudoNodes`, `levelEndpointId`, `pushLocalNodesInCreationOrder` | Scope-local `[*]`-pseudostate anchor id resolution + creation-order sibling sorting — split out of `state-composite-pass.ts` (mission G4 S7, 500-line file-cap compliance; pure move, no behavior change). |
| `state-composite-sizing.ts` | `AutonomOffset`, `AutonomWrapper`, `measureAutonomWrapper`, `stackConcurrentRegions` | Sizing formulas for composite-state wrapping (mission A4/T4 — the autonom/cluster split, mechanisms.md §1/§3). |
| `state-creole-opts.ts` | `DEFAULT_TAB_SIZE`, `StateCreoleOpts`, `stateHyperlinkStyle`, `stateCreoleOpts` | stdd T3d: the creole options a state text block is measured and drawn with, split out of `state-sizing-creole.ts` (500-line cap). |
| `state-directives.ts` | `computeRemovedIds`, `filterRemovedEntities` | `hide`/`show`/`remove`/`restore` for state diagrams, read from the core model (cms T5). |
| `state-embed-draw.ts` | `drawEmbedStripe`, `NoteRuleSpec`, `NoteRuleMarkup`, `drawNoteRule`, `noteRuleTitleOrigin` | state-embed-draw.ts — the core-drawn pieces of a state label's or note's stripes (sne D3, issue #168). |
| `state-endpoint-ids.ts` | `INITIAL_ID`, `FINAL_ID`, `NOTE_EDGE_ID_PREFIX` | The ids state's geometry gives what it reads back from a layout: the root's `[*]` circles (`scopedPseudoIds`) and a note's own link. |
| `state-entity-position.ts` | `EntityPositionKind`, `positionFromStereotype`, `getEntityPosition`, `isBorderPoint`, `usesPortShape`, `isInputPosition`, `isOutputPosition` | EntityPosition classification (border-point leafs) — a property orthogonal to `StateKind`, faithfully mirroring upstream's TWO independent classification systems that both read the SAME `<<stereotype>>` text: - `Stereogroup#getLeafType` pic |
| `state-geo-types.ts` | `StateUrl`, `StateTextLine`, `StateNodeGeo`, `StateRegionGeo`, `StateSeparatorGeo`, `StateGeometry` | Public geometry types for the state-diagram layout engine. |
| `state-hidden.ts` | `hiddenIdsOf`, `passLinesOf`, `applyHiddenFlags` | stdd T5a: `hide X` / `hide <<x>>` on a laid-out geometry. |
| `state-json-layout.ts` | `JsonLeafText`, `JsonLeafRule`, `JsonLeafLayout`, `layoutJsonLeaf` | stdd T5a: a `json Name { ... |
| `state-json-sizing.ts` | `Dim`, `JsonDimNode`, `measureJsonCell`, `scalarText`, `measureJsonNode`, `MeasuredJsonState`, `measureJsonState` | `json` state sizing — `kind:'json'` leaves in the state diagram layout engine (./state-sizing.ts). |
| `state-label-style.ts` | `LabelStyle`, `labelStyleOf`, `StateLabelStripe`, `StateLabelStripes`, `UnplacedStripe`, `StripeCreoleCtx`, `segmentStripes`, `placeStripes` | state-label-style.ts — what `SvekEdge#drawU` reads before it builds a state link's label block (stdd T2c): `getMessageTextAlignment` (`SvekEdge.java:376-381`), `skinParam.maxMessageSize()` (`:291-294`) and `classAttributeIconSize()` for `Li |
| `state-leaf-content.ts` | `leafContentFields` | The content a leaf's kind carries beyond its text lines, measured at layout: a `kind:'json'` leaf's grid (`EntityImageJson#drawU` lays it out over the box's own width, `setTotalWidth(dimTotal.getWidth())`) and a `kind:'transitionLabel'` lea |
| `state-leaf-image.ts` | `StateLeafImage`, `StateLeafImageContext`, `stateLeafImageOf` | ssd D2: state's leaf images for the core svek driver, through the port-only `leafImageOf` seam (`svek-driver-seams.ts#LeafImageOf`) until #303 moves state's leaf images into core. |
| `state-leaf-node.ts` | `LeafNodeCtx`, `StateLeafSize`, `stateLeafSize` | A state leaf's size and shape type, as the core driver's `SvekNode` reads them off its image (ssd D2, `state-leaf-image.ts`): `measureState`'s box and shape, the border point's fixed box, the JSON table. |
| `state-link-style.ts` | `LegacyArrowPaint`, `legacyArrowPaint` | state-link-style.ts — the caller tier of a state arrow's look (`state-arrow-style.ts`, ssq D4): the paint this engine's theme cascade gives a link before its own arrow style. |
| `state-note-attach.ts` | `attachLinkedNotes` | stdd T5b: `B --> N` where `N` is a `note as N`. |
| `state-note-layout.ts` | `stateNoteFontSize`, `measureNote`, `measureNotePureText`, `buildRenderLines`, `NoteEdgeCandidate`, `NoteSpec`, `ScopeNoteParts`, `buildNoteGraphPartsByScope`, `NoteEdgeSweepTarget`, `sweepOrphanNoteEdges` | Note-on-entity DOT node + connector-edge construction for state diagrams (mission A4 Phase L iter 9) — shared by the composite (state-composite-pass.ts) DOT builder and the core svek driver's note edges. |
| `state-note-stripes.ts` | `StateNoteRuleTitle`, `StateNoteRule`, `StateNoteStripe`, `StateNoteStripes`, `NoteStripeCtx`, `noteStripesOf` | state-note-stripes.ts — the stripes of a state note whose display holds a `{{ … }}` line (sne T1a, issue #168). |
| `state-pseudo-style.ts` | `StatePseudoStyle`, `stateStyleBuilder`, `Read`, `colorOf`, `strokeWidthOf`, `shadowingOf`, `dashOf`, `pseudoStyleOf`, `pseudoStyleFields`, `AnchorPseudoStyles`, `anchorPseudoStyles` | ssq T6 (#238): a pseudo-state's paints, read off its own image's merged style through the entity (`entity.getSkinParam().getCurrentStyleBuilder()`), as each upstream image reads them: - history (`EntityImagePseudoState`, `EntityImageDeepHis |
| `state-records.ts` | `StateRecords`, `createStateRecords`, `makeState`, `kindOfEntity`, `stateRecordOf`, `setOrDelete`, `stereogroupKind` | The records the state commands leave for layout (clst D4): the written tokens `StateDiagramAST` still carries and the core `Entity` and `Link` do not give back, because they hold the parsed form (`Display`, `Colors`, `Stereotype`, `Url`). |
| `state-render-colors.ts` | `STATE_DEFAULT_BACKGROUND`, `STATE_BORDER_STROKE_WIDTH`, `resolveStateFill`, `inlineBack`, `stateFontFamily`, `resolveStateFillBucketed`, `resolveStateBodyFill`, `stateBorderStrokeAttrs`, `stateLineThickness`, `resolveStateBorder`, `resolveStateFontColor`, `resolveStateFontSize`, `resolveStateArrowLineColor`, `resolveStateArrowHeadColor`, `resolveStateBoxRadius`, `stateRoundCornerOf`, `resolveActivityBarForkColor`, `resolveActivityBarJoinColor`, `textAscent`, `textDescent` | Shared state-box color/stroke constants and per-node `#color` override resolution (mission G4 S2, mechanism 5) — used by both renderer-box.ts (normal/json leaf box) and renderer-pseudostate.ts (history/deepHistory). |
| `state-run-placement.ts` | `RunPlacement`, `placeToken` |  |
| `state-scopes.ts` | `PSEUDOSTATE`, `pseudoTickKey`, `CONCURRENT_SCOPE_MARK`, `concurrentRegionScopeId`, `entityTick`, `linkTick`, `parentOf`, `isConcurrentRegion`, `ownerGroup`, `regionNumberOf`, `scopeIdOf`, `TransitionTables`, `transitionsInScope` | The scope ids layout files things under: a composite's name, a concurrent region's id inside its owner, and the `[*]` pseudostates each scope has. |
| `state-shadow.ts` | `STATE_SHADOW_FILTER_ID`, `buildStateShadowFilterDef`, `stateShadowFilterUrl`, `stateShadowAttrs`, `DocumentShadow`, `onDocumentShadow` | state-shadow.ts — mission skin-file-loading Batch 2 (D3's rendering half, STATE-scoped): the `<filter>` def markup for a state diagram's drop shadow, as a plain STRING (state's own renderer emits SVG strings directly, not via klimt's `XmlNo |
| `state-sizing-creole.ts` | `StateTextRun`, `StateTableCell`, `StateTableGeo`, `StateStyledTextLine`, `StateCreoleBlock`, `stateCreoleOpts`, `stateHyperlinkStyle`, `StateCreoleOpts`, `toStyledLine`, `stateCreoleBlock`, `styledLines` | state-sizing-creole — the state engine's consumer of the ONE core creole seam (`core/svek/image/creole-text-lines.ts`, mission `state-declared-size-fix` D1). |
| `state-sizing.ts` | `splitStateDisplayLines`, `CIRCLE_START_SIZE`, `CIRCLE_END_SIZE`, `HISTORY_SIZE`, `BRANCH_SIZE`, `SYNCHRO_BAR_LONG`, `SYNCHRO_BAR_SHORT`, `MeasuredState`, `measureState`, `measureTextLines`, `measureBodyTextLines`, `historyLabelText`, `StateGeoTextFields`, `hidesEmptyDescription`, `buildStateGeoTextFields` | State-node sizing — svek-faithful dimension formulas for the state diagram layout engine (./layout.ts). |
| `state-svek-caller-theme.ts` | `withCallerArrowLooks` | ssd T9: the ssq D4 extension on a flat state line. |
| `state-svek-composite.ts` | `entityNamesOf`, `CompositeLines`, `withCompositeLines`, `CompositePass`, `layoutCompositeThroughCore` | ssd T10 (D3, D4): a composite state diagram laid out through the core svek driver. |
| `state-svek-lines.ts` | `FlatSvekLines`, `flatLinesOf`, `PassLinesOf`, `flatLinesInk`, `shiftFlatLines`, `ActiveUrl`, `FragmentPaint`, `passFragmentMarkup`, `drawFlatLines`, `drawClusterKermorNotes` | ssd T9 (D3): a state pass's lines, drawn by core `SvekEdge` as `SvekResult#drawU`'s line loop draws them: the flat diagram's one pass (T9), and every pass of a composite one (T10, `state-svek-composite.ts#withCompositeLines`). |
| `state-svek-pass-read.ts` | `renamePass`, `drawnClustersOf` | ssd T10 (D3): one core pass read back in the ids state's builders key by (`state-svek-composite.ts` module comment): its nodes, clusters and opale note lines renamed, and each border-point cluster's box after each `drawU` walk. |
| `state-transition-label-node.ts` | `transitionLabelBlock`, `measureTransitionLabelState`, `renderTransitionLabel` | snl T4 (#235, D4): the state side of `EntityImageTransitionLabel` (`core/svek/image/EntityImageTransitionLabel.ts`) for a `'transitionLabel'` leaf. |
| `state-transition-label.ts` | `parseLabel` | What layout reads of a transition's written label: its `[guard]` and `/ action` parts beside the whole text. |
| `state-url.ts` | `linkOf` | The `[[...]]` link of a state or a note, as layout and the renderer carry it. |
| `StateDiagram.ts` | `StateDiagram`, `createStateDiagram` | `StateDiagram`: the state diagram (`@startuml` routed to state), a `CucaDiagram` whose commands build its model through the shared quark namespace, entity factory, group stack and link list (cms D2). |
| `StateDiagramFactory.ts` | `StateDiagramFactory` | `StateDiagramFactory`: the commands of a state diagram, in upstream's registration order, which decides the command that claims a line (clst D3). |

## `src/diagrams/state/command/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandAddField.ts` | `CommandAddField` |  |
| `CommandConcurrentState.ts` | `CommandConcurrentState` |  |
| `CommandCreatePackage2.ts` | `CommandCreatePackage2` |  |
| `CommandCreatePackageState.ts` | `CommandCreatePackageState` |  |
| `CommandCreateState.ts` | `CommandCreateState` |  |
| `CommandEndState.ts` | `CommandEndState` |  |
| `CommandLinkState.ts` | `CommandLinkState` |  |
| `CommandLinkStateCommon.ts` | `CommandLinkStateCommon`, `generateTransitionNodeId` |  |
| `CommandLinkStateReverse.ts` | `CommandLinkStateReverse` |  |
| `state-declaration.ts` | `STEREOGROUP_KEY`, `color`, `lineColor`, `getNotNull`, `addUrl`, `writtenColors`, `attributesClause`, `tagsClause`, `displayClause`, `recordAttributes`, `recordStereogroup`, `codeAndDisplayOfGroup`, `groupOpening`, `recordGroup`, `recordLeaf` | What `CommandCreateState`, `CommandCreatePackageState` and `CommandCreatePackage2` write alike: the url, the colours, the shared words of their explanations, and the record of the written tokens (clst D4). |
| `state-link-style-keywords.ts` | `NODE`, `containsStyleKeyword`, `shouldUseNodeStyle`, `filterNodeKeyword` | The keywords of an arrow's `[...]` style that ask for the label as a node, split out of `CommandLinkStateCommon` as pure functions. |

## `src/diagrams/timing/`

| Module | Exports | Purpose |
|---|---|---|
| `AbstractNumericPlayer.ts` | `NumericPlayerArgs`, `AbstractNumericPlayer` |  |
| `AbstractStatePlayer.ts` | `AbstractStatePlayerArgs`, `AbstractStatePlayer` |  |
| `ChangeState.ts` | `ChangeState` |  |
| `Clocks.ts` | `Clocks` |  |
| `decimal-format.ts` | `DecimalFormatSpec`, `DecimalFormat` | The `java.text.DecimalFormat` subset `DeduceFormat#getDecimalFormat` can build (timing-engine-port D5): pattern `[+]?(0\|#,##0)(.0*)?`, `Locale.US` symbols with a replaceable decimal and grouping separator, `RoundingMode.HALF_EVEN`, explicit |
| `DeduceFormat.ts` | `DeduceFormat` |  |
| `Highlight.ts` | `Highlight` |  |
| `index.ts` | `TimingGeometry`, `calculateBackColor`, `muteColorMapper`, `calculateMargin`, `renderTiming`, `timingPlugin` | Timing plugin — `TimingDiagramFactory` (parse), then `TextBlockExporter`'s export of `TimingDiagram#getTextBlock` on the klimt substrate: canvas = the text block's `calculateDimension` plus `calculateMargin` (`TitledDiagram`'s default margi |
| `Player.ts` | `PlayerBaseArgs`, `PlayerArgs`, `Player` |  |
| `PlayerAnalog.ts` | `PlayerAnalogArgs`, `PlayerAnalog` |  |
| `PlayerBinary.ts` | `PlayerBinaryArgs`, `PlayerBinary` |  |
| `PlayerClock.ts` | `PlayerClockArgs`, `CreatePlayerClockArgs`, `PlayerClock` |  |
| `PlayerConcise.ts` | `PlayerConciseArgs`, `PlayerConcise` |  |
| `PlayerDigital.ts` | `PlayerDigitalArgs`, `PlayerDigital` |  |
| `PlayerRectangle.ts` | `PlayerRectangleArgs`, `PlayerRectangle` |  |
| `PlayerRobust.ts` | `PlayerRobustArgs`, `PlayerRobust` |  |
| `TickInPlayer.ts` | `TickInPlayer` |  |
| `TimeAxisStategy.ts` | `TimeAxisStategy` | Misspelling kept (D1). |
| `TimeConstraint.ts` | `TimeConstraintArgs`, `TimeConstraint` |  |
| `TimeMessage.ts` | `TimeMessage` |  |
| `TimeProjected.ts` | `TimeProjected` |  |
| `TimeSeries.ts` | `TimeSeriesEntry`, `TimeSeries` |  |
| `TimeTick.ts` | `TimeTick` |  |
| `timing-common-commands.ts` | `DispatchOutcome`, `addCommonCommands1` | `CommonCommands.addCommonCommands1` as `TimingDiagramFactory#initCommandsList` registers it (first): the title commands, `addCommonCommands2`, the scale commands and the hides. |
| `timing-diagram-layout.ts` | `getUTranslateForPlayer`, `getUTranslateForPlayerFrame`, `getPart1MaxWidth`, `getBreakBackColor`, `drawMessages` | PORT-ONLY -- the player-stacking arithmetic of `TimingDiagram` (`getUTranslateForPlayer`, `getUTranslateForPlayerFrame`, `getPart1MaxWidth`), `drawMessages` and `getBreakBackColor` as functions over the players in declaration order, so `Tim |
| `timing-font-param.ts` | `FONT_PARAM_TIMING`, `timingFont`, `timingFontHtmlColor` | `SkinParam#getFont` / `#getFontHtmlColor` for the one legacy `FontParam` timing reaches, `FontParam.TIMING` (`Highlight#getCaption`, Highlight.java:99-100), with no stereotype. |
| `timing-klimt.ts` | `TimingSkinParam`, `timingStyle`, `timingStyleFrom`, `timingStyleStereotyped`, `drawable`, `fore`, `timingFontParamConfiguration`, `specificColorOf`, `back`, `fontConfigurationOf`, `createDisplayWith`, `createDisplay` | PORT-ONLY -- the klimt seams a timing class crosses, in one place so each ported method reads as its Java line does (as `nwdiag-klimt.ts` does for nwdiag; copied, not imported, per timing-engine-port D2): - `skinParam.getCurrentStyleBuilder |
| `timing-skin-param.ts` | `SkinParamSource`, `SkinParam` | The timing engine's `SkinParam` — the slice of upstream's `skin/SkinParam.java` a `TimingDiagram` reaches through `TitledDiagram#getSkinParam()`: the `ISkinSimple` members the creole sheets read, `getIHtmlColorSet`, and the real style engin |
| `timing-style-dispatch.ts` | `StyleDispatch`, `createStyleDispatch`, `executeDeclarationsBefore`, `positionOf` | The `skinparam`/`<style>` commands the preprocessor pulled out of the source, executed where they occur. |
| `TimingChrome.ts` | `UmlSource`, `TimingChrome` | PORT-ONLY. |
| `TimingDiagram.ts` | `TimingDiagram` |  |
| `TimingDiagramFactory.ts` | `initCommandsList`, `parseTiming` | `TimingDiagramFactory`: `CommonCommands.addCommonCommands1` first, then the timing commands in `initCommandsList` order (which decides the command that claims a line), and `PSystemCommandFactory#createSystem`'s per-line loop over them. |
| `TimingFormat.ts` | `SimpleDateFormatSpec`, `TimingFormat` |  |
| `TimingNote.ts` | `TimingNoteArgs`, `TimingNote` |  |
| `TimingRuler.ts` | `TimeCodes`, `TimingRuler` |  |
| `TimingRulerBreak.ts` | `BREAK_IN_TICKS`, `Break`, `isBreakEdge`, `getPosInTicks`, `getBreaksDuration`, `getBreakContaining`, `RegularTimesRuler`, `getRegularTimes`, `getLabelX`, `isTooCloseToBreak`, `drawAxisLine`, `getZigzag`, `getBreakMask`, `toPath` | The t-axis breaks of `TimingRuler` (upstream baf98040f42, #2981): the private nested `Break` class and the pieces of break arithmetic that read no ruler field, kept beside `TimingRuler.ts` so that file stays under the size limit. |
| `TimingRulerLabel.ts` | `TimeLabel`, `withoutOverlaps`, `withUnit` | The time-axis labels of `TimingRuler`: its nested `TimeLabel` class and the time-axis unit placement and the collision filter of `getTimeLabels` (upstream db06d70e18e, #2982; b066ee08c, #3028), kept beside `TimingRuler.ts` so that file stay |
| `tree-set.ts` | `Comparable`, `treeSetAdd`, `TreeMapEntry`, `treeMapPut` | An element that orders itself, as `java.lang.Comparable` does. |

## `src/diagrams/timing/command/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandAnalog.ts` | `CommandAnalog` |  |
| `CommandAtPlayer.ts` | `CommandAtPlayer` |  |
| `CommandAtTime.ts` | `CommandAtTime` |  |
| `CommandBinary.ts` | `CommandBinary` |  |
| `CommandBreak.ts` | `CommandBreak` |  |
| `CommandChangeState.ts` | `CommandChangeState` |  |
| `CommandChangeStateByPlayerCode.ts` | `CommandChangeStateByPlayerCode` |  |
| `CommandChangeStateByTime.ts` | `CommandChangeStateByTime` |  |
| `CommandClock.ts` | `CommandClock` |  |
| `CommandConcise.ts` | `CommandConcise` |  |
| `CommandConstraint.ts` | `CommandConstraint` |  |
| `CommandDefineStateLong.ts` | `CommandDefineStateLong` |  |
| `CommandDefineStateShort.ts` | `CommandDefineStateShort` |  |
| `CommandDigital.ts` | `CommandDigital` |  |
| `CommandHideTimeAxis.ts` | `CommandHideTimeAxis` |  |
| `CommandHighlight.ts` | `CommandHighlight` |  |
| `CommandModeCompact.ts` | `CommandModeCompact` |  |
| `CommandNote.ts` | `CommandNote` |  |
| `CommandNoteLong.ts` | `CommandNoteLong` |  |
| `CommandNumericPlayer.ts` | `CommandNumericPlayer` |  |
| `CommandPixelHeight.ts` | `CommandPixelHeight` |  |
| `CommandRectangle.ts` | `CommandRectangle` |  |
| `CommandRobust.ts` | `CommandRobust` |  |
| `CommandScalePixel.ts` | `CommandScalePixel` |  |
| `CommandStatePlayer.ts` | `CommandStatePlayer` |  |
| `CommandTicks.ts` | `CommandTicks` |  |
| `CommandTimeAxisUnit.ts` | `CommandTimeAxisUnit` |  |
| `CommandTimeMessage.ts` | `PLAYER_CODE`, `CommandTimeMessage` |  |
| `CommandUseDateFormat.ts` | `CommandUseDateFormat` |  |
| `parse-int32.ts` | `parseInt32` | PORT-ONLY. |
| `player-code.ts` | `PLAYER_CODE` | PORT-ONLY home of `CommandTimeMessage.PLAYER_CODE`, which six commands of this package read (`CommandAtPlayer`, `CommandChangeStateByPlayerCode`, `CommandConstraint`, `CommandNote`, `CommandNoteLong`, `CommandTimeMessage`). |
| `TimeTickBuilder.ts` | `TimeTickBuilder` |  |

## `src/diagrams/timing/graphic/`

| Module | Exports | Purpose |
|---|---|---|
| `HexaShape.ts` | `HexaShape` |  |
| `IntricatedPoint.ts` | `IntricatedPoint` |  |
| `Panels.ts` | `PanelsArgs`, `Panels` |  |
| `PanelsAnalog.ts` | `PanelsAnalog` |  |
| `PanelsBinary.ts` | `PanelsBinaryArgs`, `PanelsBinary` |  |
| `PanelsClock.ts` | `PanelsClockArgs`, `PanelsClock` |  |
| `PanelsConcise.ts` | `PanelsConciseArgs`, `PanelsConcise` |  |
| `PanelsDigital.ts` | `PanelsDigital` |  |
| `PanelsNoLeft.ts` | `PanelsNoLeft` |  |
| `PanelsNumeric.ts` | `PanelsNumericArgs`, `PanelsNumeric` |  |
| `PanelsRectangle.ts` | `PanelsRectangleArgs`, `PanelsRectangle` |  |
| `PanelsRobust.ts` | `PanelsRobustArgs`, `PanelsRobust` |  |
| `PanelsState.ts` | `PanelsState` |  |
| `PentaAShape.ts` | `PentaAShape` |  |
| `PentaAShapeRectangle.ts` | `PentaAShapeRectangle` |  |
| `PentaBShape.ts` | `PentaBShape` |  |
| `PentaBShapeRectangle.ts` | `PentaBShapeRectangle` |  |
| `PlayerFrame.ts` | `TIMING_DIAGRAM_MARGIN_X1`, `PlayerFrame` |  |
| `TimeArrow.ts` | `TimeArrow` |  |

## `src/diagrams/version/`

| Module | Exports | Purpose |
|---|---|---|
| `License.ts` | `LicenseBuild`, `ORACLE_BUILD`, `formatDateInstance`, `License` | `License` — the text the `license` page prints (`PSystemLicense`) and the licence name `about`/`version` quote. |
| `LicenseInfo.ts` | `LicenseInfoFields`, `LicenseInfo`, `retrieveQuick`, `retrieveNamedOrDistributorQuickIsValid`, `retrieveNamedSlow`, `retrieveDistributorImage`, `retrieveDistributor` | `LicenseInfo` — the PlantUML licence the running build carries, as `License` and `PSystemLicense` read it. |
| `LicenseType.ts` | `LicenseType`, `fromInt` | `LicenseType` — the kind of licence a {@link LicenseInfo} records. |
| `PSystemKeycheck.ts` | `getTextBlock`, `PSystemKeycheck` | `PSystemKeycheck` — the `keycheck <sig> <key>` and `keycheck <key>` page: a black-on-white `GraphicStrings` block under the header the key tools share. |
| `PSystemKeygen.ts` | `getTextBlock`, `PSystemKeygen` | `PSystemKeygen` — the `keygen` and `keyimport [key]` page: a black-on-white `GraphicStrings` block under the header the key tools share. |
| `PSystemLicense.ts` | `getTextBlock`, `PSystemLicense` | `PSystemLicense` — the `license` page: `License#getText1` + `#getText2` as one black-on-white `GraphicStrings`, or, when the licence carries a distributor logo, the two halves around that logo. |
| `PSystemLicenseFactory.ts` | `PSystemLicenseFactory`, `licensePlugin` | `PSystemLicenseFactory` — `license` (and its misspellings) as a single-line `@startuml` page, through the ported `PSystemSingleLineFactory` gate (`singleLinePlugin`, decisions.md D2/D3). |
| `PSystemVersion.ts` | `getPlantumlImage`, `getAuthorsStrings`, `addInfoVersion`, `PSystemVersion` | `PSystemVersion` — the `about`/`authors`, `version`, bare `stdlib`, `testdot` and `keydistributor` pages: lines of creole drawn black on white, the first three with the PlantUML logo in the bottom-right corner (`PlainStringsDiagram`). |
| `PSystemVersionFactory.ts` | `VersionFamilyDiagram`, `PSystemVersionFactory`, `versionPlugin` | `PSystemVersionFactory` — `about`/`authors`/`author`, `version`, bare `stdlib`, `testdot`, `keydistributor`, `keygen`, `keyimport [key]` and both `keycheck` forms (the one-argument one of upstream 3a4d1675141 among them) as single-line `@st |
| `stdlib-catalog.ts` | `StdlibCatalogEntry`, `STDLIB_CATALOG` | `STDLIB_CATALOG` -- the folders the bare `stdlib` page lists (`PSystemVersion.java:205-210` -> `Stdlib.addInfoVersion`, `Stdlib.java:320-331`). |

## `src/diagrams/wbs/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandWBSItemMultilineNew.ts` | `WBS_MULTILINE_END_RE`, `WBS_CODE_CHARS`, `WBS_MULTILINE_NEW_START_RE`, `WbsMultilineBlock`, `WbsItemTarget`, `collectWbsMultilineBlock`, `applyWbsItemMultilineNew`, `applyMultilineItem` |  |
| `CommandWBSItemMultilineOld.ts` | `WBS_MULTILINE_OLD_START_RE`, `applyWbsItemMultilineOld` |  |
| `CommandWBSItemNew.ts` | `WBS_ITEM_NEW_RE_0`, `WBS_ITEM_NEW_RE_1`, `applyWbsItemNew` |  |
| `CommandWBSItemOld.ts` | `WBS_ITEM_OLD_RE_0`, `WBS_ITEM_OLD_RE_1`, `applyWbsItemOld`, `WbsOrderPrefix`, `orderWarning` |  |
| `CommandWBSLink.ts` | `WBS_LINK_RE`, `WbsLinkTarget`, `applyWbsLink` |  |
| `Fork.ts` | `Fork` |  |
| `index.ts` | `WbsGeometry`, `calculateBackColor`, `muteColorMapper`, `isHandwritten`, `calculateMargin`, `renderWbs`, `wbsPlugin` | WBS diagram plugin — `WBSDiagramFactory` (parse), then `TextBlockExporter`'s export of `WBSDiagram#getTextBlock` (the diagram itself, WBSDiagram.java:94-97) on the klimt substrate: canvas = the diagram's `calculateDimension` (fork + 20, WBS |
| `ITF.ts` | `ITF`, `getMainBoxWidthDefault` |  |
| `ITFComposed.ts` | `ITFComposed` |  |
| `ITFLeaf.ts` | `ITFLeaf` |  |
| `wbs-skin-param.ts` | `SkinParamSource`, `SkinParam` | The wbs engine's `SkinParam` — the slice of upstream's `skin/SkinParam.java` a `WBSDiagram` reaches through `TitledDiagram#getSkinParam()`: the `ISkinSimple` members the creole sheets read, `getIHtmlColorSet`, and the real style engine's CU |
| `WBSDiagram.ts` | `patternStereotype`, `WBSIdeaLabel`, `WBSIdeaContent`, `WBSDiagram` | WBSDiagram — one `@startwbs` block: the WBS tree (its single root and the last node added), the org-mode "smart level" scanner, the coded nodes the `->` links name, and the links themselves. |
| `WBSDiagramFactory.ts` | `parseWbs` |  |
| `WBSLink.ts` | `WElementGeometry`, `WBSLink` |  |
| `WBSTextBlock.ts` | `WElementSlice`, `WBSTextBlock` |  |
| `WElement.ts` | `WElementDecoration`, `WElement` | WElement — one node of a WBS tree: label, level, LEFT/RIGHT children, style resolution and recorded geometry. |

## `src/diagrams/wire/`

| Module | Exports | Purpose |
|---|---|---|
| `CommandComponent.ts` | `CommandComponent` | `CommandComponent`. |
| `CommandGoto.ts` | `CommandGoto` | `CommandGoto`. |
| `CommandMove.ts` | `CommandMove` | `CommandMove`. |
| `CommandNewColumn.ts` | `CommandNewColumn` | `CommandNewColumn`. |
| `CommandPrint.ts` | `CommandPrint` | `CommandPrint`. |
| `CommandSpot.ts` | `CommandSpot` | `CommandSpot`. |
| `CommandWLink.ts` | `CommandWLink` | `CommandWLink`. |
| `index.ts` | `WireGeometry`, `calculateBackColor`, `muteColorMapper`, `calculateMargin`, `renderWire`, `wirePlugin` | Wire plugin — `WireDiagramFactory` (parse), then `TextBlockExporter`'s export of `WireDiagram#getTextBlock` on the klimt substrate: canvas = the text block's `calculateDimension` plus `calculateMargin` (`TitledDiagram`'s `same(10)` by defau |
| `Spot.ts` | `Spot` | `Spot`: a filled circle on a block, red by default. |
| `WArrowDirection.ts` | `WArrowDirection` | `WArrowDirection`: which ends of a wire link carry a head. |
| `WBlock.ts` | `WBlock` | `WBlock`: a named rectangle holding child blocks and printed lines, laid out at a cursor. |
| `wire-common-commands.ts` | `DispatchOutcome`, `JAVA_INDENT`, `hasUnicodeFold`, `addCommonCommands1` | `CommonCommands.addCommonCommands1` as `WireDiagramFactory#initCommandsList` registers it (first): the title commands, `addCommonCommands2`, the scale commands and the hides. |
| `wire-klimt.ts` | `WireSkinParam`, `getBlack`, `getWhite`, `fore`, `back`, `blackBlueTrueChanged`, `createFontConfiguration`, `createLeft`, `PathPoint`, `polygon` | PORT-ONLY: the klimt seams every wire class crosses, in one place so each ported method reads as its Java line does (as `nwdiag-klimt.ts` and `timing-klimt.ts` do; a copy, not an import, per wrp D2): - `ug.apply(color)` / `ug.apply(color.bg |
| `wire-skin-param.ts` | `SkinParamSource`, `SkinParam` | The wire engine's `SkinParam` — the slice of upstream's `skin/SkinParam.java` a `WireDiagram` reaches through `TitledDiagram#getSkinParam()`: the `ISkinSimple` members the creole sheets read, `getIHtmlColorSet`, and the real style engine's |
| `wire-style-dispatch.ts` | `StyleDispatch`, `createStyleDispatch`, `executeDeclarationsBefore`, `positionOf` | The `skinparam`/`<style>` commands the preprocessor pulled out of the source, executed where they occur. |
| `WireDiagram.ts` | `WireLinkArgs`, `WireDiagram` | `WireDiagram`: one `@startwire` block, a tree of `WBlock`s plus the spots and links drawn over it. |
| `WireDiagramFactory.ts` | `initCommandsList`, `parseWire` | `WireDiagramFactory`: `CommonCommands.addCommonCommands1` first, then the seven wire commands in upstream order (order decides: `CommandNewColumn` is `-+`), and `PSystemCommandFactory#createSystem`'s per-line loop over them. |
| `WLinkHorizontal.ts` | `WLinkHorizontalArgs`, `WLinkHorizontal` | `WLinkHorizontal`: a horizontal link or bus between two blocks. |
| `WLinkType.ts` | `WLinkType` | `WLinkType`: a thin link (`-`) or a bus (`=`). |
| `WLinkVertical.ts` | `WLinkVerticalArgs`, `WLinkVertical` | `WLinkVertical`: a vertical link or bus between two blocks. |
| `WOrientation.ts` | `WOrientation` | `WOrientation`: a doubled `--` or `==` anywhere in the style makes the link vertical, so `<=>` is horizontal and `<==>` vertical (wrp D4). |
| `WPrint.ts` | `WPrint` | `WPrint`: a line of `print("…")` text, at the cursor position it was given. |

## `src/diagrams/yaml/`

| Module | Exports | Purpose |
|---|---|---|
| `index.ts` | `yamlPlugin` | YAML diagram plugin — wires together parser, layout, and renderer for use with the DiagramRegistry dispatcher. |
| `monomorph.ts` | `MonomorphType`, `Monomorph`, `monomorphToJson`, `PlainValue`, `monomorphToPlain` | Monomorph — a single YAML node that can be a scalar, list, or map. |
| `parser.ts` | `parseYaml` |  |
| `yaml-builder.ts` | `YamlBuilder` | YamlBuilder — builds a Monomorph tree from a sequence of YAML parse events. |
| `yaml-line.ts` | `YamlLineType`, `YamlLine`, `build` |  |
| `yaml-parser.ts` | `YamlParser` | Port of `net.sourceforge.plantuml.yaml.parser.YamlParser` (0537b558644). |
| `yaml-syntax-exception.ts` | `YamlSyntaxException` | The one error `YamlParser` throws: every failure of the YAML subset, with the line it was found on (counted from 1, 0 while unknown). |

## `src/image-providers/`

| Module | Exports | Purpose |
|---|---|---|
| `browser.ts` | `BrowserMetaLike`, `BrowserViolationEventLike`, `BrowserDocumentLike`, `BrowserProviderOptions`, `DEFAULT_TIMEOUT_MS`, `DEFAULT_MAX_BYTES`, `createBrowserImageProvider` | The browser {@link ImageProvider}: `fetch()` in CORS mode, preceded by a pre-check against the page's Content Security Policy so a blocked origin is skipped with one clear warning instead of a console error per image. |
| `csp.ts` | `CspVerdict`, `FETCH_DIRECTIVE_FALLBACKS`, `parseSourceList`, `isUrlAllowedByPolicies` | A pure Content Security Policy Level 3 source-list matcher: given a url, the page origin and serialized policies, would the policies' fetch directive (`connect-src`, falling back to `default-src`) allow the url? |
| `index.ts` | `ImageFetchResult`, `ImageProvider`, `createNetworkImageProvider`, `NetworkProviderOptions`, `createBrowserImageProvider`, `BrowserDocumentLike`, `BrowserMetaLike`, `BrowserProviderOptions`, `BrowserViolationEventLike` | Public entry for `@knowvah/plantuml-engine/image-providers` (decisions.md D3). |
| `network.ts` | `NetworkProviderOptions`, `createNetworkImageProvider` | Fetch-based {@link ImageProvider} for hosts with network access. |
