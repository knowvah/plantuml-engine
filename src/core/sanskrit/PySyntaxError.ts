/**
 * A syntax error found while reading Python source.
 *
 * @see sanskrit/PySyntaxError.java:4-18 at b066ee08c
 */
export class PySyntaxError extends Error {
  override readonly name = 'PySyntaxError';
  readonly line: number;
  readonly col: number;
  /** The message without the position. */
  readonly detail: string;

  constructor(message: string, line: number, col: number) {
    super(`${message} (line ${line}, column ${col + 1})`);
    this.detail = message;
    this.line = line;
    this.col = col;
  }
}
