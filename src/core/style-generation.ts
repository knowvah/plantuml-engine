/**
 * How many `<style>` blocks (their own opening tag's source line) sit strictly before a line: the generation an element
 * created there captures, for an element with no core entity to ask (`Entity#currentStyleBuilder`;
 * `preprocessor.ts#PreprocessorResult.stylePositions`). An undefined line (a hand-built fixture) answers 0. The defined
 * positions are sorted once, and each count is a binary search.
 *
 * @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:808-819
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
