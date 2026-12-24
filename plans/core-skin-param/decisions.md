# Decisions (csp)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #350 --branch feature/parity-queue` on 2026-12-23 at `0bbfb866a`. Nobody
confirmed these. Each records the rejected options and the evidence, so the user can audit it. Java lines are at the
**oracle pin** `1b659af4e` (D8). "The prototype" is a throwaway copy of `src/` in which all thirteen engines, regex and
listsprite ran on the cuca class; it is not in the tree.

### D1: One class, `src/core/skin/SkinParam.ts`, which is `CucaSkinParam` renamed and completed

**Decision.** Rename `CucaSkinParam.ts` to `SkinParam.ts`, the class to `SkinParam` and its source to
`SkinParamSource`. Its constructor source gains an optional `pragma`, because the thirteen engines hand in the
diagram's own. `StyleSkinParam` stays the local alias for the style half in `mindmap-style-builder.ts`.

**Rejected.**
- *`SkinParamFresh`:* it answers for a diagram with no source: no `params`, no sprite registry, no style builder of the
  parse. It cannot serve an engine that reads a skinparam.
- *A new base class under both:* two classes where upstream has one, `skin/SkinParam.java`.
- *Keep the name `CucaSkinParam`:* twelve of the thirteen are not cuca engines, and upstream's name is `SkinParam`
  (CLAUDE.md, "Preserve upstream names").

**Evidence.** The prototype gave byte-identical SVG for 7,771 inputs over 18 plugin types, and every probe of the
symptom went to 0 diffs.

### D2: The thirteen files are deleted, not left as re-exports

**Decision.** Every consumer imports `core/skin/SkinParam.ts`. `regex-skin-param.ts` keeps only `tileStyleBuilder`.
`core/klimt/sprite/listsprite-skin-param.ts`, a core file that imports ebnf's class, goes, and so does its entry in
`tests/architecture/layering.test.ts`.

**Rejected.** *Re-export shims:* they keep thirteen names for one class and the core-to-diagrams import. *One big task:*
a snapshot diff would not name its engine.

### D3: No engine keeps a subclass

**Decision.** [members.md](members.md) lists every difference between the copies, with the Java line and a verdict. Each
is a member one copy ported and another did not, or a comment. None is a real difference between engines, so the issue's
"keep a member only where that engine really differs" selects nothing.

**Rejected.** *A timing subclass for `getFont`/`getFontHtmlColor`:* upstream's are generic over `FontParam`
(SkinParam.java:461-575); timing's are the same code with the parameter fixed (D4).

If the execution finds a real difference, that engine keeps a subclass of the core class holding that member only, with
the Java line in its doc comment. That is not a stop condition.

### D4: Members are ported, never left throwing

**Decision.** `getFont`, `getFontHtmlColor`, `getHyperlinkColor` and `useUnderlineForHyperlink` throw `unported:` in the
cuca class today, and other copies throw on `strictUmlStyle` or `getDefaultTextAlignment`. The one class answers all of
them from the Java. The two font members use the lookup core already has, `SkinParamFont.ts#skinParamFont` (stereotype,
parameter, `default…`), and add the defaults of the three `FontParam` values the port has (`STATE`, `PACKAGE`,
`TIMING`; FontParam.java:155-184). `timing-font-param.ts`, a second port of the same lookup, is deleted.

**Rejected.** *Keep the throws:* they were a check that one engine does not reach a member. With one class for sixteen
engines that check means nothing, and a miss is a crash in a user's diagram.

### D5: `useUnderlineForHyperlink()` returns `UStroke | null`

**Decision.** Widen `ISkinParam`, `SkinParamDelegator`, `SkinParamFresh` and `FontConfiguration` to
`UStroke | null`, as upstream returns null for `skinparam hyperlinkUnderline false` (SkinParam.java:1077-1081).

**Rejected.** *Always `UStroke.simple()`, as ebnf, files and timing do:* probes `hyperlink-ebnf` and
`hyperlink-timing-highlight` each carry 1 diff from it; both go to 0.

**Evidence.** Neither type is in `dist/*.d.ts`, so no published type moves.

**Note, 2026-12-23 (review).** The `null` belongs to the `FontParam` overload alone (FontConfiguration.java:202-206). A font
built from a style takes the style's stroke, of thickness 0 for `false` (`:212-222`, Style.java:291-293), so
`FloatingNote`, timing's `fontConfigurationOf` and files' note read `Style#getHyperlinkUnderlineStroke`.

### D6: `lazyAtomOps` is exported from its own core module

**Decision.** `src/core/klimt/creole/lazy-atom-ops.ts` exports `lazyAtomOps`, forwarding all four `AtomOps` members.

**Rejected.** *Export it from `SkinParam.ts`:* that file is at 431 of the 500 lines the hook allows and D4 adds to it.
*Make `isDrawable` required on `AtomOps`:* it would reach every sizer and test double, a separate change.

### D7: `guillemet()` and the emoji colour come with the class

**Decision.** The thirteen copies always answer `«»`; the core class reads `skinparam guillemet`
(SkinParam.java:1090-1093). They also draw nothing for an emoji without an emoji store in mindmap, wbs and timing, where
the core class draws the platform glyph that `DIVERGENCES.md` documents. Both follow the class; neither is suppressed.

**Rejected.** *Keep today's answers behind an option:* it would preserve a divergence no library forces. Eleven
`guillemet-*` probes go from 5-29 diffs to 0.

**Note, 2026-12-23 (execution).** files is a fourth engine whose answer changes without an emoji store, and nine pins of the
extensions ratchet hold the old one. Re-capturing them is not this mission's call, so files keeps it at its own asset seam
(`parser.ts#withoutPlatformGlyph`, which hides the untinted glyph only) until #412 is ruled on. board, legacy activity and packetdiag follow the class.

### D8: The Java is read at the oracle pin

**Decision.** `git -C ~/git/knowvah/plantuml show 1b659af4e:src/main/java/…`. The copies' comments cite an older
revision, about 20 lines off. Every citation that moves is re-checked at the pin.

### D9: Out of scope

- `SkinParamFresh` and its users, and the skin params of json, sequence and salt. The issue lists thirteen engines.
- `ClassSkinParam` and `DescriptionSkinParam`: they subclass the core class and add real members. Only the import moves.
- `activity-legacy-font-param.ts`: legacy activity's `FontParam.ARROW` font for ELK, not a `SkinParam` copy. Only its import moves.
- A stereotype in a **title**: `chromeSkinSimple` (`blocks-creole.ts:235`) hard-codes the default pair, so
  `guillemet-regex` keeps its 4 diffs. A separate mechanism, which T12 measures and files.
- Open issues #388, #399, #402, #403 and #409.

## Operational readiness

- **Observability:** N/A. A pure function library with no runtime service, so no SLI, trace or dashboard.
- **Rollback:** Reversible. Revert the commit. No stored data, no migration.
- **Scalability:** the core class caches one `CreoleParser` per key (SkinParam.java:1311-1323), which twelve copies did
  not. Work per diagram can only fall. No flag.
- **On-call:** the likely failure is an engine that reaches a member differently from its old copy. The snapshot and the
  authored gate show it before the merge; the mitigation is the revert.
- **Backwards compatibility:** no published type, option or export changes. `dist/*.d.ts` must be byte-identical.
