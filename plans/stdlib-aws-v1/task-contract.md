# Task contract

Every task follows these steps in order. A task file adds only what is specific to it.

1. **Read first:** the files in the task's read-set, and `.agent-notes/si12-stdlib-packaging.md`.
2. **Red.** Change or add the test first and watch it fail for the reason the task names. Assert exact values.
3. **Green.** Make the smallest change that passes. Follow the `awslib14` and `tupadr3` entries beside the one you add.
4. **Rebuild before testing:** `npm run build:stdlib`, then the task's own test files. Read the collected count.
5. **Commit.** Conventional Commits, lines ≤80, scope `stdlib`, footer `Refs: #226`, then the harness's
   `Co-Authored-By` trailer.
6. **Notes.** Write `.agent-notes/sa1-<task>.md` for anything unexpected (template: `~/.claude/rules/memory.md`).

**Every task:**
- Agent: inline, by the orchestrator. The tasks are small and share generated trees, so run them one after another.
- Observability: N/A. There are no new observable operations.
- Rollback: Reversible. Revert the commit. The npm release follows the maintainer's merge (decisions.md, "Rollback").
- Never edit anything under `assets/stdlib/` or `assets/manifests/`. Never run `npm publish` or `scripts/release/publish.sh`.
- Write-sets are plans. Change another file in this repository when the work needs it, and journal why.

## Batch close

1. Run the README gates, with `uptime` below ~10. Docs-only batches still run `npm test`: tests read `docs/` and `plans/`.
2. Tick the batch overview and the README.
3. Append the counts and the close sha to the journal, and commit.
