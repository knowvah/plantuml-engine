# T9: links as upstream's command builds them

**Context.** `link-entities.ts#newLink` builds the core `Link` from `record.label` only (gaps 5, 6, 7).

**Upstream (pin):** `descdiagram/command/CommandLinkElement.java:314-363` (`Labels`, `LinkArg.build`, `setLinkArrow`,
`setColors`, `applyStyle`, `setStereotype`); `descdiagram/command/Labels.java`;
`command/note/CommandFactoryNoteOnLink.java:143-160, 200-225` (`lines.toDisplay()`).

**Writes:** `src/diagrams/description/link-entities.ts`, `src/diagrams/description/parse-state-notes.ts` (the `note on link`
display); tests in `tests/unit/description/description-model-through-diagram.test.ts`.

**Read:** `src/diagrams/description/link-grammar.ts` (what the AST link keeps);
`plans/state-svek-driver/decision-journal.md` rows 14 and 17 (the same two bugs in state).

## Steps

1. Pass the raw `LABEL` group through the port of `Labels`, so `getLinkArrow()`, the quantifiers and a
   `<<stereotype>>` written as the label come out as upstream's.
2. Pass `classAttributeIconSize() > 0` to `LinkArg.build`, and set the colours, arrow style and stereotype in upstream's
   order.
3. Build the link note's `Display` from its lines (`BlocLines#toDisplay`), not from one joined string.

## Acceptance
- Given `a --> b : text >`, then the core link's label is `text` and its arrow `LinkArrow.DIRECT_NORMAL`.
- Given `a ..> b : <<includes>>`, then the link's label has that text, as `cevuji-49-bile305`'s golden DOT sizes it.
- Given a two-line `note on link`, then its `Display` has two elements.
- Given the five engines, then the snapshot shows 0 diffs.

Observability: N/A. Rollback: Reversible.
