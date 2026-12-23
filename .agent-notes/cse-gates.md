## Observation: gating a frozen copy of the checkout
- **Context**: another project's queue held this machine at load 70-290 for the whole of cse, so `npm test` took 13
  minutes and could not share the checkout with edits.
- **Finding**: `cp -cR` (APFS clone) of the checkout without `coverage/` and `test-results/codeql/` takes 37 seconds. The
  suite passes there: 2632 files, no test depends on the checkout's path. Run `npm run build` before `npm test`, as
  `tests/unit/image-providers/entry.test.ts` reads `dist/`.
- **Impact**: start the copy from a committed, clean checkout; a half-written task freezes red. `git reset --hard` in the
  copy is refused in a headless session.
- **Confidence**: High
