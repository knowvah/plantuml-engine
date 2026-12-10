# Batch 6: vega fixtures and the five rows

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T24 | Empty the vega ratchet: preproc and SVG for all 288 fixtures | orchestrator | `src/core/**` (residual fixes), ratchet list | T23 | [x] |
| T25 | The five rows, routing pins, `DIVERGENCES.md`, "#214" seams and comments | orchestrator | `tests/oracle/svg-conformance/{routing-conformance.test.ts,parity-*.json,census-*.json}`, `DIVERGENCES.md`, `src/core/**` comments, `src/diagrams/yaml/monomorph.ts` comment | T24 | [x] |
