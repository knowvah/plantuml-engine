# eeb T2 — A/B render of every ELK fixture

Measured 2026-12-16 at T1 (`loadElk()` still elkjs 0.12.2). Script: `elk-ab.mts`
(`npx jiti plans/elk-engine-backend/measurements/elk-ab.mts`). Each fixture rendered through `renderSync` with
`renderFixtureSurveyStyle`'s options (`tests/oracle/svg-conformance/render-fixture.ts:50-73`: jar-compatible style
input, the survey's sprite/emoji asset store, the fixture include store) plus `elk`, under two measurers
(`DeterministicMeasurer`, the ratchets'; `jarMeasurer`, production's), once per backend. Same options for both.

| Verdict | Rows |
|---|---|
| identical | 93 |
| differs | 0 |
| error | 0 |
| **total** | **93** (16 goldens, 77 authored) |

Render time, all rows, both measurers: elkjs 3800 ms, elk-engine 1737 ms.

Every row is byte-identical under both backends and both measurers, so no jar diff count can move (D9) and step 3
(family-harness `compareSvg` counts) has no row to run on. Nothing is attributed.

Three rows draw an error page, byte-identical under both backends (so unchanged by the switch):
- `tests/fixtures/activity-legacy/elk-inner-concurrent.puml`
- `tests/fixtures/hidden-note-host/hnh-elk-hide-host.puml`
- `tests/fixtures/object-colour-refusal/ocr-pf-elk.puml`

## Rows

- `oracle/goldens/svg-class/cadutu-02-lazu601/in.puml` — identical
- `oracle/goldens/svg-class/cirojo-62-dubo306/in.puml` — identical
- `oracle/goldens/svg-class/gokoru-18-daba136/in.puml` — identical
- `oracle/goldens/svg-class/lagudi-03-rucu383/in.puml` — identical
- `oracle/goldens/svg-class/potatu-55-pave291/in.puml` — identical
- `oracle/goldens/svg-class/rutefe-49-xeju709/in.puml` — identical
- `oracle/goldens/svg-class/tegefa-14-koxo759/in.puml` — identical
- `oracle/goldens/svg-class/temofi-63-vega763/in.puml` — identical
- `oracle/goldens/svg-class/xugipu-29-fobo006/in.puml` — identical
- `oracle/goldens/svg-description/c4/vakasu-51-xiza794/in.puml` — identical
- `oracle/goldens/svg-description/component/dirofi-81-cuga514/in.puml` — identical
- `oracle/goldens/svg-description/unknown/foraba-98-sagi735/in.puml` — identical
- `oracle/goldens/svg-description/unknown/simegi-12-fezi978/in.puml` — identical
- `oracle/goldens/svg-description/unknown/xilosu-00-taju695/in.puml` — identical
- `oracle/goldens/svg-description/unknown/xoviku-63-jici084/in.puml` — identical
- `oracle/goldens/svg-object/robitu-34-vupe367/in.puml` — identical
- `tests/fixtures/activity-legacy/elk-chrome-title.puml` — identical
- `tests/fixtures/activity-legacy/elk-if-skinparam-font.puml` — identical
- `tests/fixtures/activity-legacy/elk-inner-concurrent.puml` — identical
- `tests/fixtures/activity-legacy/elk-lap-arrow-label.puml` — identical
- `tests/fixtures/activity-legacy/elk-lap-colors.puml` — identical
- `tests/fixtures/activity-legacy/elk-lap-dotted-style.puml` — identical
- `tests/fixtures/activity-legacy/elk-lap-if-nested.puml` — identical
- `tests/fixtures/activity-legacy/elk-lap-inner-brace.puml` — identical
- `tests/fixtures/activity-legacy/elk-lap-lone-note.puml` — identical
- `tests/fixtures/activity-legacy/elk-lap-ltr.puml` — identical
- `tests/fixtures/activity-legacy/elk-lap-note-activity.puml` — identical
- `tests/fixtures/activity-legacy/elk-lap-note-on-link.puml` — identical
- `tests/fixtures/activity-legacy/elk-lap-partition.puml` — identical
- `tests/fixtures/activity-legacy/elk-lap-stereotype.puml` — identical
- `tests/fixtures/activity-legacy/elk-lap-sync-bar.puml` — identical
- `tests/fixtures/activity-legacy/elk-note-on-link-color.puml` — identical
- `tests/fixtures/activity-legacy/elk-note-on-link-sides.puml` — identical
- `tests/fixtures/activity-legacy/elk-one-leaf.puml` — identical
- `tests/fixtures/activity-legacy/elk-partition-colors.puml` — identical
- `tests/fixtures/activity-legacy/elk-partition-empty.puml` — identical
- `tests/fixtures/activity-legacy/elk-partition-nested.puml` — identical
- `tests/fixtures/activity-legacy/elk-partition-note.puml` — identical
- `tests/fixtures/activity-legacy/elk-partition-rectangle.puml` — identical
- `tests/fixtures/activity-legacy/elk-partition-sync-bar.puml` — identical
- `tests/fixtures/activity-legacy/elk-start-end.puml` — identical
- `tests/fixtures/activity-legacy/elk-style-arrow.puml` — identical
- `tests/fixtures/activity-legacy/elk-two-leaves.puml` — identical
- `tests/fixtures/activity-legacy/pragma-elk-if.puml` — identical
- `tests/fixtures/activity-legacy/pragma-elk.puml` — identical
- `tests/fixtures/actor-line-routing/alr-pf-elk.puml` — identical
- `tests/fixtures/c4dd-T3b/class-bold.puml` — identical
- `tests/fixtures/c4dd-T3b/class-dashed.puml` — identical
- `tests/fixtures/c4dd-T3b/class-dotarrow.puml` — identical
- `tests/fixtures/c4dd-T3b/class-dotted.puml` — identical
- `tests/fixtures/c4dd-T3b/class-plain.puml` — identical
- `tests/fixtures/c4dd-T3b/class-style-arrow.puml` — identical
- `tests/fixtures/c4dd-T3b/class-thick.puml` — identical
- `tests/fixtures/c4dd-T3b/description-bold.puml` — identical
- `tests/fixtures/c4dd-T3b/description-dashed.puml` — identical
- `tests/fixtures/c4dd-T3b/description-dotarrow.puml` — identical
- `tests/fixtures/c4dd-T3b/description-dotted.puml` — identical
- `tests/fixtures/c4dd-T3b/description-plain.puml` — identical
- `tests/fixtures/c4dd-T3b/description-style-arrow.puml` — identical
- `tests/fixtures/c4dd-T3b/description-thick.puml` — identical
- `tests/fixtures/c4dd-T4a/c4-elk.puml` — identical
- `tests/fixtures/cheneer/cov-elk-card.puml` — identical
- `tests/fixtures/cheneer/cov-elk-empty.puml` — identical
- `tests/fixtures/cheneer/cov-elk-one.puml` — identical
- `tests/fixtures/cheneer/cov-elk-rankdir.puml` — identical
- `tests/fixtures/cheneer/cov-elk-self.puml` — identical
- `tests/fixtures/cheneer/cov-elk-style.puml` — identical
- `tests/fixtures/cheneer/cov-elk-sub.puml` — identical
- `tests/fixtures/cheneer/cov-elk.puml` — identical
- `tests/fixtures/class-usymbol-title-style/elk.puml` — identical
- `tests/fixtures/component-node-label/elk.puml` — identical
- `tests/fixtures/description-elk-links/elk-link-colours.puml` — identical
- `tests/fixtures/description-elk-links/elk-link-note-sides.puml` — identical
- `tests/fixtures/description-elk-links/elk-link-note.puml` — identical
- `tests/fixtures/description-elk-links/elk-link-quantifiers.puml` — identical
- `tests/fixtures/description-elk-links/elk-link-visibility.puml` — identical
- `tests/fixtures/description-elk/group-title-sprite.puml` — identical
- `tests/fixtures/description-elk/line-styles.puml` — identical
- `tests/fixtures/description-elk/sprite-label.puml` — identical
- `tests/fixtures/description-elk/standalone-group.puml` — identical
- `tests/fixtures/description-elk/table-label.puml` — identical
- `tests/fixtures/description-style/probe_link_cardinality_fontsize_elk.puml` — identical
- `tests/fixtures/description-style/probe_link_headcolor_elk.puml` — identical
- `tests/fixtures/description-style/probe_link_maximum_width_after_elk.puml` — identical
- `tests/fixtures/description-style/probe_link_maximum_width_elk.puml` — identical
- `tests/fixtures/description-style/probe_link_stereo_style_elk.puml` — identical
- `tests/fixtures/description-svek-driver/dsd-elk-empty-package.puml` — identical
- `tests/fixtures/hidden-note-host/hnh-desc-elk-hide-host.puml` — identical
- `tests/fixtures/hidden-note-host/hnh-desc-elk-hide-note-name.puml` — identical
- `tests/fixtures/hidden-note-host/hnh-elk-hide-host.puml` — identical
- `tests/fixtures/object-colour-refusal/ocr-pf-elk.puml` — identical
- `tests/fixtures/package-title-wrap/ptw-elk.puml` — identical
- `tests/fixtures/state-node-label/snl-elk.puml` — identical
