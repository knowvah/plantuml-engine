# The copies, member by member

Compared at `0bbfb866a`: the thirteen copies against `CucaSkinParam.ts` ("core"), and all against `SkinParam.java` at
`1b659af4e`. A member not listed is the same code in every copy: `setParam`, `getValue`, `getAsInt`, `getDpi`,
`getTabSize`, `getMonospacedFamily`, `getPadding`, `getSprite`, `getSprites`, `values`, `copyAllFrom`, `getFromMd5`,
`transformStringForSizeHack`, `getCurrentStyleBuilder`, `getIHtmlColorSet`.

**Verdict:** no difference is a real difference between engines (D3).

| Member | Java | Core today | The copies | The one class |
|---|---|---|---|---|
| `lazyAtomOps` (port-only) | `StripeSimple.java:122-127,228-236` | forwards all four | all 13 drop `isDrawable`: the bug | T3: shared module, four members |
| emoji colour in `chromeAtomOps` | — | passes `UNTINTED_GLYPH_COLOR` | none passes it | core's (D7) |
| `guillemet` | 1090-1093 | reads the skinparam | all 13 answer the default pair | core's (D7) |
| `sheet` | 1305-1323 | cached; italic stereotype copy; atom ops per font | 12 do not cache and share root-font atom ops, stereotype = the same font; wire caches | core's |
| `getBackgroundColor` | 334-341, 391-415 | `documentBackground` | activity-legacy and cheneer let an unknown colour fall to the style; timing inlines core's rule | core's |
| `getDefaultTextAlignment` | 751-758 | real | real in activity-legacy, cheneer, ebnf, files, timing; throws in 8 | core's |
| `strictUmlStyle` | 1007-1009 | real | real in activity-legacy and cheneer; throws in 11 | core's |
| `useUnderlineForHyperlink` | 1077-1081 | throws | ebnf, files, timing always draw a line; throws in 10 | T4: null on `false` (D5) |
| `getHyperlinkColor` | 325-331 | throws | real in timing only | T4: timing's, moved |
| `getFont`, `getFontHtmlColor` | 461-575 | throws | timing only, for `FontParam.TIMING` | T4: generic, over `SkinParamFont.ts` (D4) |
| `getlengthAdjust` | 1278-1290 | absent | all 13 | T3: added |
| `svgDimensionStyle` | 1216-1218 | absent | 12; files reads the theme | T3: added |
| `swimlanes`, `isTrue` | 877-884, 371-377 | absent | activity-legacy only | T3: added |
| `getPragma` | 1333-1335 | an empty one of its own | the diagram's, from the source | T3: `source.pragma`, else empty |
| `getRankdir`, `setRankdir` | 1042 on | real | real in activity-legacy, cheneer, mindmap | core's |

## Traps

- **Two `HColor` types.** `core/abel/` has an opaque one; `core/style/Value.ts` has the one with `withDark`, which
  `TimingSkinParam` (`timing-klimt.ts:39`) needs. The core members return the `style/Value` type.
- **`FontParam` defaults** (FontParam.java:51, 69, 101): `TIMING` 12, `PACKAGE` 14, `STATE` 14, all normal. But
  `getDefaultFontFace` (`:169-177`) answers bold for `PACKAGE` and for any title but `STATE`'s.
- **`skinParamFont` takes one `FontParam`;** the Java takes several and tries them in order
  (`getFirstValueNonNullWithSuffix`, SkinParam.java:527-535), with the defaults of the first. Widen it, and leave its
  three callers' answers as they are.
- **`TimeHeader.ts:31,90`** imports gantt's `SkinParam` as a **value**, for an `instanceof`. A type-only import there
  breaks it at run time.
- **Aliases:** `ActivityLegacySkinParam` and `ChenEerSkinParam` are import aliases; `MindMapSkinParam` (`MindMap.ts:23`)
  and `TimingSkinParam` (`timing-klimt.ts`) are interfaces and stay.
- **`mindmap-style-builder.ts` also exports a `SkinParam`**, the style half. Import it as `StyleSkinParam`.
- **Tests that pin the old answers.** `state-skin-param-class.test.ts` and the board, chart, gantt, wbs, ebnf, files and
  timing skin-param tests assert `unported …` throws, and `timing-skin-param.test.ts` pins `atomOps` keys without
  `isDrawable`. Rewrite each to assert the Java's value. Do not delete the case.
- **Without an emoji store** mindmap, wbs, timing, board, activity-legacy and packetdiag start to draw the platform glyph
  (D7). files does not, until #412.
