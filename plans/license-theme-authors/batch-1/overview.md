# Batch 1: the page text

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-copyright-year.md) | Print upstream's year range and tie it to the jar captures | orchestrator | `License.ts`, `License.test.ts` | T0 | [x] |
| [T2](T2-theme-credits.md) | Credit every core-theme author; re-pin the page tests | orchestrator | `License.ts`, `License.test.ts`, `PSystemLicense.test.ts`, `PSystemLicenseFactory.test.ts` | T1 | [x] |

Serial: both tasks write `License.ts` and `License.test.ts`.

**No separate close.** After T2 the authored ratchet may be red for the three license rows until T3 re-measures them.
Batch 1 ends at T2's commit with `npx vitest run tests/unit/version`, `npm run typecheck` and `npm run lint` green and
the ratchet's failures journalled. Any other red is a gate failure. Batches 1 and 2 close together after T3.
