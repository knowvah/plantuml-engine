/**
 * Last-digit disagreements between JS `Math.*` and the JDK's, found by running 5218 inputs through both
 * (task T17: "a last-ulp disagreement is journaled with its input, not rounded away"). The JDK side is JDK 21
 * (microsoft-21 on aarch64 macOS). The port side is V8's `Math`, whose last bit depends on the platform: Node
 * 26.15.0 on linux-x64 returns the JDK's value for `tan`, `log`, `log10` and `atan2` below, darwin-arm64 does not
 * (PR #346 CI). So a row pins the port's exact value only on the platform it was measured on, and elsewhere asserts
 * that the port prints either that value or the JDK's, one ulp apart at most. No script of
 * `tests/fixtures/python/scripts` reaches one.
 *
 * The functions JDK 21's `Math` hands to `StrictMath` (`asin`, `acos`, `atan`, `sinh`, `cosh`, `tanh`, `expm1`,
 * `log1p`) are ported from fdlibm since PR #346 (`FdLibm-*.ts`, checked bit for bit in `FdLibm.jdk.test.ts`); their
 * former rows here now print the JDK's value on every platform.
 */
import { describe, expect, it } from 'vitest';
import { Interp } from '../../../../src/core/sanskrit/Interp.js';

/** The platform the port's values below were measured on. */
const MEASURED_ON = 'darwin-arm64';
const HERE = `${process.platform}-${process.arch}`;

/** `[function, argument(s) as Python literals, repr of the JDK's result, repr of the port's result]`. */
const JDK_DISAGREES: ReadonlyArray<readonly [string, string, string, string]> = [
  ['exp', '1', '2.7182818284590455', '2.718281828459045'],
  ['atan2', '5450.696010791518, 13226.84515524928', '0.39088808147707976', '0.3908880814770797'],
  ['log', '0.8741633892059326', '-0.13448797662693812', '-0.13448797662693815'],
  ['log10', '0.8741633892059326', '-0.058407386131412733', '-0.05840738613141274'],
  ['tan', '-13.16495579672831', '-0.6820618020521991', '-0.6820618020521992'],
  ['sin', '1.220892243238469', '0.9394055980644307', '0.9394055980644308'],
  ['cos', '-31.275358401714122', '0.9901365571941592', '0.9901365571941593'],
  ['pow', '0.08882000446319581, 0.8741633892059326', '0.12045549843868933', '0.12045549843868932'],
];

/** `[function, argument, repr of the JDK's result]`: rows that disagreed until the fdlibm port of PR #346. */
const NOW_AGREE: ReadonlyArray<readonly [string, string, string]> = [
  ['sinh', '0.21225088193854527', '0.21384814138524577'],
  ['cosh', '1', '1.543080634815244'],
  ['tanh', '0.1648164099325591', '0.16334006715549734'],
  ['expm1', '0.21225088193854527', '0.23645805116214796'],
  ['log1p', '-0.31840850428927214', '-0.38332478049509205'],
  ['asin', '-0.5962323594340604', '-0.6387998290144755'],
  ['acos', '0.5514845266631229', '0.9866535206557503'],
  ['atan', '-0.2719250092198375', '-0.265505175000036'],
];

function printed(call: string): string {
  let out = '';
  new Interp((t) => {
    out += t;
  }).run(`import math\nprint(math.${call})\n`, 't.py');
  return out.trim();
}

/** The distance in ulps between two finite doubles of the same sign. */
function ulpsApart(a: number, b: number): bigint {
  const bits = new BigInt64Array(new Float64Array([a, b]).buffer);
  const d = (bits[0] as bigint) - (bits[1] as bigint);
  return d < 0n ? -d : d;
}

describe('math functions that JS and the JDK compute differently in the last digit', () => {
  it.each(JDK_DISAGREES.map((r) => [...r]))('%s(%s): the JDK prints %s, the port %s', (name, args, jdk, port) => {
    const got = printed(`${name}(${args})`);
    if (HERE === MEASURED_ON) {
      expect(got).toBe(port);
      expect(got).not.toBe(jdk);
    } else {
      expect([jdk, port]).toContain(got);
    }
    expect(ulpsApart(Number(port), Number(jdk))).toBe(1n);
  });
});

describe('math functions the port computes with the JDK fdlibm', () => {
  it.each(NOW_AGREE.map((r) => [...r]))('%s(%s) prints the JDK value %s', (name, arg, jdk) => {
    expect(printed(`${name}(${arg})`)).toBe(jdk);
  });
});
