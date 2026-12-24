# T1: the snapshot and the gate

**Context.** The mission replaces thirteen classes. Two measures hold it: a byte snapshot of every input the survey has
for the 18 plugin types, and a gate over the probes that show the bug.

**Writes:** `tests/fixtures/core-skin-param/` (moved from `measurements/probes/` with `git mv`);
`tests/oracle/svg-conformance/core-skin-param.authored.test.ts`.

**Read:** `tests/oracle/svg-conformance/emoji-edge-artwork.authored.test.ts` (the `ZERO` / `OPEN` shape to copy);
`tests/helpers/authored-rows.ts`; `.claude/memory/new-corpus-tree-trips-two-gates.md`; `measurements/skin-snapshot.mts`.

**Steps**
1. Move the 70 probes. Then `capture /tmp/csp-base` in 8 shards (README), so the snapshot holds them too.
2. Prove the snapshot can fail: change one character in one stored SVG under `/tmp/csp-base`, compare, see its `DIFF`,
   and restore the file.
3. Write the gate. Render as the survey does, with the sprite and emoji stores. The rows on disk are exactly the rows
   named. `OPEN` rows today, each with #350 as its reason:

   | group | rows and diffs |
   |---|---|
   | `sprite-` | activity-legacy 27, board-only 1, chart 12, cheneer 8, ebnf-note 22, files-note 8, mindmap 15, nwdiag 7, packetdiag 10, timing 32, wbs 7 |
   | `guillemet-` | activity-legacy 29, board 5, chart 15, cheneer 8, ebnf 12, gantt 12, mindmap 8, nwdiag 11, packetdiag 5, regex 4, timing 5, wbs 16 |
   | `hyperlink-` | ebnf 1, timing-highlight 1 |

   The other 45 rows are `ZERO`. They are the controls and the cases that must not move.
4. If a gate that walks `tests/fixtures` turns red on the new rows, pin them there. Do not narrow its walk.

## Acceptance
- Given the base, when the gate runs, then it collects 70 rows and passes with 25 `OPEN`.
- Given an unchanged tree, when the snapshot compares, then it prints no `DIFF`, and `COUNT` equals the capture's.
- Given one altered base file, then the compare prints one `DIFF`.

Observability: N/A. Rollback: Reversible.
