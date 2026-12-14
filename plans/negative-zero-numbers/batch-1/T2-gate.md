# T2: the refusal sweep rejects `-0`

**Decisions:** [D2, D3](../decisions.md). Needs T1.

## Read first

- `tests/oracle/svg-conformance/refusal-coverage-gate.ts`: `LiveRefusal`, `measure`, and the "colour validity" block at
  the end.
- `tests/helpers/svg-colour-validity.ts` and its test, as the form.
- `tests/oracle/svg-conformance/refusal-coverage.test.ts`: `RENDERS` and `REFUSES`.

## Interface

```ts
/** Every `element/@attribute=token` in `svg` whose number token is a negative zero, in document order. */
export function negativeZeros(svg: string): string[];
/** The gate's failure rows, one per measured fixture that has a token. */
export function negativeZeroRows(
  measured: Iterable<readonly [string, { readonly negativeZeros: readonly string[] }]>,
): string[];
/** What to do about a row: the gate's failure message. */
export const NEGATIVE_ZERO_FIX: string;
```

`LiveRefusal` gains `readonly negativeZeros: readonly string[]`, set from our render in `liveRefusalOf`, which
`measure` calls.

## Do

1. **Red.** `tests/helpers/svg-negative-zero.test.ts`, asserting exact arrays:
   - found: `points="1,2,-0,270"`, `d="M-0,5 L1,-0"` (two), `x="-0"`, `y="-0.000"`, `transform="rotate(-0 1 2)"`;
   - not found: `x="-0.5"`, `x="-10"`, `y="0"`, `d="M10,-0.25"`, text content `-0`, a comment, `id="a-0"`,
     `title="-0"`, `data-qualified-name="-0"`, `href="x-0"`.
2. **Green.** `tests/helpers/svg-negative-zero.ts`: D3's attribute list and token rule, with the measured reason for each
   exclusion in the header. An attribute name needs a boundary before it, as `COLOUR_ATTRIBUTE` has, so that `stroke-width`
   and `data-x` do not match `width` and `x`.
3. Wire it in `refusal-coverage-gate.ts`: the field, the measurement, and a
   `refusal coverage, part N — number tokens` block that lists `<key>: <attr=token …>` for every fixture with one and
   expects `[]`. The failure says what to do: the number did not go through `svg-format.ts#trimZeros`
   (`StringUtils.java:639-642`). The file is at 489 lines. If it passes 500, move the per-fixture message to the helper, as
   `colour-validity-check.ts` did.
4. Add `negativeZeros: []` to the two sample constants in `refusal-coverage.test.ts`.
5. **Teeth.** Comment out T1's `-0` line, run part 3, and see it fail naming `dot-cache:unknown/kenari-17-dajo806` and
   `goldens:svg-utility/kenari-17-dajo806`, and nothing else. Restore the line, check that `git diff src` is empty, and run
   the four parts green. Journal both results.
6. Run `npm run catalog`. Commit `docs/catalog.md` if it changed.
7. Commit: `test(oracle): reject -0 in the refusal sweep's renders`, footer `Refs: #234`.

## Acceptance

- Given a render with `-0` in a numeric attribute, when its gate part runs, then the part fails and names the fixture and
  the attribute.
- Given T1 reverted, when part 3 runs, then exactly the two rows above fail.
- Given the mission's tree, when the four parts run, then all pass.

Observability: N/A, no new observable operations. Rollback: Reversible.
