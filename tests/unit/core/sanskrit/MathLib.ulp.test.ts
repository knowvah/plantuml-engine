/**
 * Last-digit disagreements between JS `Math.*` and the JDK's, found by running 5218 inputs through both
 * (task T17: "a last-ulp disagreement is journaled with its input, not rounded away"). Each row is an input
 * for which JS returns another double than `java.lang.Math` at JDK 21 (microsoft-21 on aarch64 macOS, where
 * `Math.X` equals `StrictMath.X` except `sin` and `cos`, which are intrinsics there and may differ elsewhere).
 * The third column is what the JDK printed, the fourth what the port prints (V8's `Math`). A row asserts the
 * port's exact value, that it is not the JDK's, and that the two are one ulp apart; it fails if the function
 * throws, if the value moves, or the day JS agrees with the JDK, which is the day the row is deleted. No script of `tests/fixtures/python/scripts` reaches one.
 */
import { describe, expect, it } from 'vitest';
import { Interp } from '../../../../src/core/sanskrit/Interp.js';

/** `[function, argument(s) as Python literals, repr of the JDK's result, repr of the port's result]`. */
const JDK_DISAGREES: ReadonlyArray<readonly [string, string, string, string]> = [
  ['exp', '1', '2.7182818284590455', '2.718281828459045'],
  ['sinh', '0.21225088193854527', '0.21384814138524577', '0.21384814138524574'],
  ['cosh', '1', '1.543080634815244', '1.5430806348152437'],
  ['tanh', '0.1648164099325591', '0.16334006715549734', '0.16334006715549737'],
  ['expm1', '0.21225088193854527', '0.23645805116214796', '0.23645805116214794'],
  ['log1p', '-0.31840850428927214', '-0.38332478049509205', '-0.3833247804950921'],
  ['asin', '-0.5962323594340604', '-0.6387998290144755', '-0.6387998290144756'],
  ['acos', '0.5514845266631229', '0.9866535206557503', '0.9866535206557504'],
  ['atan', '-0.2719250092198375', '-0.265505175000036', '-0.26550517500003595'],
  ['atan2', '5450.696010791518, 13226.84515524928', '0.39088808147707976', '0.3908880814770797'],
  ['log', '0.8741633892059326', '-0.13448797662693812', '-0.13448797662693815'],
  ['log10', '0.8741633892059326', '-0.058407386131412733', '-0.05840738613141274'],
  ['tan', '-13.16495579672831', '-0.6820618020521991', '-0.6820618020521992'],
  ['sin', '1.220892243238469', '0.9394055980644307', '0.9394055980644308'],
  ['cos', '-31.275358401714122', '0.9901365571941592', '0.9901365571941593'],
  ['pow', '0.08882000446319581, 0.8741633892059326', '0.12045549843868933', '0.12045549843868932'],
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
    expect(got).toBe(port);
    expect(got).not.toBe(jdk);
    expect(ulpsApart(Number(got), Number(jdk))).toBe(1n);
  });
});
