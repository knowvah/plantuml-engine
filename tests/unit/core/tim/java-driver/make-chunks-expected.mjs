// Regenerates ../python-chunks.expected.json from upstream's own PythonChunks/PythonLine
// (oracle jar at the pin). Usage, from the repo root:
//   node tests/unit/core/tim/java-driver/make-chunks-expected.mjs
// Expected values come from the jar, never from the port. Needs a JDK 21 and the oracle jar built by
// oracle/build-oracle.sh (driver-run.mjs). Also writes the driver's SHA-256 beside the JSON.
import { runDriver, writeExpected } from './driver-run.mjs';

/** textToPython inputs. */
const text = [
  'A -> B',
  '',
  '!!important',
  '  !!important',
  '!!{x}',
  '  !!{x} and !!{y}',
  'A -> !{b}',
  '!{a} -> !{b} end',
  'say "hi" \\ there',
  '!{d["a:b"]}',
  "!{d['}']}",
  '!{x:>5}',
  '!{x!r}',
  '!{x!s:>3}',
  '!{x!r:10}',
  '!{x!z}',
  '!{x!}',
  '!{x!r5}',
  '!{}',
  '!{  }',
  '!{x:{w}}',
  '!{a != b}',
  '!{l[1:2]}',
  '!{f(a, {1: 2})}',
  '!{(lambda: 1)()}',
  'open !{x',
  'tail !{x} \\"q\\"',
  '!{x:}',
  '!{x:a:b}',
  '!{"a\\"b"}',
  '\u00e9\u00e8 !{\u00e9} \ud83d\ude00',
  '!{x} !{y!r} !{z:>2}',
];

/** interpolationCode inputs (the text between "!{" and "}"). */
const interp = [
  'x',
  ' x ',
  'x:>5',
  'x!r',
  'x!s',
  'x!r:>5',
  'x!s:',
  'x!',
  'x!q',
  'x!rr',
  'x!r5',
  'a != b',
  'a!=b',
  '',
  ' ',
  ':5',
  '!r',
  'x:{w}',
  'x:a}',
  'l[1:2]',
  'd["a:b"]',
  "d['a!b']",
  '(a if b else c)',
  'f(x, y)[0]:5',
  '"s\\"t:u"',
  "'a\\'b:c'",
  'a:b:c',
  'x!r:{',
  '{1: 2}',
  'x:\\',
  '"unterminated:5',
];

/** [string, start] for closingBrace. */
const close = [
  ['abc}', 0],
  ['{a}}', 0],
  ['"}"}', 0],
  ["'}\\''}", 0],
  ['a{b{c}d}e}f', 0],
  ['no close', 0],
  ['"open}', 0],
  ['x}', 5],
  ['!{a}', 2],
  ['{}}', 0],
  ['"a\\"}"}', 0],
  ['\\}}', 0],
  ['', 0],
];

const unescape = ['!!foo', '  !!foo', '!!{x}', '  !!{x}', '!foo', 'foo', '', '   ', '!!', '!!!x', '\t!!x', '! !x'];

/** collapse inputs: the lines of a body. */
const collapse = [
  ['A -> B', 'B -> C'],
  ['!x = 1', '!y = 2'],
  ['!x = 1', 'A -> B : x', '!y = 2'],
  ['!x = 1', '!define A 1', '!y = 2'],
  ['!$x = 1', '!x = 2', '!if $x == 1', '!endif'],
  ['!def f(x):', '  A -> !{x}', '!    return 1', 'A -> B : y'],
  ['!class A:', '  A -> B', '!  pass'],
  ['!class A:', '  def_text', '!  def m(self):', '      A -> !{self}', '!      pass'],
  ['!def f():', '\tA -> B'],
  ['!def f():', "  ' a comment", '  A -> B'],
  ['!def f():', "  /' c '/", '  A -> B'],
  ['  !python', '  x = 1', '    y = 2', '!endpy'],
  ['!python', "'x'", '!x', '!endpy', 'A -> B'],
  ['!python', 'x = 1'],
  ['!endpy', 'A -> B'],
  ['!for i in range(2):', '  !!text', '  !!{x}', '  !{a}-!{b}'],
  ['!if x:', '', '  A', '', '!  pass'],
  ['!def f():', ''],
  ['!for i in range(2):', '  !$x = 1'],
  ['!def f():', '  A', 'B', '!x = 1'],
  ['!def f(x):', '!    if x:', '       A -> B', '!        pass', '    C -> D'],
  ['!  x = 1', '!y = 2'],
  ['!if x:', '    hello "q" \\ !{x}', '!else:', '    b'],
  ['!def f():', '  !include foo', '!x = 1'],
  ['!x = 1', '', '!y = 2'],
  ['!def f():', '  A', '', '', '  B', '!  pass'],
  ['!@macro("$c")', '!def f():', '  A', '!  pass'],
  ['!x = 1', "' !y = 2", '!z = 3'],
  ['!def f():', '  A \u00e9 !{\u00e9}'],
  ['!if x:', ' A', ' B', '!else:', ' C', 'D'],
  // String.trim strips up to U+0020 only: U+00A0 is not blank, U+0001 is
  ['!def f():', '\u00a0', '  A'],
  ['!def f():', '\u0001', '  A'],
  ['!def f():', '  A\u00a0 \u0001'],
];

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const cases = [
  ...text.map((s) => ({ cmd: 'text', input: s, args: [b64(s)] })),
  ...interp.map((s) => ({ cmd: 'interp', input: s, args: [b64(s)] })),
  ...close.map(([s, n]) => ({ cmd: 'close', input: s, start: n, args: [b64(s), String(n)] })),
  ...unescape.map((s) => ({ cmd: 'unescape', input: s, args: [b64(s)] })),
  ...collapse.map((l) => ({ cmd: 'collapse', input: l, args: [b64(l.join('\u001e'))] })),
];
const stdout = runDriver(
  'ChunksDriver.java',
  'net.sourceforge.plantuml.tim.ChunksDriver',
  `${cases.map((c) => [c.cmd, ...c.args].join(' ')).join('\n')}\n`,
);
const results = JSON.parse(stdout);
if (results.length !== cases.length) throw new Error('count mismatch');
const rows = cases.map(({ cmd, input, start }, i) => ({
  cmd,
  input,
  ...(start === undefined ? {} : { start }),
  expected: results[i],
}));
writeExpected('python-chunks.expected.json', rows, 'ChunksDriver.java');
console.log(`${rows.length} rows`);
