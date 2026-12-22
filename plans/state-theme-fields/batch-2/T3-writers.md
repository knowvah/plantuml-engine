# T3: nothing fills the fields from a document

**Context.** After T2 no engine reads the fields; the skinparam and `<style>` passes still fill them.

**Read:** `decisions.md#d3-skinparam-statex-falls-to-the-generic-matchers`; `skinparam-stereo-keys.ts:270-482`;
`skinparam-supersedes-cascade.ts`; `FromSkinparamToStyle.java:300-430`.

**Write (`src/core/`):**
- `skinparam-stereo-keys.ts`: the four `STATE_*_STEREO_RE` constants and rows, the call of `applyArrowColorByStereo`, and the
  comments that explain an order kept for `statefontsize<<X>>`. The `ACTIVITY_BAR_COLOR_STEREO_RE` row stays (D1).
- `skinparam-arrow-stereo.ts`: delete. It fills only the two arrow tag fields.
- `style-map-state-box.ts`: delete, with its import and call in `style-map-theme.ts`. It fills only deleted fields.
- `style-map-simple-fields.ts`: the `statediagram.arrow` and `statediagram` entries.
- `skinparam-supersedes-cascade.ts`: the `stateborderthickness` and `arrowthickness` keys and the two state names under
  `roundcorner`. `classCascadeRoundCorner` stays. Check that the module's header is still true.
- `skinparam-accumulator.ts`, `skinparam-theme-builder.ts`: the slots and getters of the deleted fields.

**Tests:** `tests/unit/skinparam.test.ts:191-207`, `tests/unit/state/state-skinparam-cascade.test.ts`,
`tests/unit/core/{element-font-size-by-stereo,skinparam-after-style,style-map-shared-fields,style-map-theme}.test.ts`. A test that
proved a skinparam reaches a state now asserts the rendered attribute.

## Acceptance
- Given `skinparam stateBorderColor<<foo>> red` and `state L <<foo>>`, when rendered, then the box stroke is `#F00`. The same for
  the background, font colour and font size keys, and for `skinparam arrowColor<<foo>> red` on a state and a component link.
- Given `skinparam stateFontSize<<foo>> 30`, when resolved, then `elements.state.fontSizeByStereo` is `{ foo: 30 }`.
- Given every input, when `compare` runs, then the list is the same as after T2.

Observability: N/A. Rollback: Reversible.
