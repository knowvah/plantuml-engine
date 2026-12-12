// Regenerates ../fdlibm.expected.json: the JDK's own results for the FdLibm functions the port reproduces
// (src/core/sanskrit/FdLibm-*.ts). Usage, from the repo root:
//   node tests/unit/core/sanskrit/java-driver/make-fdlibm-expected.mjs
// Needs a JDK 21 (`javac` and `java` on PATH). Expected values come from the JDK, never from the port; the inputs
// are deterministic (a seeded generator), so a regeneration on the same JDK rewrites the same file. Also writes the
// driver's SHA-256 beside the JSON.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const here = import.meta.dirname;
const DRIVER = 'FdLibmDriver.java';
const EXPECTED = join(here, '..', 'fdlibm.expected.json');
const SEED = 0x9e3779b97f4a7c15n;
const RANDOM_PER_KIND = 300;

/**
 * Per function: the high words at which FdLibm.java branches (each probed at -1, 0 and +1 with several low words,
 * both signs), the exponent range of the log-uniform inputs and the interval of the uniform ones.
 */
const FUNCTIONS = {
  // FdLibm.Asin.compute, FdLibm.java:1080 (JDK 21)
  asin: { highs: [0x3ff00000, 0x3fe00000, 0x3e400000, 0x3fef3333], exps: [-60, 1], uniform: [-1, 1] },
  // FdLibm.Acos.compute, FdLibm.java:1166 (JDK 21)
  acos: { highs: [0x3ff00000, 0x3fe00000, 0x3c600000], exps: [-70, 1], uniform: [-1, 1] },
  // FdLibm.Atan.compute, FdLibm.java:1263 (JDK 21)
  atan: {
    highs: [0x44100000, 0x3fdc0000, 0x3e200000, 0x3ff30000, 0x3fe60000, 0x40038000, 0x7ff00000],
    exps: [-40, 80],
    uniform: [-5, 5],
  },
  // FdLibm.Log1p.compute, FdLibm.java:2806 (JDK 21)
  log1p: {
    highs: [0x3fda827a, 0x3ff00000, 0x3e200000, 0x3c900000, 0x3fd2bec3, 0x7ff00000, 0x43400000],
    exps: [-60, 1020],
    uniform: [-1, 3],
  },
  // FdLibm.Expm1.compute, FdLibm.java:3001 (JDK 21)
  expm1: {
    highs: [0x4043687a, 0x40862e42, 0x7ff00000, 0x3fd62e42, 0x3ff0a2b2, 0x3c900000],
    exps: [-60, 10],
    uniform: [-40, 40],
  },
  // FdLibm.Sinh.compute, FdLibm.java:3123 (JDK 21)
  sinh: {
    highs: [0x7ff00000, 0x40360000, 0x3e300000, 0x3ff00000, 0x40862e42, 0x408633ce],
    exps: [-60, 10],
    uniform: [-25, 25],
  },
  // FdLibm.Cosh.compute, FdLibm.java:3199 (JDK 21)
  cosh: { highs: [0x3fd62e43, 0x3c800000, 0x40360000, 0x40862e42, 0x408633ce], exps: [-60, 10], uniform: [-25, 25] },
  // FdLibm.Tanh.compute, FdLibm.java:3277 (JDK 21)
  tanh: { highs: [0x40360000, 0x3c800000, 0x3ff00000, 0x7ff00000], exps: [-60, 6], uniform: [-3, 3] },
  // FdLibm.Exp.compute, FdLibm.java:2450 (JDK 21)
  exp: {
    highs: [0x40862e42, 0x7ff00000, 0x3fd62e42, 0x3ff0a2b2, 0x3e300000, 0x40874910],
    exps: [-60, 10],
    uniform: [-750, 720],
  },
};

/** Low words probed at each threshold: zero, one, the overflow-threshold word of sinh/cosh and its neighbours. */
const LOWS = [0, 1, 0x8fb9f87c, 0x8fb9f87d, 0x8fb9f87e, 0x80000000, 0xffffffff];

/** Arguments every function gets: zeros, infinities, NaN, the extremes and a few exact values. */
const SPECIALS = [0, -0, Infinity, -Infinity, NaN, 5e-324, -5e-324, 2 ** -1022, -(2 ** -1022)];
const SPECIALS_FINITE = [Number.MAX_VALUE, -Number.MAX_VALUE, 1, -1, 0.5, -0.5, 2, -2, 0.975, -0.975, 22, -22];

/** Inputs of tests/unit/core/sanskrit/MathLib.ulp.test.ts that once disagreed with the JDK. */
const ULP_ROWS = {
  sinh: [0.21225088193854527],
  cosh: [1],
  tanh: [0.1648164099325591],
  expm1: [0.21225088193854527],
  log1p: [-0.31840850428927214],
  asin: [-0.5962323594340604],
  acos: [0.5514845266631229],
  atan: [-0.2719250092198375],
  exp: [1],
};

const view = new DataView(new ArrayBuffer(8));

function bitsHex(d) {
  view.setFloat64(0, d);
  return view.getBigUint64(0).toString(16).padStart(16, '0');
}

function fromWords(hi, lo) {
  view.setUint32(0, hi >>> 0);
  view.setUint32(4, lo >>> 0);
  return view.getFloat64(0);
}

/** xorshift64*: deterministic 64-bit values from SEED. */
function* random64() {
  let s = SEED;
  const mask = (1n << 64n) - 1n;
  for (;;) {
    s ^= s >> 12n;
    s ^= (s << 25n) & mask;
    s ^= s >> 27n;
    yield (s * 0x2545f4914f6cdd1dn) & mask;
  }
}

const rng = random64();
const next = () => rng.next().value;
/** A double in [0, 1) from the top 53 bits. */
const unit = () => Number(next() >> 11n) / 2 ** 53;

function logUniform([lo, hi]) {
  const e = lo + Math.floor(unit() * (hi - lo + 1));
  const mantissa = 1 + unit();
  const sign = next() & 1n ? -1 : 1;
  return sign * mantissa * 2 ** e;
}

function inputsOf(name) {
  const f = FUNCTIONS[name];
  const xs = [...SPECIALS, ...SPECIALS_FINITE, ...(ULP_ROWS[name] ?? [])];
  for (const h of f.highs) {
    for (const d of [-1, 0, 1]) {
      for (const lo of [...LOWS, Number(next() & 0xffffffffn)]) {
        xs.push(fromWords(h + d, lo), fromWords((h + d) | 0x80000000, lo));
      }
    }
  }
  for (let i = 0; i < RANDOM_PER_KIND; i++) xs.push(logUniform(f.exps));
  const [a, b] = f.uniform;
  for (let i = 0; i < RANDOM_PER_KIND; i++) xs.push(a + (b - a) * unit());
  return xs.map(bitsHex);
}

function runDriver(lines) {
  const work = mkdtempSync(join(tmpdir(), 'fdlibm-driver-'));
  try {
    const cases = join(work, 'cases.txt');
    writeFileSync(cases, `${lines.join('\n')}\n`);
    const out = join(work, 'out');
    execFileSync('javac', ['-d', out, join(here, DRIVER)], { stdio: 'inherit' });
    return execFileSync('java', ['-cp', out, 'FdLibmDriver', cases], { encoding: 'utf8', maxBuffer: 1 << 26 });
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

const names = Object.keys(FUNCTIONS);
const requests = names.flatMap((name) => inputsOf(name).map((x) => `${name} ${x}`));
const results = runDriver(requests).trim().split('\n');
if (results.length !== requests.length) throw new Error(`${results.length} results for ${requests.length} inputs`);
const rows = Object.fromEntries(names.map((name) => [name, []]));
requests.forEach((req, i) => {
  const [name, x] = req.split(' ');
  rows[name].push(`${x} ${results[i]}`);
});
writeFileSync(EXPECTED, `${JSON.stringify(rows, null, 1)}\n`);
execFileSync('npx', ['prettier', '--write', EXPECTED], { stdio: 'inherit' });
const hash = createHash('sha256')
  .update(readFileSync(join(here, DRIVER)))
  .digest('hex');
writeFileSync(`${EXPECTED}.driver.sha256`, `${hash}\n`);
console.log(`${requests.length} rows`);
