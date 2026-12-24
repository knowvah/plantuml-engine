# T4: the font and hyperlink members

**Context.** D4, D5. Four members throw in core. Timing has three of them, and ebnf and files answer the underline wrongly.

**Writes:** `src/core/skin/{SkinParam,SkinParamFont,SkinParamDelegator,SkinParamFresh}.ts`, `src/core/abel/{ISkinParam,FontConfiguration}.ts`,
`tests/unit/core/skin/SkinParam.test.ts`, `tests/unit/state/state-skin-param-class.test.ts`, and the null checks in
`tests/unit/core/abel/FontConfiguration.test.ts`, `core/style/Style.test.ts`, `ebnf/factory-common.test.ts`,
`files/files-row.test.ts` and `timing/timing-skin-param.test.ts`.

**Read:** SkinParam.java:325-331, 391-430, 461-575, 1077-1081; FontParam.java:51, 69, 101, 155-184;
`src/core/skin/SkinParamFont.ts` (the lookup exists: reuse it) and its callers `LinkConstraint.ts`, `class-group-looks.ts`,
`class-group-style.ts`; `src/diagrams/timing/timing-font-param.ts`; [../members.md](../members.md) traps.

**Interface out (T9):** `getFont(stereotype, inPackageTitle, ...fontParam): UFont`;
`getFontHtmlColor(stereotype, ...param): HColor` and `getHyperlinkColor(): HColor`, both the `style/Value` type;
`useUnderlineForHyperlink(): UStroke | null`.

If `SkinParam.ts` passes 500 lines, put the font functions in `SkinParamFont.ts` and keep the members as calls.

## Acceptance
- Given no skinparam, when `getFont(undefined, false, TIMING)`, then SansSerif 12 normal; `PACKAGE` is 14 bold; `STATE` is
  14 normal even with `inPackageTitle`.
- Given `timingFontSize`, `defaultFontSize` and a stereotyped key, then the first that the Java reads wins, and a size
  that is not digits falls through (SkinParam.java:461-478).
- Given `hyperlinkUnderline false`, then `useUnderlineForHyperlink()` is null; else `UStroke.simple()`.
- Given no `hyperlinkColor`, then `getHyperlinkColor()` is `#0000FF`.
- Given the four "throws unported" cases of `state-skin-param-class.test.ts`, then each asserts a value instead.
- Given the snapshot, then 0 diffs, and `dist/*.d.ts` is unchanged.

Observability: N/A. Rollback: Reversible.
