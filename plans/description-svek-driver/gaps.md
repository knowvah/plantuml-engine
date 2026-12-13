# Gaps: what the core driver answers differently for description

**Retired (T12):** `spike-core-dot.mts` compares core with core since description lays out through the core driver, so
this table is a record and cannot be measured again on the branch.

Measured 2026-12-12 on `fecaeab4c` with `measurements/spike-core-dot.mts`: the core driver fed with description's parsed
diagram, against description's own `DotInputGraph` (`compareStructural`). 1,294 inputs: goldens, cache, fixtures.

| # | Gap | Inputs | Example | Java (pin) | Task |
|---|---|---|---|---|---|
| 1 | An edge end on a shielded node or a map row is `uid:h` / `uid:p<md5>` used as a node id. Shows as a `newrank` throw (63) or `Graphviz did not lay out edge` (20) | 83 | `balopu-66-jagu236`, `dei-map-link` | `Bibliotekon.java:124-138`, `Link.java:219-231` | T3 |
| 2 | A cluster holding `portin`/`portout` throws `unported: ClusterDotString#printRanks` | 42 | `banatu-09-koce254` | `ClusterDotString.java:130-140, 176-183, 226-285`, `SvekNode.java:168-215` | T4 |
| 3 | An anonymous group (`cloud {`) gets an empty title table instead of no title | 39 | `cemutu-31-tuxe792` | `CommandPackageWithUSymbol.java:192-198` | T10 |
| 4 | `!pragma kermor` never reaches the core `Pragma`; group notes are nodes, not `Entity#addNote` | 7 | `component__kgn-plain` | `CommandPragma.java:116`, `CommandFactoryNoteOnEntity.java:337-340` | T10 |
| 5 | `> text` / `text <` labels: `setLinkArrow` is never called, `StringWithArrow` is unported | 3 | `berelu-46-namo819` | `CommandLinkElement.java:357`, `SvekEdge.java:281-304` | T6, T9 |
| 6 | `<<includes>>` written as the label gives no label | 2 | `cevuji-49-bile305` | `CommandLinkElement.java:341-363` | T9 |
| 7 | A multi-line or `{{ }}` `note on link` is one display line | 1 | `edge-label-embed/comp-note` | `CommandFactoryNoteOnLink.java:147-151` | T9 |
| 8 | `GroupType.DOMAIN` / `REQUIREMENT` throw | 4 | `dei-domain-group`, `dei-requirement` | `GraphvizImageBuilder.java:434-442` | T5 |
| 9 | A packed group (`!pragma useIntermediatePackages false`) is printed as a cluster | 1 | `gerebe-26-neli152` | `ClusterDotString.java:70-88` | T5 |
| 10 | A single root leaf never reaches description's own image | 148 | `berome-43-xini276` | `GraphvizImageBuilder.java:210-221` | T7 |
| 11 | `together` is not emitted. `compareStructural` does not look at it, so **no input count** | — | `tests/unit/description/together.test.ts` | `Cluster.java:533-600` | T5 |

**Artefacts of the spike, not gaps.** It had no skinparam source, so `linetype`, `nodesep`/`ranksep` and
`maxMessageSize` differ on `zosaxo-93-nici652`, `xagonu-36-sudi116`, `archimate_deployment`, `buvofa-22-vozi025`,
`sifobi-72-bepi816`, `vevali-53-jiri075`, `kafexo-72-xupa679` and `azure_simple`. T8 supplies the skin param, and T11
must show all of them equal.

**To settle in T6:** `description-style/probe_link_maximum_width_after` (a `<style>` after the link). Core reads the
link's creation-time style builder; upstream reads `skinParam.getCurrentStyleBuilder()` (`SvekEdge.java:288-290`).

**Not compared:** `nasuge-48-cesa800` and `lgm-T1e/desc-rectangle-link` lay out five graphs each, because they embed
diagrams. T11 compares the last one.
