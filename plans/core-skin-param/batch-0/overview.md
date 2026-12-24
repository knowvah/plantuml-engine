# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, confirm the starting state, save `dist/*.d.ts` | orchestrator | `plans/core-skin-param/` | — | [x] |

## T0

1. Commit `plans/core-skin-param/` (`docs(plans): add the core-skin-param brief`, `Refs: #350`).
2. If the base sha is not `0bbfb866a`, re-measure the README's "Starting state" and use the base sha in its commands.
   Journal it as row 1 either way.
3. `npm run build`, then `mkdir -p /tmp/csp-base-dts && cp dist/*.d.ts /tmp/csp-base-dts/`.
4. Run the README gates, `format:check` included. Tick, and commit.

## Acceptance
- Given the base, when the gates run, then all pass, and the journal holds their counts.
- Given the build, then `/tmp/csp-base-dts/` holds every `dist/*.d.ts`.

Observability: N/A. Rollback: Reversible.
