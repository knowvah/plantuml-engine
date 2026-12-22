/**
 * The per-stereotype class values a `Theme` holds (`graph.classTagCascade`), for a hand-built geometry with no core
 * entity (csq D2). A `.tag` declaration reaches a class through its merged style (`class-image-style.ts`).
 */
import { ownEntry } from '../../core/own-entry.js';
import { cleanStereotypeToken } from '../../core/style-map-element.js';
import type { TagCascadeEntry } from '../../core/style-map-tag-cascade.js';
import type { Theme } from '../../core/theme.js';

/** The entry of the first label that has one: a priority tie keeps the earlier value (`DarkString.java:50-57`). */
export function legacyTagEntry(
  theme: Theme,
  stereotypeLabels: readonly string[] | undefined,
): TagCascadeEntry | undefined {
  const cascade = theme.colors.graph.classTagCascade;
  if (cascade === undefined) return undefined;
  return stereotypeLabels
    ?.map((label) => ownEntry(cascade, cleanStereotypeToken(label)))
    .find((entry) => entry !== undefined);
}
