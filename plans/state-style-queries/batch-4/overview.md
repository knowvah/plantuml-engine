# Batch 4: state boxes and composites (#244)

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T7a](T7a-box-render.md) | A state box paints from its name / description / body zones | typescript-pro | `state-render-colors.ts`, `state-bucket-colors.ts`, `renderer-box.ts`, `renderer-box-zones.ts`, `renderer.ts` | batch 3 | [x] |
| [T7b](T7b-box-sizing.md) | A state box sizes from the same zones | typescript-pro | `state-sizing.ts`, `state-leaf-node.ts`, `layout.ts`, `layout-ink-extent.ts` | T7a | [x] |
| [T8](T8-composites.md) | A composite reads `STATEDIAG_STATE_GROUP` and its own description zone | typescript-pro | `state-composite-*.ts`, `renderer-composite-*.ts`, `renderer-frame-cluster.ts` | T7b | [x] |

T7a and T7b may land as one commit if the snapshot cannot separate paint from size (push-forward; journal it).

## Batch close

Task contract "Batch close", with the survey. Every DOT-parity gate must stay EQUAL: T7b and T8 change sizes that
reach `svek-N.dot`.
