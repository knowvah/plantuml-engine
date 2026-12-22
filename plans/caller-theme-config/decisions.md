# Decisions (ctc)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #312 --branch feature/parity-queue` on 2026-12-22 at `d31bd81a9`. The mechanism is
the maintainer's ruling of 2026-12-01 on #222 and #312. Nobody confirmed the choices below it. Each records the rejected
options and the evidence. **D3 and D7 are the ones to review first.**

### D1: Config lines go in where upstream puts them

**Decision.** `PreprocessOptions` gains an internal `config?: readonly string[]`. `BlockUmlBuilder.ts#splitSource` inserts
those lines after every `@start` line, before `mergeEndingBackslashLines`, as `Preprocessor.java:50-53` orders its filters
(`ReadFilterAddConfig`, then `ReadFilterMergeLines`). Each inserted line carries the `@start` line's `LineLocation`
(`ReadFilterAddConfig.java:75-76`, `new ReadLineList(config, result.getLocation())`), so later lines keep their numbers.

Two consequences to mirror, each seen in the jar on 2026-12-22:
- A document with a `---` YAML header right after `@start` becomes a syntax error under `--theme`: the header is no longer
  the second line.
- An empty `@startuml` block with a theme draws an empty class diagram, not the Welcome page.

**Rejected.** *Prepending to `PreprocessorResult.skinparam` and `.styles`:* skips `TContext#executeTheme`, the parse-time
style execution of class, state and description, and `UmlSource#seed`. *Inserting text into `source`:* shifts every line
number (`codeLine` read 7 where the jar has 6).

### D2: Which line a `Theme` field becomes

**Decision.** The line whose handler writes that field today, read off `skinparam-key-handlers-table-{a,b,c}.ts`,
`skinparam-stereo-keys.ts`, `skinparam-element-buckets.ts`, `style-map-*.ts`. Where no handler writes it, the `<style>`
declaration on the signature its readers draw. [field-map.md](field-map.md) has the list. Lines go out generic before
specific (`root`, `document`, elements, `skinparam`, then stereotype forms), since a later declaration wins.

**Amended 2026-12-22 (T3, T5).** The rule stands, the parenthesis does not: a skinparam that reaches `root` or every element
(`defaultFontName`, `defaultFontSize`, `roundCorner`, `shadowing`, `minClassWidth`, `wrapWidth`, `hyperlinkUnderline`,
`stereotypeAlignment`) is generic and goes first, and the other skinparams go before the `<style>` of one element. Written
last, a caller's `fontSize` would beat the same caller's `elements.participant.fontSize`, in the jar too. The order is
`theme-config-line.ts#PHASES`. **For review.**

**Amended 2026-12-22 (second review).** Two phases were added so that the order is what the docs say. `styleOverrides` has a
phase of its own before all others, so every field wins over it. The buckets of `colors.elements` that reach every element
(`root`, `element`, `*`) come after the generic lines and before the skinparams, so a bucket of one element wins over them.

- `colors.border` is `root { LineColor }`: in the jar it recolours every stroke, arrows included.
- `colors.nodeBackground` is **not** `root { BackGroundColor }`. In the jar that also repaints notes, class spots, start and
  stop circles and the page. Its only readers are activity's, so it becomes activity's element lines.

**Rejected.** *One `root` block for all base colours:* the measurement above. *`setParam` on the core `SkinParam`:* the
ruling says config lines.

### D3: The four named themes

**Decision.** Each name means upstream's own thing of that name. The jar renders all of them, so each has an oracle.

| Name | Config line | Today |
|---|---|---|
| `'default'` | none | skin defaults, and it hides a document's `!theme` |
| `'sketchy'` | `!theme sketchy` (bundled, MIT) | same as `'default'` |
| `'monochrome'` | `skinparam monochrome true` | same as `'default'` |
| `'dark'` | `skinparam mode dark` | our own palette, `theme.ts#darkTheme` |
| any other string | `!theme <name>` | the json residue only |

An unknown name draws the jar's `Cannot load theme` page. The palette of `'dark'` moves (`#1E1E1E` to `#1B1B1B`, and so on).

*Review, 2026-12-22:* any other string includes `x from <url>`, as `--theme` takes it (`CliOptions.java:117-118`), and
`render()` then fetches that url within `securityProfile`. A theme name is trusted as the source is; the README says so.

**Rejected.** *`!theme dark` and `!theme monochrome`:* the jar answers `Cannot load theme dark`, and the published type
offers both names. *Serialising `darkTheme` field by field:* it has light text and no fill for class, state, description or
sequence boxes. Today those keep light boxes with black text; written as declarations, the light text would reach them and
be unreadable.

**For review:** `'dark'` and `'monochrome'` have no `--theme` counterpart, so this pairing is ours. It is one table in
`theme-config.ts`.

### D4: Fields no declaration can express

**Decision.** They keep today's path: `deepMergeTheme` at Stage 4, reading only those fields. That is not a choice of a new
path, so it does not pre-empt the maintainer, who asked for the list before one is chosen. T11 posts the list on #312 with
what each field reaches. Mapped fields never pass through `deepMergeTheme`, or a caller value would beat the document again.

**Rejected.** *Dropping them:* removes reach without a ruling. *Parking the whole issue:* it is a question about a handful of
fields, and most of them reach nothing.

### D5: The tier goes in one switch, then engine by engine

**Decision.** T2 moves named themes to config lines and stops tagging them. T5 does the same for `Partial<Theme>`, so from
there `hasCallerTheme` is false for every render and the tier is dead code. T6 to T9 delete it with no output change, which
the snapshot proves in caller modes too. The `legacy` values stay only where a hand-built AST has no core entity (csq D2).
The dead public fields are #313's.

**Rejected.** *Engine by engine first:* two precedence rules would live side by side.

### D6: Values that would break out of their line

**Decision.** Config lines pass through the preprocessor. A string value is written only when it holds no line break, `{`,
`}`, `<`, `>`, `;`, `%`, `$`, `!` or `/'`. The table names an exception where a field needs one (guillemets need `<` and
`>`). Any other value is left out and reported once through `options.onWarning`, naming the field and not the value.
`styleOverrides` selectors and properties follow the same rule.

*Second review, 2026-12-22:* a value of the wrong type is left out and reported too, as is an element bucket upstream has no
SName for. The location of `x from <url>` has a rule of its own, since `<lib>`, `%20`, `;` and `!` are valid there: it may
hold no line break, Jaws mark, `/'`, trailing backslash or function call (`theme-config-value.ts#themeTextOf`).

**Rejected.** *Escaping:* skinparam and `<style>` have no escape form. *Throwing:* `render()` never throws at a caller.

### D7: A nested `{{ }}` diagram does not get the config again

**Decision.** `src/index.ts#prepareBlock` drops `theme` from the options of the nested render. `EmbeddedDiagram.java:89-103`
builds a `BlockUml` from the block's own lines: `ReadFilterAddConfig` never sees them, and only
`Previous.createFrom(skinParam.values())` crosses. `nested-previous.ts` already carries those skinparams, so a caller's
`skinparam` lines reach the nested diagram and its `<style>` lines do not, as in the jar.

**Rejected.** *Keeping the option on nested renders:* the jar has no such path.

**Amended 2026-12-22 (maintainer's ruling on review finding F17).** The nested render keeps the fields no declaration can
express (D4), such as `sequence.participantGap` and `activationWidth`, and only those: `nestedRenderOptions` passes
`unmappedFieldsOf(theme)`. They write no config line and have no upstream counterpart, so the jar's path above is unchanged.

### D8: Proof is equality with written lines, and the jar's `-config`

**Decision.** Three instruments:
1. `theme-snapshot.mts compare`: no caller theme, every engine, 0 differences from the base.
2. `theme-snapshot.mts equal`: `{ theme }` draws what the same lines written after `@start` draw, for every input.
3. `tests/fixtures/caller-theme/`: jar renders made with `--theme <name>` or `-config <file>`. `scripts/oracle-render.sh`
   passes both flags through unchanged.

**Rejected.** *Comparing caller modes with the base, as csq did:* the ruling changes them on purpose.

## Operational readiness (auto-confirmed)

- **Observability:** N/A. This is a browser-safe library with no runtime service. The instruments are D8's.
- **Rollback:** Reversible. Revert the squash commit. No data or schema change.
- **Scalability:** one extra pass over the caller's fields per render, and at most a few dozen more lines to preprocess.
- **Failure modes:** a mapped field also merged at Stage 4, so the caller beats the document (the D4 probe catches it); a line
  that errors in one engine (`equal`); a caller value that escapes its line (D6's tests).
- **Backwards compatibility:** the precedence change is the ruling. The package has no outside consumers.
  Code review: assumes no outside consumers of a published package. Revisit if a consumer reports a theme precedence break.

## Conflicts between documents and code

- `build-theme.ts`'s doc comment says a caller `Partial<Theme>` "wins over everything", and cites `TContext#executeTheme`.
  That method runs the theme's lines in place (`TContext.java:977-1010`), so later lines win. The ruling settles it.
- `BlockUmlBuilder.ts`'s header says the port has no equivalent of `ReadFilterAddConfig`. T2 makes that false; fix it.
- #312's text names `description-caller-tier.ts`. csq moved it to `src/core/style-caller-tier.ts`.

## Pre-flight (planning, 2026-12-22, base `d31bd81a9`)

- `npm test`: exit 0. 59,545 passed, 4 expected fail, 7 skipped, 28 todo, in 2,636 files. Coverage: statements 97.39,
  branches 93.45, functions 97.80, lines 98.32.
- `npm run lint`, `npm run typecheck`, `npm run format:check`: exit 0. `npm run build` was not run at planning; T0 runs it.
- Tree clean on `feature/parity-queue`, 7 commits ahead of its remote.
- `theme-snapshot.mts`: `capture` over 12,682 inputs, then `compare` with one planted difference printed `diffs 1`, exit 1; an
  empty input set exits 2. `equal` self-check: 12 differences (task-contract.md).
- Both diagrams render in the jar without an error.
