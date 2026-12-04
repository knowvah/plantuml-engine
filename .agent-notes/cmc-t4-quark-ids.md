## Observation: the jar writes `.` where the plasma joins with the magic separator
- **Context**: cmc T4, projecting class group ids from core quarks under `set separator none`.
- **Finding**: `Quark` builds `qualifiedName` with `plasma.getSeparator()`, which is `Plasma.MAGIC_SEPARATOR` (`\u0001`) under `none` (`Quark.java:61-64`, `Plasma.java:82-86`), and `Cluster.java:338` writes `getQualifiedName()` as `data-qualified-name`. The oracle jar still emits `data-qualified-name="f1.f2"` for `namespace f1 { namespace f2 { class f3 } }` (render `scripts/oracle-render.sh` of that source; also `test-results/dot-cache/unknown/cilibi-66-tasa181/in.svg`).
- **Impact**: an id derived from core `getQualifiedName()` must map `\u0001` to `.` to match the jar's attribute; `groupIdOfQuark` (`src/diagrams/class/class-parse-entities.ts`) does this for groups.
- **Confidence**: High (measured on the oracle); the mechanism inside the jar that produces `.` is not located.

## Observation: refusal gate reads only a 4096-byte golden head
- **Context**: cmc T4, new jar-faithful class refusals on short sources.
- **Finding**: for a source under five lines, `PSystemError.java:260-262` prepends `PSystemWelcome`, so the version banner lands at byte ~5354 and `refusal-coverage-gate.ts` (`HEAD_BYTES = 4096`) classifies the jar as rendering. 52 baseline pins have such goldens; most are pinned `known-gap` for that reason.
- **Impact**: a faithful new refusal on a short source reads as a defect; pin it `known-gap` with this reason (nekote-79-pori818, fegafi-82-xiri255 precedent) unless the gate's classification policy is changed deliberately.
- **Confidence**: High
