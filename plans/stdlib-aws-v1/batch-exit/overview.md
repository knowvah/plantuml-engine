# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T5 | Cold runs, closing notes, summary | inline | `planning/next-missions.md`, `.agent-notes/sa1-*.md`, this brief | T4 | [x] |

## T5

1. **Cold, twice.** Each time: `rm -rf packages/stdlib-aws/assets packages/stdlib-tupadr3/assets`, then
   `npm test -- --maxWorkers=4`. Both must pass. Journal the wall time and the longest stdlib test against its budget.
2. `npm run publish:check`: journal the `stdlib-aws` packed and unpacked sizes. This packs only; it publishes nothing.
3. Run the remaining README gates. `diff -r /tmp/sa1-base-dts` against the new `dist/*.d.ts`: no change.
   `git diff <base> -- src` is empty; if it is not, also run the survey as `plans/playground-stdlib/README.md` describes.
4. `planning/next-missions.md`: add an sa1 entry, and mark follow-on 1 of `playground-stdlib` done.
5. `.agent-notes/sa1-T5.md`: the two other `LICENSES.md` files that cite the old plantuml-stdlib commit (decisions.md,
   item 3), and what the larger pack does to the stdlib build lock.
6. Tick the README's "Done when", and write its summary. The summary repeats "Before the merge".

## Acceptance
- Given no `packages/*/assets`, when the suite runs twice, then it passes both times.
- Given `publish:check`, then `stdlib-aws` is under 150,000,000 B unpacked.

Observability: N/A. Rollback: Reversible.
