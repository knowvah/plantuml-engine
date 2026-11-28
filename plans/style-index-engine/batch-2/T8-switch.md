# T8: the switch

**Java:** `style/Style.java` (405), `style/StyleBuilder.java` (161), `style/StyleLoader.java` (220),
`style/value/{Value,ValueAbstract,ValueImpl,ValueColor,ValueNull,DarkString}.java`, `style/FromSkinparamToStyle.java`
(442; check what `c9d62097ff5` changed there). Diff each against the 97a5992 version the port mirrors:
`git -C ~/git/knowvah/plantuml diff 97a5992 HEAD -- src/main/java/net/sourceforge/plantuml/style/Style.java` (etc.).
**Tests to port:** `style/StyleFontWeightTest.java` (216), `style/ValueImplFontFaceTest.java` (137), the rest of
`StyleLoaderParseStyleTextTest.java`.

**Writes:** `src/core/style/{Style,StyleBuilder,StyleLoader,Value,ValueAbstract,ValueImpl,ValueColor,ValueNull,
DarkString,StyleSignatureBasic,mindmap-style-builder}.ts`, `src/core/style-command.ts` and
`src/core/skinparam-style-block.ts` (parser entry only), their tests. `FromSkinparamToStyle.ts` is at 501 lines: move a
helper out first if you touch it.

Steps:
1. `Style` holds a `StyleQuery` (`getQuery()`), with every method rewritten in `c9d62097ff5` ported
   (`withAncestorRank`, `mergeWith`, …). Leave `getShadowing` to T16.
2. `StyleBuilder` holds a `StyleIndex` and a per-diagram cache (`StyleBuilder.java:52,65`; `loadInternal` and the cache clear just above `:135`): `cloneMe`, `muteStyle`,
   `loadInternal` (clears the cache), `createStyleStereotype` (exact-query fold over `getAllStyles`),
   `getMergedStyle`, `getMergedStyleSpecial`. `setDarkScheme` stays where the port has it; check it against
   upstream's dark-scheme path and quote it.
3. `StyleLoader` parses the skin with `RawStyleParser` + `LegacyStyleFlattener` and loads each style with
   `loadInternal` (read `loadSkinSlow`). `addStereotypeCount` goes if upstream dropped `addPriorityForStereotype`
   (the flattener applies the stereotype count now, `LegacyStyleFlattener.java:134-142`).
4. Every `StyleParser` production call (`grep -rn "new StyleParser\|StyleParser\." src`) moves to the new parser. The
   `catch (e instanceof StyleParsingException)` sites import the new class.
5. `StyleSignatureBasic` becomes the D2 adapter: `toQuery()` maps `snames`/stereotypes/level/star to a `StyleQuery`;
   `getMergedStyle(b)` delegates. `StyleStorage` loses its last caller; delete it in T13, not now, if a test still
   pins it.
6. Run the full survey (task contract "Batch close" step 2). Every row that moved: journal it with the upstream line,
   and name the member issue it belongs to (#255, #261, #250, #220) when it moves toward the jar.

## Acceptance
- Given the T7 dumps, then `loadSkin('plantuml.skin')`'s builder answers the dump's styles, and every pre-existing
  `StyleBuilder`/`Style` unit test passes or is rewritten to upstream's new answer with the line quoted.
- Given `StyleFontWeightTest` and `ValueImplFontFaceTest`, then the ported assertions pass.
- Given the full survey, then verdict-diff against `<base>` shows 0 lost in every engine.

Observability: N/A. Rollback: Reversible.
