/**
 * The program used up its instruction budget. A try/except cannot catch it.
 *
 * @see sanskrit/ExecutionLimitError.java:4-11 at b066ee08c
 */
export class ExecutionLimitError extends Error {
  override readonly name = 'ExecutionLimitError';
}
