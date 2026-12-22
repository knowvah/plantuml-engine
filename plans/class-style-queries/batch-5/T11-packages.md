# T11: packages

**Read first:** `svek/Cluster.java:290-320,390-425,680-770,895-905`; `svek/ClusterHeader.java:120-230`;
`EntityImageEmptyPackage.java`; core `Cluster.ts:310-345`, `ClusterHeader.ts:36-100`, `EntityImageEmptyPackage.ts:36-116`,
which already hold these queries; `src/diagrams/description/renderer-cluster.ts` (dsq T6 made the same move).

**Do:**
1. Body: fill, border, stroke, corner and *shadow* from core `Cluster#getStyle`, with the group's own colours first.
2. Header: title and stereotype fonts and alignment from core `ClusterHeader`.
3. An empty package without a symbol reads `EntityImageEmptyPackage`'s query; one with a symbol is an
   `EntityImageDescription` leaf (T10's path).
4. The sizer and the renderer each resolve package corners today: keep one.
5. ELK packages keep their present reads where `MyElkCluster` owns the query (#305, and #325 for description). Do not lift
   the "stereotyped packages" refusal.

## Acceptance
- Given `p_package_tag`, then it is ZERO, with the shadow filter the jar emits.
- Given a tagged empty package, a tagged `node` group and a `<<<name>>>` package, then each matches a jar probe.
- Given `p_elk`, then it stays OPEN at 27 or fewer diffs, with #305 as its reason.

Observability: N/A. Rollback: Reversible (revert the commit).
