/**
 * The box `EntityImageProtected` draws its image in: core lays the leaf out `protectedBorder` wider on every
 * side, and class's renderer and ink walk draw the leaf inside that border until #303.
 *
 * @see src/core/svek/EntityImageProtected.ts
 */

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The drawn box of a leaf laid out `border` wider (`EntityImageProtected.java:56, 77-79`). */
export function protectedInnerBox(geo: Box, border: number): Box {
  return {
    x: geo.x + border,
    y: geo.y + border,
    width: geo.width - 2 * border,
    height: geo.height - 2 * border,
  };
}
