/**
 * Java string-splitting helpers used by `FromSkinparamToStyle` (moved out of that file to keep it
 * under the 500-line limit, sie T8).
 */
/**
 * `new StringTokenizer(s, delimiters)` with `returnDelims=false`: every
 * maximal run of non-delimiter characters, dropping empty runs (so
 * consecutive delimiters, and a leading/trailing delimiter, produce no
 * empty token) -- unlike `String#split`, which keeps them.
 */
export function javaTokenize(s: string, delimiters: string): string[] {
  const delimSet = new Set(delimiters);
  const tokens: string[] = [];
  let current = '';
  for (const ch of s) {
    if (delimSet.has(ch)) {
      if (current.length > 0) tokens.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.length > 0) tokens.push(current);
  return tokens;
}

/**
 * `String#split(delimiter)` for a literal one-character delimiter: Java drops trailing empty
 * strings, and an input with no delimiter is one element even when empty.
 */
export function javaSplit(s: string, delimiter: string): string[] {
  const parts = s.split(delimiter);
  if (parts.length === 1) return parts;
  while (parts.length > 0 && parts[parts.length - 1] === '') parts.pop();
  return parts;
}
