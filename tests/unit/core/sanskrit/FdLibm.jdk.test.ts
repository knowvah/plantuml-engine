/**
 * The FdLibm functions the port reproduces, against the JDK's own results: `java-driver/FdLibmDriver.java` ran each
 * input through JDK 21 (`java.lang.Math` for the eight functions `sanskrit/MathLib.java` calls, `StrictMath.exp` for
 * the `exp` that `sinh` and `cosh` use). Rows are `<argument bits> <result bits>` in hex; every result must be the
 * same double, bit for bit (any NaN matches any NaN: Java's `(x - x)/(x - x)` and JS's may differ in payload, and no
 * caller reads one). Regenerate with `node tests/unit/core/sanskrit/java-driver/make-fdlibm-expected.mjs`.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exp } from '../../../../src/core/sanskrit/FdLibm-exp.js';
import { cosh, sinh, tanh } from '../../../../src/core/sanskrit/FdLibm-hyperbolic.js';
import { expm1, log1p } from '../../../../src/core/sanskrit/FdLibm-log1p-expm1.js';
import { acos, asin, atan } from '../../../../src/core/sanskrit/FdLibm-trig.js';

const EXPECTED_FILE = 'fdlibm.expected.json';
const DRIVER_FILE = 'java-driver/FdLibmDriver.java';

const read = (path: string): Buffer => readFileSync(new URL(path, import.meta.url));
const rows = JSON.parse(read(`./${EXPECTED_FILE}`).toString('utf8')) as Record<string, string[]>;

const PORTS: Record<string, (x: number) => number> = { asin, acos, atan, sinh, cosh, tanh, expm1, log1p, exp };

const view = new DataView(new ArrayBuffer(8));
function fromHex(hex: string): number {
  view.setBigUint64(0, BigInt(`0x${hex}`));
  return view.getFloat64(0);
}
function toHex(d: number): string {
  view.setFloat64(0, d);
  return view.getBigUint64(0).toString(16).padStart(16, '0');
}

/** The rows whose result differs from the JDK's, as `<argument> want <bits> got <bits>`. */
function mismatches(name: string): string[] {
  const port = PORTS[name] as (x: number) => number;
  const out: string[] = [];
  for (const row of rows[name] ?? []) {
    const [arg = '', want = ''] = row.split(' ');
    const got = port(fromHex(arg));
    const same = Number.isNaN(fromHex(want)) ? Number.isNaN(got) : toHex(got) === want;
    if (!same) out.push(`${fromHex(arg)} want ${want} got ${toHex(got)}`);
  }
  return out;
}

describe('FdLibm against JDK 21', () => {
  it('the expected values were made by the committed driver', () => {
    const hash = createHash('sha256')
      .update(read(`./${DRIVER_FILE}`))
      .digest('hex');
    expect(read(`./${EXPECTED_FILE}.driver.sha256`).toString('utf8').trim()).toBe(hash);
  });

  it('covers every ported function', () => {
    expect(Object.keys(rows).sort()).toEqual(Object.keys(PORTS).sort());
  });

  it.each(Object.keys(PORTS))('%s gives the JDK result bit for bit', (name) => {
    expect((rows[name] ?? []).length).toBeGreaterThan(700);
    expect(mismatches(name)).toEqual([]);
  });
});
