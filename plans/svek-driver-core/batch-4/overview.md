# Batch 4: Chen EER onto the core driver

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T10 | Layout and draw through the core driver; delete the copies | orchestrator or `typescript-pro` | `src/diagrams/cheneer/{layout,renderer,renderer-edge,cheneer-dot,cheneer-links,cheneer-spacing,cheneer-edge-text,layout-geometry,renderer-svek-result}.ts` | T9b | [x] |

Gate: the snapshot `--engines activity-legacy,cheneer` at 0, and
`npx vitest run tests/oracle/cheneer-dot-parity.test.ts` with every golden EQUAL (66 at planning).

Close: the task contract's batch close.
