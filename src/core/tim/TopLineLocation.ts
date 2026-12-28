/**
 * Port-only (#422, #427): which line of the caller's document made a line of the interpreter's result.
 *
 * Upstream keeps, for a result line, where its text stands (`LineLocation`): for a line that a procedure of an
 * included file adds, that is a line of the included file, and nothing says which line of the document called
 * the procedure. The xdot output needs that line, so that a reader can go from an element to its source.
 *
 * The interpreter's outermost `executeLines` runs the document (`TimLoader.java:64-76`); every nested call runs
 * an included resource, a theme or the body of a procedure (`TContext.java:224-262`). So the line that the
 * outermost call is running, the top line, is the document line that everything added meanwhile comes from.
 * {@link TopLineTracker} follows it, and gives each result line a {@link TopLineLocation}: the location it had,
 * which every reader of a `LineLocation` sees unchanged, and the position of the top line beside it.
 */
import type { LineLocation } from './LineLocation.js';
import { LineLocationImpl } from './LineLocationImpl.js';
import type { StringLocated } from './StringLocated.js';

/** A location that also knows the top line that made its line. */
export class TopLineLocation extends LineLocationImpl {
  // Private fields, so that the location still equals a plain one with the same three values.
  readonly #readLocation: LineLocation;
  readonly #topLinePosition: number;

  constructor(location: LineLocation, topLinePosition: number) {
    super(location.getDescription(), location.getParent(), location.getPosition());
    this.#readLocation = location;
    this.#topLinePosition = topLinePosition;
  }

  /** The object the line was read at. What is kept by that object is found through it ({@link readLocationOf}). */
  getReadLocation(): LineLocation {
    return this.#readLocation;
  }

  /** The position, from 0, of the top line in the caller's document. */
  getTopLinePosition(): number {
    return this.#topLinePosition;
  }
}

/** The location object a line was read at, which a {@link TopLineLocation} stands in for. */
export function readLocationOf(location: LineLocation): LineLocation {
  return location instanceof TopLineLocation ? location.getReadLocation() : location;
}

/** The position of the top line that made `line`, undefined for a line the interpreter did not add. */
export function topLinePositionOf(line: StringLocated | undefined): number | undefined {
  const location = line?.getLocation();
  return location instanceof TopLineLocation ? location.getTopLinePosition() : undefined;
}

/** Follows the top line while the interpreter runs. */
export class TopLineTracker {
  private depth = 0;
  private topLine: LineLocation | undefined;

  /** An `executeLines` call starts. */
  enter(): void {
    this.depth++;
  }

  /** An `executeLines` call ends, by returning or by throwing. */
  leave(): void {
    this.depth--;
  }

  /** `line` is about to be run. */
  running(line: StringLocated): void {
    if (this.depth === 1) this.topLine = line.getLocation();
  }

  /** `line` as it goes into the result: at a {@link TopLineLocation}, when both locations are known. */
  located(line: StringLocated): StringLocated {
    const location = line.getLocation();
    if (location === undefined || this.topLine === undefined) return line;
    return line.withLocation(new TopLineLocation(location, this.topLine.getPosition()));
  }
}
