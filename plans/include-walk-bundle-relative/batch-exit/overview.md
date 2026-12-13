# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T4 | Regression check, follow-ons, closing notes | inline | `planning/next-missions.md`, `.agent-notes/`, this brief | T3 | [x] |

## T4

1. Run the README gates. Compare `dist/*.d.ts` with `/tmp/iwb-base-dts`: no change.
2. **Corpus.** The survey renders through `renderSync` with an eager store, which does not run the walk, so no row should
   move. Confirm it for the bucket that holds the archimate rows: `npm run svg:survey -- class --out /tmp/iwb-class.json`,
   then compare its verdicts with `tests/oracle/svg-conformance/parity-class.json`. Always pass `--out`: without it the
   survey overwrites `parity.json`. Zero conformant rows lost.
3. **Follow-ons.** Follow `FILING_RULES` in `.claude/issue-queue-custom/config.sh`: search the open issues for the upstream
   class first, and comment on an existing issue rather than file a twin.
   - Computed include targets: the walk fetches the literal `$path` and rejects, though its docs say it skips them
     (decisions.md, "Documentation that disagrees", item 1). Reproduce with `!$p = "a.puml"` / `!include $p` and an
     `includeStore` that holds `a.puml`.
   - Sequence: a participant's `<<$sprite>>` stereotype draws no sprite. Reproduce with
     `participant "Social" as S <<$archimate/strategy-resource>> #F8E7C0` / `S -> S : x`. 43 diffs.
   - Comment on #247 with D1's `getParentFolder` finding, because its current-folder port must reproduce it: in the jar, a
     relative include inside a stdlib file does not resolve.
   If `gh` is denied, put the text in `.agent-notes/iwb-T4.md` and say so in the summary.
4. `planning/next-missions.md`: add an `iwb` entry, and mark follow-on 3 of `playground-stdlib` done.
5. `.agent-notes/ps-T5.md`: mark its observation superseded by this mission.
   `.agent-notes/iwb-T4.md`: the `getParentFolder` finding, in the standard template.
6. Tick the README's "Done when", and write its summary. It leads with what now renders, and states D2 plainly:
   `$ARCH_LOCAL = %true()` still ends on an error page, as in the jar.

## Acceptance
- Given the class survey, then no row that was conformant has another verdict.
- Given both follow-ons, then each is an issue, a comment on an existing issue, or text in `.agent-notes/iwb-T4.md`.

Observability: N/A. Rollback: Reversible.
