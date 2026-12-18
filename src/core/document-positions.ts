import type { LineLocation } from './tim/LineLocation.js';
import type { StringLocated } from './tim/StringLocated.js';

/** The root of a line's location chain: an included line's `!include` line. */
function rootLocation(line: StringLocated): LineLocation | undefined {
  let location = line.getLocation();
  while (location?.getParent() !== undefined) location = location.getParent();
  return location;
}

/**
 * Each result line's place in the DOCUMENT (the block's own lines, which the
 * first line -- `@start...` -- belongs to): its own position; an included
 * line's `!include` position (the root of its chain); and for lines that have
 * no document root, the last document position before them. Those are a
 * `!theme`'s (`ThemeUtils` reads a theme parentless, `ThemeUtils.java:180-241`),
 * and those of an included block or stdlib file (`DiagramDetector.java`). That
 * is the directive's place in execution order, which is what a `<style>`
 * block's `stylePositions` entry is compared against (G2 N39).
 */
export function documentPositions(lines: readonly StringLocated[]): (number | undefined)[] {
  const document = lines[0] === undefined ? undefined : rootLocation(lines[0])?.getDescription();
  let last: number | undefined;
  return lines.map((line) => {
    const root = rootLocation(line);
    if (root !== undefined && root.getDescription() === document) last = root.getPosition();
    return last;
  });
}
