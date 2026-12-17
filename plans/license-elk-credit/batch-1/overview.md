# Batch 1: the credit line

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-elk-credit-line.md) | Print the ELK line between KaTeX and pako; re-pin the version unit tests | orchestrator | `src/diagrams/version/License.ts`, `tests/unit/version/License.test.ts`, `tests/unit/version/PSystemLicense.test.ts` | T0 | [x] |

**No separate close.** After T1 the authored ratchet is red by design: the three license rows move, and T2 re-measures
them. So batch 1 ends at T1's commit with `npx vitest run tests/unit/version` green, `npm run typecheck` and
`npm run lint` green, and the ratchet's failures journalled (exactly the three license rows). Batches 1 and 2 then
close together after T2 with the task contract's full batch close. Any other red after T1 is a gate failure.
