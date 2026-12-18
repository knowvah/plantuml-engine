# Batch 1: pin the legacy-activity hidden-extent rows

One task, inline. It is eight fixture pairs and one list in one test file, with nothing independent to split.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T1 | 8 `hnh-lap-*` rows with jar oracles, ZERO in the hnh gate | inline | `tests/fixtures/hidden-note-host/hnh-lap-{hide-two,hide-branch,hide-right,hide-partition,hide-bar,hide-start,hide-mid,hidden-link}.{puml,svg}`, `tests/oracle/svg-conformance/hidden-note-host.authored.test.ts` | T0 | [x] |

Spec: [T1-pin-hidden-extent-rows.md](T1-pin-hidden-extent-rows.md). Close the batch with the README gates.

Observability: N/A. Rollback: Reversible.
