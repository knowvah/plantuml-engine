/**
 * `slice(lower, upper, step)`; each part is an int (`number`) or `None`.
 *
 * @see sanskrit/PySlice.java:4-12 at b066ee08c
 */
export class PySlice {
  constructor(
    readonly lower: unknown,
    readonly upper: unknown,
    readonly step: unknown,
  ) {}
}
