# Decisions (csq)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #308 --branch feature/parity-queue` on 2026-12-21 at `34f93478c`. Nobody
confirmed these decisions. Each records the rejected options and the evidence, so the user can audit it.

### D1: The class engine's style layer only

**Decision.** In scope: every element the class engine draws (class, object, map and json leaves; description, usecase,
port and state leaves under `allow_mixing`; packages, their headers and empty packages; links, labels, cardinalities and
qualifiers; lollipops, association diamonds and points; spots and visibility icons), plus two small state fixes that
members #258 and #261 need (T14). Out of scope, each with its owner:
- notes, tips and link notes, and the `noteCascade*` writer: #304;
- porting the drawing classes themselves: #302 (clusters), #303 (leaves). Only their *query* parts come into core here;
- the class svek driver: #336. ELK queries and the ELK refusals: #305;
- retiring the caller tier: #312;
- skinparam-only settings with no style query upstream (`packageStyle`, `padding`, `dpi`, `linetype`, `guillemet`,
  `classAttributeIconSize`, the circled-character font and radius). They stay on the theme.

**Rejected.** *Notes too:* #304 re-mirrors their drawing and geometry, and is blocked by this step. *Splitting class
and object:* both read the same cascade files, so neither half could delete them.

**Evidence.** #308's body; the "Blocked by" lines of #302 to #305; #336's title.

### D2: The parse executes declarations; elements read upstream's builder

**Decision.** `executeStyleBefore`, `styleLineReader` and `firstPageStyleDispatch` move from
`description/parse-style.ts` to `src/core/style/parse-style.ts`, typed on `{ setSkinParamUsed(used: boolean): void }`.
The class parser calls them as description's does (`description/parser.ts:444-462`). Each element then reads the builder
in "Upstream query sites" below:
- *entity*: `classifier.entity.getCurrentStyleBuilder()` (`Entity.java:760-773`);
- *diagram*: `getSkinParam().getCurrentStyleBuilder()`, the last builder when drawing;
- *link*: `rel.link.getStyleBuilder()`.

The class page also gets description's first-page scoping at `src/index.ts:283`: upstream's `newpage` starts a fresh
diagram that inherits no style (`CommandNewpage.java:60-103`).

About 80 class unit tests build ASTs by hand, with no `entity` or `link`. Those keep the present theme expression as an
entity-less fallback, listed in the fitness test. When no reader is left, `Classifier.styleGeneration`, its geometry copy
and `classTagCascadeGenerations` stop being read.

T2 proves the switch first: for every snapshot input, the builder the annotators use today and the new one answer the
same values. Expected differences are elements that precede a `<style>` in a document without `skinparam`
(`p_style_after`) and page 2 (`p_newpage`). Any other is stop condition 4.

**Rejected.** *Keep `services.styleBuilder(generation)`:* it emulates what core `Entity` answers, and the class fork pin
names it as the one fork to retire. *Use the entity's builder everywhere:* upstream does not
(`EntityImageClassHeader.java` and `EntityImageObject.java` read the diagram's).

**Evidence.** `class-page-finish.ts:23-29`; `class-usymbol-title-style.ts:65-75`; `.agent-notes/dsq-T1.md`.

### D3: Queries live in core, and sizer and renderer share one resolved style

**Decision.** Each query is a function in core, named after its upstream method, in the shape of
`EntityImageDescriptionStyle.ts` (dsq D3). The class annotators call them and store `Style` objects on the classifier,
namespace or relationship; the geometry carries the same object to the renderer. Where sizer and renderer resolve the
same value twice today (attribute font size and family, package corners, cardinality font), one of them goes.

Writers with readers outside class survive, in a module named for what it writes, because those engines still read them:

| Field | Other readers |
|---|---|
| `classCascadeRoundCorner` | `activity-style-defaults`, `state-render-colors`, `description/renderer-note`, `sequence/renderer-document`, `theme-element-resolve` |
| arrow and cardinality font overrides | `arrow-label-font`, `edge-label-box-note-merge`, `theme-merge` |
| `stateLineThickness`, `stateRoundCorner`, `stateNameHyperlinkColor` | state's fallback readers |
| `noteCascade*` | class notes (#304) |

**Amended 2026-12-21 (T15).** One more writer survives, `src/core/style-caller-class-fields.ts`. A caller that sets
`colors.elements` makes every class read answer its theme expression (`elementsReplaced`, #312), so the document's own
class declarations have to stand in the theme for that case, and only for it. #312's ruling deletes the module.

**Rejected.** *Queries in class files:* engine-local copies of upstream methods. *A theme field per missing property:*
the #292 ruling forbids it. *Converting the other engines' readers too:* that is other engines' work.

### D4: `RenderOptions.theme` keeps its reach

**Decision.** Every moved read goes through `style-caller-theme.ts#callerThemeValue`, passing the full expression it had
before the move as the caller value (the ssq and dsq rule). `description-caller-tier.ts` holds the helpers for paints,
fonts and single values; move it to core and let class import it. The class theme fields stay declared with their JSDoc
untouched, because the JSDoc reaches the d.ts; add notes as `//` comments.

Documents with `skinparam mode dark` are annotated like any other: dark mode is only the output `ColorMapper`
(`TitledDiagram.java`, maintainer ruling 2026-12-01 on #222), and the document's own styles win.

**What reaches class today** (probed 2026-12-21): `'dark'` changes backgrounds, fills, strokes and text; `'monochrome'`
and `'sketchy'` change nothing; a `Partial` reaches through `colors.border`, `colors.text`, the `graph.class*` fields,
`elements.class` and `fontSize`. A document `<style>` wins over all of these except `colors.elements` (#312).

**Rejected.** *Retire the tier now:* #312 owns it and runs after this step. *Delete the fields:* a d.ts change
(ruling 2026-11-28).

### D5: A five-mode SVG snapshot proves each step

**Decision.** `measurements/svg-snapshot.mts` renders every class-routed input (1,265 cache rows, 1,067 fixtures) with no
theme and with four caller themes. A difference is allowed only on a row that `toward-jar.mts` or the authored gate shows
moving toward the jar, journaled with the upstream line. In modes 2 to 5 it must also sit on a row that moved in mode 1.
The scripts exist, are tested (a one-attribute edit is reported), and take about a minute each.

**Rejected.** *The survey alone:* it covers neither authored fixtures nor caller themes.

### D6: The order of moves

**Decision.** Snapshot on the untouched base (T1), builders (T2), fixtures (T3), core queries (T4, T5), then readers by
element (T6 to T13), state (T14), deletion (T15) and the fitness test (T16). Each reader needs the builders and queries
before it. Deletion is last because the cascade files feed several readers. Reordering is an amendment here, with the date.

### D7: What each member needs, and what belongs elsewhere

**Decision.**
- **#220** closes with T6: the merged style orders labels by `Specificity`. Un-`fails` the case at
  `tests/unit/description/gtc-t6j-stereotype-label-order.test.ts:78` (the issue names the old path under `class/`).
- **#255**: the `m255_*` probes close with T7. `m255_adaml_example` will not reach 0 here. Its other causes are
  `skinparam packageStyle frame` (#217: 84 diffs alone on one package) and `skinparam padding` (133 diffs alone, no open
  issue found; T3 files it). Pin it OPEN and name both.
- **#258** closes with T7 to T14, except the note in the two `rich` rows (#304): pin any residual OPEN, naming #304.
- **#261** closes with T7 (`FontName`), T6 (`LineStyle`) and T14 (state name `FontStyle`).
- `p_elk` stays OPEN for #305.

**Rejected.** *Porting `packageStyle` here to close #255:* it is a parse-time symbol plus a layout change, already
specified in #217, and not a style query.

**Evidence.** Probes run through `measure.mts` on 2026-12-21; #217's body.

## Upstream query sites

Paths are under `net/sourceforge/plantuml/`. "Stereo" is `.withStereotype`; "stereostyles" is `.withStereostyles`
(the `<<<name>>>` form, `Stereostyles.java:59`).

| Element | Upstream | Query | Builder | Task |
|---|---|---|---|---|
| Class box, body fonts, corner, minimum width, shadow, stroke | `svek/image/EntityImageClass.java:88-104,166-170,195-213` | `CLASSDIAG_CLASS`, stereo, stereostyles | entity | T6, T7 |
| Class header background | `EntityImageClass.java:172-176,202` | `CLASSDIAG_CLASS_HEADER`, stereo, stereostyles | entity | T6 |
| Class name font | `svek/image/EntityImageClassHeader.java`, constructor `styleHeader` | `CLASSDIAG_CLASS_HEADER`, stereo, stereostyles | diagram | T7 |
| Class stereotype font (also the generic's text) | `EntityImageClassHeader.java#getStereotypeFontConfiguration` | `CLASSDIAG_CLASS` + `stereotype`, `forStereotypeItself` | diagram | T8 |
| Generic box | `EntityImageClassHeader.java`, `styleGeneric` | `CLASSDIAG_CLASS_GENERIC`, stereo, stereostyles | diagram | T8 |
| Spot | `EntityImageClassHeader.java#spotStyleSignature` | `SPOT_*` by leaf type | diagram | T8 |
| Visibility icon | `cucadiagram/MethodsOrFieldsArea.java:359`, `skin/VisibilityModifier.java:337-351` | `VISIBILITYICON_*` | diagram | T8 |
| Object, map, json | `EntityImageObject.java:123-140`, `EntityImageMap.java:137-154`, `EntityImageJson.java:139-156` | `OBJECTDIAG_*`, `_HEADER`, + `stereotype` | diagram | T9 |
| Description leaf, circle, usecase | `EntityImageDescription.java:115-161` (`EntityImageUseCase` is never built: `GeneralImageBuilder.java:162-180`) | title, stereotype and body queries | entity | T10 |
| Port | `EntityImagePort.java:73`, `AbstractEntityImageBorder.java:63` | `PORT` + diagram, stereo | diagram | T10 |
| State leaf | `EntityImageStateCommon.java:63-115`, `EntityImageState.java:88-93` | `STATEDIAG_STATE` + zone, stereo | diagram | T10 |
| Package body | `svek/Cluster.java:298-308,395-421,762,901` | `getDefaultStyleDefinition` | diagram | T11 |
| Package header | `svek/ClusterHeader.java:146-163,210-211` | title query by symbol, stereotype query | group's skin param | T11 |
| Empty package without a symbol (with one: `EntityImageDescription`, `GeneralImageBuilder.java:206-210`) | `EntityImageEmptyPackage.java:87-92` | `PACKAGE_TITLE` + diagram, stereo | diagram | T11 |
| Link line | `svek/SvekEdge.java:869-870,925-926,1369` | `ARROW` + diagram, stereo | link | T12 |
| Link label wrap | `SvekEdge.java:289-290` | `ARROW` + diagram, stereo | diagram | T12 |
| Label and cardinality fonts | `svek/GraphvizImageBuilder.java:116-125,261-275` | `ARROW`, `ARROW_CARDINALITY` + diagram, stereo | link | T12 |
| Qualifier | `svek/Kal.java:93-97,136-137` | `CLASSDIAG_CLASS_QUALIFIED`, stereo, stereostyles (of the qualified class) | diagram | T12 |
| Lollipop | `EntityImageLollipopInterface.java:69-98`, `...Eye2.java:102` | `CIRCLE` + diagram, stereo | diagram | T13 |
| Association diamond, point | `EntityImageAssociation.java:66-88`, `EntityImageAssociationPoint.java:68-79` | `DIAMOND` + diagram; `CLASSDIAG_ARROW`, stereo | diagram | T13 |

## Operational readiness (auto-confirmed)

- **Observability:** N/A. This is a browser-safe library with no runtime service. The snapshot, the survey, the goldens
  and the authored gates are the instruments.
- **Rollback:** Reversible. Revert the squash commit. No data or schema change.
- **Scalability:** a fixed number of merged-style lookups per element. Build one builder per parse and never keep one at
  module scope: a nested `{{ }}` diagram re-enters the parser.
- **Failure modes:** a style with no reader left (snapshot mode 1); a caller theme that stops reaching an element (modes 2
  to 5); the sizer and renderer reading different styles, so that text overflows its box (the authored gate).
- **Backwards compatibility:** no published type moves, and the theme option keeps its effect (D4).

## Pre-flight (planning, 2026-12-21, base `34f93478c`)

- [x] `npm run lint`: exit 0.
- [x] `npm test`: 2,610 files passed, 3 failed, 1 skipped; 59,098 tests passed, 3 failed. Each failure was `Test timed out
      in 5000ms` at a load average near 80. All three pass on rerun: `factories.diff-baseline.ratchet` and
      `repin-1b659af4e-fixtures` together, `nwdiag.golden.ratchet` alone (66 of 66).
- [x] `--branch feature/parity-queue` is checked out, and the tree is clean apart from this brief.
- `typecheck`, `build`, `format:check` and a complete coverage figure were not taken at planning. T0 takes them.
