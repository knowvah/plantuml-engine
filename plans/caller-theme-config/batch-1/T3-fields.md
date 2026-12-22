# T3: root and colour fields

**Context.** D2, D4, D6 and [field-map.md](../field-map.md). Nothing calls this code until T5.

**Task.** `src/core/theme-config-fields.ts`: a typed table over every key of `Theme` except `colors.graph` and
`colors.elements`. Each entry is a skinparam key, a style declaration or `'unmapped'`. Use
`satisfies Record<keyof ..., FieldLine>`, so a new `Theme` field without an entry does not compile. Add the value printers
(colour, gradient, number, boolean, font face) and D6's guard.

**Read-set.** `src/core/theme.ts`, `theme-root-fields.ts`, `theme-colors-fields.ts`, `theme-sequence-fields.ts`;
`skinparam-key-handlers-table-{a,c}.ts`; `FromSkinparamToStyle.java:140-275`; `HColorSet.java:78-119`.

**Interface out.** `FieldLine = { skinparam: string } | { style: readonly string[]; property: string } | 'unmapped'`, and
`safeValue(field: string, value: string, warn): string | undefined`. T4 uses both.

**Acceptance**
- Given each mapped scalar field with a sample value, when its line is written in an empty document, then `buildTheme` gives
  that field that value. One table-driven test covers every row.
- Given `colors.border` and `colors.arrow` together, then `root { LineColor }` comes before `arrow { LineColor }`.
- Given `fontFamily: 'x\n!include y'`, then no line is written and `onWarning` gets one message naming `fontFamily`, without
  the value.
- Given a `Gradient` background, then the line parses back to the same two colours and policy.

Observability: N/A. Rollback: Reversible.
