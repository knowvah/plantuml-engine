# T1: jar oracles for the four parsed reads

**Context.** D2 names four parsed documents that still draw from the fields. No corpus input or fixture covers them (`compare`
was 0 under a simulated deletion), so without these rows the change is invisible.

**Read:** `decisions.md#d2-the-fallbacks-lose-the-tier`; `state-style.authored.test.ts`; in the Java, `EntityImageJson.java:125-160`,
`EntityImagePseudoState.java:72-96`, `EntityImageTransitionLabel.java:62-80`, `StyleQueries.java:88,160,228`.

**Write:** `tests/fixtures/state-style/`, `tests/oracle/svg-conformance/state-style.authored.test.ts`.

1. Copy `measurements/probes/*.puml` into the fixtures as `probe_json_border_stereo`, `probe_json_font_size_stereo`,
   `probe_history_font_size_stereo` and `probe_transition_label_link`. Render each with `scripts/oracle-render.sh`.
2. Quote the signature line that makes the jar ignore the setting, for each row. If the Java disagrees with D2, halt.
3. Measure each row. List it under `OPEN` at today's count, with a reason that says `residual`, `#313` and the mechanism.
4. The jar draws `«foo»` above a json leaf's name, and ours does not. Search open issues (#303 owns `EntityImage*`, #288 is the
   nested json leaf). Comment there, or file one held issue. Do not fix it here.
5. Commit, then run `capture` again so `/tmp/stf-base` holds the new rows.

## Acceptance
- Given the four new rows, when the gate runs on today's `src`, then each passes at its recorded count, which is above 0.
- Given each row, then its test comment cites the Java `file:line` of the signature.

Observability: N/A. Rollback: Reversible.
