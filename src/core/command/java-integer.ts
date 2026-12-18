/** `Integer.MAX_VALUE`. */
const INT_MAX = 2147483647;

/**
 * `Integer.parseInt` on the text of a `\d+` group: past `int` it throws a `NumberFormatException`, which
 * `ProtectedCommand` reports with its package.
 * @see java.lang.Integer#parseInt(String)
 */
export function parseInteger(digits: string): number {
  const value = Number(digits);
  if (value > INT_MAX) throw new Error(`NumberFormatException: For input string: "${digits}"`);
  return value;
}
