/**
 * UnportedError: an upstream branch this port has not built yet. Port-only (no Java class): it marks a gap as distinct
 * from a defect, so a caller or a test can tell the two apart without matching text. The message keeps the
 * `unported: <what> (<citation>)` form the error pages and tests read; `citation` is the upstream `file:line` (or the
 * step that will port it).
 */
export class UnportedError extends Error {
  readonly what: string;
  readonly citation: string | undefined;

  constructor(what: string, citation?: string) {
    super(citation === undefined ? `unported: ${what}` : `unported: ${what} (${citation})`);
    this.name = 'UnportedError';
    this.what = what;
    this.citation = citation;
  }
}
