# T25: the five rows and the "#214" seams

**Read:** the five rows' sources (`tests/corpus/` after `python3 scripts/populate-corpus.py` if absent) and oracles;
`DIVERGENCES.md:1561`; `routing-conformance.test.ts:895-960,1250-1260` (`pinnedMisroutes`, `censused`,
`pinnedAgree`); every `#214` mention: `grep -rn '#214' src tests DIVERGENCES.md`.

## Steps
1. Survey sequence, unknown, usecase, class (one type at a time, `--out tests/oracle/svg-conformance/parity-<type>.json`).
   Each of the five rows must be `conformant`. A row that is not: diagnose to `file:line`; if its residual is outside
   Python, file it (README filing rules) and journal; the issue's done-condition then names that row as blocked.
2. Routing pins: zoriso and zarelu (both walks) leave `pinnedMisroutes`/`censused`; lower the counts with a
   derivation comment in the file's style (`18 -> 14 at ppp/T25 (date): …`).
3. Retire the #214 sentence in `DIVERGENCES.md:1561` (keep the rest of the entry).
4. Remove every port-only "(#214)" seam and comment that the port now contradicts (`TLineType.ts:189-200`,
   `BlockUmlBuilder.ts:227`, `monomorph.ts:222`, `PythonLine.ts:6-12`, `PythonChunks.ts:14`, `TContextPython.ts:8-15`,
   `EaterAffectation.ts:19`, `CodeIteratorAffectation.ts:89`). `grep -rn '#214' src` prints nothing at the end.
5. Full survey of every type + verdict-diff against `94bb84511` (0 lost), census attributes moved away from the jar
   listed (`.claude/memory/census-away-from-jar-catches-hidden-regressions.md`).

## Acceptance
- Given the survey, then femixi-54, sarico-38, zarelu-57, zoriso-46, delaja-41 are `conformant`.
- Given `routing-conformance.test.ts`, then green with the lowered counts.
- Given `grep -rn '#214' src`, then no output.
- Given verdict-diff against `94bb84511`, then exit 0.

Observability: N/A. Rollback: Reversible.
