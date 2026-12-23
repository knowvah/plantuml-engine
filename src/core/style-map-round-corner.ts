/**
 * The `RoundCorner` a `<style>` declares for `root`, `element`, `classDiagram` or `class`, which `skinparam roundCorner`
 * also writes (`root { RoundCorner }`, `FromSkinparamToStyle.java:166`). Class and state read their own merged
 * styles; the field stays for the readers that still take a corner off the theme: `activity-style-defaults.ts`,
 * `description/renderer-note.ts`, `class/renderer-classifier-box.ts`, `class/class-object-header-split.ts` and
 * `theme-element-resolve.ts`.
 */
import type { StyleMap } from './skinparam.js';
import type { Theme } from './theme.js';
import { cascadeNumber, CLASS_SNAMES } from './style-map-cascade-color.js';

export function computeRoundCornerOverride(
  styleMap: StyleMap,
): Pick<Theme['colors']['graph'], 'classCascadeRoundCorner'> {
  const corner = cascadeNumber(styleMap, CLASS_SNAMES, 'roundcorner');
  return corner === undefined ? {} : { classCascadeRoundCorner: corner };
}
