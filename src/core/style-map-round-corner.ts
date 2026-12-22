/**
 * The `RoundCorner` a `<style>` declares for `root`, `element`, `classDiagram` or `class`, which `skinparam roundCorner`
 * also writes (`root { RoundCorner }`, `FromSkinparamToStyle.java:164`). Class reads its own merged style; the field
 * stays for the engines that still take a corner off the theme: `activity-style-defaults.ts`, `state-render-colors.ts`,
 * `description/renderer-note.ts`, `sequence/renderer-document.ts` and `theme-element-resolve.ts`.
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
