# Decisions

## Auto-confirmed (unattended)

Planned unattended on 2026-12-17. Each decision below is the planner's recommendation, taken without a person. The
rejected options and the evidence are recorded so the user can audit them.

### D1. Where the rows live: `hidden-note-host.authored.test.ts`

- **Chosen:** add the 8 rows to `tests/fixtures/hidden-note-host/` as `hnh-lap-*`, and list them in the gate's `ZERO`.
  - Evidence: the #276 row `hnh-lap-hide-host` already lives there, with its comment citing `SvekResult.java:84,97` and
    `LimitFinder.java:79`.
  - The gate's manifest test (`rows are exactly the .puml files on disk`) picks up new rows with no harness change.
- **Rejected:** a new `legacy-activity-hidden.authored.test.ts`. It would duplicate a ~100-line render-and-compare
  harness for 8 rows, and split #276's evidence across two gates.
- **Rejected:** unit tests on `SvekResult#drawAll`. CLAUDE.md prefers fixtures against the jar to synthesized checks.
  The jar's document size is the observable here.
- **Consequence:** the gate's header, which describes notes on hidden hosts, gets one sentence saying it also holds the
  hidden-entity extent rows (#276).

### D2. The jar error pages are evidence, not rows

- **Chosen:** keep `measurements/error-pages/` in the brief only: 4 probes over 3 shapes (`remove B`,
  `hide "quoted label"` twice, a lone `"Z"`; the README maps each file to its shape). The 4th
  (`lap-hide-end-pred`) was a T1 push-forward probe, added under this decision (amended 2026-12-17, review).
  - On each, both renderers draw an error page at the same line with the same message. The 6 or 7 `compareSvg` diffs
    are the version header and the source name (`string` against the jar's file name), both accepted by
    `docs/svg-conformance.md` ("Error pages").
  - No test guards this evidence. The README gives the command that re-measures it.
  - The hnh gate has no error-page mode, so an OPEN row would need an issue number, and there is no defect to cite.
- **Rejected:** add them as OPEN rows. That would record a false defect.
- **Rejected:** file an issue for them. Mirroring the jar's error is conformant (CLAUDE.md, ruling 2026-10-10).

### D3. No `src/` change

- **Chosen:** this mission writes tests and fixtures only.
  - The mechanism was fixed in #334 (`src/core/svek/SvekResult.ts:201-222`, `src/core/svek/svek-result-edges.ts:96-109`),
    and all 8 rows are at 0 on `dff23c760`.
  - Upstream: `final UGraphic ug2 = node.isHidden() ? ug.apply(UHidden.HIDDEN) : ug;` (`SvekResult.java:84`), and
    `LimitFinder#apply` lists `UHidden.class` among the accepted changes (`LimitFinder.java:79`).
- **Rejected:** park the issue for the maintainer. No parking condition holds: done is defined (the row at 0), no
  ruling is reserved, and nothing is irreversible. The remaining work, pinning the fix, needs no person.
- **Consequence:** if a row is not 0 on the executor's base, that is stop 1, not an invitation to patch `src/`.

## Out of scope

- Hidden composites in state (#274, `hnh-state-host-in-hidden-composite`), which is a different engine and mechanism.
