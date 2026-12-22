# T1: jar oracles for caller themes

**Context.** A caller theme has never had a jar oracle. `--theme` and `-config` give it one (D8). `oracle-render.sh` passes
both flags through: `scripts/oracle-render.sh <out> --theme sketchy a.puml` was run on 2026-12-22.

**Task.** Author the fixtures and a gate shaped like `class-style.authored.test.ts`.

- One small document per engine (class, object, description, state, activity, sequence, mindmap, json, gantt, timing), with
  the elements a theme colours: a stereotype, a note, a group, a labelled link.
- Each is rendered under `sketchy` (`--theme`), `dark` and `monochrome` (`-config`, D3's lines), and one partial theme
  (`-config`, lines written by hand from `field-map.md`).
- Precedence: the D4 probe (`mode dark`, `<style> arrow { LineColor red }`), `!theme cerulean` under a caller theme, a
  document `skinparam` and a document `<style>` against the same caller field.
- D1's two consequences: a YAML header, an empty block. Also a `@startnwdiag`, which draws under `--theme cerulean`. D7: a `{{ }}` in a note.
- Each row stores its `RenderOptions.theme` value beside the `.puml`, so the gate and the `.cfg` cannot drift.

**Read-set.** `tests/oracle/svg-conformance/class-style.authored.test.ts`; `.claude/memory/new-corpus-tree-trips-two-gates.md`;
`ReadFilterAddConfig.java`; `CliOptions.java:112-128`.

**Interface out.** Row shape `{ slug: string; theme: RenderOptions['theme'] }`, consumed by T2 and T5.

**Acceptance**
- Given the gate, when it runs on today's code, then every row is `ZERO` or `OPEN` with its measured count.
- Given the D4 probe's oracle, then its link strokes are red.
- Given the whole suite, then the routing and refusal gates pass with the new tree.
- Given `!theme sketchy` written in the source, then its own diff count is recorded beside each `sketchy` row: that part of
  the difference is not this mission's.

Observability: N/A. Rollback: Reversible.
