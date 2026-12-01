# T2: the SVG snapshot and toward-jar (D5)

**Do:**
1. Copy `plans/state-style-queries/measurements/svg-snapshot.mts` and `toward-jar.mts` here. Change only what D5
   names: the cache dirs (`component`, `usecase`, `c4`), the routing test (first block handed to the description
   engine, via `registry`), and mode 5's `Partial<Theme>` (`colors.border`, `colors.text`, `graph.packageBackground`,
   `colors.elements.component.background`, `graph.descriptionArrowTagCascade` for a link tag some routed input carries;
   `grep -l "\-\->.*<<\|<<.*>>.*-->" ` over the inputs to pick one, and journal it).
2. Capture `/tmp/dsq-svg-base` on the base tree (T2 runs before T1), then `compare` it at once: 0 in all five modes
   (the renders are deterministic).
3. Throwaway check: change one description stroke colour, confirm `compare` exits 1 and names the path, revert.
   Journal the counts (inputs per kind, per-mode totals) and the throwaway result.

## Acceptance
- Given the base tree, when `compare /tmp/dsq-svg-base` runs right after the capture, then every mode prints 0.
- Given a throwaway stroke change, then `compare` exits 1 and prints the first differing element.

Observability: N/A. Rollback: Reversible.
