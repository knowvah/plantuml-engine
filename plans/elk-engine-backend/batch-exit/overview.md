# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T5 | Docs, notes, close-out, summary | inline | `DIVERGENCES.md`, `NOTICE`, `CLAUDE.md`, `planning/adr/ADR-002-mit-with-epl-dependency.md`, `planning/next-missions.md`, `.agent-notes/`, `plans/elk-engine-backend/` | T4 | [x] |

## T5

1. `npm run build`, then `diff -r /tmp/eeb-base-dts/ dist/` over the `*.d.ts` files: only doc-comment lines may
   differ (stop 2).
2. `DIVERGENCES.md:383-395` (the retired `!pragma layout elk` entry), issue step 4: the backend is
   `@knowvah/elk-engine` 1.2.3, a TypeScript port of ELK driven synchronously through its object model, the
   way upstream's proxy layer drives ELK. The jar bundles ELK 0.12.2; elk-engine ports `8bca22f4` (decisions.md
   Conflicts 3), and T2 measured N of 93 ELK fixtures byte-identical (cite `ab-report.md`). `renderSync` needs
   `options.elk`; `render()` lazy-loads it, and it needs no worker. Licence note: elk-engine is EPL-2.0 and stays
   an external runtime dependency, imported, never inlined, as dot-engine is. Remove the elkjs dual-licence and
   0.12.0 wording. Leave `DIVERGENCES.md:1656` (the licence-page entry) to #282.
3. `NOTICE:35-41`: replace the elkjs entry with `@knowvah/elk-engine` (License: Eclipse Public License 2.0;
   Source: https://github.com/knowvah/elk-engine; loaded on demand by a dynamic import in
   `src/core/elk/load-elk.ts`, never inlined), in its neighbours' form.
4. `CLAUDE.md:97-98`: "supported via `ElkBackend` (`src/core/elk/`), elkjs 0.12.0 by default (ruling 2026-10-11)"
   becomes elk-engine, the only backend (ruling 2026-11-24, #265). One-line edit; journal it.
5. ADR-002: add a dated addendum (2026-12-15): `@knowvah/elk-engine` (EPL-2.0) is a second imported EPL dependency
   under the same reasoning, and `vite.config.ts` externalises it. No new ADR: the ruling made the decision, and
   ADR-002 already covers how an EPL import is handled.
6. Grep `README.md`, `docs/`, `docs-site/`, `demo/` and `PUBLISHING.md` for `elkjs`, and correct any live claim.
   Leave `docs/architecture/*` (stale as a whole, decisions.md Conflicts 5) and historical briefs under `plans/`.
7. Add `.agent-notes/eeb-<topic>.md` only for something this brief does not say (e.g. an elk-engine API surprise).
8. Add an `elk-engine-backend (eeb)` section at the top of the mission list in `planning/next-missions.md`, in the
   form of its neighbours. Name #282 as the follow-on, and the maintainer check from D4 (CI read access to the
   private elk-engine package).
9. Gates. Tick "Done when" and the batch table, and add a `## Summary (<date>)` section to the README with the
   A/B counts, render-time totals (elkjs vs elk-engine), ELK chunk size before and after, and re-pins (if any).
10. Commit: `docs(eeb): close out elk-engine-backend`, footer `Refs: #265`.

## Acceptance

- Given the final tree, when `dist/*.d.ts` is diffed against `/tmp/eeb-base-dts/`, then only doc comments changed.
- Given `DIVERGENCES.md`, `NOTICE` and `CLAUDE.md`, when grepped for `elkjs`, then no live claim says it ships.
- Given the README, when read, then every "Done when" box is ticked and the summary carries the A/B counts.

Observability: N/A. Rollback: Reversible.
