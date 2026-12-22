# T3: member fixtures and the authored gate

**Read first:** the bodies of #220, #255, #258, #261 and #217; `style/BundledSkinTest.java` in the upstream tests;
`tests/oracle/svg-conformance/description-style.authored.test.ts` (the gate to copy).

**Do:**
1. Copy the 59 sources in `measurements/probes/` to `tests/fixtures/class-style/`. `m220_*` to `m261_*` are the members'
   (the `m258_*` rows are `BundledSkinTest`'s diagrams for the three complete bundled skins, `debug`, `rose` and
   `sonyxperiadev`); `p_*` cover one query site each. Check the `m258_*` sources against the Java test.
2. Render each oracle with `scripts/oracle-render.sh`. Delete the `svek-*.dot` files. Check that none is an error page.
3. Add the probes that are missing: a `<<<name>>>` stereostyle on a header and a generic; an entity-less link style; a class
   between two `<style>` blocks; each pair of overlapping skinparam families in #255, in both orders; a dark document with
   a class tag; a tagged qualifier.
4. Write `tests/oracle/svg-conformance/class-style.authored.test.ts` with `ZERO` and `OPEN` lists. Each OPEN row has
   today's count and a reason naming its task or issue (README, "Starting state"; decisions D7).
5. File the `skinparam padding` defect after searching for a twin: source `skinparam padding 2`, `package "Floyd" { class
   Main }`, `class S`, `Main --> S : see`; 133 diffs, height 227 against 235; `SkinParam.java:1167`.

## Acceptance
- Given the fixtures, when the gate runs, then every row is ZERO or OPEN at its measured count.
- Given the planning rows, then the README's counts reproduce, or T2's effect on them is journaled.
- Given GitHub, then the padding defect has an issue, and `m255_adaml_example`'s reason names it and #217.

Observability: N/A. Rollback: Reversible (revert the commit).
