/**
 * How many `<style>` blocks (their own opening tag's source line) sit strictly BEFORE `currentLine`: the generation an
 * entity created at that line captures, mirroring upstream's `Entity#currentStyleBuilder` snapshot
 * (`preprocessor.ts#PreprocessorResult.stylePositions`). `undefined` (a hand-built fixture, or a merged-brace line with
 * no tracked position) returns `0`.
 *
 * @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:808-819
 */
export function countStyleBlocksBefore(
  stylePositions: readonly (number | undefined)[],
  currentLine: number | undefined,
): number {
  if (currentLine === undefined) return 0;
  let count = 0;
  for (const pos of stylePositions) {
    if (pos !== undefined && pos < currentLine) count += 1;
  }
  return count;
}

/**
 * {@link countStyleBlocksBefore} over one fixed position list, for a caller that asks it once per source line: the
 * defined positions are sorted once, and each count is the binary-searched number of positions strictly before
 * `currentLine` (the same answer, whatever the list's order).
 */
export function styleBlockCounter(
  stylePositions: readonly (number | undefined)[],
): (currentLine: number | undefined) => number {
  const sorted = stylePositions.filter((pos): pos is number => pos !== undefined).sort((a, b) => a - b);
  return (currentLine) => {
    if (currentLine === undefined) return 0;
    let low = 0;
    let high = sorted.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (sorted[mid]! < currentLine) low = mid + 1;
      else high = mid;
    }
    return low;
  };
}
