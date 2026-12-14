# T1: hold the probes, file the separable findings

Decisions: D9, "Rows that stay open". Nothing under `src/` changes.

## Task

1. File S1 to S5 (D9), one issue per mechanism, after searching the open issues for the upstream class. Read the Java
   first, so that each issue names its mechanism with `file:line`. Use `parity` and the label in D9's table. An issue
   numbered above #136 also needs a `Blocked by #<N>.` line in the body of #136.
2. Copy the 93 cases to `tests/fixtures/include-resolution/<case>/`: `diagram.puml`, its files, and the jar's
   `diagram.svg`. Commit an archive as its tree (`arch.zip.d/`), not as a `.zip`. The probe script writes both.
3. Write `tests/helpers/include-cases.ts`: it reads a case into `{ source, files, jarSvg }`, where `files` maps
   `arch.zip.d/x` to `arch.zip/x`, and it renders the case in one of the three ways. `measurements/measure.mts` is the
   model.
4. Write `tests/integration/include-resolution.test.ts`. Each case has one row for each way:
   - `ZERO`: the jar draws and we are at 0 diffs;
   - `ERROR`: the jar errors and our error page draws. Assert that it drew, never a diff count;
   - `OPEN`: anything else, at its exact count from `measurements/plan-baseline.txt`, with the member issue or the
     S-issue.

   An open row that reaches agreement must fail the gate, so that it is moved. The manifest must equal the directory.
5. Commit: `test(include): hold include resolution in a gate`, footer `Refs: #237`.

## Read-set

- `tests/integration/archimate-includes.test.ts` (a store, a fetcher and the jar's SVG)
- `tests/helpers/authored-render.ts`
- `measurements/{make-probes.py,measure.mts,capture.sh}`

## Interface outputs

`readIncludeCase(name): { source: string; files: Readonly<Record<string, string>>; jarSvg: string }` and
`renderIncludeCase(c, way: 'sync' | 'hosted' | 'async'): Promise<{ svg: string; errorPage: boolean }>`, for T3 to T6.

## Acceptance

- Given the 93 cases, when the gate runs on the base, then 35, 26 and 24 rows are `ZERO` or `ERROR`, and all rows pass.
- Given one `OPEN` count off by one, when the gate runs, then exactly that row fails.
- Given the open issues, when listed, then each D9 mechanism has one, and no twin was filed.

Observability: N/A. Rollback: Reversible.
