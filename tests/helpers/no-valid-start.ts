/**
 * The no-valid-start image's text (#263), for vitest and Playwright alike: this
 * module imports neither, so `tests/e2e/` can use it too.
 *
 * Kept independent of `src/core/error/error-diagrams.ts` (which does not export
 * its constant), so the tests stay an oracle for it.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/SourceStringReader.java:265-270
 */

/** `getNoValidStartMessage()` when no block opened. */
export const NO_VALID_START_MESSAGE = 'No valid @start/@end found, please check the version';

/** The fixed part of `"@start" + type + " without @end" + type`. */
export const WITHOUT_END_MARKER = ' without @end';
