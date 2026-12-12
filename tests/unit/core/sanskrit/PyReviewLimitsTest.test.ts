/**
 * Port of `PyReviewLimitsTest` (22 `@Test`s, `src/test/java/sanskrit/PyReviewLimitsTest.java:69-279` at b066ee08c):
 * programs that get past the limits of the interpreter must end with a Python error, a syntax error or the
 * instruction limit, never with a failure of the host. Each `assertPyError` names the exception, as Java's.
 *
 * JVM-only facility: `longChainOfPowersIsRejectedNotOverflowed` (:205-223) compiles on a thread with a 512 KB
 * stack so that the result does not depend on the stack of the caller. A JS runtime has no per-call stack size;
 * the case compiles on the test worker's own stack, which is the same property (the parser must refuse the
 * source before any stack can overflow) measured against V8's stack.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ExecutionLimitError } from '../../../../src/core/sanskrit/ExecutionLimitError.js';
import { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PySyntaxError } from '../../../../src/core/sanskrit/PySyntaxError.js';
import { SCRIPTS_DIR } from '../../../helpers/python-fixtures.js';
import { pyFixtureFile } from '../../../helpers/sanskrit-cases.js';
import { repeat, run, silent, thrown } from '../../../helpers/sanskrit-run.js';

const NAME = 'review.py';

/** The memory and string cases take 2-4 s alone (vitest's default is 5 s); under load they need room. */
const SLOW = 120_000;

/** `expect` (:49-55): the code must throw an exception of the expected class. */
function expectThrown<T>(expected: new (...args: never[]) => T, code: () => unknown): T {
  const e = thrown(code);
  expect(e, `${String(e)} instead of ${expected.name}`).toBeInstanceOf(expected);
  return e as T;
}

/** `assertPyError` (:58-60): the program must end with the Python exception of this name. */
function assertPyError(type: string, source: string): void {
  expect(expectThrown(PyError, () => run(source, NAME)).typeName()).toBe(type);
}

/** `assertRefused` (:63-65): the program must end with a Python exception, whatever its type. */
function assertRefused(source: string): void {
  expectThrown(PyError, () => run(source, NAME));
}

/** `assertReachesTheLimit` (:252-257). */
function assertReachesTheLimit(maxSteps: number, source: string): void {
  const interp = silent();
  interp.setMaxSteps(maxSteps);
  expectThrown(ExecutionLimitError, () => interp.run(source, NAME));
}

const DOUBLE_40_TIMES = 'l = [0]\nfor i in range(40):\n    ';

describe('PyReviewLimitsTest: 32-bit integers and lists', () => {
  it('lengthOfRangeDoesNotWrapAround (:70-75)', () => {
    const source = readFileSync(pyFixtureFile(`${SCRIPTS_DIR}/deviations/range_len_overflow.py`), 'utf8').replace(
      /\r\n/g,
      '\n',
    );
    expect(run(source, NAME)).toBe(''); // the script asserts internally; Java's test only requires it to finish
  });

  it('growthInPlaceByAugmentedAdd (:82-85)', () => {
    assertPyError('MemoryError', `${DOUBLE_40_TIMES}l += l\n`);
  });

  it('growthInPlaceByExtend (:88-91)', () => {
    assertPyError('MemoryError', `${DOUBLE_40_TIMES}l.extend(l)\n`);
  });

  it('growthInPlaceBySliceAssignment (:94-97)', () => {
    assertPyError('MemoryError', `${DOUBLE_40_TIMES}l[len(l):] = l\n`);
  });
});

describe('PyReviewLimitsTest: strings', { timeout: SLOW }, () => {
  it('stringsAboveTheLimitByReplace (:102-105)', () => {
    assertPyError('MemoryError', "s = 'a' * (1 << 20)\nx = s.replace('a', s)\n");
  });

  it('stringsAboveTheLimitByReplaceOfTheEmptyString (:108-111)', () => {
    assertPyError('MemoryError', "s = 'a' * (1 << 25)\nx = s.replace('', s)\n");
  });

  it('stringsAboveTheLimitByStarWidth (:114-118)', () => {
    assertRefused("x = '%*d' % (2000000000, 1)\n");
  });

  it('stringsAboveTheLimitByPrecision (:121-125)', () => {
    assertRefused("x = '{:.100000000e}'.format(1.5)\n");
  });

  it('stringsAboveTheLimitByStrftime (:128-131)', () => {
    assertRefused("import time\nx = time.strftime('%c' * 5000000, time.gmtime(0))\n");
  });

  it('manyLargeStringsAreBounded (:134-139)', () => {
    assertPyError('MemoryError', "l = []\ns = 'a' * (1 << 25)\nfor i in range(200):\n    l.append(s + str(i))\n");
  });
});

describe('PyReviewLimitsTest: memory', { timeout: SLOW }, () => {
  it('manySmallValuesAreBounded (:144-151)', () => {
    assertPyError('MemoryError', 'd = {}\ni = 0\nwhile True:\n    d[i] = i\n    i += 1\n');
    assertPyError(
      'MemoryError',
      'class A:\n    pass\nl = []\nwhile True:\n    a = A()\n    a.x = a.y = 1\n    l.append(a)\n',
    );
    assertPyError('MemoryError', "l = []\nwhile True:\n    l.append('x' * 1000 + str(len(l)))\n");
    assertPyError('MemoryError', 'l = [i for i in range(20000000)]\n');
  });

  it('setsAreBounded (:154-163)', () => {
    assertPyError('MemoryError', 's = set()\ni = 0\nwhile True:\n    s.add(i)\n    i += 1\n');
    assertPyError('MemoryError', 's = {i for i in range(20000000)}\n');
    assertPyError('MemoryError', 's = set(range(10000000))\n');
    assertPyError('MemoryError', 's = set()\ns.update(range(10000000))\n');
    assertPyError('MemoryError', 's = {0}\nwhile True:\n    s |= {len(s), len(s) + 1}\n');
    assertPyError('MemoryError', 's = {0}\ns.symmetric_difference_update(range(10000000))\n');
  });

  it('valuesBuiltByOneCallAreBounded (:166-174)', () => {
    assertPyError('MemoryError', "s = 'a ' * (1 << 25)\nl = s.split()\n");
    assertPyError('MemoryError', "s = 'a\\n' * (1 << 25)\nl = s.splitlines()\n");
    assertPyError('MemoryError', "l = list('\\u00e9' * (1 << 24))\n");
    assertPyError('MemoryError', 'l = list(zip(range(16000000), range(16000000)))\n');
    assertPyError('MemoryError', 'l = list(enumerate(range(16000000)))\n');
    assertPyError('MemoryError', "import json\nx = json.loads('[' + '[],' * 20000000 + '[]]')\n");
  });

  it('textOfManyLargeStringsIsBounded (:177-186)', () => {
    const list = "l = ['a' * (1 << 25)] * 1000\n";
    assertPyError('MemoryError', `${list}x = repr(l)\n`);
    assertPyError('MemoryError', `${list}x = str(l)\n`);
    assertPyError('MemoryError', `${list}x = '%s' % (l,)\n`);
    assertPyError('MemoryError', `${list}import json\nx = json.dumps(l)\n`);
    assertPyError('MemoryError', `${list}print(*l)\n`);
    assertPyError('MemoryError', `${list}x = ''.join(l)\n`);
  });

  it('whatIsNoLongerHeldIsNotCounted (:189-193)', () => {
    expect(
      run(
        "s = 'a' * (1 << 20)\nn = 0\nfor i in range(600):\n    t = s + str(i)\n    n += len(t)\nprint(n)\n" +
          'l = [0] * (1 << 20)\nfor i in range(150):\n    m = l + l\nprint(len(m))\n',
        NAME,
      ),
    ).toBe('629147290\n2097152\n');
  });

  it('nestedSpecsOfStrFormatAreRejected (:196-201)', () => {
    expect(run("print('{:{}}'.format(1, 3))\n", NAME)).toBe('  1\n');
    assertPyError('ValueError', "x = '{:{:{}}}'.format(1, 2, 3)\n");
    assertRefused("x = ('{:' * 100000 + '}' * 100000).format(1)\n");
  });
});

describe('PyReviewLimitsTest: nesting of the source', () => {
  it('longChainOfPowersIsRejectedNotOverflowed (:206-223)', () => {
    // 2000 levels give "too many levels of nesting"; a longer chain overflows the stack first: the right operand
    // of ** is parsed before the depth is counted.
    const source = `x = ${repeat('1 ** ', 100000)}1\n`;
    expectThrown(PySyntaxError, () => Interp.compile(source, NAME));
  });

  it('deeplyNestedFormatSpecOfAnFStringIsRejected (:226-231)', () => {
    const source = `x = f'${repeat('{1:', 100000)}${repeat('}', 100000)}'\n`;
    expectThrown(PySyntaxError, () => Interp.compile(source, NAME));
  });

  it('deeplyNestedSourceIsRejected (:234-243)', () => {
    const sources = [
      `x = ${repeat('(', 100000)}1${repeat(')', 100000)}\n`,
      `x = ${repeat('[', 100000)}${repeat(']', 100000)}\n`,
      `x = ${repeat('-', 100000)}1\n`,
      `x = ${repeat('not ', 100000)}1\n`,
      `x = ${repeat('lambda: ', 100000)}1\n`,
      `x = a${repeat('[0]', 100000)}\n`,
      `x = 1${repeat(' + 1', 100000)}\n`,
      `x = ${repeat('1 if 1 else ', 100000)}1\n`,
    ];
    for (const source of sources) expectThrown(PySyntaxError, () => Interp.compile(source, NAME));
  });
});

describe('PyReviewLimitsTest: the instruction counter bounds the work', () => {
  it('workOnLargeListsIsCounted (:260-265)', () => {
    assertReachesTheLimit(100000, 'a = [0] * (1 << 22)\nfor i in range(40):\n    x = a + a\n');
  });

  it('workOnLargeStringsIsCounted (:268-271)', () => {
    assertReachesTheLimit(100000, "s = 'a' * (1 << 26)\nfor i in range(60):\n    x = 'b' in s\n");
  });

  it('workOfFormattingIsCounted (:274-279)', () => {
    assertReachesTheLimit(100000, "for i in range(40):\n    x = '{:.300000%}'.format(1.5)\n");
  });
});
