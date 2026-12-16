# sjc: how a jar crash looks through oracle-render.sh, and ad-hoc vitest probes

## Observation: an uncaught preprocessor exception reads differently in file mode and pipe mode
- **Context**: Rendering the `%load_json('<office/nope.json>')` crash row (Stdlib.java:131 NPE) for #249.
- **Finding**: `scripts/oracle-render.sh` (file mode, `-tsvg -o <dir> <file>`) prints `No diagram found`, exits 100, and writes no SVG. The same source through `java ... Run -tsvg -pipe < file` prints `java.lang.NullPointerException: Cannot read the array length because "bytes" is null` and exits 1. In a multi-file `oracle-render.sh` batch the crash rows print nothing at all: they are only missing from the output dir.
- **Impact**: A missing SVG with no stack trace in an `oracle-render.sh` batch can still be a jar crash. Re-run the row with `-pipe` to see the exception before you classify it as "no diagram".
- **Confidence**: High (both modes run on the oracle jar, 2026-12-15).

## Observation: `npx vitest run --root / <file>` runs the file once per project and hides console output
- **Context**: Ad-hoc probe tests under `/tmp` (the brief's re-probe recipe).
- **Finding**: With `--root /`, the repo's vitest config is not used. The run reports `Test Files 9 passed (9)` for one file (the cause is not confirmed; it looks like one run per project), `console.log` output does not reach the terminal, and the default 5000 ms timeout applies. Writing results to a file from inside the test works.
- **Impact**: Make ad-hoc probes write their results with `writeFileSync`, not `console.log`, and pass an explicit timeout to `it()`. Do not read the "9 files" count as nine probes.
- **Confidence**: High.
