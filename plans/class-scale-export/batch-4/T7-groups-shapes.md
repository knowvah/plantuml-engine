# T7: groups, icons and foreign leaves without a factor

**Context (D2, D9).** Some of these draw through another engine's 1x code: they divide by the factor, draw, then scale
the string. Since T3 they divide by 1 and scale by 1.

**Writes:** in `src/diagrams/class/`: `class-namespace-{shape,usymbol-shape,folder-outline}.ts`,
`class-empty-package.ts`, `class-visibility-icon.ts`, `class-visibility-icon-shapes.ts`,
`class-group-{looks,extent,title}.ts`, `renderer-usymbol-entity.ts`, `renderer-assoc-lollipop.ts`,
`renderer-entity-port.ts`, `renderer-empty-package-leaf.ts`, `class-state-leaf.ts`, `class-hexagon-leaf.ts`,
`class-leaf-magnetic-border.ts`, `class-cluster-header.ts`, `class-svek-lines.ts`; their tests under
`tests/unit/class/`.

**Read:** `src/core/svg-format.ts:130-165`: `withDeferredFormat` restores the outer state, and an inner `false` would
round inside a deferred draw.

**Rule for each file.** Read it whole. Replace `ScaledTheme` with `Theme`, drop the `k` parameter and `theme.scaleK`
factors, and drop an un-scale and re-scale pair together. A doc comment that explains the factor goes with it; one that
explains a Java mechanism stays.

Two need care:
- `class-state-leaf.ts#renderStateLeaf` and `renderer-usymbol-entity.ts` must draw in the outer deferred scope, with no
  `withDeferredFormat` or `scaleActivityBody` of their own.
- `class-cluster-header.ts` keeps one body (D9). If it keeps the deferred one, the 1x output must not move.

## Acceptance
- Given these files, then none names `scaleK`, `ScaledTheme`, `unscaledTheme` or `scaleActivityBody`.
- Given a scaled class with a state leaf, a USymbol leaf, a lollipop and a node group, then its gate row is at 0. Add
  the state leaf row: no probe holds one.
- Given the snapshot against the batch start, then 0 inputs changed.

Observability: N/A. Rollback: Reversible.
