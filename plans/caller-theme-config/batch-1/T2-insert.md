# T2: insert config lines, and use them for named themes

**Context.** D1, D3, D7. Today a string `options.theme` picks a base theme (`build-theme.ts`, Stage 1) and hides the
document's own `!theme`.

**Task.**
1. `src/core/theme-config.ts`: `configLinesOf(option, warn): readonly string[]`, with D3's table. A `Partial<Theme>` answers
   `[]` until T5.
2. `PreprocessOptions.config`, internal. `splitSource` inserts the lines after each `@start` line, at that line's
   location, before `mergeEndingBackslashLines`. `readBlockUmls` and `rawBlocksOf` both take it, and `renderAll` uses the
   second: insert once, not again in `buildBlockUml`.
3. `prepareIncludeStore` walks the config lines too, so a `!theme` that is not bundled is fetched.
4. Drop `theme` from the nested render's options (D7).
5. `build-theme.ts`: Stage 1 always takes `resolveBaseTheme(preprocessed.theme ?? 'default', store)`. A string option is no
   longer tagged by `withCallerTheme`. Delete `callerNamedTheme` from `document-back-color.ts` and `keepDefault` from
   `style-element-scope.ts` with their branches.
6. Correct the two doc comments D1 makes false (`BlockUmlBuilder.ts` header, `build-theme.ts` stages).

**Read-set.** `Preprocessor.java:45-60`; `ReadFilterAddConfig.java`; `ReadFilterQuoteComment.java`; `EmbeddedDiagram.java:87-103`;
`BlockUml.java:140-160`; `src/index.ts#prepareBlock,#firstBlockOf,#renderRawBlock`; `src/core/document-positions.ts`;
`src/core/activity-theme-at.ts` (it compares declaration positions).

**Interface out.** `configLinesOf(option: RenderOptions['theme'], warn?: (message: string) => void): readonly string[]`.

**Acceptance**
- Given `theme: 'sketchy'`, when any input renders, then it equals `!theme sketchy` written after `@start` (`equal`).
- Given a document `!theme cerulean` and `theme: 'dark'`, then cerulean's declarations win over the dark skin's defaults.
- Given a class on source line 3 and a named theme, then its `codeLine` is what it is without one.
- Given `renderAll` on two blocks, then each block has the lines exactly once.
- Given an unknown name from an untyped caller, then the page says `Cannot load theme <name>`.

Observability: N/A. Rollback: Reversible.
