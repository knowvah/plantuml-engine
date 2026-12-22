# T10: description, port and state leaves in a class diagram

**Read first:** `GeneralImageBuilder.java:100-215` (which image draws each leaf); `EntityImageDescription.java:100-200`;
`AbstractEntityImageBorder.java`, `EntityImagePort.java`; `EntityImageState.java:80-100`; core
`EntityImageDescriptionStyle.ts` and `EntityImageStateCommon.ts`; `src/diagrams/description/renderer-entity-looks.ts`.

**Do:**
1. Description, circle and usecase leaves: call core `getDescriptionStyles` with `classDiagram` and the entity's builder,
   and read title, stereotype and body from it. This replaces `annotateUSymbolTitleStyles`, the fork exempted in
   `cuca-model-class.test.ts:29`.
2. Ports: the `PORT` query on the diagram's builder.
3. State leaves: `class-state-leaf.ts` reads `style-cascade-class-state-leaf.ts`'s fields. Move it to
   `EntityImageStateCommon`'s queries, as state did, and keep the fields only while state's fallback readers need them (D3).
4. Regenerate the cuca fork pin; it must lose an entry and gain none.

## Acceptance
- Given `p_mixing_desc` and `p_mixing_state`, then they stay ZERO, and `p_mixing_roundcorner` becomes ZERO.
- Given an `actor/`, a `usecase/` and a tagged `component` in a class diagram, then each matches a jar probe.
- Given `cuca-model-class.test.ts`, then `ALLOWED` is empty and the test passes.

Observability: N/A. Rollback: Reversible (revert the commit).
