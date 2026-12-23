# Decisions (stf)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #313 --branch feature/parity-queue` on 2026-12-22 at `ecfcb4aad`. Deleting is the
maintainer's ruling of 2026-12-12. Nobody confirmed the choices below. **D1 and D4 are the ones to review first.**

### D1: Delete the 19 ruled fields, and no others

**Decision.** The 17 fields of the issue's table and the two description fields. The description comment (2026-12-01) asked
"Keep both declared, or delete them [...], as for the `state*` fields here", and the ruling (2026-12-12) came after it.

**Rejected.** *Also deleting the class, activity and spot fields:* they were listed on 2026-12-22, after the ruling, as "the
same question", with "one thing to decide with it": a caller loses a setting. A removal from the public type is the
maintainer's to sign (#156 was handled that way). *Parking the issue:* the open question is about other fields only.

### D2: The fallbacks lose the tier

**Decision.** Where a `State` has no core entity, the fallbacks read the element bucket, then the skin default. The four
by-stereotype maps, the corner, thickness and hyperlink fields and the arrow tag go. Helpers that then only return their
argument go too.

**Evidence.** Four parsed documents still reach these reads. In each one the jar ignores the setting, so the deletion moves
toward the jar (rendered 2026-12-22, [measurements/probes/](measurements/probes)):

| Probe | Today | Jar, and after the deletion |
|---|---|---|
| `json_border`: `stateBorderColor<<foo>> red`, `json J <<foo>>` | red box and rules | `#181818` |
| `json_fontsize`: `stateFontSize<<foo>> 30`, `json J <<foo>>` | cells sized for 30, drawn at 14 | sized for 14 |
| `history_fontsize`: `stateFontSize<<history>> 30` | `H` off centre, x 21.125 | x 26.925 |
| `translabel_hyperlink`: `state { name { HyperLinkColor red } }`, node-style label | red link | `#00F` |

None of the three queries holds `state` (Java at `1b659af4ec8`): a json leaf merges `OBJECTDIAG_JSON`
(`EntityImageJson.java:145-151`, `StyleQueries.java:228`), a history circle `DIAMOND.add(getStyleName())`
(`EntityImagePseudoState.java:72-73,92-96`), a transition label `ARROW.add(SName.stateDiagram)`
(`EntityImageTransitionLabel.java:67-68`).

**Corrected by the review (2026-12-22).** The label's link needs that query's own hyperlink look, not the bare theme: the deleted
`stateName*` cascade had stood in for it where `root`, `element` or `stateDiagram` declare one. `transitionLabelHyperlink` reads
it now, and seven jar rows pin it and the box zones' links (journal row 19).

The jar also draws a `«foo»` line above the json name, which ours leaves out. That is another defect (T1 step 4).

**Rejected.** *Moving the fields to an internal type:* keeps the four wrong renders. *Deleting the whole hand-built fallback:*
ssq D1 keeps it until the entity images are re-mirrored (#303).

### D3: `skinparam state*<<x>>` falls to the generic matchers

**Decision.** Delete the four `STATE_*_STEREO_RE` rows. `stateFontSize<<x>>` and `stateBackgroundColor<<x>>` then land in the
`state` element bucket like any element's; the border and font colour go to `unknown`, which no engine reads. The drawing is
unaffected: every state reads its merged style, which takes these keys from `FromSkinparamToStyle`.

**Evidence.** Simulated with D2 in a copy of `src`: `compare` over 12,700 inputs, 0 differences. A planted change was detected.

**Rejected.** *Matchers that consume the key and store nothing:* a special case upstream does not have
(`FromSkinparamToStyle.java:307-313` strips the stereotype off any key).

### D4: No shim; the release note carries the replacements

**Decision.** The fields go at once. The squash commit has a `BREAKING CHANGE:` footer, which `.releaserc.json` releases as a
minor version and prints in the release notes. `CHANGELOG.md` is frozen since 0.2.0, so it gets no entry. Every field has a
replacement: `measurements/field-equivalents.mts` renders the same SVG for all 19, each field set alone. Two limits follow the
table.

| Field | `styleOverrides` key and property |
|---|---|
| `state{Border,Background,Font}ColorByStereo.foo`, `stateFontSizeByStereo.foo` | `'state..foo'`: `LineColor`, `BackGroundColor`, `FontColor`, `FontSize` |
| `stateArrowLineColor`, `stateArrowHeadColor`, `stateArrowLineThickness` | `'stateDiagram.arrow'`: `LineColor`, `HeadColor`, `LineThickness` |
| `stateArrowTagCascade.foo` | `'stateDiagram.arrow..foo'`: `LineColor`, `LineThickness`, `FontColor` |
| `stateCascadeRoundCorner` | `'stateDiagram'`: `RoundCorner` |
| `stateRoundCorner`, `stateLineThickness` | `'stateDiagram.state'`: `RoundCorner`, `LineThickness` |
| `stateCircleStartLineThickness`, `stateCircleEndLineThickness` | `'stateDiagram.circle.start'`, `'stateDiagram.circle.end'`: `LineThickness` |
| `stateNameHyperlinkColor`, `stateNameHyperlinkUnderlineThickness`, `stateNameHorizontalAlignment` | `'stateDiagram.state.name'`: `HyperLinkColor`, `HyperlinkUnderlineThickness`, `HorizontalAlignment` |
| `stateDescriptionHyperlinkColor` | `'stateDiagram.state.description'`: `HyperLinkColor` |
| `descriptionCascadeArrowColor` | `'componentDiagram.arrow'`: `LineColor` |
| `descriptionArrowTagCascade.foo` | `'componentDiagram.arrow..foo'`: `LineColor`, `LineThickness`, `FontColor` |

Two limits (the second added by the review, 2026-12-22); the footer states both:

- `styleOverrides` is written first, so another field of the same theme that sets the same thing wins over it: `colors.arrow`
  beats `'stateDiagram.arrow'` LineColor, which the deleted `stateArrowLineColor` beat. A selector with a stereotype still wins.
- A selector part must match `^\.?[a-z][\w-]*$` (`theme-config-partial.ts#SELECTOR_PART`), so `'state..foo'` cannot name
  `<<my state>>`, `<<1st>>` or `<<été>>`, and `<<a.b>>` is split. `colors.elements.state.{borderByStereo, backgroundColorByStereo,
  fontByStereo, fontSizeByStereo}` takes any of them and draws what the skinparam draws. An arrow tag with such a name needs a
  `skinparam` or `<style>` line in the source.

**For review:** the package is on npm (0.7.0), so a consumer we do not know of may use a field.

**Rejected.** *A `@deprecated` release first:* the ruling says delete, and #156 did it in one step.

### D5: The d.ts loses 19 members, and its frozen comments are corrected

**Decision.** `#312` and `#308` had to leave the d.ts byte-identical, so they left plain comments beside doc comments that name
deleted modules, each marked "Revisit ... (#313)". This mission moves the d.ts anyway, so T5 corrects those comments. Only
comment text may change there.

**Rejected.** *Leaving them:* the notes name this issue as the time to do it.

### D6: Proof

**Decision.** `compare` (every engine, no caller theme), `field-equivalents.mts` (callers), jar oracles for D2's four rows, the
survey, and a d.ts diff. No render baseline is re-captured to hide a move.

### D7: The other fields go to one `needs-ruling` issue

**Decision.** T6 files it with each field's readers and its replacement, so the maintainer can answer once. Without it, the
question would vanish when #313 closes with the merge.

## Operational readiness (auto-confirmed)

- **Observability:** N/A, a library with no runtime service. A caller still using a field sees one `onWarning` message.
- **Rollback:** Reversible, revert the squash commit. After a release the types return with the next one.
- **Scalability:** no new work per render; slightly less.
- **Failure modes:** a parsed document that still read a field (`compare` and T1 catch it); a caller's lost setting (the
  warning, the release note).
- **Backwards compatibility:** breaking for typed callers, accepted by the ruling ("a d.ts type change").

## Conflicts between documents and code

- The issue's comment of 2026-12-01 says the description link fallback reads `descriptionArrowTagCascade`. No module under
  `src/diagrams/` does any more (`git grep`).
- `fallbackBoxStyle`'s doc comment says only a hand-built record reaches the old readers. The json, history and transition-label
  paths above reach them from parsed documents.
- `skinparam-supersedes-cascade.ts:32` says `arrowThickness` supersedes a cascade value; nothing reads `stateArrowLineThickness`.
- Many `file:line` citations of the Java in `src/` comments have drifted by a few lines (`EntityImageStateCommon.java`,
  `FromSkinparamToStyle.java`). Read the current file; the lines in this brief are from `1b659af4ec8`.
- The d.ts line numbers in the issue are from `eb413fb99`. Search by name.
- `docs/architecture/overview.md` is older than `src/`; planning read the code instead.

## Pre-flight (planning, 2026-12-22, `ecfcb4aad`)

- `npm test`, `npm run lint`, `npm run typecheck`, `npm run format:check`: exit 0. Counts in the README.
- Tree clean apart from the planner's own files, on `feature/parity-queue`.
