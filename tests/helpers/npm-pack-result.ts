/**
 * The one result of `npm pack --dry-run --json` for a single package. npm 11 prints an array of results; npm 12 prints
 * an object keyed by package name. semantic-release 26 hoists npm 12 into `node_modules/.bin`, so the pack tests read
 * whichever shape the npm on `PATH` prints.
 */
export function packResultOf<T>(stdout: string, packageDir: string): T {
  const parsed = JSON.parse(stdout) as T[] | Record<string, T>;
  const result = Array.isArray(parsed) ? parsed[0] : Object.values(parsed)[0];
  if (result === undefined) {
    throw new Error(`npm pack --dry-run produced no output for packages/${packageDir}`);
  }
  return result;
}
