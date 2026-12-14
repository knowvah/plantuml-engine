# Batch 1: record and sign the row

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-sign-row.md) | Name the row in DIVERGENCES, sign it in the ledger | inline | `DIVERGENCES.md`, `oracle/accepted-divergences.json`, `planning/next-missions.md` | T0 | [x] |

One task, because the three files state the same facts and must agree.

Close: run the README gates plus `npm run docs:build`, tick this table and the README, journal the counts, commit.
