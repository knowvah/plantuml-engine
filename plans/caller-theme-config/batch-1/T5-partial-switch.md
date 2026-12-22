# T5: `Partial<Theme>` uses config lines

**Context.** D4, D5. This is the step that changes what a caller theme does.

**Task.**
1. `configLinesOf` answers T3's and T4's lines for a `Partial<Theme>`, in the field map's order.
2. `build-theme.ts` Stage 4 merges only the unmapped fields of the option. Remove `withCallerTheme` and
   `withClassFieldsForCaller` from it.
3. Write `measurements/partial.{json,txt}` (base colours, sizes, `graph.class*`, by-stereotype maps, state, activity) and
   `measurements/partial-elements.{json,txt}` (the `elements` buckets of each engine), the `.txt` files by hand.
4. Rewrite the tests that pin the old precedence: `tests/integration/index.test.ts:295-340`, and those that render with a
   caller theme (`grep -rln "theme:" tests | xargs grep -l "render(Sync)\?("`).

**Read-set.** `theme-merge.ts`; `build-theme.ts:80-215`; the ruling at the end of #312.

**Acceptance**
- Given the D4 probe and any `Partial<Theme>`, then the links are red.
- Given `colors.border` and a document that sets no line colour, then description, sequence and mindmap draw it, in light and
  dark mode.
- Given a document `skinparam classBackgroundColor red` and a caller `graph.classBackground`, then the class is red.
- Given `sequence.participantGap: 77`, then the participants stand 77 apart, as today.
- Given `theme: {}`, then `equal` against a comment line shows only the self-check's 12 inputs. Today it shows 88: an empty
  caller theme changes 76 documents, 34 of them in `diagram-style-scope`.
- Given both partials, then `equal` shows only explained differences.

Observability: N/A. Rollback: Reversible.
