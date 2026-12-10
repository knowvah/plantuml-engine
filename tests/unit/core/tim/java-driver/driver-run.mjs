// Shared by make-chunks-expected.mjs and make-runner-expected.mjs: compiles one driver against the
// oracle jar, runs it on a cases file and returns its stdout.
//
// Needs a JDK 21 (`javac` and `java` on PATH, the JDK the oracle jar targets) and
// oracle/dist/plantuml-oracle.jar, built by oracle/build-oracle.sh (see oracle/README.md).
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

const here = import.meta.dirname;
const jar = resolve(here, '../../../../../oracle/dist/plantuml-oracle.jar');

/** The SHA-256 of a driver's source, recorded beside the expected JSON so a test sees the two drift apart. */
export function driverHash(driverFile) {
  return createHash('sha256')
    .update(readFileSync(join(here, driverFile)))
    .digest('hex');
}

/**
 * Writes the rows to `../<expectedFile>` in the committed form (prettier's, as `npm run format` leaves it), and
 * `<expectedFile>.driver.sha256` beside it for the driver that made them.
 */
export function writeExpected(expectedFile, rows, driverFile) {
  const path = join(here, '..', expectedFile);
  writeFileSync(path, `${JSON.stringify(rows, null, 1)}\n`);
  execFileSync('npx', ['prettier', '--write', path], { stdio: 'inherit' });
  writeFileSync(`${path}.driver.sha256`, `${driverHash(driverFile)}\n`);
}

/** Compiles `driverFile`, runs class `className` on `casesText` and returns what it prints. */
export function runDriver(driverFile, className, casesText, maxBuffer = 1 << 26) {
  if (!existsSync(jar)) {
    console.error(`missing ${jar}: build it with oracle/build-oracle.sh (see oracle/README.md)`);
    process.exit(1);
  }
  const work = mkdtempSync(join(tmpdir(), 'java-driver-'));
  try {
    const cases = join(work, 'cases.b64');
    writeFileSync(cases, casesText);
    const out = join(work, 'out');
    execFileSync('javac', ['-cp', jar, '-d', out, join(here, driverFile)], { stdio: 'inherit' });
    return execFileSync('java', ['-cp', `${out}${delimiter}${jar}`, className, cases], { encoding: 'utf8', maxBuffer });
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
