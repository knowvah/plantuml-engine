/**
 * ColorSequence: the counter whose values are the svek nodes', edges' and clusters' colours (and so the `sh####`
 * ids upstream writes in the DOT). One per `Bibliotekon`, so one per maker or nested group pass. The first value is 2.
 *
 * The DOT-text view replays the same counter in construction order (`src/core/svek-dot-sequence.ts#Seq`).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/ColorSequence.java:40-46
 */
export class ColorSequence {
  /** `new AtomicInteger(1)`. @see ColorSequence.java:42 */
  private cpt = 1;

  /** `cpt.addAndGet(1)`. @see ColorSequence.java:44-46 */
  getValue(): number {
    this.cpt += 1;
    return this.cpt;
  }
}
