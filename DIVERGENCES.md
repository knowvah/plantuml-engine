# Intentional Divergences from Upstream PlantUML

Upstream behavior is preserved by default. Entries here are deliberate
exceptions — places where this port produces different output for a
documented reason. Each entry records what changed, why, and the category
of divergence so reviewers can judge whether to adopt, revert, or escalate.

Categories:
- **clarity** — same information, presented more clearly
- **aesthetic** — visual improvement with no semantic change
- **limitation** — upstream has a known gap; we fill it

---

## General

### Smetana-backed diagram types — laid out by dot-engine, geometry differs (measured: graphviz 2.38 vs modern arithmetic)

**Standing decision (maintainer, 2026-08-09), not a per-case exception.** See
the project README, "Layout: one engine, always", and CLAUDE.md. For the history,
see [Why no Smetana support?](docs-site/guide/why-no-smetana.md).

**Upstream:** uses two layout implementations. Most diagram types shell out to a
real graphviz binary; `@startjson`, `@startyaml`, `@starthcl` (all three via
`jsondiagram/SmetanaForJson.java`), `@startgit` (`gitlog/SmetanaForGit.java`)
and any `!pragma layout smetana` diagram use **Smetana**, its in-JVM Java
transpile of graphviz. None of those shells out, which is why the jar emits no
`svek-N.dot` for them and why they have no DOT-parity gate here.

**This port:** uses `@knowvah/dot-engine` for all layout, including these.

**Reason:** one layout implementation rather than two. Keeping agreement with
both would mean two sets of layout behaviour to reason about, test and fix.
dot-engine is a port of the graphviz C that this project maintains and
publishes, so it is also the one we can change. Smetana is additionally awkward
as a porting target on mechanics: it cannot measure text the way graphviz does,
so `SmetanaForJson` smuggles cell dimensions through a `_dim_` sentinel in the
record label (decoded by `smetana/core/Macro.java#hackInitDimensionFromLabel`) —
behaviour that exists to work around a constraint this port does not have.

**Affects:** edge routing and node spacing on the types above. Diagram
structure, element set, labels, colours and node sizing are unaffected and
remain held to upstream — except `@startgit`'s node sizing: `SmetanaForGit`
draws each box at the engine's own size, read back (`getSize` = `data.width * 72`
× `data.height * 72`, `SmetanaForGit.java:129-134`), so a git box's size follows
the engine (U-BOX and the `\N` label below; accepted by the maintainer 2026-12-31, #136). **Priority on these types is readability first, SVG
fidelity to upstream second** — an ordering that is inverted from every other
diagram type and applies only to this closed set.

**Worked example (A5/T7).** graphviz pads every `shape=record` field — `XPAD`
= 4·GAP = 16 and `YPAD` = 2·GAP = 8 (`graphviz/lib/common/macros.h:27-29`).
Upstream compensates only the `YPAD` half (`SmetanaForJson`'s `colAwidth - 8`),
which is right *for Smetana*, because Smetana does not apply `XPAD`. This port
compensates both, because its engine applies both — verified against the
installed `dot` 15.1.1, which returns byte-identical record geometry for the
same label. Result: same-rank sibling spacing differs from the jar, while
child-to-parent-row alignment measures closer here (mean |Δy| 64.34 vs 73.92
without ports, over 277 edges).


**Measured result (json-family-parity, 2026-10-30).** Every non-conformant
json/yaml/hcl row (json 36, yaml 32, hcl 2) was diagnosed to its mechanism
(`plans/json-family-parity/diagnosis/ledger.md`; D3 proof standard in that
mission's `decisions.md`): our engine INPUT equals the jar's, and dot-engine
equals real `dot -Tdot` 16.1.0 on that input. hcl-yaml-oracle-gap-rows (2026-11-15, #142)
added three more hcl rows by the same proof (table rows `hcl/array-values`,
`hcl/multiple-top-level-blocks`, `hcl/nested-object-value`); the two hcl rows
with an empty container (`hcl/function-call`, `hcl/for-expression-empty-array`)
were ruled on in #187 (2026-11-16): their canvas dw 1 was a port defect, fixed by
porting `LimitFinder#drawRectangle`, which ends an empty block's ink at
`x + w - 1` / `y + h - 1` (`LimitFinder.java:184-188`; empty-block-ink), and
their node delta is the empty-container label item below. The upstream placement arithmetic
(`SmetanaForJson#getPosition` + `Mirror`, `:97-102,158-215`) is now ported
literally (`src/diagrams/json/json-node-position.ts`) — it changed no byte,
because the root is alone in rank 0 so graphviz's bounding box already IS the
jar's `max`. Two port-controlled defects were fixed (`scale` applied at emit;
an empty container's engine size from `calculateDimension`); json-family-followons
(2026-10-30) then moved `scale` onto the chromed block, as `UgDiagram#getExporter`
→ `TextBlockExporter#exportTo` does (`UgDiagram.java:123-131`,
`TextBlockExporter.java:159-177`), so a title scales with the body and
`scale max` reads the titled, margined width. What remains is
graphviz 2.38 (Smetana) vs modern graphviz arithmetic, four named sources:

| source | Smetana (2.38) | graphviz (dot-engine, 16.1.0) | graphviz change |
|---|---|---|---|
| U-REC record size | `record_init` rounds the declared size (`shapes__c.java:1807-1808`, `POINTS`), no field PAD (`:1636-1644`) | unrounded `INCH2PS` (`shapes.c:3688-3689`) | `aee7eda7d` (8.0.4) |
| U-CLIP spline clip | `bezier_clip` keeps the last point OUTSIDE (`splines__c.java:213-220`) | last point INSIDE (`splines.c:136-142`) | `b03040389` (7.0.0) |
| U-ARROW arrow length | 10·0.75 = 7.5 (`arrows__c.java:231-248`) | penwidth-aware ≈ 9.0 (`arrows.c:1190-1227`) | `cfb1cc1a3` (7.0.0) |
| U-NS in-rank position | network-simplex result (tie-sensitive) | same algorithm, different ties | — (D3 only) |

Plus two smaller items, measured and left by ruling: the empty-container
**label** half (the jar sets no label on an empty node, `SmetanaForJson.java:251-252`,
and Smetana sizes the default label as (0,16) with no PAD, `labels__c.java:119-122`,
so the node solves at 15 in-rank × 17; we pass an explicit `''`, and graphviz
gives an empty record field a single space as its text and then PADs it
(`~/git/graphviz/lib/common/shapes.c:3436-3438`), so it solves at 19.75 × 25.5,
as real `dot` 16.1.0 does; the labelless call is worse, the node name plus PAD at
29.5 wide (jfp T4b), and needs a `src/core/` change; only a Smetana-sized
sentinel would close it, which the 2026-08-09 ruling forbids, so it stays closed
without code, #187 ruling 2026-11-16), and 6-dp inch strings in core's
`inches()` (`svek-dot-emit-clusters.ts:33` vs the jar's full-precision
`"" + dim/72`, `SmetanaForJson.java:235-236`; json/kusule + 10 rows by ≤ 1 pt).
Magnitudes (positional ceiling `oracle/goldens/json-family-positional.json`,
max |Δ| node / path / canvas w / canvas h): node |Δ| < 1 px on 49 of 72 aligned rows; in-rank
(U-NS) up to 127 px (json/nofuvo-36-muxe040); the gate is shrink-only.

<details><summary>Row-level table (75 rows)</summary>

| row | residue (node / path / dw / dh) | mechanisms | ledger |
|---|---|---|---|
| hcl/array-values | 0.150 / 1.555 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `hcl-yaml-oracle-gap-rows/decision-journal.md` row 7 |
| hcl/for-expression-empty-array | 1.500 / 1.401 / 0 / 0 | empty-label, U-REC, U-ARROW, U-CLIP | `empty-block-ink/decision-journal.md` row 5 |
| hcl/function-call | 2.375 / 1.025 / 0 / 0 | empty-label, U-REC, U-ARROW, U-CLIP | `empty-block-ink/decision-journal.md` row 5 |
| hcl/jubete-32-sutu417 | 0.800 / 1.923 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| hcl/multiple-top-level-blocks | 0.619 / 1.068 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `hcl-yaml-oracle-gap-rows/decision-journal.md` row 7 |
| hcl/nested-object-value | 0.425 / 1.834 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `hcl-yaml-oracle-gap-rows/decision-journal.md` row 7 |
| hcl/vocago-35-xodu446 | 0.525 / 1.476 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| json/bavize-88-jumu158 | 0.225 / 1.938 / 0 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/bogiku-88-nano204 | 4.375 / 6.233 / 3 / 0 | M4, U-REC, U-NS | `json-large.md` |
| json/cilemo-38-fafi313 | 17.058 / 17.058 / 3 / 0 | U-REC, U-NS | `json-large.md` |
| json/civofu-04-loku952 | 47.102 / 47.102 / 0 / 34 | U-REC, U-NS | `json-large.md` |
| json/conigu-03-cuzu022 | 0.025 / 1.308 / 0 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/debako-68-sice023 | 4.444 / 6.302 / 0 / 0 | M4, U-REC, U-NS | `json-large.md` |
| json/derele-19-poni229 | 0.112 / 1.826 / 0 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/devime-19-toze896 | 1.190 / 4.300 / 1 / 0 | U-REC, U-NS | `json-large.md` |
| json/dometa-86-jepe218 | 4.444 / 6.302 / 0 / 0 | M4, U-REC, U-NS | `json-large.md` |
| json/gagebi-92-vere937 | 0.720 / 1.980 / 1 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/gavomi-49-koco364 | 0.287 / 1.512 / 0 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/gejena-99-veme626 | 12.000 / 12.000 / 1 / 0 | U-REC, U-NS | `json-large.md` |
| json/gibego-39-pelu609 | 12.000 / 16.586 / 1 / 0 | U-REC, U-NS | `json-large.md` |
| json/jaramo-16-doxa994 | 0.450 / 1.860 / 0 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/jekaju-28-gulo479 | 0.556 / 2.032 / 0 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/jidata-48-kire666 | 4.375 / 6.308 / 2 / 4 | M4, U-REC, U-NS | `json-large.md` |
| json/json-escaped | 0.556 / 2.032 / 0 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/kicati-76-guvi771 | 4.444 / 6.302 / 0 / 0 | M4, U-REC, U-NS | `json-large.md` |
| json/kidoki-70-fala224 | 78.000 / 80.711 / 1 / 0 | M4, U-REC, U-NS | `json-large.md` |
| json/kusule-69-jada088 | 1.000 / 1.021 / 1 / 1 | M4, U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/letada-23-sisi815 | 4.444 / 6.302 / 0 / 0 | M4, U-REC, U-NS | `json-large.md` |
| json/moseba-10-naza079 | 0.675 / 1.875 / 1 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/mudumo-73-foli040 | 0.725 / 2.369 / 1 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/najixi-88-javo178 | 0.513 / 1.462 / 0 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/nanegu-88-boba399 | 0.450 / 1.272 / 0 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/nofuvo-36-muxe040 | 127.000 / 127.000 / 1 / 0 | U-REC, U-NS | `json-large.md` |
| json/noleta-28-nutu456 | 0.275 / 1.705 / 0 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/nopoku-31-cisi925 | 94.000 / 94.000 / 1 / 0 | M4, U-REC, U-NS | `json-large.md` |
| json/nuviro-48-sice969 | 0.112 / 1.826 / 0 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/pijume-87-gufu868 | 0.287 / 1.705 / 0 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/sevaji-38-xita618 | 4.444 / 6.302 / 0 / 0 | M4, U-REC, U-NS | `json-large.md` |
| json/timafu-94-bixe774 | unaligned (structural ceiling) | U-REC, U-NS | `json-large.md` |
| json/tivuru-65-vezu313 | 0.187 / 3.438 / 0 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| json/vogeku-38-soxe333 | 4.444 / 6.302 / 0 / 0 | M4, U-REC, U-NS | `json-large.md` |
| json/zasitu-09-lise302 | 4.375 / 6.145 / 3 / 0 | U-REC, U-NS | `json-large.md` |
| json/zevaka-35-zova441 | 0.838 / 2.156 / 1 / 0 | U-REC, U-CLIP, U-ARROW | `json-subpixel.md` |
| yaml/YAML-attribute-hierarchy | 0.654 / 1.742 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/YAML-list-key-value-pair | 0.451 / 1.011 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/YAML-space-indent | 0.750 / 2.146 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/bafemu-96-luji978 | 0.000 / 0.000 / 0 / 0 | U-REC, U-NS, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/gabalo-23-tefe408 | 0.413 / 2.152 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/gatuva-87-futo104 | 0.494 / 1.986 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/gobavi-45-guna544 | 0.451 / 1.011 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/jozapu-14-datu953 | 0.000 / 0.000 / 0 / 0 | U-REC, U-NS, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/jukejo-54-pope427 | 0.413 / 2.152 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/ketunu-15-poli031 | 0.151 / 1.274 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/kotize-70-nuze855 | 0.207 / 1.930 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/lelofi-17-cafo004 | 0.207 / 1.930 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/lipoka-75-rigo326 | 0.494 / 1.986 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/litife-43-novo083 | 0.237 / 1.410 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/medosa-24-jugi124 | 0.750 / 1.302 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/mudeno-46-rado553 | 0.263 / 1.277 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/najoba-05-nino350 | unaligned (structural ceiling) | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/nuzaje-74-kenu009 | 1.475 / 2.820 / 2 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/polela-38-mopu631 | 0.207 / 1.930 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/poxedu-72-bite327 | 0.413 / 2.021 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/sozafu-05-xeka661 | 0.088 / 1.534 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/sudabi-56-dedu341 | 0.737 / 1.409 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/tadari-70-nare798 | unaligned (structural ceiling) | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/vaceci-80-lezo436 | 1.100 / 2.583 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/vapoda-87-piku740 | 1.000 / 1.986 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/vugalo-43-mose807 | 0.713 / 0.829 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/xacali-26-mazu431 | 0.400 / 1.433 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/xofilu-53-tazi162 | 0.750 / 2.146 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/xubife-72-runi076 | 0.470 / 1.720 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/zebapi-77-zasu051 | 0.869 / 0.910 / 0 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/zeduse-06-fidi174 | 0.654 / 1.742 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |
| yaml/zomime-61-sase339 | 0.087 / 1.505 / 1 / 0 | U-REC, U-ARROW, U-CLIP | `yaml-hcl.md` |

</details>

`unknown/jubete-32-sutu417` and `unknown/vocago-35-xodu446` are the rows `hcl/jubete-32-sutu417` and
`hcl/vocago-35-xodu446` above, filed a second time under `unknown`: byte-identical `in.puml` and `in.svg` (`cmp`,
2026-11-06) and the same survey `maxDelta` (1.923, 1.476), so the same Smetana delta (U-REC, U-ARROW, U-CLIP)
names them (#119).

`yaml/YAML-list-key-value-pair-0`, `yaml/YAML-space-indent-0`, `yaml/YAML-attribute-hierarchy-0` and
`yaml/YAML-attribute-hierarchy-1` are the rows `yaml/YAML-list-key-value-pair`, `yaml/YAML-space-indent`,
`yaml/YAML-attribute-hierarchy` and `yaml/vaceci-80-lezo436` above, filed again by `classify-corpus.ts`'s per-block
split (#109, #142). Their `in.svg` is byte-identical to the named row's (`cmp`, 2026-11-15), and so is their `in.puml`,
except that `-attribute-hierarchy-0` holds only the first `@startyaml` block of `YAML-attribute-hierarchy`, which is
the block that row's oracle draws. Our render of each pair is byte-identical too (`renderFixtureJson`, deterministic
measurer), and so is the residue (0.451 / 1.011 / 1 / 0, 0.750 / 2.146 / 1 / 0, 0.654 / 1.742 / 1 / 0,
1.100 / 2.583 / 1 / 0). The same Smetana delta (U-REC, U-ARROW, U-CLIP) therefore names them
(`hcl-yaml-oracle-gap-rows/decision-journal.md` row 8).

`authored:json/empty-nested` (`tests/fixtures/json/empty-nested.puml`, `{"o": {}, "a": [], "n": {"x": {}}}`) is an
authored row, so it is named here and not in the table. Its elements, labels, colours and structure equal the jar's;
its residue is 9.375 / 9.901 / 1 / 9 (node / path / canvas w / canvas h). The parts were measured by emulating
Smetana's inputs, alone and combined (`empty-block-ink/decision-journal.md` row 6):
- **Node 9.375, canvas h 9:** the empty-container label item above, three times over (`o`, `a` and `x`). Each empty
  record solves at 19.75 in-rank against Smetana's 15, and `o` and `a` stack in one rank, so the root re-centres on a
  taller rank. With the empty nodes at Smetana's 15 × 17 the residue falls to 1.000 / 2.030 / 1 / 1.
- **Canvas w 1:** U-REC. Emulating Smetana's rounded record size takes it to 0.
- **Path:** the node delta, plus U-ARROW (Smetana's arrow length takes 9.901 to 9.392). What is left of the path delta
  looks like U-CLIP, which was not emulated.
- **Not isolated:** with the empty nodes at Smetana's size, its record rounding and its arrow length all applied,
  1.000 / 1.078 / 0 / 1 is left. The `n` node and the canvas height are still 1 px short in y, and the empty blocks'
  `rect/@x` is 97 against 97.5. That last 1 px was not isolated to a source.

The residue was measured on 2026-12-13 at `739c199a7` with
`npx tsx plans/json-family-followons/tools/residue.mts json empty-nested --authored`. The emulations date from
2026-11-21. Their probe tree was not kept, so the journal row is their only record.

The maintainer accepted these deltas on 2026-11-23 (#229) as the Smetana family of the 2026-08-09 ruling, the last 1 px
included. The row is signed as `authored-json/empty-nested` in `oracle/accepted-divergences.json`, and its positional
ceiling stays shrink-only.

**`@startgit` (git-engine-port, 2026-11-11).** `src/diagrams/git/` ports `gitlog/` file for file and lays out
through dot-engine with `SmetanaForGit`'s graph, attribute for attribute (`ranksep=0.35`; `shape=box`,
`height`/`width` = `getBigDim`/72, no `fixedsize`, no `label`; edges `arrowsize=.7`). Proof per row in
`plans/git-engine-port/diagnosis/` (json-family-parity D3 standard): our DOT equals a hand trace of
`SmetanaForGit#initGraph`, and dot-engine equals real `dot -Tdot` 16.1.0 on it (every coordinate within dot's own
printed precision, 11 184 values on figagi). Real `dot` given the JAR's box sizes on the same graph reproduces the
jar's node x and curve piece counts on every drawn fixture and on juzane/mebafo, so the residue is the box size plus
U-ARROW / U-CLIP; on lagapi/figagi it adds U-NS. One source beyond the json four, and the json label item in its git
form:

| source | Smetana (2.38) | graphviz (dot-engine, 16.1.0) | graphviz change |
|---|---|---|---|
| U-BOX box size (the `poly_init` analog of U-REC) | `width = POINTS(ND_width(n))`, rounded (`shapes__c.java:253-254`, `Macro.java:1560-1562`): the jar draws 119 for a declared 119.3125 | unrounded `INCH2PS` (`shapes.c:1975-1976`) | `2b255ca79` (8.0.4) |
| `\N` label (git sets no label, both sides) | `storeline` never measures: (0, 16) + `PAD` → a 16 × 24 minimum (`labels__c.java:117-122`, `shapes__c.java:290`) | the node name `N<num>` measured + `PAD` → 32.5 × 24.5 for `N0` (`labels.c:26-42`, `shapes.c:2006-2008`) | — |

Effects: every comment-less box is 24.5 tall here and 24 in the jar (0.5 per rank in `svg/@height`); a name narrower
than about 24.5 pt (1-2 characters, the authored probes' `a1`/`r0`, no corpus row) gets the 32.5 minimum width.
Three rows have curves whose cubic-piece count differs, so they read `diverged` in the survey, not
`structural-match` (json's "unaligned" precedent): `authored/cov-long-chain-after-merge` (the `\N` width moves a
2-rank edge's virtual node off the straight line that 2.38's routing collapses to one cubic; at jar sizes real dot
emits the jar's single cubic), and `unknown/lagapi-44-lemu042` (1 path) / `unknown/figagi-40-mila236` (9 of 10
paths; the 10th is the sizing case) by U-NS routing. Upstream rows reachable only through the jar's crash page — modern
git's `* /` octopus lines and a commit directly above `*-.` — are error pairs, not divergences.

<details><summary>git row-level table (50 rows: residue node / path / dw / dh)</summary>

| row | residue (node / path / dw / dh) | mechanisms | ledger |
|---|---|---|---|
| authored/cov-bad-grid | 13.750 / 0.000 / 19 / 0 | U-BOX, `\N` label | `authored.md` |
| authored/cov-blank-lines | 13.750 / 0.000 / 19 / 0 | U-BOX, `\N` label | `authored.md` |
| authored/cov-chain-four | 1.000 / 1.101 / 0 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-chain-six | 16.500 / 8.827 / 16 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-chain-two | 1.000 / 0.625 / 0 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-comment-empty | 11.500 / 4.048 / 7 / 0 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-comment-folded | 12.500 / 4.318 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-comment-in-message | 11.500 / 1.548 / 2 / 0 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-comment-not-top | 11.500 / 4.220 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-comment-paren-before | 11.500 / 0.876 / 1 / 0 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-comment-tag | 11.500 / 0.876 / 1 / 0 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-comment-two-groups | 11.500 / 1.548 / 2 / 0 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-comment-unclosed | 11.500 / 4.220 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-creole-comment | 11.500 / 3.548 / 6 / 0 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-creole-name | 11.500 / 0.673 / 0 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-creole-unicode | 11.500 / 0.876 / 0 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-crossing | 11.750 / 10.782 / 13 / 2 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-dash-merge | 11.500 / 7.117 / 11 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-duplicate-name | 11.500 / 9.271 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-ellipsis | 13.750 / 0.000 / 19 / 0 | U-BOX, `\N` label | `authored.md` |
| authored/cov-fold-octopus | 2.000 / 2.343 / 0 / 2 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-indent | 11.500 / 4.220 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-indent-shift | 21.750 / 0.000 / 27 / 0 | U-BOX, `\N` label | `authored.md` |
| authored/cov-long-chain-after-merge | 12.500 / 11.652 (+1 unaligned paths) / 11 / 2 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-long-name | 11.500 / 0.657 / 1 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-merge-simple | 16.250 / 15.040 / 20 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-no-message | 11.500 / 4.220 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-octopus | 20.250 / 18.101 / 24 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-octopus-3 | 1.500 / 2.211 / 0 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-octopus-4 | 1.500 / 2.359 / 1 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-octopus-5 | 1.500 / 1.921 / 2 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-octopus-dashes | 11.500 / 6.919 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-one | 0.500 / 0.000 / 0 / 0 | U-BOX, `\N` label | `authored.md` |
| authored/cov-option-handwritten | polygons (handwritten) | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-pragma-dark | 11.500 / 4.220 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-preproc-var | 11.500 / 4.220 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-rule-162 | 8.500 / 4.220 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-scale | 11.500 / 4.220 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-scale-200 | 67.500 / 67.121 / 0 / 67 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-skinparam | 11.500 / 4.220 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-style | 11.500 / 4.220 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-theme | 11.500 / 4.220 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-title | 11.500 / 4.220 / 7 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-two-tops | 11.750 / 10.782 / 15 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-underscore | 11.500 / 10.720 / 12 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| authored/cov-unicode | 11.500 / 2.220 / 3 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `authored.md` |
| unknown/figagi-40-mila236 | 215.000 / 216.427 (+10 unaligned paths) / 92 / 80 | U-NS, U-BOX, `\N` label, U-ARROW, U-CLIP | `unknown-figagi-40-mila236.md` |
| unknown/juzane-95-fose365 | 0.750 / 1.848 / 0 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `unknown-juzane-95-fose365.md` |
| unknown/lagapi-44-lemu042 | 61.188 / 65.768 (+1 unaligned paths) / 2 / 5 | U-NS, U-BOX, `\N` label, U-ARROW, U-CLIP | `unknown-lagapi-44-lemu042.md` |
| unknown/mebafo-26-fupu096 | 1.359 / 3.881 / 1 / 1 | U-BOX, `\N` label, U-ARROW, U-CLIP | `unknown-mebafo-26-fupu096.md` |

</details>

**Category:** limitation (one engine, by choice).

---

### `!pragma layout smetana|vizjs` — always laid out with graphviz

**Upstream:** `!pragma layout` selects the layout engine. `smetana` uses
PlantUML's in-JVM engine (`sdot/`, driving the transpiled `gen/lib/dotgen/`);
`vizjs` uses Viz.js; the default shells out to the graphviz `dot` binary.

**This port:** the pragma is accepted and **ignored** — every graph diagram is
laid out with `@knowvah/dot-engine`. We do not implement smetana or vizjs as
distinct engines, and we do not conform to their output.

**Measured consequence (2026-08-08):** "we do not conform to their output"
has a sub-pixel price, now quantified — see *Edge geometry follows modern
graphviz* below. It also explains why the conformance harness's 0.01pt
tolerance is load-bearing rather than arbitrary.

**Why (maintainer decision, 2026-07-12):** all three are *the same algorithm*.
Smetana is a mechanical Java transpile of graphviz 2.38 (`gen/lib/dotgen/` —
`acyclic__c.java`, `mincross__c.java`, `dotsplines__c.java` are line-for-line
transpiles of `acyclic.c`, `mincross.c`, `dotsplines.c`). Viz.js is graphviz
compiled to JS via Emscripten. `@knowvah/dot-engine` is a faithful TypeScript
port of the same graphviz source. Conforming to Smetana's *output* would mean faithfully
reproducing the divergences its transpilation introduced — porting the bugs of
a copy rather than the behavior of the original. Real graphviz is the correct
oracle, and it is the one we already match.

**Testing consequence (DONE 2026-07-13, mission G0):** the corpus fixtures carrying
`!pragma layout smetana|vizjs` are re-captured **with the pragma stripped**, so
the jar shells out to real graphviz and emits the `svek-N.dot` our DOT oracle
needs. This *removes* them from the oracle-blind bucket (the jar dumps no svek
DOT on the smetana/vizjs paths) and brings them under the normal DOT + SVG
conformance bars, rather than silently excluding them from the denominator.
*Executed in mission G0 (`plans/g0-limitfinder/`): 42 fixtures re-captured,
41 arrived DOT-EQUAL and 39 are pinned in ratchet goldens; the DOT gate
baseline is now component 253/262, usecase 84/90, class 708/708, object
78/80, state 266/267 with oracle-blind reduced to the elk residue.*

**Legacy activity (2026-11-09, laep):** the authored fixture
`tests/fixtures/activity-legacy/pragma-smetana` (16 diffs, height 174 against
the jar's 180) is this entry's delta on the legacy activity engine
(`CucaDiagram.java:478-479`); it is recorded, not chased.

**Rows, ddd-T5e (2026-11-04):** `unknown/zomoba-18`, `unknown/revezi-19` keep the
pragma in their oracle. Geometry is the ruling's delta (`zomoba-18` canvas 303x178
against 262x161). Their node order is mirrored
(`CucaDiagramFileMakerSmetana.java:283,589,636`). Two structural residues sit on
Smetana's own edge, not chased: `SmetanaEdge` writes no path `id`, and it draws
some extremities before the path.

`revezi-19` has one more (#136, 2026-12-31): Smetana routes the link of the note on `RoleAction` as two Bézier
segments, so the jar draws it as an ordinary dashed link and the note without a pointer (`SmetanaEdge.java:428-431`,
`CucaDiagramFileMakerSmetana.java:289-290`). Graphviz gives one segment, so ours is the pointer of the note, by the
same rule (`svek-edge-line.ts#isOpalisable`). It follows from the route, but it changes the elements, so the ruling does
not cover it: the maintainer signed the row (2026-12-31).

**Category:** limitation (upstream's alternate engines are redundant copies of
the one we implement).

**See also:** `!pragma layout elk`, below — supported through `ElkBackend`
since 2026-10-11 (cdd8). It is not a graphviz copy and is not covered by this
entry.

**Ledgered rows (cdd7 D8, 2026-09-30; updated cdd8 T0b, 2026-10-11):** five
unknown-tree fixtures had been captured *with* the pragma (before the G0
re-capture), so the jar never shelled out to graphviz. cdd8 T0b re-captured
them with the pragma stripped (`scripts/capture-oracle-cache.ts` now applies
`stripLayoutPragma`): `vakovo-25-licu237`, `fakone-16-boro774`,
`japode-92-famo984` and `tikiti-02-bagu049` are conformant and pinned, and
`xagomi-49-caki729` became conformant once the class svek hexagon was ported
(cdd8 T1e); their acceptances are retired. Three entries still carry the
ruling one level down: `svg-unknown/gubeca-19-lemu434`,
`svg-unknown/jixibu-01-xave465` and `svg-class/vanadi-41-geru001` (cogr D4,
2026-11-14) embed a `{{yaml}}` diagram whose 1 px `<image>` size delta is the
nested JsonDiagram's Smetana geometry (cdd6 journal row 73; vanadi: the
child-table x 128.237 vs 128, `image/@width` 184 vs 183, every text equal).
None of these entries changes a bar: the survey and census keep printing the
rows' real verdicts.

### ~~`!pragma layout elk` — not supported~~ — RETIRED (cdd8, 2026-10-11)

ELK is supported through the swappable `ElkBackend` (`src/core/elk/`), which
mirrors upstream's own `net/sourceforge/plantuml/elk/proxy/` layer, and the
cuca-level maker is a 1:1 port of `CucaDiagramFileMakerElk`, `MyElkDrawing`,
`MyElkCluster` and `MyElkEdge`. The backend is `@knowvah/elk-engine` 1.2.3,
a TypeScript port of ELK, driven synchronously through its object model the
way upstream's proxy layer drives ELK (eeb, ruling 2026-11-24, #265). The jar
bundles ELK 0.12.2; elk-engine ports ELK `8bca22f4`, which lacks three
layered/core commits (#1230 inside-self-loop port order, #1245 graph
wrapping) behind options PlantUML never sets. All 93 ELK fixtures render
byte-identical to elkjs 0.12.2, the previous backend and the jar's ELK
release (`plans/elk-engine-backend/measurements/ab-report.md`), so the jar's
ELK geometry is a target like graphviz's. `renderSync` needs `options.elk`
(`await loadElk()`, exported) and throws without it; `render()` lazy-loads
elk-engine only for a diagram carrying the pragma, and it needs no worker.
ELK is a different algorithm with a different drawing path (straight `ULine`
sections, not splines), so it is ported rather than deferred to dot-engine.
License note: elk-engine is EPL-2.0 and stays an external runtime dependency,
imported, never inlined, as dot-engine (EPL-2.0) is (ADR-002).


### External `!import` / `!include` deferred (scope) — UPDATED, see below

**Upstream:** `!include`/`!import` resolve local files, URLs, and the
PlantUML stdlib inline during preprocessing.

**This port (updated — see the two sections below):** `!include` and
`!import` resolve a path as the jar does, in an include store that the host or
`prepareIncludeStore()`/`options.fetcher` fills (`src/core/include-resolver.ts`,
`docs-site/guide/api.md`'s "include-resolver seam"). A url is gated by
`RenderOptions.securityProfile`. PlantUML's bundled stdlib
(`!include <bundle/thing>`) resolves once a host supplies bundle data —
mission SI5b, see "`!include <bundle/thing>` is a typed error, not a silent
skip" below; this library still vendors no stdlib content itself. The
**default fetcher still reads no files** — a Node host supplies its own
`options.fetcher` reading from `node:fs` for that. The
`!procedure`/`!function` macro family (TIM subsystem) is in scope and
being ported.

**Reason:** scope control for v1.0; the design question (how a JS/TS
consumer supplies includable sources) deserved its own decision rather
than an implicit port — SI5a (URL includes) and SI5b (stdlib) are that
decision, landed.

---

### ~~`mainframe <label>` — rendered via a ported `BigFrame` (CDD T34); non-class engines carry a sizing residual~~ — RETIRED (lgm-T1a/T1c, 2026-10-08)

Every engine now sizes the frame as the jar does. `UgDiagram#getExporter` (`UgDiagram.java:124-128`) composes chrome around the margin-less block and `TextBlockExporter` adds the document margin after (`core/TextBlockExporter.java:159-203`); `core/document-margin.ts` + `core/annotations/chrome-export.ts#applyExportedChrome` apply that order once. The frame is sized from the block's `LimitFinder` ink (`BigFrame.java:77-91`, `DiagramChromeFactory.java:332-337`; `core/annotations/body-ink.ts`, mindmap `RenderFragment.frameInk`). Under a frame `decorateWithFrame` never runs `SvekResult.java:130-135`'s `moveDelta`, so state and description draw the raw svek frame (`core/titled-text-block-export.ts`, `description/description-svek-pass.ts#placePass`). Pinned by `tests/oracle/svg-conformance/lgm-t1a-mainframe.test.ts` and `lgm-t1c-svek-chrome.test.ts`. Residual: `sequence/decace-28-majo724`'s frame is 1 px narrow because its `note left` is 1 px narrow — a sequence-note mechanism, not the frame.

### ~~Default element skin — grey (`#F1F1F1`), not legacy yellow (`#FEFECE`)~~ — RETIRED (unwind-U4, 2026-10-08)

Not a divergence: the pinned jar draws `#F1F1F1`/`#181818` elements and a `#FEFFDD` note (`plantuml.skin:2-3,16-17,324`); pinned by `tests/oracle/svg-conformance/unwind-u4-skin.test.ts`.

### LaTeX rendering engine — KaTeX, not JLaTeXMath (permanent)

**Signed by the maintainer 2026-12-31 (#136):** a source with a formula is accepted where nothing differs but the
formula, and the places and sizes that follow from it. `tests/oracle/svg-conformance/accepted-structure.ts` checks that
on each row. It does not cover the background of a formula (`<back:gray><latex>…`): the jar paints a rectangle behind
it (`ScientificEquationSafe.java:129-133`) and we do not, which no library forces (#468). Open rows: `gevozu-46-sasu860`,
`kezodo-14-pume985`, `sunuju-01-pote718`, `vimulo-11-buni641`.

**Upstream:** a `<latex>expr</latex>` creole tag is rendered by JLaTeXMath
(a Java library). Up to the 2026-11 re-pin the jar embedded that library's
output as an image; since a720bdd it draws the glyphs as paths (update
below).

**This port:** the same tag renders through KaTeX (`src/core/latex.ts`,
`renderLatexAsImage` — mission E2r L2). The element structure (an image
atom in the text flow, positioned and sized like the jar's) is conformant;
the image bytes and exact glyph metrics never will be, because the two
typesetting engines rasterize differently.

**Correction, 2026-10-11 (cdd8 T1d) — the oracles are JLaTeXMath now.** The
2026-09-02 finding that every latex oracle was a monospace rollback
(`ScientificEquationSafe#getRollback()`) predates `scripts/oracle-render.sh`
putting Batik on the classpath. Decoding all 537 latex/math `<image>`
payloads across the 40 fixtures that carry `<latex>`/`<math>`: **519 are
JLaTeXMath (Batik) SVG and 18 are rollbacks** (cunotu 1, kebadi 1, marese 7,
pecafo 3, roxita 1, rozesu 3, vocalo 1, xanuke 1). **Sizing rule (cdd8 D6):**
the image is sized by JLaTeXMath's TeXIcon rule — `TeXIconBuilder.java:64-70`
(`STYLE_DISPLAY`, size 20, insets 1, widened by `TeXIcon.java:141-157`) and
`TeXIcon.java:195,210` — over a box built with JLaTeXMath 1.0.7's rules from
KaTeX's parse tree and Computer Modern metrics (`src/core/latex-metrics/`);
every `<latex>` formula in the corpus sizes exactly; `array`/matrix nodes are
sized by `MatrixAtom`'s rules since sdd3 (D6, T7a: `hsep`/`semihsep` column
separators, row maxima, `vsep`, axis centring, decompiled from the 1.0.7
jar — mefeke-43's 150×56 derives, nothing fitted). **Signed D11.3 residues:
none.** The library-forced candidates (KaTeX has no text kern pairs and
collapses text-mode spaces, e.g. `\text{mod}` −1 px) occur in no fixture that
renders today.

**Update, 2026-11-20 (oracle re-pin to a720bdd) — the jar draws formulas as
glyph outlines.** Upstream `aa79d2d80ee` vendored JLaTeXMath 1.0.7 and draws
every formula (`@startmath`, `@startlatex`, `<math>`, `<latex>`) straight on
the UGraphic: each TeX glyph is a `<path>` whose outline comes from
`glyphs.bin`, the TeX fonts' outlines, and the Batik `<image>` is gone. This
port keeps the KaTeX `<image>` described above, so a formula-bearing row now
differs in element structure as well as bytes (about 29 corpus rows, among
them `component/gevozu-46`, `sunuju-01`, `vimulo-11`, `state/corumi-91`,
`gupeto-19`, `sequence/mefeke-43`, `mindmap/fovule`, `gukofo` and the activity
`<latex>` rows named below). Two libraries force it: KaTeX lays out with font
glyphs and has no glyph-outline output, and the outlines are JLaTeXMath's,
GPL v2 or later. Upstream's MIT edition does not carry JLaTeXMath at all: its
license-variant build drops `org/scilab/` from every variant but GPL
(`license-variants/build-logic/src/main/kotlin/plantuml.license-variant.gradle.kts:81-85`).
The sizing rule above (TeXIcon over a JLaTeXMath box) still governs where the
formula sits. Accepted by the maintainer on 2026-11-20 ("I accept the
divergence for the Latex stuff").

**Category:** permanent, maintainer-approved (2026-07-15: "100% right on
the latex decision"; 2026-11-20 for the glyph-outline drawing).

**Rationale:** JLaTeXMath is a Java library with no JS port; KaTeX is the
ecosystem-standard equivalent and keeps the library browser-pure (no JVM,
no server round-trip). Structural conformance is asserted; byte
conformance is permanently out of scope for latex-bearing fixtures
(`component/sunuju-01-pote718`, `component/vimulo-11-buni641` carry this
entry in the census accounting).

**Affects:** any diagram using `<latex>` (or `<math>`) creole tags. The
`<math>` half has its own instances, named here because they were previously
carried as undifferentiated work items: `state/corumi-91-mizo869` and
`state/gupeto-19-mesa256` both label a state with
`<math>S<=1/(F+(1-F)/N)</math>` and both pinned at an identical 1.106597 in
`oracle/goldens/state/size-backlog.json` — one shared inherent cause, not two
defects.

**Correction, 2026-09-02 — that 1.106597 was never this divergence.** When the
pin was taken, `CommandCreoleMath` did not exist in this port, so
`<math>S<=1/(F+(1-F)/N)</math>` measured as 33 characters of literal,
tag-inclusive TEXT: `measure(that string, 14pt).width` = 206.675, `+20`
margins = 226.675px = 3.148in, less the jar's 2.041667in = **1.106597
exactly**. The pin recorded a missing creole command, not a typesetting
divergence. `CommandCreoleMath` is ported now and both entries fell to
0.305555, whose residual IS this divergence. They are shrink-only pins for non-regression, excluded from that
suite's conformant denominator.

This is also the one exclusion from the S1L description size-`conformant`
denominator:
`gevozu-46-sasu860` and `sunuju-01-pote718` carry a ~4.67in node-size delta
because the math label is sized by KaTeX, not JLaTeXMath. They remain pinned
(shrink-only) in `oracle/goldens/description/size-backlog.json` for
non-regression but are excluded from the reported conformant percentage
(`plans/s1l-leaf-sizing/ledger.md`). Every other non-conformant description
fixture is a portable gap tracked by a sub-mission, not a divergence.

---

## Output format

**Activity rows named here (aar-T5c, 2026-11-06, D5).** Every remaining diff of these three corpus rows follows from
the `<latex>` image's size alone: the image `width`/`height`, the box around it (image + the activity padding), and
every x/y the wider or taller box shifts; no padding, font or structure diff remains.
`bigobe-53-denu394` (16; image 170×51 vs the jar's 153×47), `xexuxu-81-kuni702` (16; 531.25×159.375 vs
478.125×146.875), `xuzovi-55-doze473` (16; 680×204 vs 612×188). Two other `<latex>` rows are NOT named here because
their diffs did not follow from image size: `pedulu-06-xomo122` (a 2 px y offset with identical image sizes) and
`cepivu-60-lobe416` (our image was an 8×8 error box for `set $x = \sqrt{y+z}$ and $i = 1$`, which JLaTeXMath
typesets). Both were port defects and are conformant since aar-T6a: an image-only label leaves no compression slot
(`SlotFinder.java:84-109`), and JLaTeXMath skips a `$` in a formula's default math mode.

### ~~SVG comments cannot be closed early — security-forced~~ — RETIRED (re-pin to 1b659af4e, 2026-12-14)

Upstream fixed `XmlWriter#comment` the same way (`aa7cd64b5`, plantuml/plantuml#3098): the `--` replacement repeats until none is left (`XmlWriter.java:114-130`). `escapeComment` (`src/core/svg-format.ts`) is now what the jar does, and `tests/fixtures/repin-1b659af4e/conformant/nonreg__svg-comment-dashes__*` hold it to the jar.

### SVG emission tracks upstream's reduced form (0.2.0) — no longer a divergence

**Status:** resolved — this entry exists so a reader of the old output does
not assume it is still current.

Before 0.2.0 this port emitted a more verbose SVG than upstream: 4-decimal
coordinates, always-six-digit hex colors, `font-family` and `lengthAdjust`
repeated on every `<text>`, `stroke-width` emitted even beside
`stroke="none"`, and `textLength` on single-character text. That was not a
deliberate choice — it predated upstream's two "⚗️ reduce SVG output size"
commits (`ba68279df92`, `4f3a0dcc63b`), which this port had not yet taken.

Those six rules are now ported into **both** of this port's SVG emitters,
and the 450 conformance goldens are re-captured from the pinned jar.
Emitted SVG shrank 7.4% across the pinned corpus (1,477,458 → 1,368,743
bytes). **This direction is convergence, not divergence** — output now
matches upstream more closely than it did.

Consumer impact: no API change, but the bytes differ. Anyone
byte-comparing or snapshotting this library's SVG must re-baseline. See
`CHANGELOG.md` for the full rule list.

### ~~Edge geometry carries more precision than the jar's, because the jar reads graphviz as text~~ — RETIRED (lgm-T0b, 2026-10-08)

Filed 2026-08-13 as accepted/permanent: the jar parses `dot -Tsvg` text (`svek/DotStringFactory.java:370-437`, `SvekEdge.java:618-637`), which prints every coordinate through `gvprintdouble` (`%.02f`, `lib/gvc/gvdevice.c:513-528`). cdd3-T-D3 (2026-09-26) ported that read at the one seam (`src/core/graph-layout-svek-read.ts`, defaulted for every caller at `graph-layout.ts#layoutGraph`): ties-to-even 2-dp rounding, the `|v| < 0.005` zero band, `YDelta(fullHeight)`, node/cluster/edge/label reads; lgm-T0b added the cluster-title read. Nothing is library-forced: fed the jar's own `svek-N.dot` (1698 cached dots), `@knowvah/dot-engine`'s `-Tsvg` text carries the same read values as real `dot -Tsvg` 16.1.0 on all but 11, which differ in the engine's edge routing, not in printing (filed as `docs/graphviz-issues/28-35`). `bipudo-23-xavu432` and three exact-tie fixtures (`tests/fixtures/lgm-T0b/`) render with 0 diffs.

### xdot output — a format upstream does not have (addition, ADR-004)

**Category: limitation (upstream has no such output; the port adds one).**

**Upstream.** PlantUML writes pictures (`FileFormat`: PNG, SVG, PDF, EPS, TikZ, text). None of them is a graph a
tool can search or walk, and `-tdot`-like output of the laid-out diagram does not exist.

**This port.** `renderXdotSync` and `renderXdot`, and `renderXdotPagesSync`, `renderXdotPages` and
`renderXdotAll` for pages and blocks (`src/index.ts`), return the laid-out diagram as
[xdot](https://graphviz.org/docs/outputs/canon/#xdot): DOT text with positions and drawing steps, as `dot -Txdot`
writes a graph, so that a graph viewer can open a PlantUML diagram. Decisions and measurements:
`planning/adr/ADR-004-xdot-output.md` (epic #415). Guide: `docs-site/guide/api.md`, "xdot output".

- **The SVG does not change.** The functions are separate from `render` and `renderSync`, and build no SVG. The
  steps come from the drawing calls the SVG is drawn with: a second `UGraphic` backend
  (`src/core/klimt/drawing/xdot/`) records them, as upstream's `UGraphicDebug` records
  (`TextBlockExporter.java:349-390`). No second renderer, and no SVG-to-xdot converter.
- **Port-only calls inside mirrored code.** `SvekEdge#drawU` and `#drawTexts` (`src/core/svek/SvekEdge.ts`) call
  `markLinkPart` before the line, each arrowhead and each label of a link (ADR-004, decision 7), so that the
  export can keep them apart as Graphviz does (`_draw_`, `_hdraw_`, `_tdraw_`, `_ldraw_`, `_hldraw_`,
  `_tldraw_`). `UGraphicDelegator#linkPart` forwards the call through a decorator. `UGraphicSvg` has no such
  method, so the call does nothing there. Upstream's methods have no counterpart (`SvekEdge.java:908-1070`).
- **Port-only plugin method.** An engine supports xdot through the optional `xdotPicture`
  (`src/core/dispatcher-types.ts`). Description and state have it; every other engine reports `unsupported`.
- **Attributes** (#422; `src/core/xdot-export/xdot-attributes.ts`, the list in the guide). Names are ADR-004's,
  decision 5: Graphviz's own where the meaning is Graphviz's (`label`, `taillabel`, `headlabel`, `dir`, `URL`,
  `tooltip`, `color`, `fillcolor`, `fontcolor`), otherwise the author's term (`type`, `alias`, `stereotype`,
  `package`, `line`); a test holds the second list against Graphviz's attribute table
  (`~/git/graphviz/doc/schema/attributes.xml`). `label` is the text of the atoms of the sheet that is drawn,
  not the source text. A colour is hex. A text value is written as Graphviz's `escString`.
- **Port-only source lines.** The jar gives an entity and a link a `LineLocation`
  (`CommandCreateElementFull.java:328`, `CommandLinkElement.java:351`), which is where the text of the line
  stands: for what a procedure of an included file adds, a line of that file. `line` must be a line of the
  caller's source, so the interpreter also records which line of the document it is running at the top
  (`src/core/tim/TopLineLocation.ts`, `TContext#executeLines`). A result line stands at a `TopLineLocation`,
  which every reader of a `LineLocation` sees as the location upstream gives. `UmlSource.topLinePositions`
  carries the positions to the parser, and the description records keep them (`DescriptiveNode.line`,
  `DescriptiveLink.line`). The description SVG is not changed by it: this port's description entities still
  have no `LineLocation`, so its SVG has no `data-source-line`, as before. A command factory reads its lines
  from `UmlSource` as text and gives each a location of its own (`PSystemCommandFactory#createSystem`), so for
  the engines built on it `UmlSource.callerPositions` says which lines a top line called for, and the factory
  gives those a `TopLineLocation` (#429). An `Entity` or `Link` keeps that location, and the SVG's
  `data-source-line` reads `getPosition()` of it, which is as before.
- **What xdot cannot say** is lost or approximated: a shadow, a dash pattern other than dashed and dotted, a
  gradient on a line, a slanted gradient on a box that is not square, a wavy underline, a text's back colour,
  rotated text, a font weight that is neither regular nor bold. The backend counts each (`XdotLoss`,
  `src/core/klimt/drawing/xdot/xdot-graphics.ts`).
- **Containers** (#423; `src/core/xdot-export/xdot-graph.ts`). A container is `subgraph "cluster_<name>"` with
  its box, title and the attributes of a node; one that holds nothing drawn is a node, as svek draws it as a
  leaf. A link that ends at a container ends at an anchor (ADR-004, decision 3): a node of the container's name
  inside its cluster, with `shape="none"`, `style="invis"`, `label=""` and no drawing, as svek itself lays such
  a link out to a point node (`za<uid>`, `Cluster.ts:157-166`). The edge has `lhead` or `ltail`, the graph
  `compound`. The anchor is in the text only; `nodes` of the result does not count it. A viewer that lists
  `style=invis` nodes shows it under the container's name (work for dot-plugins).
- **Emptied attributes in nested clusters.** DOT gives a subgraph the attributes of the graph around it
  (`~/git/graphviz/lib/cgraph/attr.c:112-116`), so the writer states an attribute empty in a cluster where a
  cluster around it has it and it has not, as graphviz's writer does (`write.c:272-280`).
- **Images** (#425; ADR-004, decision 4). `UImage` and `UImageSvg` are `I` steps that name a graph attribute
  `_image_<n>_`, a `data:` URI kept once per distinct data. The box and the data are those of the SVG's
  `<image>`: the xdot drivers call the SVG drivers' own `drawnImageSize` and `svgImageHref`
  (`src/core/klimt/drawing/svg/driver-image-svg.ts`, `driver-image-svg-svg.ts`), the second at scale 1 since
  xdot is not scaled. An image whose `href` is not `data:` is left out and counted (`image-source`): no drawing
  of this port makes one, and the file must hold no URL or path.
- **Results** (#427; `src/core/xdot-export/xdot-output.ts`, `xdot-result.ts`). Where the SVG functions draw an
  error page or the Welcome page, the xdot functions return a value. The Welcome page
  (`PSystemWelcomeFactory.java:49-56`) and *Empty description* are an empty graph; a `@startdot` block is
  `unsupported` whatever it holds, also where `PSystemDotFactory` refuses it. The `line` of an error is a line
  of the caller's source. To know it, four port-only values are kept, and none changes what the SVG functions
  draw: `TopLineLocation#isTopLine` and `PreprocessorFailure.callerPosition` (which document line called for a
  line of an include or a procedure), `BlockUmlBuilderResult.unclosedPosition` (the `@start` with no `@end`),
  and `Target.line` in the include prefetch (`prefetchForRender`, whose failure is a value with the line of the
  source that leads to the missing file; `prepareIncludeStore` rejects with the same error as before).
- **Page parts and notes** (#431; `src/core/xdot-export/xdot-page.ts`). Title, header, footer, caption, legend
  and mainframe are steps of the graph's `_draw_`, in the order and at the places of the SVG's composition
  (`UgDiagram.java:184-198`: `DiagramChromeFactory.create` around the block, then the exporter's margin and
  `maybeDrawBorder`, `TextBlockExporter.java:282-288`). Our SVG composes them as text, so each composition step
  now also carries a port-only `draw` with the same sizes and places (`AnnotationBlock.draw`,
  `chrome.ts#chromeDrawing`, `BigFrameLayout.draw`, `skinparam-warnings.ts#warningBannerOver`); the SVG text is
  built from the same values and its bytes are as before. An engine that leaves its page parts to the export
  hands over the block they go around (`XdotPicture.block`). `scale` and `dpi` are not applied.
  - The page parts are drawn through the diagram's `ColorMapper`, as upstream draws them
    (`TextBlockExporter.java:176-178`), with styles that are not mapped beforehand
    (`resolveAnnotationStyles(…, 'asStyled')`). Under `skinparam monochrome reverse` the xdot therefore has
    the jar's colours where our SVG does not: a mainframe's fill (jar `#000`, our SVG `#FFF`) and a colour
    stated inside a title (jar `#B3B3B3` for `<color:red>`, our SVG `#F00`).
  - A handwritten diagram's page parts are straight in the xdot, as in our SVG. The jar draws them by hand
    too (`TextBlockExporter.java:285-288`).
  - A note is a node, and its connector an edge. A note with one link draws the connector as part of its own
    outline (`EntityImageNote.java:237-265`) and the link draws nothing (`SvekEdge.java:884-885`); the edge
    then has the solved path as its route and no drawing (`XdotLink.connector`). Such an edge ends at an
    anchor too where its element is a cluster: a composite state that svek lays out as one leaf (#429).
- **State diagrams** (#429; `src/core/xdot-export/titled-xdot-picture.ts`, `src/diagrams/state/state-xdot.ts`).
  The picture is the text block that the SVG export draws (`titled-text-block-export.ts#drawTitledBlock`),
  drawn once into the recorder; `draw` repeats that recording, because a second walk of a `SvekResult` moves a
  composite with an entry or exit point again (`svek/Cluster.java:342`, `svek/FrontierCalculator.java:154-167`).
  - **Port-only calls inside mirrored code** (`src/core/klimt/drawing/element-mark.ts`). A fork, a join, a
    history and an entry or exit point draw in no group (`EntityImageSynchroBar.java:74-85`,
    `EntityImagePseudoState.java:110-134`, `EntityImageStateBorder.java:79-104`), and a pass inside a composite
    is translated as it is drawn, so the pass says which element comes next and how large it is:
    `SvekResult#drawU` around each cluster and each node (`SvekResult.java:71-90`), `ConcurrentStates#drawU`
    around each region after the first (`ConcurrentStates.java:118-133`; `GroupMakerState` hands it the uids),
    and `drawEdges` for a link that its note draws (`SvekEdge.java:884-885`). `UGraphicDelegator` forwards the
    calls. `UGraphicSvg` has no such method, so the calls do nothing there.
  - **Links inside a composite that no link crosses.** `Entity#overrideImage` takes them out of the diagram
    when the composite becomes an image of its own (`abel/Entity.java:405-407`); the pass of that composite
    still draws them. `layoutState` keeps the list as it was before the layout, for the export only.
  - **Concurrent regions** are clusters with `type="concurrent"` and no drawing: the dividers are drawn by the
    composite (`ConcurrentStates.java:128-129`) and stay in its `_draw_`. The first region is the composite's
    own leaves and gets no cluster.
  - **`description`** is a name of our own (ADR-004, decision 5): the lines of `Entity#getBodier`, which
    `EntityImageState` draws under the name. Graphviz has no attribute of that meaning.
  - `type` is the author's word, not upstream's enum name: `LeafType.CIRCLE_START` is `start`, `PSEUDO_STATE`
    is `history`, `STATE_FORK_JOIN` is `fork` or `join` by its stereotype, and a state on the border is named by
    its `EntityPosition` (`entrypoint`, `exitpoint`, …; `stereo/Stereogroup.java:115-139`).
- **Class and object diagrams** (#428; `src/diagrams/class/class-xdot.ts`). The picture is the same titled
  block, since every class page draws through core's export.
  - **`fields`, `methods`, `generic`** are names of our own (ADR-004, decision 5). The lists are what the
    drawing shows: `EntityImageClass.java:90-91` and `EntityImageObject.java:109` ask the portion shower, and
    `BodierLikeClassOrObject#getFieldsToDisplay`/`getMethodsToDisplay` (`:119-167`) leave out a hidden
    visibility. A line starts with what `Member` took off the text (`{static}`, `{abstract}`, the visibility
    character); a dividing line is left out. A map lists `key => value` (`BodierMap.java:72-84`), and a JSON
    entity one line for each cell of its table (`TextBlockCucaJSon.java:88-96`), with the place of the value.
  - **`type`** is the author's keyword: `LeafType.ABSTRACT_CLASS` is `abstract class`, `STATE_CHOICE` (what
    `diamond` makes, `abel/LeafType.java:77-78`) and `ASSOCIATION` (what `<>` makes,
    `classdiagram/command/CommandDiamondAssociation.java:91`) are `diamond`, `LOLLIPOP_FULL` and
    `LOLLIPOP_HALF` are `lollipop`. `package` and `namespace` are one group type in the model
    (`command/CommandPackage.java:208-212`), so both are `package`, or the name of their `USymbol`.
  - **An association class is one edge and an anchor.** Upstream removes the author's link and adds two halves
    through a `POINT_FOR_ASSOCIATION` leaf (`AbstractClassOrObjectDiagram.java:143-176`, `:250-339`). The
    diagram keeps what it removed (`getCutLinks()`, port-only), and the export writes the author's link: its
    attributes, the drawing of both halves, and one route, the two solved paths joined by a straight segment
    through the point. The point is an anchor named `(A, B)`, as the author names the association; its dot is
    drawn on the page. Where a half or one of its ends is not drawn, both halves are drawn on the page.
  - **A qualifier** (`A [key] --> B`) is drawn by the element (`svek/SvekEdge.java:242-246`,
    `svek/Kal.java:87-126`), so its box is in the node's drawing; its text is the first line of the edge's
    `taillabel` or `headlabel`.
  - **A lollipop** is a leaf with a code the command makes (`<class>lol<n>`,
    `classdiagram/command/CommandLinkLollipop.java:188`); it is a node of that name, as a
    note is `GMN<n>`.
  - **A lone class** is drawn without a `SvekResult` (`GraphvizImageBuilder#getDegeneratedImage` returns an
    `EntityImageDegenerated` around the leaf's image, `svek/GraphvizImageBuilder.java:225-236`), so `EntityImageDegenerated#drawU` says which element
    it draws (`element-mark.ts`, port-only).
- **Legacy activity diagrams** (#443; `src/diagrams/activity-legacy/activity-legacy-xdot.ts`). The picture is the
  same titled block: the engine already drew through `core/titled-text-block-export.ts`, so the export added the
  hook and the links of the source, read before the layout. `type` is `activity`, `start`, `end`, `branch`
  (`LeafType.BRANCH`, made by `if`), `bar` (`LeafType.SYNCHRO_BAR`, `===code===`) or `note`; a partition
  is a cluster of type `partition`, and the inner activity that `{` opens one of type `activity`. The start and
  the end are named `start` and `end` and carry that word as `label`, which is the display upstream gives them
  (`activitydiagram/ActivityDiagram.java:82-95`) and which no drawing shows. A branch is named by the engine
  (`#<n>`).
- **Sequence diagrams** (#444; `src/diagrams/sequence/sequence-xdot.ts`). The engine has no entities and no
  links, and it draws the whole page on one graphic (`TextBlockExporter.java:281-288`), so the export runs the
  same draw passes (`renderer.ts#drawSequencePasses`) on the recording graphic and reads the graph from the
  groups upstream already opens.
  - **A participant is a node**, named by its code. Its head, its lifeline and its foot are three groups that
    name it with `data-entity-uid` (`Participant.java:233-262`); `xdot-graph.ts` files a group that says so
    under that element. Its box is the column from its head to its foot. `type` is its kind (`participant`,
    `actor`, `database`, …), `stereotype` the labels of its stereotype shown or not
    (`Stereotype#getMultipleLabels`), and `label` its name without the stereotype rows that upstream folds
    into the same text (`Participant.java:129-140`).
  - **A message is an edge**, in the order of the source, with `type="message"`. Its group names its two
    participants in `data-entity-1` and `data-entity-2` (`AbstractMessage.java:319-326`), which is not where the
    graph reads the ends of a link, so the export states them (`XdotLink.ends`).
  - **The outside is an anchor.** A `MessageExo` has one participant, which its group names twice
    (`MessageExo.java:73-80`). Its other end is an anchor at that side of the page, named `[` or `]` as the
    author writes it (ADR-004, decision 3: an anchor never has an internal name). `?->` ends there too.
  - **The route** is the line of the arrow. A message to itself is drawn as three lines, each from its left end
    (`ComponentRoseSelfArrow.java:124-126`, `:228-230`), so `xdot-route.ts` passes straight lines that continue
    each other in the order they were drawn. Both arrowheads are the `head` part of the edge, whichever end
    they are at; `dir="both"` says that both ends have one.
  - **A box is a cluster** of type `box`, named by its title, or `box` without one. The layout keeps which
    participants a box holds and which box holds it (`BoxGeo.id`, `participantIds`, `parentId`, port-only).
  - **On the page**: notes, frames, dividers, references, delays, activation bars, and the further arrows of a
    message to several receivers, which upstream draws before the message's group
    (`CommunicationTile.java:337`).
  - **Port-only marks in the drawing**: `markLinkPart` before the heads, the line and the text of a message,
    and `startElement` around a box (`link-part.ts`, `element-mark.ts`). The SVG graphic has neither method,
    so the SVG cannot change.
  - **A mainframe** is sized from the ink of the block (`klimt/shape/BigFrame.java:77-91`,
    `core/DiagramChromeFactory.java:336-341`). The SVG reads it
    from the drawn body (`annotations/chrome.ts#frameInkOf`); the export walks the same drawing with a
    `LimitFinder` and hands the frame that ink.
  - **Colours** the author gave a participant or a message are in the drawing and not in `fillcolor` or
    `color`: the geometry holds the resolved paint, not what the author wrote.
- **Pages and blocks** (#432). The SVG and the xdot functions take the pages of a laid-out block from one
  loop (`src/core/block-output.ts#pagesOf`, upstream's `for (num < getNbPages())` with `getTextBlock(num, …)`),
  and the blocks of a source from one path (`src/index.ts#everyBlock`), so both give the same pages and blocks.
  A block with no graph is one result. A description diagram with `newpage` is one page, as in the jar:
  `NewpagedDiagram` does not override `getNbImages()`, which is 1 (`AbstractDiagram.java:129-131`), and the
  export loops over it (`PSystemUtils.java:96-99`). An engine that draws pages gets the page's number as the
  fourth argument of `xdotPicture`: a class diagram with `newpage` gives one result for each page (#428), and
  so does a sequence diagram (#444).
- **Activity diagrams** (#446; `src/diagrams/activity/activity-xdot.ts`). The engine lays tiles out and draws
  them: it has no entities and no links, and its SVG has no groups, as the jar's has none
  (`Swimlanes.java:238-264` draws every `Ftile` and every `Snake` on one graphic). Since #445 it draws on a
  `UGraphic`, so the export runs the same calls (`renderer.ts#drawActivityBody`) on the recording graphic and
  reads the graph from the layout.
  - **A step is a node**: an action, a diamond, a bar, a start, a stop, an end, a connector. `type` is
    `activity`, `branch`, `merge`, `bar`, `start`, `stop`, `end` or `connector`. The layout gives a step no name
    of the author's, so its name is its text without markup, or the word for what it is (`start`, `merge`,
    `fork`, …); the writer numbers a name that is taken (`log#2`).
  - **The texts of a diamond** are nodes of their own in the layout (`if-label`, `if-own-label`). Upstream
    draws them in the diamond's own `drawU` (`vertical/FtileDiamondInside.java:84-105`), so they are drawn with
    the diamond the layout made before them. They are not labels of the edges that leave it: the layout does
    not say which way out a text stands at.
  - **An arrow is an edge from the step it leaves to the step it leads to.** Upstream's `Connection` names two `Ftile`s
    (`Connection.java:43-45`), which may be whole branches, and the port's layout keeps the points of an arrow
    only. An end is on a step when it is on the border of its box: over the 1,570 activity sources of the
    fixtures and the local corpus, 20,807 of 21,746 ends are within 1e-6 of a box and every other is 6 or more
    away, so nothing is near a border without being on it.
  - **Arrows that join are followed** (#455; `activity-xdot-flows.ts`). 797 of the 10,873 arrows of those sources
    have an end on no step. Upstream draws the ways of a branch in pieces that only meet on the page: the line that
    gathers the ways out of an `elseif` chain is a connection between no tiles
    (`vcompact/FtileIfLongHorizontal.java:476-511`). The export goes along the pieces from their first point to
    their last, and either way along a gathering line. Where the way out of that line was merged with the arrow of
    a branch (`Snake.java:303-328`), it runs through the line, and the flow takes it there. The jump line of a
    `goto` (`UGraphicDispatchFtile.java:101-118`) is a piece too. Each way from a step to a step is an edge with its
    whole route. A piece is drawn once, with the shortest way that passes it, and its text is that edge's `label`.
    With this, 10,670 arrows belong to an edge. The other 203 lead to or from nothing, and are drawn on the page.
  - **A partition is a cluster** around the nodes that stand inside its frame, and **a swimlane a cluster** of
    the nodes that name it. The layout does not keep what a partition holds; its frame is around its content
    and around nothing else. A single swimlane is not drawn (`Swimlanes.java:254-255`) and is no cluster.
  - **A note is a node** of type `note`. Upstream gives its outline a tip beside its tile
    (`vcompact/FtileWithNoteOpale.java:208-218`), which the note draws. Where that tip is on a step, the two are
    linked as the note of another engine is: `type="association"`, `dir="none"`, a route from the tip to the
    note and no drawing. Of the 344 notes of the same sources, 180 have no tip (a note of several,
    `FtileWithNotes`), 155 have theirs on a step and 9 beside a whole branch, 20 or more from any step.
  - **A step that is drawn twice** (a `switch` whose cases are in two swimlanes is drawn once in each) is one
    node at the first place, with both drawings.
  - **Port-only marks in the drawing**: `drawOwned` around a node and around the background and the title of a
    swimlane (`startElement`, `element-mark.ts`), and `startLink` around an arrow with `markLinkPart` before
    its lines, its tips and its text (`link-part.ts`). `startLink` is new: a link names itself with the group
    it is drawn in, and an activity arrow is drawn in none. The marks are made only where the export named an
    owner on its own copy of the geometry (`xdotOwner`, `xdotLink`), and the SVG graphic has none of the
    methods, so the SVG cannot change.
  - **No `line`**: the layout does not keep where in the source a step was written.
  - **Colours** the author gave a step or an arrow are in the drawing and not in `fillcolor` or `color`, as for
    sequence.
- **`!pragma layout elk`** (#447): class, description and legacy activity diagrams. The jar's ELK drawing puts no
  group around an element or a link (`elk/MyElkDrawing.java:116-205`), so `MyElkDrawing.ts` names each element with
  its box (`element-mark.ts`) and `MyElkEdge.ts` each link and its parts (`link-part.ts`), both port-only; the SVG
  graphic has none of the methods, so the SVG cannot change. `pos` is ELK's route, a cubic curve for each straight
  section. A hidden element has a node, because ELK's drawing shows it.

## Preprocessor (TIM)

Recorded 2026-07-13 with mission SI5a, which replaced the flat line-loop
preprocessor with a faithful port of upstream's TIM interpreter (`TContext` over
the `CodeIterator` chain). Each is marked `PLANTUML-TS DIVERGENCE <n>` at its
site in `src/core/tim/TContext.ts` and pinned by a test.

### Includes resolve from a synchronous `IncludeStore`, prefetched out of band

**Upstream:** `!include` / `!includesub` / `!includedef` / `!import` are resolved
**during interpretation** (`TContext#executeInclude`), by opening the file
through a `PathSystem` — blocking I/O, mid-interpretation.

**This port:** the *architecture* is upstream's — resolution happens inside the
interpreter, where conditionals and variables have already been evaluated — but
the *content* comes from a pre-populated, **synchronous** `IncludeStore`
(`src/core/tim/IncludeStore.ts`), never from live I/O. `render()` runs an async
**prefetch** pass first (`include-resolver.ts#prefetchIncludes`), which walks the
source transitively and fills the store; `renderSync` takes a store from the
caller (`RenderOptions.includeStore`) or resolves nothing.

**Why:** `renderSync` is public API and `src/` must run in a browser (CLAUDE.md:
no `fs`, no blocking I/O, no async in rendering paths). The interpreter therefore
cannot await. Splitting the I/O in two is the only way to keep upstream's
resolution *point* while satisfying that constraint.

**This replaced a structural divergence, and is a net fidelity gain.** The old
`resolveIncludes` was a **textual pre-pass that ran before conditionals were
evaluated**: an `!include` inside a false `!ifdef` was fetched *and inlined*
anyway, a variable-built include path (`!include $path`) was inexpressible, and
`!includesub` had no expression at all. All three now behave as upstream does.

**Category:** limitation (architectural). **Accepted consequences:**

- **The prefetch OVER-FETCHES.** It is a text scan, not an evaluation: it cannot
  know which branch of an `!ifdef` will be taken, so it fetches include targets
  in **both** branches. The interpreter then executes only the live one, so the
  *output* is correct — but a file named by a dead branch is still requested (a
  wasted fetch), and a fetch failure there is still an error. Upstream, being
  single-pass and synchronous, never issues that request. The exception is a
  relative target inside a stdlib file. In a file reached by `!include <…>` it is
  never fetched, because the jar looks it up inside the library under the file's
  own path (`InputFileStdlib#getParentFolder`), and no vendored library has a file
  there. A caller's `fetcher` is therefore not asked for it, whichever registry
  supplied the file: name the file as `<bundle/path>`. In a theme that the
  diagram's own text names with `!theme … from <…>` it is fetched, because the jar
  looks it up in the folder of the `!theme` line (`EaterTheme#getNewImportedFiles`),
  but a miss is not an error. If a live branch does need the file, the interpreter
  reports it, as the jar does. This follows the
  jar on the JVM. Upstream's browser build keeps the host's files out of reach of a
  bundled theme (`TContext#executeTheme`, `withoutHostFiles()`), so there the same
  include is never requested. A body (`!procedure`, `!startsub`) runs in the folder
  of its caller, so a target in one is requested there as well as in the folder of
  its own file, and is a miss only when no folder has it.
- **The converse limit:** the scan computes nothing. A target that holds a
  `$variable`, a `%function()`, or a word that some text gives a meaning to
  (`!define LIB lib`) is requested as it is written, because it may be a plain
  path, and a failure is left to the interpreter. So `!include $path` draws when
  `options.includeStore` holds the file that `$path` names, and is an error page
  otherwise. The same holds for a relative target when the argument of an `!import`
  is computed. A file that only `puml.read` names is not requested at all. The scan
  also reads each `%load_json('<bundle/x.json>')` whose argument is a quoted literal,
  and asks the `stdlibRegistry` for that bundle (#249, `stdlib-json-prefetch.ts`). A
  computed argument (`%load_json($file)`) is not prefetched and answers the default
  unless `options.includeStore` holds the bundle. A computed `<bundle/$x>` include
  is not prefetched either. Under `render()` with a registry alone, the stdlib's
  JSON-driven `all.puml` files (`office`, `awslib14`, `material7.4.47`, `azure`)
  therefore draw an error page; with an eager `includeStore` they draw as the jar
  does (#374, needs a ruling).
- **A store key is the path from the diagram's folder.** A relative target
  resolves in the folder of the file that names it, then in each imported archive,
  through a port of upstream's `PathSystem` (`src/core/nio/PathSystem.ts`):
  `!include ../c.puml` in `lib/a.puml` is the key `c.puml`. A target in the diagram
  itself keeps its key as written (`./a.puml`), and its normalised path (`a.puml`)
  also answers. A url, and a name with a scheme of the host's own (`repo:x`), is its
  own key wherever it is written. Before 0.3 the key of every target was its text as
  written, so `!include ../c.puml` in `lib/a.puml` was `../c.puml`. That key no longer
  answers.
- **The fetcher is asked for the first key of each place, and for no other.** So
  `./a.puml` in the diagram is asked for as `./a.puml`, never as `a.puml`. A target
  may have several places: its own folder, those of its callers, and each archive
  (`arch.zip/a.puml`). They are tried in order until one answers, so a rejection of
  the earlier ones is normal. Nothing is asked for that the bullets above leave out,
  or that the security profile refuses. The profile also judges a target such as `//host/x`, which
  upstream opens as a file, because `fetch` resolves it to another host. The folder
  lists of the `plantuml.include.path` and `java.class.path` properties are not
  ported: a library has neither.
- **An error comes after every request has settled.** An archive that a later text
  imports may hold the file that is missing, so the walk reports the first failure in
  document order, at the end. A request that hangs delays that to the timeout of the
  security profile. Upstream stops at the first failure.
- **The walk stops 100 files deep, and at 1000 files.** A server that answers every
  path would otherwise never end a file that names itself in a subfolder, and a file
  that names two such files doubles the requests at each level. Files of a stdlib
  bundle do not count. Upstream has no limit; it stops at the first file that is
  missing.

### `!include <bundle/thing>` is a typed error, not a silent skip

**Upstream:** resolves the angle-bracket form from PlantUML's **bundled stdlib**
(`c4`, `tupadr3`, `awslib`, `bootstrap`, …), which ships inside the jar.

**This port (updated 2026-07-14, mission SI5b):** the stdlib is now vendored
verbatim and shipped as opt-in packages (`@knowvah/plantuml-stdlib`, `-aws`,
`-tupadr3`, `-all`); a caller registers bundles via `stdlibStore(...)` /
`withStdlib(...)` on `options.includeStore` and the form resolves with
upstream Stdlib.java key semantics. The legacy `aws` (v1) folder is in no
package: the terms of its icon artwork are unconfirmed (ruling 2026-12-14, #226). A folder the jar does not ship (or a slashless `<x>`)
now renders the jar's "Fatal parsing error" page (unwind-U3, 303682bf4;
`PathSystem.java:196-201`, `Stdlib.java:166-176`, `TContext.java:374-384`). For a folder
the jar DOES ship that no store supplies, the core still throws
`StdlibNotBundledError` — packaging-forced (the core is asset-free; stdlib
ships as opt-in packages); `render()` surfaces it via `prepareIncludeStore`'s
public typed error. **What the original
seam replaced was worse:** `include-resolver.ts` used to **silently drop**
the line, rendering diagrams *quietly wrong*.
**Category:** limitation only for store-less callers (deliberate packaging).

### `!theme` on a theme moved to an opt-in package — licence-forced

**Upstream:** all 44 themes ship inside the jar as `/themes/puml-theme-<name>.puml`
resources. `!theme <name>` reads the bundled resource first, then a local file
(`ThemeUtils.java:128-147`), and `help themes` lists every bundled resource
(`ThemeUtils.java:204-217`).

**This port (issue #180, maintainer ruling 2026-11-13):** the MIT `dist/` may
carry only themes whose licence allows it, so core embeds 35: the 31 MIT ones,
`_none_`, and the Apache-2.0 `mars`, `toy` and `vibrant` (licence text in
`dist/licenses/`). The other nine ship in two opt-in packages:

- `@knowvah/plantuml-themes-unlicensed` (`SEE LICENSE IN LICENSE`; no licence
  stated by the authors): `amiga`, `blueprint`, `carbon-gray`, `crt-amber`,
  `crt-green`, `mimeograph`, `mono`, `plain`;
- `@knowvah/plantuml-themes-gpl` (`GPL-3.0-or-later`): `sunlust`. It is kept
  out of `@knowvah/plantuml-all`.

Without its package registered, `!theme amiga` gives the jar's own
unknown-name error, `Cannot load theme amiga` (`EaterTheme.java:82-85`, after
`ThemeUtils.java:128-147` returns `null`), and `help themes` lists 35 names
instead of 44. **The fix:** register the packages with
`withThemes(base, themeStore(unlicensedThemes, gplThemes))` on
`options.includeStore`. A registered package is this port's form of a bundled
resource (it resolves before a local file, with the bundled description
`</themes/puml-theme-<name>.puml>`), so with both registered every render is
the jar's, and `help themes` lists all 44.

Pinned by `tests/unit/core/theme-packages-unregistered.test.ts` (both arms, all
nine names), `tests/unit/core/tim/ThemeStore.test.ts` (lookup order and
composition) and `tests/unit/factories/Help.test.ts` (35 without, 44 with).
Precedent: the CC BY-ND `stdlib-aws` split (`!include <bundle/thing>` above).
Design: `plans/themes-opt-in-packages/decisions.md` D1-D7.
**Category:** licence-forced.

### Sprite and `img` rasters — CC BY-ND artwork passes through (licence-forced)

**Mirrored (unwind-U4, 2026-10-08):** sprite rasters are resampled to the jar's `round(w*s)×round(h*s)` through a clean-room `AffineTransformOp` bilinear (`src/core/klimt/sprite/sprite-bilinear.ts`; 24/54248 channel values off by one on half-pixel downscale ties) and drawn at the raster's own size (`SvgGraphics.java:973-974`; `PortableImageAwt.java:113-127`); element geometry and note placement match the jar.

**Remaining, forced:** **`img` data URIs pass through verbatim** — licence-forced for the AWS CC BY-ND artwork (`plans/si5b-stdlib/decisions.md` D3: any re-encode voids the grant); the jar's decode/resample/re-encode for other images is not done. (PNG bytes retired, unwind2-S6: `encodePng` is zlib level 4 via pako `legacyHash`, 32768-byte IDATs, byte-equal to the jar for equal pixels — `PNGImageWriter.java:182,364,1035`.)

### Emoji shorthand `<:name:>` — the platform glyph, not OpenMoji artwork (limitation, CDD B7FU-R1)

**Upstream:** a `<:name:>` atom is drawn as VECTOR ARTWORK. `AtomEmoji`
(`klimt/creole/atom/AtomEmoji.java`) resolves the shortname through
`Emoji.java`'s table to a bundled OpenMoji glyph and draws it as a stack of
filled `<path>` elements, one per colour region, inside the atom's square. In
`class/lecelo-92-loma110`'s third class the jar draws 7 `<path>` elements plus
3 label `<text>`s (11 children in that group) — no `<text>` carries the icon,
and the rendering depends on no font at all.

**This port:** the same atom is drawn as ONE `<text>` element carrying the
emoji's Unicode code point at the atom's own emoji font size, so the rendered
glyph is whatever the VIEWER's emoji font supplies (Apple Color Emoji, Noto
Color Emoji, ...), or a tofu box on a system with none. The atom's GEOMETRY is
upstream's: `Emoji.ts` maps `label`/`wrench`/`hammer_and_wrench` to the same
code points (1f3f7/1f527/1f6e0), and the 36*factor square with its -3*factor
starting altitude (a 39*factor effective line height) is ported and
jar-verified, which is why lines containing emoji still size like the jar's.

**Not affected:** the `<U+1F3F7>` and `&#127991;` spellings. Upstream draws
THOSE as plain `<text>` with the literal character (same fixture, first two
classes) — this port matches them, and only the `<:name:>` shorthand diverges.

**Reason:** the artwork is a per-emoji vector asset bundle — a separate
deliverable from the creole engine, with its own asset-licensing question
(upstream ships OpenMoji, CC BY-SA 4.0). Nothing structural blocks it:
`AtomEmoji` already reaches the emoji by code point, so an artwork bundle
drops in at exactly that resolution point.

**Affects:** `class/lecelo-92-loma110` and any diagram using `<:name:>`. The
element KIND and count differ (a `<text>` where the jar has N `<path>`), so
these fixtures cannot reach structural parity until the artwork lands; the
surrounding layout numbers already match.

**See also:** `.agent-notes/r2i-creole-class-wiring.md` ("Twemoji artwork not
ported") and `.agent-notes/cdd-T25.md`, which traced the same finding from the
`<:name:>` shorthand side.

### ~~Embedded `{{ }}` sub-diagrams — SVG source, not a re-encoded raster~~ — RETIRED (unwind-U4, 2026-10-08)

The payload is now `UImageSvg#getSvg` plus the `SvgGraphics#svgImage` wrapper (`UImageSvg.java:65-146`; `SvgGraphics.java:1015-1029`; `src/core/klimt/shape/UImageSvg.ts`), byte-identical in structure to the jar's; the nested bytes are this port's own render of the nested diagram and differ only where that engine differs at top level. (The 42x42 slot was an instrument artefact of the deterministic oracle, retired by oracle seam #3 / lgm-T1e; the `<text>` spot letter in nested class diagrams is a seam artefact, verified 2026-11-06 (scr-T2a): the oracle's nested export takes `stringBounder.getFileFormat()` (`EmbeddedDiagram.java:130,171`), which the seam bounder reports as `SVG_DETERMINISTIC` (`FileFormat.java:185-191`), so `DriverCenteredCharacterSvg.java:65-69` writes a monospace `<text>`; the stock jar draws the spot as a glyph `<path>`, the same path this port draws, which differs from the stock one only as the top-level class spot does (two coordinates 0.001 apart and a trailing space, within `compareSvg`'s normalization).)

### `!includedef` reads the store; `!import` does not check that the archive exists

**Upstream:** `!includedef NAME` pulls the named definition out of the
`DefinitionsContainer` — the `@startuml(id=NAME)` blocks of whichever *file set*
the CLI is processing. `!import PATH` adds a zip to the `PathSystem`
and **throws `Cannot import`** when the path does not exist, or is a folder
(`TContext.java:799-811`).

**This port:** `!includedef NAME` resolves through the include seam, keyed by
`NAME`. `!import PATH` finds the archive as upstream does, in the folder of the
file that names it and then beside the diagram. The port reads no zip file: a host
puts each entry in the store under the path of the archive and then its own,
`arch.zip/lib/a.puml`, with the entry name normalised (no `.`, no `..`, forward
slashes). Within an archive a path resolves in the entry's folder, then from the
root of each archive, and never outside it. An import of a url or of a stdlib path
throws, as the jar does. One of a missing archive does not: what it would have
served is then missing at the `!include`. One of a folder does not throw either, and
the folder then serves its files as an archive would: `!import lib` and
`!include a.puml` draw `lib/a.puml`, where the jar draws an error page. Nor does one
of a name with a scheme of the host's own (`repo:arch.zip`), which is left out.

**Why:** this port is handed one source string, not a file set, so there is no
`DefinitionsContainer`; and the store cannot tell that a path is missing, or is a
folder. **Category:** limitation.

### ~~Orphan `!else` / `!elseif` / `!endif` are ignored~~ — RETIRED (SI6, 2026-07-13)

### ~~A known function called with an uncoverable arity passes through~~ — RETIRED (SI6, 2026-07-13)

### ~~`RetrieveProcedure` guards a lookup upstream leaves unguarded~~ — RETIRED (SI6, 2026-07-13)

All three are **gone**, and the record needs correcting, because all three
rested on the same claim:

> *"This port has no error-diagram path, so the exception would escape
> `renderSync` and crash the caller."*

**That claim was FALSE.** An error path existed the whole time — `src/index.ts`
caught every throw and returned a homegrown red box. What it was NOT was
*faithful*. So the three divergences were not buying "the document still
renders" (it already did); they were buying nothing, at the cost of hiding
malformed input. Anyone re-deriving that reasoning from the code today should
stop at this paragraph.

SI6 ported `net/sourceforge/plantuml/error/` (`PSystemError` and friends, plus
`eggs/PSystemWelcome`) into `src/core/error/`, replaced the red box with it, and
made all three faithful:

- an orphan `!else` / `!elseif` / `!endif` throws
  `No if related to this <directive>` (`CodeIteratorIf`), which the error
  diagram renders — exactly what the jar does;
- a call to a KNOWN function name that no overload's arity covers throws
  `Function not found <name>` (`TContext#applyOneFunction`);
- `RetrieveProcedure` dereferences its lookup unguarded, as upstream does.

An unclosed `!if`/`!ifdef`/`!ifndef` at EOF was tolerated by the jar up to
upstream `0b33f1c2609`, and by the port with it. Upstream `0537b558644` made it
an error (`CodeIteratorIf.java:75-80`: `<keyword> without !endif` on the line
left open), with `!foreach`/`!while` left open erroring the same way
(`CodeIteratorForeach.java:72-79`, `CodeIteratorWhile.java:71-77`); the port
followed in port commits `cfb9ecd55` (`src/core/tim/iterator/CodeIteratorIf.ts`)
and `a65806836` (`CodeIteratorForeach.ts`, `CodeIteratorWhile.ts`). All of it is
pinned by tests (`tests/unit/preprocessor.test.ts`,
`tests/unit/core/tim/iterator/CodeIteratorIf.test.ts`,
`tests/integration/error-diagram.test.ts`,
`tests/unit/core/tim/unclosed-loops.test.ts`).

Cost to DOT parity of the SI6 change: **zero** — component 251/259, usecase
81/87, class 680/680, object 78/80, state 260/261, with no fixture changing
bucket.

### The error diagram's clock-selected banners are not drawn (no clock in `src/`)

The logo and the Arecibo image are drawn as the jar draws them (`PSystemError.java#getTextBlock`, `MessageRenderer.java#decorate`, `GraphicStrings#drawU`; `src/core/error/error-renderer.ts`; retired unwind2-S8, 2026-10-08). The version line stays this port's, by user ruling — see "Error pages print this port's version, and the source name is `string`". Remaining, forced: the GitHub Sponsors/Patreon/Liberapay banners are selected by the clock (`MessageSelector.java#select` over the cron rules of `src/main/resources/net/sourceforge/plantuml/error/messages.yaml`: every tenth minute, 1/8/13/55 and 15); `src/` reads no clock and only a licence or Vega mode silences them in the jar, so the port draws what the jar draws on the other 49 minutes — which every cached golden shows.

### ~~`!undefine` accepted as an alias for `!undef`~~ — RETIRED (unwind-U3, 2026-10-08)

`!undef` only (`TLineType.java:53-56,87`), and it removes a variable only (`EaterUndef.java:48-54`); `!undefine` is a plain line, as the jar renders it.

### ~~`!theme` executes the theme; a residual summary fills four field families~~ — RETIRED (unwind2-S5, 2026-10-08)

Theme lines run in place (`TContext.java:726-755`) and root FontColor/LineColor rank by declaration counter (`Style.java:121-134`, `DarkString.java:50-66`; `build-theme.ts`, `style-root-shadowing.ts`); only the json residue (`colors.graph.json`) is left, owned by the json-family entry.

### File, environment, clock, and RNG builtins are inert by default

**Upstream:** `%getenv`, `%file_exists`, `%filedate`, `%dirpath`, `%now`,
`%date`, `%random`, `%get_all_stdlib`, … read real ambient state.

**This port:** all ambient I/O and non-determinism reach the builtins **only**
through an injected `TimEnvironment` seam (`src/core/tim/builtin/TimEnvironment.ts`),
whose default implementation is inert and deterministic.

**Why:** non-negotiable architectural constraint — the library must run in a
browser (no `fs`, no `process.env`) and render reproducibly (no `Date.now()`, no
`Math.random()`). A host can supply a real implementation. **Category:**
limitation.

### `%version()` prints this port's version

**Upstream:** `GetVersion#executeReturnFunction` returns
`Version.versionString()` (`tim/builtin/GetVersion.java:63-66`), which is
`CompilationInfo.VERSION` (`version/Version.java:47-49`). The oracle jar is an
unfiltered development build, so it prints the placeholder `$version$`.

**This port:** the default `TimEnvironment` answers `versionString()`
(`src/core/version.ts`, `VERSION`, kept equal to `package.json#version` by
`tests/unit/core/version.test.ts`), so `%version()` prints `0.2.0`. A host can
still inject another answer through the seam. The Python constant `puml.version`
reads the same seam (`TContextPython` passes `getVersionString()`), so it prints
what `%version()` prints, as upstream's reads the same `Version.versionString()`
through `PLANTUML_VERSION` (`preproc/Defines.java:70`, `tim/TContext.java:422`).

**Rows**, each ledgered in `oracle/accepted-divergences.json` under this ruling:

- `svg-activity/rekefe-90-baju604`, whose legend reads `Rendered with Plantuml
  Version %version()`, stays diverged on the 5 legend attributes (the text, its
  `textLength` and `x`, and the legend box's `width` and `x`), with its
  measured `maxΔ`.
- `svg-c4/kipive-74-lele070` (`C4Version()` then `%version()`) left
  conformant. Its lines preprocess to `2.13.0` and the version. The oracle's
  `$version$` line is refused at line 5, as `unknown` was here, so both sides
  drew error pages. `0.2.0` is a line the jar accepts too (verified with the
  literal text through `scripts/oracle-render.sh`), so we now draw where the
  dev-build oracle errors. For that text we draw what the jar draws: since cmc
  T4 (#311) the class parse refuses `0.2` ("Not a package: 0") and falls
  through to description, as the jar does (#205; 0 diffs,
  `tests/unit/class/class-dotted-fallthrough-205.test.ts`).

`unknown/duluve-89-mati167` also calls `%version()` in its footer; it is
already ledgered as jar-errors-we-draw (#143), and its verdict did not move.

**Unchanged:** the `<?plantuml $version$?>` processing instruction
(`src/core/klimt/document-shell.ts`, upstream `SvgGraphics.java:307`) and the
error pages ("Error pages print this port's version") — the ruling covers the
builtin only.

**Category:** kept by user ruling (2026-11-09, #155).

### ~~`%newline()` / `%breakline()` emit a real newline~~ — RETIRED (unwind-U3, 2026-10-08)

The flag is upstream's `true` (`JawsFlags.java:40`) and the sentinels decode as upstream (`Display.java:316-341`); unwind-U3 removed the port-only case-insensitive `%n()`/`%newline()` split in `flatten()` (TIM finds calls by an exact trie walk, `TrieImpl.java:91-111`). Open defects (not divergences): class member, description link label and state transition label skip `Display#getWithNewlines` (`it.fails` in `tests/unit/core/tim/unwind-u3-jar-fixtures.test.ts`).

### ~~`\t` in labels — a real tab, but no tab-stop indentation~~ — RETIRED (unwind2-S3, 2026-10-08)

Every `AtomText` run now tokenizes on `\t`/`BLOCK_E1_REAL_TABULATION` and draws each token at its tab stop, sized by the same walk (`AtomText.java:210-256`; one port, `core/klimt/creole/legacy/AtomText.ts#layoutTabbedText`), across activity, class (members, notes, headers, table cells, link labels), description, state and sequence; jar fixtures in `tests/fixtures/unwind2-S3/`. Open defects (not divergences): map cells, description link labels and state transition labels skip `Display#getWithNewlines`, so `\t` stays literal (`it.fails` in `tests/unit/core/klimt/creole/unwind2-s3-tab-stops.test.ts`).

### Security profile: an option, not an environment variable; no DNS check (limitation)

**Upstream:** `SecurityProfile#init` reads `PLANTUML_SECURITY_PROFILE` once per
process (default `LEGACY`, `SecurityProfile.java:118-137`; the TeaVM build
answers `INSECURE`), and the allowlist from `plantuml.allowlist.url`
(`SURL.java:304-310`). `SURL#isUrlOk` gates every URL a diagram opens and
`URLCheck#isURLforbidden` refuses IP literals, dot-less hosts, user info,
encoded hosts **and, after a DNS lookup, any host resolving to a loopback,
link-local, site-local or any-local address** (`URLCheck.java:87-96, 107-112`).
Each read waits at most `getTimeout()` (`SURL.java:357-358`); a failure is
`Cannot open URL`.

**This port:** the same profiles, decisions and timeouts
(`src/core/security/`), applied to `render()`'s include prefetch. The inputs
are `RenderOptions.securityProfile` / `urlAllowlist` (default `LEGACY`, the
JVM jar's default — this project's oracle). Three differences:

- **No DNS-based inner-address check.** A browser has no DNS API and `src/`
  may not use Node's, so only the lexical checks run. A host *name* resolving
  to an internal address passes `LEGACY`/`INTERNET`; servers rendering
  untrusted source should use `ALLOWLIST` or `SANDBOX` (README, "Security").
  A name that is itself another spelling of an address is refused, as the lookup
  would have it: `fetch` reads `https://0x7f.0.0.1/`, `https://localhost./` and a
  host with a tab in it as the loopback address, so a url must pass both as it is
  written and as `fetch` requests it (`src/core/security/fetch-gate.ts`).
- **The scheme test is case-insensitive** (`HTTP://…` is gated too), because
  `fetch` would honor it; upstream treats such a target as a file path.
- **No `BAD_HOSTS` back-off** (`SURL.java:346-367`, a failing host refused for
  60 s): it needs a process-wide clock, which `src/` may not read. A timed-out
  host is simply tried again by the next render.

**Category:** limitation.

### Recursive `!procedure` / `!function` depth is bounded (limitation)

**Upstream:** no nesting limit on user-function calls — neither
`tim/TFunctionImpl.java` nor `tim/TContext.java` counts depth. (The only guard
in `tim/`, `iterator/CodeIteratorImpl.java:95`'s 999-jump `Infinite loop?`,
bounds loops, not calls.) A runaway recursion kills the jar with an uncaught
`StackOverflowError` and **no diagram at all** (verified 2026-09-21 with the
oracle jar: a countdown procedure renders at depth 1000 and overflows by 2000).

**This port:** a user-function call nested more than `MAX_CALL_DEPTH` (256)
deep throws `EaterException("Too many nested calls (limit 256). Infinite
recursion?")` at the recursing line, which the error diagram reports with its
line number (`src/core/tim/TFunctionImpl.ts#withCallDepth`).

**Why:** the port's own JS-stack ceiling is lower than the jar's — measured
2026-09-21 under Node 26's default stack at 546 nested procedures / 781 nested
functions — and an overflow there surfaced only as a bare "Fatal parsing
error" whose depth depends on the host engine's stack size. 256 is a
port-local bound with ~2x headroom below that ceiling, so the failure is
deterministic and names the line on every engine. **Cost:** a legitimate
recursion 257–~1000 deep that the jar renders is refused here (it already
failed past ~546 before this bound). **Category:** limitation.

### Python: strings have no identity — `is` and the memory limit (runtime-forced)

**Upstream:** `sanskrit/Memory.java:111-117` counts each `String` object of 16
characters or more once per object, through an `IdentityHashMap` (line 113):
two equal texts built apart count twice, one shared text counts once.

**This port:** `src/core/sanskrit/Memory.ts` `visit_string` keys the `seen` set
on the string value, so equal texts of 16 characters or more count once however
they were built. A program holding many separately built copies of one long
string (300k copies, measured in the #214 review) gets no `MemoryError` where
the jar raises one.

The same cause reaches `is`: `sameObject` (`src/core/sanskrit/PyOps-compare.ts`)
is `===`, so two equal bare strings are the same object here, where the jar's
`PyOps.java:427-433` (`a == b` on two `String` objects) tells strings built
apart from each other. A `PyStr` keeps its identity, as in Java.

**Why:** JS strings are values with no identity; no host API can tell two equal
strings apart. Counting every reference instead would overcount `[s]*n`, which
the jar counts once, so either choice differs from the jar somewhere; counting
once can only lower the total. Maintainer rulings 2026-12-10 (#214 review:
memory counting; F33: `is`).
**Category:** runtime-forced.

### Python `math`: last-digit differences from the JDK (runtime-forced)

**Upstream:** `sanskrit/MathLib.java` calls `java.lang.Math` (`sin`, `cos`,
`tan`, `log`, `cosh`, `tanh` :66, `acos` :157, `atan2` :193, `pow` :201-216,
...), and the `**` operator calls `Math.pow` too (`PyInt.java:105` for an int
base and a negative exponent, `PyOps.java:199-203` for floats). On JDK 21,
`asin`, `acos`, `atan`, `sinh`, `cosh`, `tanh`, `expm1` and `log1p` delegate to
`StrictMath`, which is fdlibm on every JVM (`Math.java:240,258,279,2670,2698,
2738,2806,2843`). `sin`, `cos`, `tan`, `exp`, `log`, `log10`, `atan2` and `pow`
are `@IntrinsicCandidate` (`Math.java:184-750`): HotSpot may replace them per
CPU, so the jar's own last bit can vary with the JVM (on aarch64 macOS only
`sin` and `cos` were measured to differ from `StrictMath`).

**This port:** `src/core/sanskrit/MathLib.ts` calls the JDK's fdlibm, ported
statement for statement, for `hypot` (`FdLibm.ts`) and for the eight
`StrictMath` functions (`FdLibm-trig.ts`, `FdLibm-hyperbolic.ts`,
`FdLibm-log1p-expm1.ts`, with `FdLibm-exp.ts` for the `exp` that `sinh` and
`cosh` use). `tests/unit/core/sanskrit/FdLibm.jdk.test.ts` checks them bit for
bit against JDK 21 over 7902 inputs. The intrinsic candidates call JS `Math`,
whose last bit depends on V8's platform: Node 26.15.0 gives the JDK's value for
some inputs on linux-x64 and not on darwin-arm64 (PR #346 CI). Over 5218
inputs, JS and JDK 21 differed in the last bit on sin 197, cos 182, tan 37,
log 11 and a few others. `tests/unit/core/sanskrit/MathLib.ulp.test.ts` pins 8
rows on darwin-arm64, where they were measured, and elsewhere checks that the
port prints the pinned value or the JDK's. No fixture reaches one. The `**`
operator (`PyInt.ts`, `PyOps-numbers.ts`) and `math.pow` and `atan2` differ the
same way, because JS `Math.pow` and its siblings are not fdlibm: `(-7) ** -2`
is `0.02040816326530612` here and `0.020408163265306124` in the jar,
`math.pow(1e10, -2.0)` is `1e-20` here and `1.0000000000000001e-20` there, and
18 of 1300 random float powers differ (the #214 review's differential run).

**Why:** for the intrinsic candidates the runtime supplies the math routines,
and the jar's own value varies with the JVM, so no single value is the target.
Porting fdlibm for every function was declined (maintainer ruling 2026-12-10,
#214 review); the eight functions whose jar value is the same on every JVM were
then ported (maintainer ruling 2026-12-11, PR #346), after CI showed V8's value
for them depends on the platform.
**Category:** runtime-forced.

### Python: Unicode 17 character data, not the JDK's Unicode 15 (runtime-forced)

**Upstream:** `Character.isLetter`, `isDigit`, case mapping and the other
predicates `sanskrit` uses read the JDK's tables: Unicode 15.0 on JDK 21.

**This port:** the same predicates read the JS runtime's tables (Unicode 17 on
Node 26). They differ on 9733 code points assigned after 15.0, on U+0295 and
U+1171E, and on 55 case mappings in newly cased scripts. No fixture reaches
them.

**Why:** the runtime supplies the Unicode data, and the jar's answer also changes
with the JDK it runs on. Maintainer ruling 2026-12-10 (#214 review).
**Category:** runtime-forced.

## Descriptive diagrams

### ~~`usecase/fepuvo-06` — unreadable by the comparer, not a divergence~~ — RETIRED (re-pin to 1b659af4e, 2026-12-14)

The jar's SVG comments are well-formed XML since plantuml/plantuml#3098 (Output format, "SVG comments cannot be closed early"), so `compareSvg` reads this row.

<!--
RESOLVED 2026-06-26 — "Descriptive diagrams — edge routing": an earlier draft
of the merged description engine routed edges center-to-center (2-point lines).
This was rebuilt to the faithful upstream model — one DOT graph with cluster_*
subgraphs, a single graphviz pass, real bezier splines, and container-endpoint
edges clipped to the cluster rectangle (mirroring svek's simulateCompound). No
longer a divergence; entry removed.
-->

---

## DOT diagrams

### ~~@startdot — title and skinparam support~~ — RETIRED (D14 2026-08-08; unwind-U2 2026-10-08)

This entry claimed the port "parses and applies" **both** `title` and
`skinparam` inside `@startdot`, and that upstream "ignores" both. Two
corrections, each jar-verified rather than reasoned about:

- **Upstream does not ignore `title` — it ERRORS.** `title My Graph` on line 2
  of an `@startdot` block yields *"Syntax Error? (Assumed diagram type: dot)"*,
  because `PSystemDotFactory#executeLine` skips every line until one matches
  its graphviz-header pattern and never starts the diagram. The title half of
  this divergence was retired by unwind-U2 (2026-10-08): the port now
  produces the jar's error page (see **DOT-passthrough diagrams** below).
- **The `skinparam` half is RETIRED — it was never a defensible divergence.**
  Upstream genuinely does ignore `skinparam` here (the line precedes the
  header, so the factory drops it), and *ignoring it is the faithful
  behaviour*: a block carrying `skinparam BackgroundColor #AABBCC` above its
  `digraph` produces jar output **byte-identical** to the same block without
  it. This port used to map those directives onto a `Theme` that coloured its
  own re-drawing of the graph. D14 replaced that re-drawing with a passthrough
  to graphviz (`src/diagrams/dot/`), so there is no longer anything for a skin
  to act on, and the port now matches the jar instead of diverging from it.

The rationale originally given — consistency with other diagram types — does
not survive the measurement: honouring a skin here would have meant mutating
the user's DOT before handing it to graphviz, which no amount of consistency
justifies.

---

## HCL diagrams

### ~~`title` inside `@starthcl` renders; upstream crashes~~ — RETIRED (unwind-U1, 2026-10-08)

Mirrored: a leading `title` is consumed by StyleExtractor (`StyleExtractor.java:84-85`) and never set (`HclDiagramFactory.java:86-92`), so nothing draws; caption/legend/header/footer are HCL payload; a title after the payload is the "does not sound like HCL data" page (`HclParser.java:88`). Jar fixtures: `tests/fixtures/unwind-U1/hcl-*`.

### ~~`skinparam` applies in the json family; upstream ignores it~~ — RETIRED (unwind-U1, 2026-10-08)

Mirrored: only `skinparam handwritten true` reaches a json/yaml/hcl theme (`StyleExtractor.java:88-97`, `src/diagrams/json/json-family-style-input.ts`); a `!theme`'s skinparams are dropped with it. `json/bitepo-72-vija933` and `json/sevaji-38-xita618` are now structurally clean.

### ~~Style selector support (limitation)~~ — RETIRED (unwind2-S2, 2026-10-08)

Mirrored: `HclDiagramFactory.java:86-92` never calls `applyStyles`, so `<style>`, skin and `!theme` are stripped and ignored in `@starthcl` (`hclStyleInput`, `src/diagrams/json/json-family-style-input.ts`); json/yaml still apply them. `hclDiagram` is no `SName` (`Context.java:87-91` reads it as a stereotype), so the port's `hcldiagram.*` mapping is gone. Jar fixtures: `tests/fixtures/unwind2-S2/`.

---

## DOT-passthrough diagrams

### ~~`title` inside `@startdot` renders; upstream errors~~ — RETIRED (unwind-U2, 2026-10-08)

`parseDot` ports PSystemDotFactory/PSystemBasicFactory/`UmlSource#removeInitialNoise`: a directive before the graphviz header is the jar's `Syntax Error?` page, after it every line is DOT (`PSystemDotFactory.java:48-81`; `PSystemBasicFactory.java:50-64`; `UmlSource.java:79-106`). Jar fixtures: `tests/fixtures/unwind-U2/`.

**Library-forced remainder (dot-engine):** dot-engine accepts `node { … }`, which graphviz rejects (`docs/graphviz-issues/27-parser-accepts-node-brace-block.md`), and on a parse failure it throws a peggy error where the jar emits graphviz's stderr text (`ProcessRunner.java:69`); node widths differ by up to 1 pt (see "@startdot labels are measured without the host font's kerning" below).

### @startdot labels are measured without the host font's kerning

**Category:** library-forced (host fonts), by maintainer ruling (2026-11-16, #186). Same family as #169 (the host font list) and #170 (host AWT fonts): a browser-safe library cannot load the oracle host's fonts.

**Mechanism.** The jar hands graphviz the user's DOT unchanged: `PSystemDotFactory#executeLine` keeps every line from the `digraph` header on (`PSystemDotFactory.java:69-82` at a720bdd), and `PSystemDot#exportDiagramNow` passes that text to `createForSystemDot(null, data, …)` (`PSystemDot.java:87-88`), behind the `allowDotSvg` gate (`PSystemDot.java:77-84`). Native graphviz then sizes each label through `gvtextlayout` first and falls back to `estimate_textspan_size` only when no layout plugin answers (`~/git/graphviz/lib/common/textspan.c:73-92`). On the oracle host `dot -v` (16.1.1, re-run 2026-11-21) prints `fontname: "Times-Roman" resolved to: (ps:pango  Times New Roman,  REGULAR) (PangoCairoCoreTextFont)`, so pango shapes the string and applies the font's kern pairs. `@knowvah/dot-engine`'s `LutTextMeasurer` stores per-glyph advances only: "Width from LUT quantised to FreeType's 96 dpi pixel grid" (2.12.3, `src/common/textmeasure.ts:292-296`). graphviz's own estimate table makes the same choice: "We could also store kerning metrics and line heights for each font if we want to be more thorough" (`lib/common/textspan_lut.c:19-21`). Option 2 of the ruling (a kern table in dot-engine) was not taken.

**Evidence** (#186; Times 14 pt, native pango `-Txdot` vs the LUT). Equal where Times New Roman has no kern pair: `A` 9.75, `X` 9.75, ` X` 13.5, ` B` 12.75, `Node B` 42, `Node X` 42.75. Narrower natively exactly where it has one: ` A` 12.75 vs 13.5 and ` V` 12.75 vs 13.5 (space + A/V), `AV` 18 vs 19.5, `Node V` and `Node A` 42 vs 42.75. Control: the `quoted-labels` source with `Node A` replaced by `Node X` renders identically in ours and native graphviz on every number. Native `dot -Tsvg` on each row's DOT body equals the jar's SVG apart from the `Generated by` comment, on graphviz 16.1.0 (#186) and again on 16.1.1 (dhk, 2026-11-21). In both rows node `a` (`Node A`) has `rx` 40.09 in ours and 39.58 in the jar, node `b` (`Node B`) 39.58 in both; every other diff (canvas width, both `cx`, the edge path) follows from the wider node.

**Ruled out** (#186): *our DOT differs* — native graphviz on our DOT text reproduces the oracle byte for byte; *the skinparam line reaches graphviz* — it does not, in the jar (`UmlSource#removeInitialNoise` drops a leading `skinparam ` line, `core/UmlSource.java:78-105` at a720bdd) or in ours (`src/diagrams/dot/parser.ts`), and `quoted-labels` has no skinparam yet shows the same delta; *dot-engine should use graphviz's `estimate_textspan_size`* — that path gives `Node A` 43.93 and `Node B` 43.16, further from the oracle, and would break the rows the LUT matches exactly.

**Rows** (measured 2026-11-21, dhk/T1, graphviz 16.1.1, single-file INSECURE oracles): `svg-dot/quoted-labels` (18 diffs, weightedScore 18) and `svg-dot/skinparam-font-color` (17 diffs, weightedScore 17). Both are held by the `accepted` block of `tests/oracle/svg-conformance/dot.golden.ratchet.test.ts` (the score never rises, and the row must keep diverging) and signed in `oracle/accepted-divergences.json`. The dot survey cannot see them: `parity-dot.json` compares the LEGACY `dot-cache` capture, where both sides are `PSystemDot`'s suppression page (cfb9ecd55), so both entries carry `surveyBlind`.

**Retire when** dot-engine measures with real font shaping, or the oracle host's graphviz stops kerning. Case (b) of the ratchet's `accepted` block then fails with GOOD NEWS: retire the ledger entries and the `accepted` pins.

## JSON diagrams

### ~~Array index keys (clarity)~~ — RETIRED (A5/T6b, maintainer, 2026-08-09)

This port used to draw an array element's zero-based index (`0`, `1`, `2`, …)
in the key column. **It no longer does.** The entry is kept, struck through,
because the reasoning it recorded was wrong on the facts and that is worth
knowing.

**The original claim was that upstream leaves the key column "blank" for array
entries, and that this was "most likely a gap rather than a deliberate design
choice."** Neither holds. Upstream builds an array line with the one-argument
`Line` constructor, which puts the VALUE in `b1` and leaves `b2` **null**
(`TextBlockJson.java:127-134`). There is no blank column: an array row has ONE
cell, and it is the value. Three things follow, all of them deliberate:

- `getWidthColB` skips lines whose `b2` is null (:251-258), so a pure-array
  node's column B contributes **zero** to its width.
- `drawU` draws the column divider inside `if (line.b2 != null)` (:311-314), so
  an array node gets **no divider at all**.
- The index is still computed — `isHighlighted("" + i, …)` — but only to
  resolve `#highlight`. It is never drawn.

**What retiring it bought, measured over the 92-fixture corpus:** mean document
dimension error 30.28 → **22.36**, and `{}` now renders a **10×18** node rect,
byte-identical to the jar (it was 27.788 wide, because the index column was
padding every array row).

**Why it was retired rather than kept:** it was accepted as a readability
improvement at a time when nobody had measured what it cost. It costs
conformance on every array row in the corpus — and the readability argument
was itself built on a misreading, since upstream's array rows are not missing a
label, they are a different shape.

Pinned by `tests/unit/json/layout.test.ts` ("array rows carry the value in
column A") and `tests/integration/json-style.test.ts` ("array rows match
upstream").

---

### ~~Primitive root — empty key cell~~ — RETIRED (unwind-U1, 2026-10-08)

Mirrored: a json scalar root is a one-cell array (`JsonDiagram.java:80-82`, `layout.ts#normalizeRoot`); a yaml scalar root is the "does not sound like YAML data" page (`YamlParser.java:53-54`).

### Value text — per-type colors (RETIRED 2026-08-09)

**This divergence no longer exists.** Value text now matches upstream: every
cell — string, number, boolean, null — renders in the node's own FontColor,
which `skin/plantuml.skin:446` sets to black for `yamlDiagram,jsonDiagram`.

It previously defaulted to an IDE-style palette (strings `#3A6E96`, numbers
`#A67F52`, booleans `#BE5D47`, nulls `#767676`), justified as making values
scannable at a glance.

**Why it was retired,** since the reasoning is the reusable part: the entry
claimed the palette was "applied via the theme layer", which implied the theme
system was built around it. Measuring the theme layer showed the opposite —
**all 20 built-in themes that set these four fields set all four to the SAME
colour**, i.e. every theme already reproduced upstream's single-FontColor
behaviour and discarded the palette. The per-type colouring was live in exactly
one place, the default theme, so it was a default that nothing downstream
wanted rather than a feature anything was built on.

The four theme fields (`stringValue`/`numberValue`/`booleanValue`/`nullValue`)
and `keyText` were removed on 2026-12-29. They were kept at first as "a real
channel", but nothing read them once the cells were drawn in the node's own
`FontColor` (`jsondiagram/TextBlockJson.java:339`): a caller's value drew
nothing. A theme sets the text colour through `graph.json.nodeFontColor`.

**Not the reason:** this does not make the family byte-conformant. The ADR-2b
geometry delta still moves every fixture's root dimensions, so `svg-json`'s
ratchet remains unable to admit anything under a zero-diff rule (see
`oracle/goldens/svg-json/README.md`). It was retired because its own
justification did not hold, not to chase a gate it cannot reach.

---

## Packet diagrams

### ~~Spanning field — no spurious stub at row boundary (bug fix)~~ — RETIRED (unwind2-S1, 2026-10-08)

The jar draws no stub; its spanning remainder block is `min(colWidth, carried width)` wide (`PacketDiagram.java:430,525-527`), mirrored in `src/diagrams/packetdiag/PacketDiagram.ts#placeOverflow` (pep T3a ported the engine file for file).

---

## ~~Bundled skins `sonyxperiadev` / `reddress` render instead of crashing~~ — RETIRED (unwind2-S8, 2026-10-08)

Upstream fixed the crash (11ed6720, #2797): `sonyxperiadev.skin` is the jar's style sheet verbatim (`src/core/skins-builtin-sonyxperiadev-*.ts`) and `skin reddress` is the jar's "Cannot find style" command error at the skin line (`TitledDiagram.java:159-182`, `src/core/skin-command.ts`).

---

## State diagrams

### ~~Border-point cluster with a `rank=sink` port node — inner nodes placed 2-17 px off graphviz~~ — RETIRED (2026-11-04)

Filed as library-forced in error. The defect was ours: the builder and the text
emitter held a linked composite's special point in `i`, where the jar declares
it in `ee`, before `i` opens (`ClusterDotString.java:148-152`), and re-declares
it inside only under `added == null` (`:182-183`). `dotEqual` folded the two
wrappers, so it could not see the difference; it now counts `ee`'s own
declarations. `viroxo-69-fito663` and the `state__hist-*`/`state__cluster-*` rows
of `oracle/goldens/diagram-style-scope.json` are conformant.
`docs/graphviz-issues/39-border-point-cluster-sink-port-node-placement.md` has the
trace.

### ~~Composite-anchor transitions: clip-rect family unported for border-point children~~ — RETIRED (lgm-T1b/T1d, 2026-10-08)

`SvekEdge.java:660-663` runs `projectionCluster.manageEntryExitPoint` before each line's `simulateCompound` (`:671-672`), and `Cluster.java:430` reassigns the shared `rectangleArea`, so the Nth line through a border-point composite clips against the result of N calls, and the composite is drawn after L solve-loop calls plus two draw passes (`Cluster.java:344-345`, `SvekResult.java:130-136`). Ported once in `src/core/svek/cluster-layout-frontier.ts#manageEntryExitPoint` (the arithmetic of `Cluster#manageEntryExitPoint`), driven in `allLines()` order by core `svek-edge-dot-line.ts#appendLine` and the line solve, and drawn from core `ClusterLayout`. (Retired in the state svek-driver step (#334): `state-transition-clip.ts` and `state-composite-drawn-rects.ts` are deleted; state's clipping is now core `svek-edge-line.ts` and the drawn box is core `ClusterLayout`'s, read back by `state/state-svek-pass-read.ts#drawnClustersOf`. Description's `layout-geo-post.ts` went the same way in its own step, #335.) Clipped link ends and the drawn box equal the jar's on `pesita-10-dene726` and eight authored state fixtures (`tests/fixtures/lgm-T1b/`, `lgm-T1d/`). Not this entry: `viroxo-69-fito663` differs before any clip (its DOT equals the jar's; dot-engine places the cluster's nodes off graphviz, see the entry below), tracked in `planning/next-missions.md`.

---

## Refusal error page: shape and attributed engine

**Status:** accepted, deliberate.
**Since:** 2026-08-25 (`dispatch-by-parse-attempt`).

Parse-attempt dispatch gave every engine the ability to REFUSE a source it
cannot fully parse, mirroring `PSystemCommandFactory#executeFewLines`
(`:169-175`). When every candidate refuses, this port renders an error page
the way the jar does — and two things about that page diverge.

**1. The attributed diagram type can differ.** The page prints
`(Assumed diagram type: X)`, and `X` comes from the MERGED refusal, which
`plans/dispatch-by-parse-attempt/decisions.md`'s D2 resolves by keeping the
highest-SCORING refusal (`PSystemError#score`: `trace.size() * 10 +
singleError.score()`, first-wins on a tie). That is upstream's own arithmetic,
but the scores are only equal to the jar's where the command tables are, so a
source both ports refuse can be attributed to different engines. Measured on
17 sequence-corpus fixtures whose refusal this port attributes to `state`
while every one of them is a SEQUENCE command gap — the attribution is
correct arithmetic over an incomplete table, not a routing decision.

Consequence for readers of the two conformance baselines: filter a coverage
bucket by the refusing LINE, never by the `engine` field.

**2. The page's geometry is not oracle-compared.** Where the jar renders a
diagram and this port refuses, the golden is a diagram and ours is an error
page; the pair is not a fidelity measurement and is not pinned as one. Those
fixtures are recorded in `refusal-baseline.json` as `known-gap`, each naming
the unported upstream mechanism with its `File.java:line`, and in
`routing-baseline.json` as `known-misroute` with the same citation.

## ~~Sequence activations are drawn at zero height~~ — CLOSED 2026-09-01

`sequence-participant-g-wrapper` / T2, 2026-08-27. Closed by
`sequence-activation-level`, 2026-09-01.

`ComponentRoseActiveLine#drawInternalU` returns before it opens its group
when the bar has no height (`skin/rose/ComponentRoseActiveLine.java:76-79`):

```java
if (dimensionToUse.getHeight() == 0)
    return;
ug.startGroup(UGroup.singletonMap(UGroupType.TITLE, stringsToDisplay.toTooltipText()));
```

The guard was understood, implemented, and then **deliberately withdrawn**,
because this port's *layout* disagreed with the jar's about which activations
are zero-height: 32 of the 121 activation-bearing fixtures laid out at least
one at `height === 0` where the jar gave it height. Porting the guard on top
of that input deleted boxes the jar draws — measured, it moved 24 fixtures'
root child count AWAY from the golden's.

**That input defect is fixed.** This port modelled activation state as ONE
open record per participant; upstream recomputes a nesting LEVEL and clamps
every deactivate with `level = Math.max(0, level - 1)`
(`LiveBoxes#getLevelAtInternal:100-108`). The single record could neither
nest (`A -> B++` four deep overwrote its own start) nor decline an unmatched
deactivate, and the zero-height bars were what those two failures produced.
`sequence-layout-events.ts` now carries the stack and the clamp, plus the
flush upstream gets for free (a level that never returns to 0 simply runs to
the end of the lifeline).

The census reports **zero** zero-height bars across all 157 activation-bearing
fixtures, down from 32 of 121. The guard is in, and
`tests/unit/sequence/renderer-lifeline.test.ts` asserts `''` — the inversion
the old test asked for by name.

The nested-bar INDENT went in straight after, on the level the stack now
carries: `LiveBoxes#drawOneLevel` moves each level right by
`(levelToDraw - 1) * drawer.getWidth() / 2` (`:365-368`), half the box's own
width per level. `kejoke-76-curu931`'s golden runs `x=52.075, 57.075, 62.075,
67.075` down four levels on a lifeline at `cx=57.075`, and this port now steps
the same way.

The MESSAGE-endpoint offset followed: `CommunicationTile#drawU` moves an
arrow's two ends out of the way of the bars they land on (`:328-350`), and
`CommunicationExoTile` does the same for its one end (`:122-129`). Both are
in, with upstream's asymmetry between the forward and reverse branches kept
verbatim — including the reverse branch's `level1 == 2`, which falls between
its `== 1` and `> 2` arms and gets no adjustment at all. The exo path already
had the arithmetic and was being fed a 0-or-1 stand-in; it now gets the real
level.

The SELF-message offset went in last, and it is two things rather than one.
`CommunicationTileSelf#drawU` (`:129-138`) shifts the loop right by
`levelIgnore`, and again by `levelConsidere - levelIgnore` when the message
opens a bar; `ComponentRoseSelfArrow#drawRightSide` (`:92-93`) then splits the
loop's two horizontal segments by the `deltaX1` between those two levels —
and by ONE PIXEL even when nothing is live, which this port had never drawn.
`MessageGeo.selfReturnX` carries the second segment's own x.

Both are exact against the jar. `jobadi-87-jegi648` (`activate Bob` then
`Bob -> Bob`) draws its segments at `cx + 5` and `cx + 6`;
`gesiba-07-rise357` (`B -> B ++` inside `A -> B ++`) at `cx + 5` and
`cx + 11`, the loop straddling the bar it opens.

## ~~Grouping-frame background shadow is not ported~~ — RETIRED (unwind2-S9, 2026-10-08)

group/ref frames read the faithful StyleBuilder's `group`/`reference` Shadowing and draw `ComponentRoseGroupingHeader.java:131` / `ComponentRoseReference.java:89-96`'s shadow; jar fixtures in `tests/fixtures/unwind2-S9/`.

## Background-pass rollout: three fixtures read as a rise the ratchet cannot mechanically clear

`sequence-frame-background-pass` T7, 2026-08-28.

Adding the missing `PlayingSpace#drawBackground` pass
(`teoz/PlayingSpace.java:109-117`) makes each grouping frame's outline
`<rect>` appear before its lifelines, matching the golden's position. On
three fixtures — `fobube-11-nifo424`, `junaxa-14-biko373`,
`rugeco-70-muro754` — `scripts/sequence-ratchet-adjudicate.ts` reports the
change as `regression`/`inconclusive` even though the added node is correct
and sits at the golden's own top-level index in all three (LCP/LCS both rise
to match; full measurement in
`plans/sequence-frame-background-pass/findings/adjudication.md` §3b/§4).

**Mechanism.** `classify` (`scripts/sequence-ratchet-adjudicate.ts:181-190`)
and its substructure exception `isSubstructureRise` (`:217-223`) both require
the top-level child-count distance to fall, or — for `isSubstructureRise` — to
hold while the score delta exactly equals the added nodes' own unit cost
(`:221` short-circuits to `false` the moment `live.childDistance >
base.childDistance`). On these three fixtures the document was already ABOVE
the golden's count for a pre-existing, unrelated reason, so adding one more
CORRECT node makes the distance rise, not fall or hold — neither classifier
rule can fire, and `classify` falls through to `regression` (or
`inconclusive` when a base score is `null`). The tool has no rule that can
distinguish "a correct node added to an already-oversized document" from a
real regression, because this mission's entire purpose was to add nodes to
documents that were already too large.

Pre-existing surplus per fixture, unrelated to this mission and left
untouched by it:

- `fobube-11-nifo424` — `newpage` inside an `opt`; the golden's page 1 stops
  at the newpage boundary and this port renders every page into one
  document. Same mechanism as `sequence-newpage-pagination`
  (`planning/next-missions.md`).
- `junaxa-14-biko373` — **CLOSED 2026-08-29 by
  `sequence-participant-symbols`, and the description above was wrong on
  both halves.** The title is NOT a count difference (`text` is 13 on both
  sides, measured), and the actor stick man's own count had already been
  fixed by `sequence-command-coverage` T13. The surplus was the DATABASE
  glyph alone: a hand-rolled `rect + line + line + ellipse` cylinder, five
  top-level elements per glyph where `USymbolDatabase#drawDatabase`
  (`USymbolDatabase.java:62-79`) draws two `UPath`s, twice over (head and
  footer). Body-group child count is now 41 with the golden's histogram, and
  its tag sequence matches at all 41 positions.
- `rugeco-70-muro754` — this port emits seven top-level `<g>` for three
  participants where the jar emits six. Narrow (one fixture measured), not
  separately filed.

**Category:** limitation, of the adjudication instrument rather than the
renderer — recorded so a future reader re-running the adjudicator does not
mistake these three for a real regression introduced by this port.

## Sequence participant labels precede their glyph, and `weightedScore` reads that as a rise

`sequence-participant-symbols` T7, 2026-08-29.

Routing the seven glyph-bearing participant kinds through their
`ComponentRose*` composition also corrected the DRAW ORDER: every stacked
`ComponentRose*#drawInternalU` calls `textBlock.drawU(...)` in BOTH arms of
its `head` branch and `stickman.drawU(ug)` only afterwards
(`ComponentRoseDatabase.java:81-88`, `ComponentRoseActor.java:73-80`, and the
identical bodies in Boundary/Control/Entity), so the label precedes the glyph
in document order whether it sits above it or below. `queue` and `collections`
keep glyph-then-label, and they are upstream's own two exceptions.

**This is not a divergence — the divergence was the previous order.** What is
recorded here is the measurement artefact it produces, so a future reader
re-running the ratchet does not mistake it for a regression.

**Mechanism.** `weightedScore` rose on ~73 fixtures across the same change
that made them structurally closer. `compareNodes` charges a tag-mismatch
short-circuit `units(actual) + units(expected)` — 12–15 for a text-vs-path
pair — and skips the subtree. Aligning the order removes those charges
(`junaxa-14-biko373` had 8 weighted diffs, it now has 0) and the subtrees they
skipped are then compared attribute by attribute, reporting their real
coordinate diffs. Those coordinates are dominated by two pre-existing
divergences outside that mission: a sequence `LEFT_MARGIN` of 30 against the
jar's 10, and `text-anchor="middle"` labels against the jar's left-anchored
`textLength` runs.

`scripts/sequence-ratchet-adjudicate.ts` cannot classify this class at all —
its `svg/g[1][childCount]` proxy is absent whenever the child COUNT already
matched, which is exactly when a pure re-ordering happens — so it returns
`inconclusive`. The complementary measurement, body-group child tag sequence
against the golden, moves the other way and monotonically: exact sequences
**506 → 511 → 576** of ~1122 rendered fixtures across `main` → batches 1–3 →
T6, and matched tag positions 48159 → 48327 → 49014 of ~105.9k. Full census in
`plans/sequence-participant-symbols/findings/adjudication.md` §4.

**Category:** limitation, of the adjudication instrument rather than the
renderer — the same shape as "Background-pass rollout" above, from the
opposite direction: there a correct node was ADDED to an oversized document,
here correct nodes were RE-ORDERED in a document whose count already matched.

## Divider rollout: three fixtures the adjudicator must call a regression

`sequence-divider-separator`, 2026-08-31.

Porting `ComponentRoseDivider` takes the `== label ==` divider from two drawn
elements to five (a 3px band, its two rules, a label box and the text). On
`digula-66-dipe776`, `vogegu-91-mave762` and `xedomi-77-libu804`,
`scripts/sequence-ratchet-adjudicate.ts` reports that as `regression` even
though the added nodes are correct — the label box matches the golden's
dimensions exactly on all three.

**Mechanism.** Identical to "Background-pass rollout" above, and for the same
structural reason: `classify` (`:181-190`) can only clear a rise whose
top-level child-count distance FALLS, and all three documents were already
LARGER than their golden before this change. Adding a correct node therefore
raises the distance and no classifier rule can fire. Measured at both refs —
the delta is exactly `+3 × (number of dividers)` in each, the 2→5 element
swap:

| fixture | ours before | ours after | golden | dividers |
|---|---|---|---|---|
| `digula-66-dipe776` | 66 | 75 | 50 | 3 |
| `vogegu-91-mave762` | 31 | 34 | 28 | 1 |
| `xedomi-77-libu804` | 52 | 64 | 48 | 4 |

Pre-existing surplus per fixture, untouched by this work: `digula` and
`xedomi` both carry `newpage`, where the jar renders page 1 alone and this
port renders every page into one document (`sequence-newpage-pagination`, the
same mechanism as `fobube-11-nifo424`); `vogegu` has no `newpage`: its two arrows are
`[hidden]`, which upstream draws nothing for
(`ComponentRoseArrow#drawInternalU:85-87` returns before the line, both heads
and the label) and this port draws in full, for want of a `hidden` field on
its `ArrowConfiguration`. Its 2 `line` + 2 `polygon` + 2 `text` surplus is
exactly those two arrows. Filed as `sequence-hidden-arrow`.

The complementary structural measurement moves the other way: body-group child
tag sequences matching the golden exactly go **574 → 589** across this change,
and matched tag positions 48987 → 49909 of ~105.9k. Full census in
`plans/sequence-divider-separator/findings/adjudication.md` §5.

**Category:** limitation, of the adjudication instrument rather than the
renderer. Two entries above now record the same blind spot from three
directions — nodes ADDED to an oversized document (background pass, and this
one) and nodes RE-ORDERED in one whose count already matched (participant
labels). The tool has no rule for any of them.


## `newpage`: `renderSync` returns page 1, and a new entry point returns all of them

`sequence-newpage-pagination`, 2026-09-01.

**Upstream:** one `@startuml` with `newpage` in it produces one image PER
PAGE. The jar writes them as `f.svg`, `f_001.svg`, `f_002.svg`, …
(`getNbPages()` is `countNewpage + 1`, `SequenceDiagram.java:517-519`), and
every golden in `test-results/dot-cache/sequence/` is therefore page 1.

**This port:** `renderSync`/`render` return **page 1**, matching the golden.
`renderPagesSync`/`renderPages` return **every page**, in order.

**Reason.** This port's render entry point returns ONE string. Emitting page 1
and stopping there would silently drop content the user wrote, so the pages
need a way out; returning them all from `renderSync` would mean concatenating
images the jar keeps separate. Maintainer decision, 2026-09-01.

**Precedent.** No other engine here paginates, and this is not an oversight:
`newpage` on a sequence diagram is the only command in the corpus that makes
one source produce more than one image. `PaginatedPlugin`
(`core/dispatcher.ts`) is optional for exactly that reason — an engine that
does not declare it takes a single-page path that is byte-for-byte what the
pipeline did before pagination existed. Note the axis: `renderAll` splits
`@startuml` BLOCKS, `renderPages` splits PAGES of one block.

**Category:** limitation of the port's own API shape, filled rather than
worked around.

### ~~The one pixel this costs~~ — RETIRED (unwind2-S4, 2026-10-08)

`footerShapeY` is the footbox top and `lifelineEndY` the clipped lifeline end, as in `PlayingSpaceWithParticipants.java:213-226`.

## Swimlane widths are measured from our own geometry, not by intercepting a draw

`activity-swimlane-rendering` D1, 2026-09-09.

Upstream sizes lanes by measure-by-drawing: `Swimlanes#computeDrawingWidths`
(`activitydiagram3/ftile/Swimlanes.java:379-395`) runs a real `drawU` through
`UGraphicInterceptorAllSwimlanes`, collects a `LimitFinder` min/max per lane,
then `swimlane.setMinMax(...)`; `computeSizeInternal` (`:396-434`) turns those
extents into widths, divider half-spaces and per-lane translates. This port
does not intercept a draw. `assignCoordinates`
(`src/diagrams/activity/layout/tile-coordinates.ts`) walks the tiles once in a
single column, buckets the placed nodes by lane
(`layout/swimlane-context.ts#measureLaneExtents`), and then applies
`computeSizeInternal`'s arithmetic verbatim over those extents
(`layout/swimlane-placement.ts#computeLaneOrigins`): `max(min, contentWidth)`
per lane (`:408`), `getHalfMissingSpace`'s literal 5 rising on title overflow
(`:437-449`), the centring translate (`:427-429`), one `dx` per lane.

**Why diverged:** upstream intercepts a draw because its ftiles expose no
geometry; ours do. CLAUDE.md's "upstream architecture is authoritative"
governs engine boundaries, dispatch and parser seams — not a measurement
technique whose reason for existing is absent here. The arithmetic that
produces the numbers is mirrored; only the way the inputs are collected is
not.

**Affects:** what counts as a lane's content. Upstream's `LimitFinder` sees
every drawn shape in the lane, including edge labels; ours counts placed
NODES only today (edge labels are a filed residual,
`activity-swimlane-cross-edge-y` in `planning/next-missions.md`). Where the
two disagree, the lane is narrower here by the label overhang.

**Category:** deliberate structural divergence, arithmetic preserved.

## Mindmap

### Two style paths: mindmap resolves styles through the ported style engine, every other engine through the flat `StyleMap`

**Category:** limitation (transitional architecture), recorded 2026-09-30 by
`mindmap-engine-port` (D1, `plans/mindmap-engine-port/decisions.md`).

**Upstream:** every diagram resolves styles through one engine —
`style/StyleBuilder.getMergedStyle(StyleSignatureBasic)` over a
`StyleStorage` loaded from `plantuml.skin` and muted, in source order, by
each `skinparam` and `<style>` block (`skin/SkinParam.java:155-265`). Mindmap
needs the parts the port's flat map cannot express: `:depth(n)` levels,
`*` starred selectors, stereotype signatures and the `STEP_BY_PARENT`
priority walk up the parents (`mindmap/Idea.java:96-104`, `wbs/WElement.java:110`).

**This port:** `src/core/style/` is a faithful port of that engine
(`PName`, `SName`, `Value*`, `DarkString`, `StyleSignatureBasic`, `StyleKey`,
`Style`, `StyleStorage`, `StyleBuilder`, `parser/StyleParser`, `StyleLoader`,
`FromSkinparamToStyle`), seeded from the oracle jar's `skin/plantuml.skin`
embedded verbatim (`src/core/style/skins/plantuml-skin.ts`, drift-gated
against the jar). Mindmap was its first engine
(`src/core/style/mindmap-style-builder.ts`, `src/diagrams/mindmap/`); the
updates below name the others.

**What still reads the flat `StyleMap`** (`src/core/skinparam-style-block.ts`),
which drops `:depth(n)`/`*` selectors and refuses nesting deeper than two
levels: the theme fields the `src/core/style-map-*.ts` modules write for the
engines that still take a value off the theme; and class notes
(`style-map-note.ts`, #304).

**Update (jse, 2026-10-29).** The json family (`@startjson`/`@startyaml`/
`@starthcl`) now resolves every style through the engine too, at the jar's
signatures (`TextBlockJson.java:138-152,286-299`, `SmetanaForJson.java:112-125`):
the parse builds a `JsonSkinParam` (`src/diagrams/json/json-skin-param.ts`),
`resolveJsonStyles`/`styleToUse` (`json-style-resolve.ts`) feed measurement and
paint, and the hand-keyed json `StyleMap` projection
(`style-map-json-diagram.ts`, `computeJsonGraphOverride`) is deleted. The
`Theme.colors.graph.json` TYPE and its theme seeds remain (public type) but
nothing reads them.

**Update (csq, 2026-12-21).** Every element of the class, state and description
engines but the class note reads its own merged style too, on the builder
upstream uses for it; no `style-cascade-*` module is left.

**Consequences.** A `<style>` block is parsed twice on a multi-diagram source
(once per path). The two paths agree on the 142-fixture mindmap corpus and on
every other engine's ratchet (the all-engine survey moved no non-mindmap
fixture at any batch close), but a skinparam that both paths read can in
principle diverge; none does today.

**Migration path (a later mission per engine):** build the engine's
`StyleBuilder` with `buildMindmapStyleBuilder`'s sibling for that engine,
replace its `StyleMap` reads with `getMergedStyle(signature)` calls at the
`SName` signatures upstream uses, and retire the flat cascade for that
engine. WBS and the cuca family (class, state, description) are done.

### Error pages print this port's version, and the source name is `string`

**Category:** kept by user ruling (2026-10-08): the error page names this port and its version so a user is never told they ran PlantUML; the source name is platform-forced (`renderSync` receives markup, not a file). `fogari-75-febu345` / `femiba-70-duvi238` render the
jar's `PSystemError` page kind, colours and layout, but the first line reads
`plantuml-engine version 0.2.0 / unknown [Unknown compile time]` where the jar
prints its own version, and `[From string (line N) ]` where the jar, invoked
on a file, prints `[From in.puml (line N) ]` (`renderSync` receives markup,
never a path; the default `sourceDescriptionOf` leaves in
`src/core/internal-render-options.ts`). The line number itself
matches since T6f, and for every engine since #287 (`refusedAt`, `noiseFreeAt`
and `finalRefusedAt` in `src/core/parse-refusal.ts`, `upstreamRefusedAt` in
`src/core/command/PSystemBasicFactory.ts`).

**No longer measured by the survey (user ruling 2026-10-10).** The survey does not compare error pages element-by-element (the four authored error-row gates do, with the footer exempt; next paragraph): when the stock jar errors and we render our own error page the fixture is conformant (`docs/svg-conformance.md`, "Error pages"). The version and source-name differences therefore appear in no survey; the ruling above still holds for production output.

**Page width (user ruling 2026-11-24, #283).** On a page with no Welcome block the version line can be the widest text, so it sets the page width; the authored error-row gates count that width (`svg/@width`, `svg/@viewBox[2]`) as footer when the version block is the widest block on both pages and each page's width follows it (`docs/svg-conformance.md`, "Error pages", "The version line's width").

### `version` page prints the port's own environment

**Category:** platform-forced — a browser library has no Graphviz binary, JVM or environment to report (maintainer ruling D14, 2026-10-13, `plans/utility-factories-port/decisions.md`). `@startuml version @enduml` renders upstream's `PSystemVersion.createShowVersion` page (`PSystemVersion.java:155-185`) with this port's values, never the oracle host's: the first line names `plantuml-engine` and its version (journal row 24a); Git Commit, Build Time and License come from `src/core/version.ts` and `License`; the Graphviz block is the one line `testdot` prints, `<b>@knowvah/dot-engine</b> ""<version>""`, by ruling and not by platform ("Key tools and `testdot` describe plantuml-engine", below). Omitted, each with its Java line in `src/diagrams/version/PSystemVersion.ts`: the INSECURE-only `Loaded from` / Word-mode lines (java:164-172; the port has no jar path and no Word mode, and the jar's LEGACY default prints neither), the JVM system properties (`OptionPrint.interestingProperties`, `OptionPrint.java:62-82`) and `PLANTUML_LIMIT_SIZE` (`OptionPrint.interestingValues`, :84-88) — upstream's own browser build (TeaVM) drops the same two blocks. Against the 1.2026.8beta1 probe the page is 8 lines where the jar's is 15; every kept line has the jar's x, font and spacing, and the jar's y down to the Graphviz line; the blank after it sits one line higher, because "Installation seems OK. File generation OK" is dropped (`tests/unit/version/PSystemVersion.test.ts`).

### `about`, `authors` and `version` credit the TypeScript port

**Category:** kept by user ruling (2026-10-14). No library forces it; the maintainer credits the port's author on the pages that credit PlantUML's contributors. One line is appended after everything the jar prints, in the jar's own forms (`src/diagrams/version/PSystemVersion.ts`, `PORT_AUTHOR_ROLE` / `PORT_AUTHOR`): `about`/`authors` (`createShowAuthors` and `getAuthorsStrings`, `PSystemVersion.java:195-224`) end with `<u>TypeScript port</u>: Scott Seely (sseely)` after the closing blank, and `version` (`createShowVersion`, java:155-185) ends with `<b>TypeScript port</b> ""Scott Seely (sseely)""`. The GitHub login follows the jar's own handle-as-name entry (`Stdlib Icons: tupadr3`). Appending keeps every jar line at the jar's x/y; only the page height (+12) and the logo's y (+12) move. `compareSvg` re-aligns a page whose element count changes, so the authored utility diff-baseline charges `cov-about`/`cov-authors` 138 (8 without the line) and `cov-version` 130 (120 until 2026-12-13, when the #232 ruling changed its Graphviz block; 134 before the credit line); `tests/unit/version/PSystemVersion.test.ts` still compares the jar-line part of `about` with the jar probe diff-for-diff.

### Key tools and `testdot` describe plantuml-engine

**Category:** kept by user ruling (2026-11-13, #182). No library forces it. The maintainer ruled: (1) "Inspired by, not conformant": mirror the regexes, the page kind, the header and the line order, make every line true for plantuml-engine, and sign every row as an accepted divergence; (2) on `testdot`, GraphViz maps to `@knowvah/dot-engine`, printed `<b>@knowvah/dot-engine</b> ""<version>""`; (3) no "dot too old" branch, not ported as dead code; (4) no file-generation probe, so "Installation seems OK. File generation OK" goes too. On 2026-11-23 (#232) the maintainer ruled that rulings 2 to 4 apply to the `version` page as well.

**What is claimed.** All six regexes upstream's factory matches (`PSystemVersionFactory.java:62-87`, inside the JVM arm): `testdot`, `keydistributor`, `keygen`, `keyimport(\s+[0-9a-z]+)?`, `keycheck <sig> <key>` and the one-argument `keycheck <key>` of upstream 3a4d1675141, each `(?i)^...\s*$` (`src/diagrams/version/PSystemVersionFactory.ts`). Each draws upstream's page kind, a black-on-white `GraphicStrings` text list, in upstream's classes (`PSystemVersion.createTestDot` / `createKeyDistributor`, `PSystemKeygen`, `PSystemKeycheck`). The key pages print the header `about` prints: `plantuml-engine version <v>` (ruling 2026-10-08) and `(MIT source distribution)`.

**Line by line** (`plans/version-key-tools/decisions.md` D5):

| Page | Kept | Replaced or dropped |
|---|---|---|
| `testdot` | line order; no logo | line 1 is this port's `fullDescription()`; line 2 `<b>@knowvah/dot-engine</b> ""<version>""` for `<b>GraphViz</b> ""<dot -V>""` (`GraphvizUtils.java:126`); "Installation seems OK. File generation OK" dropped (ruling 4); the INSECURE-only `GRAPHVIZ_DOT` / `Dot executable is` lines and the `ExeState` errors have no counterpart (no executable) |
| `version` (Graphviz block) | one block, between the jar's two blanks (java:173, :176) | the same line as `testdot`'s line 2, and the same lines dropped; the page's other lines are in "`version` page prints the port's own environment", above |
| `keydistributor` | `No license found` (true here: no distributor licence) | nothing: jar-identical |
| `keygen`, `keyimport [key]` | header, blank line | lines 4-5 say `plantuml-engine has no <i>Professional Edition License</i>:` / `it is <b>MIT</b> software and needs no license key.` instead of asking for a QR code mailed to PlantUML; no QR image (the MIT edition's `FlashCodeUtilsNone`) |
| `keycheck` (both forms) | header, `<u>Provided license information</u>:`, closing blank | line 5 `No license key was checked: plantuml-engine reads none.` instead of "No valid license found. A named license is bound to the machine it was issued for." |

**Not ported, because no path in this build reaches it** (cited in each class's JSDoc): `PLSSignature` key decoding, so every key is NONE and `keygen`'s valid-key branch (`PSystemKeygen.java:87-110`), its installed-licence footer (:131-138) and `PSystemKeycheck.addDetails` (:118-125) cannot run; `createKeyDistributor`'s licence branch (`PSystemVersion.java:249-256`); `PSystemKeycheck.drawFlash`, which upstream never calls either. The issue's words: "Don't invent a license store or a key check that doesn't exist."

**The engine's version.** `@knowvah/dot-engine` exports no version at runtime, so `version` and `testdot` print `DOT_ENGINE_VERSION` (`src/core/version.ts`), pinned by `tests/unit/core/version.test.ts` to the installed package and to the tarball in `package.json`; a bump that forgets the constant fails `npm test`.

**One block, two pages.** Upstream's `version` and `testdot` both call `GraphvizUtils.addDotStatus` (`PSystemVersion.java:175`, `:238`), so the jar prints one Graphviz block on both. The port's two pages also call one `addDotStatus` (`src/diagrams/version/PSystemVersion.ts`), so both print the engine line alone, and neither runs a layout. `version` keeps its other lines.

**Rows.** No corpus row uses these commands. The authored rows under `tests/fixtures/utility/` are measured in `oracle/goldens/svg-utility/authored-baseline.json`, and the eight that diverge are signed in `oracle/accepted-divergences.json` as `authored-utility/<slug>`: `cov-testdot`, `cov-testdot-upper-trailing` (23 diffs, weighted 29), `cov-version` (97 diffs, weighted 130), `cov-keygen`, `cov-keyimport`, `cov-keyimport-key` (23 diffs, weighted 28), `cov-keycheck`, `cov-keycheck-one-arg` (9 diffs, weighted 9). `cov-keydistributor` measures 0 diffs and is conformant. `cov-keycheck-refuse-dash` and `cov-keyimport-refuse-dash` (`a-b` is outside `[0-9a-z]`) are refused on both sides and score the error-page residual 5 of every authored error row.

### `license` page describes plantuml-engine

**Category:** kept by user ruling (2026-11-12, #179). No library forces it. The user ruled: "The `license` page must describe this distribution, plantuml-engine, not the jar's." `@startuml` / `license` / `@enduml` (and `licence`, `LICENSE`) renders upstream's page through upstream's structure in `src/diagrams/version/License.ts`: the four methods `header1`, `header2`, `end3` and `addMit`, the order of their additions, the Professional Edition branch (`License.java:120-127`, `addLicenseInfo` :374-388) and the statistics branch (:212-216, off). Every line the ruling does not list is upstream's MIT edition (D13, "QR codes draw blank" and "Sudoku is not included" above).

**Line by line** (`License.java` line numbers are those of upstream `b066ee08c`; at the current pin, `1b659af4e`, they are 2 higher):

| # | Upstream | plantuml-engine |
|---|---|---|
| 1 | `\| PlantUML : a free UML diagram generator` (:117); `(C) Copyright 2009-2027, Arnaud Roques` (:133); `Project Info: https://plantuml.com` (:135) | `\|      plantuml-engine : a TypeScript port of PlantUML`; `(C) Copyright 2026, Scott Seely` and `Ported from PlantUML, (C) Copyright 2009-2027, Arnaud Roques` (the year range is upstream's, by the 2026-11-24 ruling on #290; `tests/unit/version/License.test.ts` holds it to the jar captures); `Project Info:  https://github.com/knowvah/plantuml-engine` and `PlantUML:      https://plantuml.com`. The blank and rule lines stay |
| 2 | "If you like this project or if you find it useful, you can support us at:", the patreon/liberapay/paypal lines, the `<qrcode:…>` line and the `""`/`" "` pair (:139-151) | dropped: those links fund upstream, not this port. `header2` keeps upstream's `(text, licenseInfo, withQrcode)` signature with the last two unused |
| 3 | `PlantUML is free software; you can redistribute it and/or modify it` (`addMit`, :243) | `plantuml-engine is free software; you can redistribute it and/or modify it`; the rest of the MIT text stays (it matches our `LICENSE`) |
| 4 | "PlantUML can occasionally display sponsored or advertising messages. …" and its blank (:191-196) | dropped: we draw no sponsored or advertising messages |
| 5 | `Images (whatever their format : PNG, SVG, EPS...) generated by running PlantUML` (:199); `It is not even necessary to stipulate that they have been generated with PlantUML,` / `although this will be appreciated by the PlantUML team.` (:205-206) | `Images (SVG) generated by running plantuml-engine`; `It is not even necessary to stipulate that they have been generated with plantuml-engine,` / `although this will be appreciated.` (these two lines are marked "wording by Claude" in the ruling). The exception paragraph (:208-210) stays |
| 6 | `This distribution bundles a minimal set of GraphViz files …` / the IGY lines (:218-224, both `isThereArchive` arms) and `(see https://plantuml.com/graphviz-dot )` (:225) | `This distribution does not bundle or install GraphViz: layout uses` / ` @knowvah/dot-engine, a TypeScript port of GraphViz dot (EPL-2.0).` (leading space kept) / `(see https://dot-engine.knowvah.com/ )`. `LicenseBuild.isThereArchive` is gone |
| 7 | the credits (:227-236) | kept in upstream's order: OpenIconic, Archi, Stdlib AWS, Stdlib Icons, both ASCIIMathML lines, Themes, Twemoji. Dropped: CafeUndZopfli and Brotli (:233-234; not shipped). Added after Themes, before Twemoji, one line for each other author of the 35 themes core ships (`NOTICE`; the 2026-11-24 ruling on #290, wording by Claude): `Themes (c) by Drakemor https://github.com/Drakemor/RedDress-PlantUML`, `Theme spacelab-white (c) by KingPlus-lang https://github.com/bschwarz/puml-themes`, `Themes (c) by future-architect (Apache-2.0) https://github.com/future-architect/puml-themes`, `Theme _none_ provided by The-Lum`. The themes in the two opt-in packages are not credited on the page. Added after Twemoji, before the closing blank, in the ruling's order: `KaTeX (c) by Khan Academy and other contributors https://katex.org/`, `ELK layout by @knowvah/elk-engine (EPL-2.0) https://github.com/knowvah/elk-engine` (printed by the 2026-11-24 ruling on #282, once #265 made `@knowvah/elk-engine` the only ELK backend; nothing is credited for `elkjs`), `pako (c) by Vitaly Puzrin and Andrei Tuputcyn https://github.com/nodeca/pako`, `xmldom (c) by Christopher J. Brody and other contributors https://github.com/xmldom/xmldom` (wording by Claude) |

**Rows.** The page is now 581 × 827 (68 lines, no image) where the GPL jar draws 518 × 842 with three 99×99 QR codes (`tests/unit/version/PSystemLicense.test.ts`). The authored rows `cov-license`, `cov-licence` and `cov-license-upper` measure 159 diffs, weighted 223 (was 163 / 197 before the theme authors and the year, #290; the weighted score rises because the page now draws 68 rows against the jar's 64, where both drew 64 before, and the comparator charges the unmatched rows at their full size in one diff, weight 65; `oracle/goldens/svg-utility/authored-baseline.json`), and are signed in `oracle/accepted-divergences.json` as `authored-utility/<slug>`. `cov-refuse-license` (`license` twice) is the error page and is unchanged. `tests/unit/core/PlainStringsDiagram.test.ts` still pins the jar's own lines.

### We draw where the jar errors

**Category:** kept by user ruling (2026-10-10). No library forces it. The diagram parses fine for us, and the maintainer accepts drawing it over mirroring the jar's error. The row stands only once the **primary PlantUML release** also errors on it: the official `plantuml.jar` from the latest GitHub release, run as the stock record runs it (no `-D` flags, `-stdrpt:1`, exit 200 = `ExitStatus.ERROR_200_SOME_DIAGRAMS_HAVE_ERROR`).

On 2026-10-10 all 57 such rows errored under v1.2026.8 (`149874a`): wbs 28, unknown 13, gantt 10, regex 2, and c4, chronology, ebnf and salt 1 each.
- **47 rows:** same line and message as the stock record in `oracle/goldens/stock-error-pages.json`.
- **9 rows:** stdrpt reports no line on either jar.
- **1 row (`wbs/link-URL-tooltip-0`):** the jar crashes writing the SVG (`IllegalArgumentException` at `SvgGraphics.java:1156`).

Each row is signed in `oracle/accepted-divergences.json`. The survey still prints these rows `diverged` with `firstDiff: 'error-page'`. A new row of this kind needs the same release check before it is signed.

No signed row waits on an engine any more. `svg-regex/bakuza-41-bulo451` and `svg-regex/tajefa-31-pefi801` are no longer divergences: the regex engine (#126) refuses their line 2 with the jar's `Error parsing: Bad quantifier {([^{}` (`RegexExpression.java:244-265`), so the jar errors and we error. Their entries are retired, confirmed by the maintainer on 2026-11-11 (#167). `svg-ebnf/ladifa-97-keme950` is the same case for the EBNF engine (#125): it refuses line 5 with the jar's `Syntax Error?`, and its entry is retired, confirmed on 2026-11-10 (#166). The four nwdiag rows `svg-unknown/jifoke-84-jude859`, `ligalo-62-suvu444`, `torazi-09-gago377` and `zeceme-22-rade890` are the same case for the nwdiag engine (#124), confirmed on 2026-11-10 (#165).

Two cases with no corpus row, accepted by the maintainer on 2026-11-03 (#110). Both give exit 200 under v1.2026.8 (`149874a`):
- **A gradient `LineColor` reaching `partition`** (`root { LineColor #0A0-#00A }`): the jar throws `UnsupportedOperationException` at `HColor.withDark` (`HColor.java:126`), from `ValueImpl.asColor` (`ValueImpl.java:106`) and `FtileGroup.<init>` (`FtileGroup.java:102`). We draw the partition.
- **`:a| <<foo>>`:** the jar reports `Syntax Error?` on that line. We draw an activity box, with the stereotype and any lines after it in the label.

On 2026-11-04 the maintainer accepted 26 more rows #109 captured, after reviewing each drawing beside the jar's error page (#143). All 26 exited 200 under v1.2026.8. Ten remain signed in `oracle/accepted-divergences.json`; the rest sit in its `retired` list, each with its `retiredBy`. The ruling on #152 (2026-11-05) retired `dulone-62` and `losote-76`: a duplicate `map` or `object` now errors as the jar does (`CommandCreateMap.java:165-166`, `CommandCreateEntityObject.java:121-122`).

An unknown bare colour (`#zzblue`, `<<(F, zzgrey)>>`) is one such case: the jar raises `NoSuchColorException` (`Colors.java:103`, `StereotypeDecoration.java:163`). We paint it neutral grey, LightGray `#D3D3D3` (`HColorSet.ts`, `colorOrNeutral`), by maintainer ruling on 2026-11-04. Where a command sets the colour on its entity, the throw is the command's `badColor()` and we draw the jar's own error page instead: description's components and use cases (cmde T6), and every class declaration, `object`, `map`, `json`, `package`, `namespace` and mixed element (cuca-model-class T6; `CommandCreateClass.java:237-246`, `CommandCreateEntityObject.java:145-147`, `CommandNamespace.java:126-128`). The neutral stays for a class's spot stereotype and notes. Activity diagrams do the same at every such site (#189): arrow colours (`HtmlColorAndStyle.java:100`, which also reads `thickness=N`, `plain` and `norank` as colours), `link #c` (`CommandLink3.java:84`), swimlanes (`CommandSwimlane.java:98`, `CommandSwimlane2.java:105`) and notes (`Colors.java:103` via `CommandNote3.java:127` and `CommandNoteLong3.java:129`). A `name:value` part such as `#line:zzblue` is different: `Colors.java:112` reads it with `getColorOrNull`, the jar draws, and we mirror the jar. The ruling ends at `object` and `json` declarations and at a new sequence participant, which hand the whole capture to `getColor` (`CommandCreateEntityObject.java:145-147`, `CommandCreateJson.java:223-225`, `CommandParticipant.java:183-185`): there a `name:value` capture such as `#line:red` errors with `No such color`, and the port errors too (`HColorSet.ts`, `refusesAsBareColor`; #190, #191). For the sequence participant that failure hands the source to the next diagram type, which usually draws it. This adds no divergence.

### Ditaa is not included

**Category:** edition mirrored by user ruling (2026-11-04, #111), reversing the 2026-10-14 ruling to keep it. Upstream comments out `PSystemDitaaFactory` for MIT (`PSystemBuilder.java:165-167`), and the library it calls, `org.stathissideris.ascii2image`, is LGPL-3.0-or-later in 26 of its 28 files. Translating it into this MIT package would look like a derived work. No engine was ever ported. `@startditaa` draws the unknown-diagram sentinel, where upstream's MIT edition would return `PSystemUnsupported` (`PSystemBuilder.java:283`), the same sentinel gap every tag with no engine has (`src/core/dispatcher.ts`). The oracle is the GPL build, which writes a PNG even when asked for SVG, so both rows read `oracle-error` and are signed in the ledger.

### `path` under INSECURE draws an SVG page, not the jar's PNG

**Category:** library-forced — `renderSync` returns an SVG string (`src/index.ts`), by user ruling 2026-11-13 (#178, option 2). Upstream adds `PSystemPathFactory` only when the profile is INSECURE (`PSystemBuilder.java:178-179`); the port registers `pathPlugin` in the same slot with `registeredOnlyUnder: INSECURE`, so under every other profile the source is the same syntax-error page as before (the `cov-path-*` factories rows, weightedScore 5). Under INSECURE, `PSystemPath#exportDiagramNow` is `GraphicsPath#writeImage` (`PSystemPath.java:59-63`), which writes a PNG whatever the requested format: `GraphicsPath.java:66-88` draws `UMotif#drawHorizontal(ug.apply(BLACK), 20, 20, 1)` on a fixed 50×50 white `EmptyImageBuilder`, and the jar answers `-tsvg` for `path ABCabc` with a 285-byte PNG. We draw the same motif through `UGraphicSvg` as a 50×50 SVG page with one black path, fixed at that size whatever the motif's extent (`SvgOption.fixedDim`), with the PNG's points: `path ABCabc` runs `M20,20` through 17,17 · 15,14 · 14,11 · 16,11 · 19,11 · 16,12. A character outside `A-Z`/`a-w` throws `IllegalArgumentException` from `UMotif.convertFromChar` (`UMotif.java:94-102`) at export, as the jar's crash page does, and we render our error page (conformant by the 2026-10-10 rule). No corpus row reaches the factory: surveys render under LEGACY. Pinned by `tests/unit/eggs/PSystemPathFactory.test.ts`, `GraphicsPath.test.ts`, `PSystemPath.test.ts` and `tests/unit/core/dispatcher-security-gate.test.ts`.

### Sudoku is not included

**Category:** edition mirrored by user ruling (2026-10-13, ufp D13: mirror the MIT edition). Upstream registers `PSystemSudokuFactory` only outside `__MIT__ __EPL__ __BSD__ __ASL__ __LGPL__` (`PSystemBuilder.java:161-164`, `// ::comment when __MIT__`) and strips the `sudoku/` package from every non-GPL edition, so in the MIT edition no factory accepts `sudoku <seed>` and the `@startuml` candidates refuse it. We draw that syntax-error page; the GPL oracle draws a puzzle. Rows: `unknown/gazale-13-tadu312` (`sudoku 5678`) and `unknown/lazama-75-loli189` (`sudoku 1234`). Checked 2026-11-06 against an oracle of a line no factory accepts (`nosuchkeyword 1234`): our page differs from the jar's only in the echoed line, the version line (kept by ruling, `README.md`) and the `[From …]` file name. `README.md` ("Mirrors upstream's MIT edition") says the same.

### QR codes draw blank (MIT edition)

**Category:** edition mirrored by user ruling (2026-10-13, ufp D13: mirror the MIT edition). The zxing encoder is
removed from every non-GPL edition (`FlashCodeUtilsZxing.java:54`, `// ::remove file when __MIT__ …`), so
`FlashCodeFactory#getFlashCodeUtils` (`FlashCodeFactory.java:42-58`) falls back to `FlashCodeUtilsNone`, which draws a
blank 10×10 image at the requested scale (`<qrcode:…>` defaults to scale 3: 30×30). The oracle is the GPL build, whose
zxing encodes a real code (29 modules × 3 = 87×87). Row: `nomave-73-kuro838` (53 diffs, aar-T6a, 2026-11-06): every one
is geometric — the image size and the title and box sizes and x/y it shifts — with no colour, font or structure diff.

### `help font` lists no fonts

**Category:** library-forced, by maintainer ruling (2026-11-11, #169): a browser-safe library has no API that enumerates the host's installed fonts. `CommandHelpFont#executeArg` (`help/CommandHelpFont.java:71-81`) writes `<b>Help on font`, a blank line and ` The possible font on your system are :`, then one `* <name>` line for each entry of `GraphicsEnvironment.getLocalGraphicsEnvironment().getAvailableFontFamilyNames()`, the JVM host's font families. The port ports the command whole (`src/diagrams/help/CommandHelpFont.ts`). Its `availableFontFamilyNames()` seam returns no names, so the page is the three header lines only, 49 px tall, where the oracle host's jar lists 196 families on a 276×3137 page. Copying the oracle machine's list was rejected: it would pass the comparison by copying the test's own data, and would print a stranger's fonts. Rows: `unknown/cikoge-60-riti614` (`help font`) and `tests/fixtures/factories/cov-help-fonts.puml` (`help fonts`). `listfonts` (`PSystemListFontsFactory`, #135) reads the same list, and this ruling covers it. Since factories-tail-port (#135) it is ported (`src/diagrams/font/PSystemListFonts.ts`), and both callers read the one seam, `src/core/available-font-family-names.ts` (`PSystemListFonts.java:52`, `CommandHelpFont.java:73`). Its page is the header `   <b><size:16>Fonts available:` and a blank line, 39 px tall, where the oracle host's jar draws one line per family, each sample in its own font, on a 248×2355 page. More rows: `unknown/jivufi-79-simi298`, `unknown/jodesa-24-lovo810`, `unknown/kubuju-35-neji041`, `unknown/vofomo-62-gure525` (`oracle/goldens/svg-factories/diff-baseline.json`), and `tests/fixtures/factories/cov-listfont-bare`, `cov-listfont-text`, `cov-listfont-creole`, `cov-listfonts-bare`, `cov-listfonts-text`, `cov-listfonts-upper` (`authored-baseline.json`).

### ~~Rows pinned to unreleased upstream fixes (plantuml/plantuml#3030, #3032)~~ — RETIRED (re-pin to b066ee08c, 2026-11-23)

Upstream merged all three fixes: #3030 (`3a4d96cb3`), #3031 (`93ebfacc5`) and #3032 (`fe547cc6f`, the merged form of #3033). The oracle jar is now built from upstream master b066ee08c plus the five seam commits, so every row that took its oracle from a patched fork build is an ordinary conformant row under the pinned jar. The port mirrors the merged forms (`ChartNumber`, `ChartAxis#withNiceRange`, `checkRange`, `checkAutomaticRanges`; `PythonLine`, `PythonChunks`, `TContextPython`).

### Chronology draws, though the jar has no such diagram

**Category:** kept by user ruling (2026-11-03, #110). No library forces it. `ChronologyDiagramFactory` is commented out at `PSystemBuilder.java:184`, so `@startchronology` is an error in the jar (exit 200 under v1.2026.8), and we keep the engine and draw it. Every chronology source falls under this ruling, and the one corpus fixture is signed as `svg-chronology/lenudo-53-nade902`.

### ~~Embedded `{{ }}` diagram slots: the deterministic-text oracle reserves 42×42~~ — RETIRED (lgm, oracle seam #3 + T1e, 2026-10-08)

Oracle seam #3 (fork `37c07dce45a`, `oracle/patches/0003-oracle-svg-property.patch`) makes the width-table bounder answer `matchesProperty("SVG")` like `StringBounderSvg.java:67-69`; `EmbeddedDiagram#calculateDimensionSlow` now takes the SVG arm (`EmbeddedDiagram.java:129-133`) and the ink pass `LimitFinder#drawImageSvg` (`LimitFinder.java:99-100,201-204`). The 38 cached fixtures with `{{` were re-captured. The port had fitted the old slot in the description and class embed paths; every `{{ }}` slot is now the nested document's `UImageSvg` size in every engine (`tests/fixtures/lgm-T1e/`). The `svg-unknown/semutu-45-zeno907` ledger entry is withdrawn (moved to `retired`).

### ~~Deterministic-text oracle crashes on a lone space (measurement artefact)~~ — RETIRED (instrument-space-width, oracle seam #4, 2026-10-09)

Oracle seam #4 (fork `eb0f3cff7df`, `oracle/patches/0004-oracle-space-width.patch`) measures each U+0020 as U+0021 — the table's own 44-tenth advance, the one `!` and U+00A0 already have, and the one Helvetica (Core14 AFM `WX 278` for both) and Arial (569/2048) give the space — and rounds the width to float like the stock SVG bounder (`FileFormat.getJavaDimension` reads `FontMetrics.getStringBounds`, a `Rectangle2D.Float`). `DeterministicMeasurer` mirrors both; `WidthTableMeasurer` stays the verbatim table. The whole oracle was re-captured one JVM per fixture (`scripts/recapture-oracles.ts`): 47,920 of 47,920 unscaled space-bearing oracle text runs now equal our measurement, the 33 crash pages of the old instrument fell to the 6 that pre-date it (all four named above now render real diagrams, deterministically, and are gated again), and every port defect the zero-wide space had hidden was fixed in the same mission (`plans/instrument-space-width/`). The production measurer is unaffected by the instrument change itself (b0 → b1 manifest: 0 changes).

### `@startflow` box order follows Java identity hashes — compared without the order (ruling #174, 2026-11-12)

**Category:** ruled (#174, 2026-11-12): the comparison leaves out the order of the boxes (`docs/svg-conformance.md`,
"Flow box order"). `authored-flow/cov-shift-three`, whose places change too, is signed (2026-12-31, #136).
`FlowDiagram#tilesBoxes` and `TilesField#positions` are `HashMap`s keyed by `Tile`, which has no `hashCode`
(`flowdiagram/FlowDiagram.java:77`, `golem/TilesField.java:59`). The jar draws the boxes, and after a `moveAllToEast`
shift places them, in identity-hash order, which changes per run: `bemixo-79-xulu250` rendered 6 times gave 6 SVGs and
1 multiset, and `cov-shift-east`/`cov-many-shift`/`cov-shift-three` gave 2/4/4 layouts in 8 renders. The port
(flow-engine-port, #132) iterates in insertion order, one order the jar can produce, so every multi-box row is
multiset-equal to its oracle or a recorded layout (`flow.multiset.ratchet.test.ts`) but matches the positional compare
only by chance. **Rows:** `unknown/bemixo-79-xulu250` (`diverged`) and the 38 multi-box fixtures in
`tests/fixtures/flow/` listed on #174. No library forces this; the JVM does, so it is a ruling, not a divergence.
The popups of a salt menu have the same cause (`ElementMenuBar.java:54,123`); `authored-salt/cov-menu-three-popups` is
signed (2026-12-31, #136).

## Extensions (user ruling 2026-10-23)

**Category: limitation (upstream drops styling the port can honour).**

**Ruling.** Where the jar ignores styling input that the port can honour, the
port honours it as a documented extension. Output for a source without that
input stays byte-identical to the jar's; the user ruled this on 2026-10-23
(`plans/lengthadjust-document-wide/decisions.md`, Amendment 1, D9/D10).

**Upstream.** json, yaml, hcl and files parse through `StyleExtractor`; its
`skinparam` branch keeps only `handwritten` (`StyleExtractor.java:88-96`); the
files diagram applies the extracted `<style>`/`skin`/`!theme` through
`styleExtractor.applyStyles` (`FilesDiagram.java:62-72`) and reads its font
from `root.element.filesDiagram` (`:72-78`) and its note style from
`root.element.filesDiagram.note` (`FEntry.java:165-182`) -- so `<style>
filesDiagram { FontColor; FontSize; note { BackGroundColor; LineColor } }`
is JAR behaviour there, not an extension (ddc T2e, 2026-10-28: extended ==
jar-compatible == the jar oracle) -- while it never reads `handwritten`; and
`@starthcl` skips `applyStyles` (`HclDiagramFactory.java:86-92`), so
`<style>`, `skin` and `!theme` are dropped there too.

**This port.** The default mode honours the directives in the table below.
Measured by rendering each probe in the default and in the internal
jar-compatible mode (audit: `plans/lengthadjust-document-wide/diagnosis/
extension-audit.md`). Pinned examples: `tests/fixtures/extensions/`, gated by
`tests/oracle/svg-conformance/extensions.ratchet.test.ts`. Guide:
`docs-site/guide/styling-data-diagrams.md`.

| Directive | Engine | Visible change (jar-compatible -> extended) |
|---|---|---|
| `skinparam backgroundColor` | json | `<svg> style "width:57px;height:58px;background:#FFFFFF;"->"width:57px;height:58px;background:#FFEEEE;" / added <rect x="0" y="0" width="57" height="58" fill="#FEE" stroke="none"/>` |
| `skinparam defaultFontName` | json | `<text> font-family (absent)->"Courier" / <text> x "15"->"32.787"; font-family (absent)->"Courier"; font-weight "700"->(absent)` |
| `skinparam defaultFontSize` | json | `<svg> style "width:57px;height:58px;background:#FFFFFF;"->"width:64px;height:70px;background:#FFFFFF;"; width "57px"->"64px"; height "58px"->"70px" / <rect> width "35.575"->"42.25"; height "36"->"48"` |
| `skinparam defaultFontColor` | json | `<text> fill "#000"->"#F00" (all 4 texts)` |
| `skinparam lengthAdjust none` | json | `<g> lengthAdjust "spacing"->(absent)` |
| `skinparam lengthAdjust spacingAndGlyphs` | json | `<g> lengthAdjust "spacing"->"spacingAndGlyphs"` |
| `!theme aws-orange` | json | `<svg> style "width:57px;height:58px;background:#FFFFFF;"->"width:55px;height:54px;"; width "57px"->"55px"; height "58px"->"54px" / <rect> width "35.575"->"33.35"; height "36"->"32"; fill "#F1F1F1"->"#000" fill-opacity="0"; stroke "#F1F1F1"->"#00000000"; rx/ry "5"->"4" / <text> fill "#000"->"#ABB6C2"; font-family (absent)->"'Verdana'"; font-size "14"->"12" / <line> stroke "#000"->"#ABB6C2"; stroke-width "1"->"2"` (the theme's skinparams through `FromSkinparamToStyle`: `node*` → `node`, `sequenceDivider*` → `separator`, `roundCorner 8`, `defaultFontName/Size`) |
| `skinparam roundCorner` | json | `<rect> rx "5"->"10"; ry "5"->"10"` (`roundCorner 20` → `root { RoundCorner }`, drawn as RoundCorner/2) |
| `skinparam backgroundColor` | yaml | `<svg> style "width:57px;height:58px;background:#FFFFFF;"->"width:57px;height:58px;background:#FFEEEE;" / added <rect x="0" y="0" width="57" height="58" fill="#FEE" stroke="none"/>` |
| `skinparam defaultFontName` | yaml | `<text> font-family (absent)->"Courier" / <text> x "15"->"32.787"; font-family (absent)->"Courier"; font-weight "700"->(absent)` |
| `skinparam defaultFontSize` | yaml | `<svg> style "width:57px;height:58px;background:#FFFFFF;"->"width:64px;height:70px;background:#FFFFFF;"; width "57px"->"64px"; height "58px"->"70px" / <rect> width "35.575"->"42.25"; height "36"->"48"` |
| `skinparam defaultFontColor` | yaml | `<text> fill "#000"->"#F00" (all 4 texts)` |
| `skinparam lengthAdjust none` | yaml | `<g> lengthAdjust "spacing"->(absent)` |
| `skinparam lengthAdjust spacingAndGlyphs` | yaml | `<g> lengthAdjust "spacing"->"spacingAndGlyphs"` |
| `!theme aws-orange` | yaml | `<svg> style "width:57px;height:58px;background:#FFFFFF;"->"width:55px;height:54px;"; width "57px"->"55px"; height "58px"->"54px" / <rect> width "35.575"->"33.35"; height "36"->"32"; fill "#F1F1F1"->"#000" fill-opacity="0"; stroke "#F1F1F1"->"#00000000"; rx/ry "5"->"4" / <text> fill "#000"->"#ABB6C2"; font-family (absent)->"'Verdana'"; font-size "14"->"12" / <line> stroke "#000"->"#ABB6C2"; stroke-width "1"->"2"` (the theme's skinparams through `FromSkinparamToStyle`: `node*` → `node`, `sequenceDivider*` → `separator`, `roundCorner 8`, `defaultFontName/Size`) |
| `skinparam roundCorner` | yaml | `<rect> rx "5"->"10"; ry "5"->"10"` (`roundCorner 20` → `root { RoundCorner }`, drawn as RoundCorner/2) |
| `skinparam backgroundColor` | hcl | `<svg> style "width:115px;height:40px;background:#FFFFFF;"->"width:115px;height:40px;background:#FFEEEE;" / added <rect x="0" y="0" width="115" height="40" fill="#FEE" stroke="none"/>` |
| `skinparam defaultFontName` | hcl | `<text> font-family (absent)->"Courier" / <text> x "15"->"47.575"; font-family (absent)->"Courier"; textLength "22.575"->"50.575"` |
| `skinparam defaultFontSize` | hcl | `<svg> style "width:115px;height:40px;background:#FFFFFF;"->"width:146px;height:46px;background:#FFFFFF;"; width "115px"->"146px"; height "40px"->"46px" / <rect> width "93.15"->"124.5"; height "18"->"24"` |
| `skinparam defaultFontColor` | hcl | `<text> fill "#000"->"#F00" (both texts)` |
| `skinparam lengthAdjust none` | hcl | `<g> lengthAdjust "spacing"->(absent) / <text> textLength "22.575"->(absent) / textLength count 2->0` |
| `skinparam lengthAdjust spacingAndGlyphs` | hcl | `<g> lengthAdjust "spacing"->"spacingAndGlyphs"` |
| `<style> document` | hcl | `<svg> style "width:115px;height:40px;background:#FFFFFF;"->"width:115px;height:40px;background:#FFEEEE;" / added <rect x="0" y="0" width="115" height="40" fill="#FEE" stroke="none"/>` |
| `<style> yamlDiagram { node {...} }` | hcl | `<rect> fill "#F1F1F1"->"#EFE"; stroke "#F1F1F1"->"#EFE" / <line> stroke "#000"->"#F00"` |
| `skin rose` | hcl | `<rect> fill "#F1F1F1"->"#FFF"; stroke "#F1F1F1"->"#FFF"` (hcl keeps the `skin` line the jar drops) |
| `skinparam roundCorner` | hcl | `<rect> rx "5"->"10"; ry "5"->"10"` (`roundCorner 20` → `root { RoundCorner }`, drawn as RoundCorner/2) |
| `!theme aws-orange` | hcl | `<svg> style "width:115px;height:40px;background:#FFFFFF;"->"width:104px;height:38px;"; width "115px"->"104px"; height "40px"->"38px" / <rect> width "93.15"->"82.7"; height "18"->"16"; fill "#F1F1F1"->"#000" fill-opacity="0"; stroke "#F1F1F1"->"#00000000"; rx/ry "5"->"4" / <text> fill "#000"->"#ABB6C2"; font-size "14"->"12" / <line> stroke "#000"->"#ABB6C2"; stroke-width "1"->"2"` (as json) |
| `!theme amiga` | hcl | `<svg> style "width:115px;height:40px;background:#FFFFFF;"->"width:105px;height:30px;background:#0B58A8;"; width "115px"->"105px"; height "40px"->"30px" / <rect> x "10"->"0"; y "10"->"0"; width "93.15"->"105"` |
| `skinparam backgroundColor` | files | `<svg> style "width:99px;height:70px;background:#FFFFFF;"->"width:99px;height:70px;background:#FFEEEE;" / added <rect x="0" y="0" width="99" height="70" fill="#FEE" style="stroke:none;"/>` |
| `skinparam lengthAdjust none` | files | `<g> lengthAdjust "spacing"->(absent) / <text> textLength "35.875", "36.575"->(absent)` |
| `skinparam lengthAdjust spacingAndGlyphs` | files | `<g> lengthAdjust "spacing"->"spacingAndGlyphs"` |
| `skinparam defaultFontName` | files | `<text> font-family (absent)->"Courier"` (3 texts) |
| `skinparam defaultFontSize` | files | `<svg> style "width:118px;height:95px;background:#FFFFFF;"->"width:150px;height:122px;background:#FFFFFF;"; width "118px"->"150px"; height "95px"->"122px" / <text> font-size "14"->"20" (entries), "13"->"20" (note) / <text> x "31"->"40"; textLength "35.875"->"51.25"` |
| `skinparam defaultFontColor` | files | `<text> fill "#000"->"#F00"` (3 texts) |
| `skinparam shadowing` | files | `<defs/>->` a `<filter>` (`feGaussianBlur stdDeviation="2"`, `feOffset dx="4" dy="4"`) / note body `<path> filter (absent)->"url(#...)"` |
| `skinparam handwritten` | files | note `<path> d "M31,59.5 L31,82.5 L79.544,82.5 ..."->"M31,59.5 L31.187,59.5 L30.632,64.1 ..."` (jiggled polyline); canvas size unchanged |
| `!theme aws-orange` | files | `<svg> style "width:99px;height:70px;background:#FFFFFF;"->"width:91px;height:64px;"; width "99px"->"91px"; height "70px"->"64px" / <text> font-size "14"->"12"; font-family (absent)->"'Verdana'"; x "31"->"28"; textLength "35.875"->"30.75"` (the theme's `defaultFontName`/`defaultFontSize`, honoured since ddc T3b) |

**Ignored (measured: output identical in both modes and to the directive-free
render).**

- `skinparam roundCorner`: files
- `skinparam shadowing`: json, yaml, hcl
- `skinparam lineColor`: json, yaml, hcl, files (no `FromSkinparamToStyle`
  row: a class diagram ignores it too, so no extension is defined — ddc T3b)
- `skin rose`: json, yaml (honoured by the jar itself there, not an extension)
- `<style> <engine>Diagram { node {...} }`: files (`node` is not a files
  style element in the jar)

Honoured since ddc batch 3 (2026-10-28), each with the mapping
`FromSkinparamToStyle.java` gives a class diagram: `defaultFontColor` (json,
yaml, hcl, files; `:157` → `root { FontColor }`, i.e. "as if the skin had no
explicit `jsonDiagram { FontColor }`"), and for files `defaultFontName`
(`:156`), `defaultFontSize` (`:91`), `shadowing` (`:330-333`, `:386-394`),
`handwritten` (`SkinParam.java:1076-1078`, `TextBlockExporter.java:174-175`).

json/yaml/hcl since jse batch 3 (2026-10-29, user ruling — jse decisions
Amendment 1): extended mode feeds EVERY skinparam (a theme's included) through
`FromSkinparamToStyle` into the same `StyleBuilder` the jar-styled `<style>`
uses, with one wrapper (`defaultFontColor` also answers `<T> { FontColor }`).
A skinparam whose mapped `SName` collides with the family's signatures restyles
it: `node*` → `node`, `sequenceDivider*` → `separator`, `arrow*` → `arrow`,
`roundCorner` → `root { RoundCorner }`; later lines outrank earlier ones, so a
theme's skinparams can outrank its own `jsonDiagram { node }` style.

Note: hcl resolves as `yamlDiagram` in both modes (`TextBlockJson.java:113`),
so hcl `<style>` node styling works through the `yamlDiagram` selector;
`jsonDiagram` and `hclDiagram` (no `SName`, `Context.java:87-91`) match nothing. `handwritten`,
json/yaml `<style>` and `skin`, files `<style> document`/`skin`, and `!theme
amiga` for json/yaml/files are honoured by the jar itself and are not
extensions.

**How conformance is measured (D9).** The plugins' `styleInput` cuts
(`jsonFamilyStyleInput`, `hclStyleInput`, `filesStyleInput`) are the
jar-compatible normalisation. `prepareBlock` applies them only when the
internal `jarCompatibleStyleInput` option is set (`src/core/
internal-render-options.ts`, not exported from `src/index.ts`, no public
`RenderOptions` field). Every conformance renderer passes it, so scores and
pins compare the jar's behaviour with ours, never the extension.

---

## LaTeX rendering engine — rows named by creole-math-factories-port (cmf, 2026-11-11)

This extends "LaTeX rendering engine — KaTeX, not JLaTeXMath (permanent)" above: the forcing library is KaTeX in
every row below. Each row is named with its own mechanism. Rows whose remaining diff is not KaTeX's are listed at
the end of this section with the maintainer's rulings on #169 and #170 (2026-11-11).

**`@startmath` / `@startlatex`: glyph paths versus KaTeX's MathML.** These diagrams write Batik's document of the
JLaTeXMath icon (`math/ScientificEquationSafe.java:149`, decisions.md D4). The port reproduces Batik's envelope byte for
byte (prolog, root style, size, comment, `genericDefs`, the background paint group); the canvas size follows
JLaTeXMath's rules exactly (`latex-metrics/`). Only the glyph group differs: JLaTeXMath writes its glyphs as `<path>`s
in a `<g transform=… style=…>`, and the port writes KaTeX's MathML in a `<foreignObject>`. Each row below differs only
under `svg/g[1]` (11 diffs; 9 to 15 where the foreground colour or opacity sits in the glyph group's style):
`unknown/caruta-83-deta919`, `unknown/cukuba-10-cipo394`, `unknown/geravi-79-nafu641`,
`unknown/kunuja-48-ropa074`, `unknown/losizo-97-tiki566`, `unknown/renice-72-peda344`,
`unknown/savudo-32-lopu722`, `unknown/sozeke-50-rilu829`, `unknown/tijica-43-sesu519`,
`unknown/velono-84-vude605`, `unknown/zoziko-62-toko934` (math), `unknown/fajagi-98-funo863`,
`unknown/seluva-39-xebe172` (latex). The authored `tests/fixtures/factories/cov-math-*` and `cov-latex-*` documents
are the same case.

**A formula KaTeX cannot parse but JLaTeXMath typesets.** Each image is sized as the empty formula (8×8) because
KaTeX throws; the jar typesets it:
- `unknown/rozesu-56-suve592`: `^` alone, "KaTeX parse error: Expected group after '^' at position 1" (jar 9×22),
  and `_` alone, "Expected group after '_' at position 1" (jar 8×25). These two images, and the rows below them
  that they push down, are the row's only diffs.
- `unknown/kebadi-11-fula439`: `\boxempty` (AsciiMath `square`), "Undefined control sequence: \boxempty", which
  JLaTeXMath draws from `stmary10` code 63 (jar 24×22). This image, and the rows below it that it pushes down, are
  the row's only diffs.
- `tests/fixtures/factories/cov-latex-syntax`: `\frac{a`, "Unexpected end of input in a macro argument, expected '}'"
  (jar 24×45).

**KaTeX's parse tree drops what the rule needs.** `unknown/mimumu-93-fota059`: KaTeX's lexer folds a run of spaces
inside `\text{…}` into one space node, while JLaTeXMath typesets each space. `\ \text{  a}` is 38×17 in the jar and
32×17 here; `\ \text{  a  }\ {b}` is 67×22 against 54×22. These two image widths are the row's only diffs.

**JLaTeXMath's shared symbol state (maintainer ruling 2026-11-11, #170).** **Category:** library-forced, by
JLaTeXMath's process-wide state. `{\int_{{2}}^{{4}}}{2}{x}{\left.{d}{x}\right.}={x}^{{2}}{{\mid}_{{2}}^{{4}}}` is 155×57
when the jar renders it alone, and the port gives the same. Inside `unknown/raxanu-33-xuzu111` (image 13) and
`unknown/roxita-24-tixu731` (image 34) the jar draws it 149×57. For a one-symbol group, JLaTeXMath's `TeXParser.parse`
`{` case sets `atom.type = 0` on the atom `getArgument` returns, and that atom is the cached `SymbolAtom` every formula
in the JVM shares (`\mid` here). A formula's spacing therefore depends on which formulas the same JVM typeset before
it, in which order (journal row 32, `plans/creole-math-factories-port/decision-journal.md`). A pure library renders each
call from its inputs alone and keeps no state between formulas or renders, so the port types each formula as the jar
does in a fresh JVM. Those two image sizes are this mechanism's only diffs.

**Not a divergence: rollback atoms are sized by the PNG export (maintainer ruling 2026-11-11, #170, option 3).
Resolved 2026-11-17 (png-bounder-seam).** `AtomMath#calculateDimensionSlow` lays a rollback out by its PNG export
(`AtomMath.java:63-70`, `ScientificEquationSafe.java:116-129`). Oracle seam #5 (`oracle/patches/0005-oracle-png-bounder.patch`)
makes `FileFormat.PNG`'s bounder the width table under `PLANTUML_DETERMINISTIC_TEXT`, and the port follows
(`src/core/png-string-bounder.ts`, `rollbackImageDimension`). `unknown/cunotu-47-bute165`, `unknown/marese-34-xaro137`,
`unknown/pecafo-64-rili177`, `unknown/vocalo-20-dixu237` and `unknown/xanuke-94-tope429` are conformant; `kebadi`,
`rozesu` and `roxita` keep only the mechanisms named above. Class and description notes do not draw a rollback yet
(#210), a separate gap.

`unknown/cikoge-60-riti614` (`help font`) is named under "`help font` lists no fonts" (#169).
