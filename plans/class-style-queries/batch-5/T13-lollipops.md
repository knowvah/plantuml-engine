# T13: lollipops and associations

**Read first:** `EntityImageLollipopInterface.java`, `...Eye1.java`, `...Eye2.java`, `EntityImageAssociation.java`,
`EntityImageAssociationPoint.java`, whole; `renderer-assoc-lollipop.ts`.

**Do:** read each shape's colours, stroke and shadow from T5's functions, on the diagram's builder. An association point
fills with the arrow's `LineColor`. A shadow widens the drawing: check the document size as well as the shape.

## Acceptance
- Given `p_lollipop_assoc`, then it is ZERO, including the width (178).
- Given `skin rose` with a lollipop and an association class, then both match a jar probe.
- Given the snapshot, then mode-1 differences are all toward the jar.

Observability: N/A. Rollback: Reversible (revert the commit).
