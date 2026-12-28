/**
 * The theme's tiers for a description leaf of a class diagram (`EntityImageDescription`), which
 * `class-description-legacy.ts` asks for a hand-built AST (csq D2). A class diagram's groups and its empty packages no
 * longer read them: core `Cluster`, `ClusterHeader` and `EntityImageEmptyPackage` query the merged styles (#302).
 *
 * A skinparam key carrying `<<label>>` is re-signed with that label at +1000 priority (`FromSkinparamToStyle.java:
 * 292-302,396-408`, `StyleLoader.java:178-186`), so a stereotype-qualified value outranks the plain one whenever the
 * entity carries the label. The theme holds that tier in `ElementColors.*ByStereo` maps (`skinparam-stereo-keys.ts`).
 */
import { ownEntry } from '../../core/own-entry.js';
import type { Theme } from '../../core/theme.js';
import { type Paint } from '../../core/paint.js';
import type { LineStyleDash } from '../../core/style-line-style.js';

/** `StyleAtom#clean`: lowercase, `_`/`.` stripped -- the SAME
 *  cleaning `skinparam-key-normalize.ts` applies to the `<<label>>` half of
 *  the key, so the two sides of the lookup agree. */
function cleanStyleTag(tag: string): string {
  return tag.toLowerCase().replace(/[_.]/g, '');
}

/** The stereotype tier: the FIRST of `tags` with a value wins (a priority tie keeps the earlier label's value,
 *  `DarkString.java:50-57`; `renderer-classifier-colors.ts#resolveElementBackground`'s identical convention). */
export function byStereo<T>(map: Readonly<Record<string, T>> | undefined, tags: readonly string[]): T | undefined {
  if (map === undefined) return undefined;
  for (const tag of tags) {
    const v = ownEntry(map, cleanStyleTag(tag));
    if (v !== undefined) return v;
  }
  return undefined;
}

/** A `Paint` narrowed to the plain colour a text fill can carry (the `text()` primitive has no gradient path). */
function plainString(paint: Paint | undefined): string | undefined {
  return typeof paint === 'string' ? paint : undefined;
}

/**
 * cdd6 T2a (D2): the title colour of an `EntityImageDescription` leaf, its `fcTitle`
 * (`EntityImageDescription.java:147-153,172`): the `<sname>FontColor<<label>>` / `.label { FontColor }` tier, then
 * `<sname> { title { FontColor } }`, then `<sname> { FontColor }`. `undefined` = no element tier (the caller keeps its
 * own default). Jar catana-32 / juzica-68.
 */
export function elementTitleFontColor(theme: Theme, sname: string, tags: readonly string[]): string | undefined {
  const b = theme.colors.elements?.[sname];
  return byStereo(b?.fontByStereo, tags) ?? plainString(b?.titleFont) ?? plainString(b?.font);
}

/**
 * cdd6 T2a (D2): the stereotype colour of an `EntityImageDescription` leaf, its `fcStereo`
 * (`EntityImageDescription.java:155-157,174`), whose signature is `{..., <usymbol>, stereotype}` + the label
 * (`StyleQuery.java:116-130`). Both +1000 tiers match that signature: `<sname>
 * StereotypeFontColor<<label>>` ({stereotype, <sname>} + label) and
 * `<sname>FontColor<<label>>` ({<sname>} + label); upstream keeps whichever
 * was REGISTERED LATER (`DarkString.java:54-57`, priority = declaration
 * counter). T1d (fepiko-26-vobi566): the skinparam front-end now records
 * that tie-break itself in `stereoTextFontByStereo`
 * (`skinparam-stereo-keys.ts#applyFontColorByStereo`), so it is read FIRST;
 * `stereotypeFontByStereo`/`fontByStereo` remain as the fallback for a value
 * set by the `<style>` block front-end alone (`style-map-element.ts
 * #collectTagFontColor`), which does not populate the merged field. Then
 * `<sname> { stereotype { FontColor } }`, then `<sname> { FontColor } }`.
 */
export function elementStereoFontColor(theme: Theme, sname: string, tags: readonly string[]): string | undefined {
  const b = theme.colors.elements?.[sname];
  return (
    byStereo(b?.stereoTextFontByStereo, tags) ??
    byStereo(b?.stereotypeFontByStereo, tags) ??
    byStereo(b?.fontByStereo, tags) ??
    b?.stereotypeFont ??
    plainString(b?.font)
  );
}

/**
 * cdd6 T2a (D2): the dash half of `Style#getStroke` (`Style.java:299-320`)
 * for a signature holding each of `snames` (in the caller's precedence
 * order) plus the entity's stereotype labels: every `<sname>BorderStyle
 * <<label>>` tier first (+1000, `FromSkinparamToStyle.java:292-302,396-408`),
 * then every plain `<sname> { LineStyle }`. `undefined` = no LineStyle
 * declared (solid).
 */
export function elementLineStyle(
  theme: Theme,
  snames: readonly string[],
  tags: readonly string[],
): LineStyleDash | undefined {
  const buckets = snames.map((s) => theme.colors.elements?.[s]);
  for (const b of buckets) {
    const hit = byStereo(b?.lineStyleByStereo, tags);
    if (hit !== undefined) return hit;
  }
  return buckets.find((b) => b?.lineStyle !== undefined)?.lineStyle;
}
