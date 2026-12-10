// Regenerates ../python-runner.expected.json from upstream's own PythonRunner, PythonMacros,
// PythonColorModule and PythonHint (oracle jar at the pin). Usage, from the repo root:
//   node tests/unit/core/tim/java-driver/make-runner-expected.mjs
// Expected values come from the jar, never from the port. Cases that depend on the host (the
// unseeded random draw, the environment, the wall clock) are not here: the unit tests drive those
// through the seams the port injects. Needs a JDK 21 and the oracle jar built by oracle/build-oracle.sh
// (driver-run.mjs). Also writes the driver's SHA-256 beside the JSON.
import { runDriver, writeExpected } from './driver-run.mjs';

/** A step: `run` (with the diagram lines of the code, or without), `expand`, `interp`, `hint`, `ismacro`, `hasmacros`. */
const run = (code, lines = true) => ({ kind: 'run', fields: [code, lines ? '1' : '0'] });
const expand = (text) => ({ kind: 'expand', fields: [text] });
const interp = (text, keep = false) => ({ kind: 'interp', fields: [text, keep ? '1' : '0'] });
const hint = (line) => ({ kind: 'hint', fields: [line] });
const ismacro = (name) => ({ kind: 'ismacro', fields: [name] });
const hasmacros = () => ({ kind: 'hasmacros', fields: [] });
/** A one-step case: `emit(<expression>)`. */
const emitOf = (expression) => [run(`emit(${expression})`)];
/** A one-step case that runs a macro declaration, then expands `text`. */
const macroCase = (declaration, text) => [run(declaration), expand(text)];

const cases = [];
const add = (group, name, steps) => cases.push({ group, name, steps });

// ---- color module (PythonColorModule.java:61-121)
for (const call of [
  'color.darken("#336699", 20)',
  'color.lighten("#336699", 20)',
  'color.darken("red", 10)',
  'color.lighten("white", 50)',
  'color.reverse_color("#336699")',
  'color.reverse_hsluv_color("#336699")',
  'color.is_dark("#000000")',
  'color.is_dark("white")',
  'color.is_light("white")',
  'color.is_light("#000")',
  'color.hsl_color(120, 50, 50)',
  'color.hsl_color(120, 50, 50, 50)',
  'color.hsl_color(0, 100, 50, 100)',
  'color.hsl_color(300, 0, 100, 0)',
  'color.darken("#80336699", 20)',
  'color.lighten("#80336699", 20)',
  'color.reverse_color("#80336699")',
  'color.reverse_hsluv_color("#80336699")',
  'color.is_dark("#80ffffff")',
  'color.darken("transparent", 10)',
  'color.lighten("transparent", 10)',
  'color.reverse_color("transparent")',
  'color.reverse_hsluv_color("transparent")',
  'color.is_dark("transparent")',
  'color.is_light("#00ffffff")',
  'color.reverse_color("background")',
  'color.darken("#FF0000", 100)',
  'color.darken("#FF0000", -50)',
  'color.lighten("#FF0000", 300)',
  'color.darken("RED", 10)',
  'color.darken("#f00", 10)',
  'color.darken("#abc", 10)',
  'color.darken("red-blue", 1)',
  'color.is_dark("red|blue")',
  'color.is_dark("#automagic")',
  'color.darken("#0000", 1)',
  'color.darken("#ff00", 1)',
  // the arity, type and value mistakes
  'color.darken("#336699")',
  'color.darken("#336699", 1, 2)',
  'color.lighten()',
  'color.reverse_color()',
  'color.reverse_color("red", "blue")',
  'color.reverse_hsluv_color()',
  'color.is_dark()',
  'color.is_light("red", 1)',
  'color.is_dark(1)',
  'color.darken("red", "x")',
  'color.darken("red", 1.5)',
  'color.darken("red", True)',
  'color.darken(None, 1)',
  'color.darken("nosuchcolour", 1)',
  'color.is_light("nosuchcolour")',
  'color.hsl_color(1, 2)',
  'color.hsl_color(1, 2, 3, 4, 5)',
  'color.hsl_color(1, 2, "x")',
  'color.hsl_color("x", 2, 3)',
  'color.hsl_color(1, 2, 3, "x")',
])
  add('color', call, emitOf(call.startsWith('color.is') ? `str(${call})` : call));

// ---- hint (PythonHint.java:56-78)
for (const line of [
  '!if x',
  '!if len(x) > 1',
  '!while x > 1',
  '!else',
  '!else foo',
  '!if x:',
  '!if x :  ',
  '!while True:',
  '!else:',
  '!if $x == 1',
  '!if x ==',
  '!if x = 1',
  '!while',
  '  !  if  x  ',
  '!ifdef X',
  '!elseif x',
  '!endif',
  'if x',
  'A -> B',
  '',
  '!foreach x in y',
  '!def f(x)',
])
  add('hint', line, [hint(line)]);

// ---- macros (PythonMacros.java)
const BOX = '@macro\ndef box(name):\n    emit("rectangle " + name)';
add('macro', 'declare, expand', [run(BOX), expand('A -> box("x")'), ismacro('box'), ismacro('nope'), hasmacros()]);
add('macro', 'no macro, no scan', [hasmacros(), expand('A -> box("x")'), run('x = 1'), hasmacros()]);
add('macro', 'return value', macroCase('@macro\ndef two(a, b="z"):\n    return a + b', 'a two(1, 2) b two(1) c'));
add(
  'macro',
  'none return, several emits',
  macroCase('@macro\ndef f():\n    emit("l1")\n    emit("l2")\n    return None', 'x f() y'),
);
add('macro', 'emits then return', macroCase('@macro\ndef f():\n    emit("l1")\n    return "ret"', 'f()'));
add('macro', 'named with $', macroCase('@macro("$col")\ndef c(v):\n    return "<" + v + ">"', '$col(1) and col(2)'));
add('macro', 'named plain', macroCase('@macro("alias")\ndef c(v):\n    return "<" + v + ">"', 'alias(7) c(7)'));
add('macro', 'macro() form', [run('def g():\n    return "G"\nmacro(g)'), expand('g()')]);
add('macro', 'puml.macro form', macroCase('@puml.macro\ndef g():\n    return "G"', 'g() g'));
add('macro', 'not scanned again', macroCase('@macro\ndef h():\n    return "h()"', 'h() h()'));
add(
  'macro',
  'nested parentheses, quotes',
  macroCase('@macro\ndef m(a, b):\n    return a + "|" + b', 'm(f(1), "a,b") m("a (b", "c)")'),
);
add('macro', 'word boundaries', macroCase('@macro\ndef m():\n    return "M"', 'xm() m() _m() m_() $m() a$m() m (1)'));
add('macro', 'dollar word', macroCase('@macro("$m")\ndef f():\n    return "M"', '$m() a$m() $m(1)'));
add('macro', 'unclosed call stays', macroCase('@macro\ndef m(a):\n    return "M"', 'm("x" and m(1'));
add('macro', 'text without parenthesis', macroCase('@macro\ndef m():\n    return "M"', 'm and m'));
add(
  'macro',
  'unicode names',
  macroCase('@macro\ndef \u00e9t\u00e9(a):\n    return "E" + a', '\u00e9t\u00e9(1) \u00e9t\u00e91(2)'),
);
const SHOW = '@macro\ndef show(*a, **k):\n    return str(a) + " " + str(sorted(k.items()))';
for (const call of [
  'show()',
  'show( )',
  'show(,)',
  'show("a" , b )',
  'show("a,b", c)',
  'show(")")',
  'show(")"',
  'show("")',
  'show(")',
  'show(a=1)',
  'show($a=1)',
  'show(name = "v")',
  'show(a == b)',
  'show(a= =b)',
  'show(1=2)',
  'show(a=1, a=2)',
  'show(a, b=2, c)',
  'show($ a=1)',
  'show( $a = "x y" , "z")',
  'show(a=)',
  'show(=1)',
  'show((1,2), [3])',
])
  add('macro', `arguments ${call}`, macroCase(SHOW, call));
const F2 = '@macro\ndef f(a, b):\n    return a + b';
for (const call of [
  'f(b="1", a="2")',
  'f(1, a=2)',
  'f(z=1, y=2)',
  'f(y=1, z=2)',
  'f(1, 2, 3)',
  'f(1)',
  'f(a=1, a=2, z=3)',
  'f(y=1, z=2, y=3)',
  'f(1, 2, b=3)',
])
  add('macro', `binding ${call}`, macroCase(F2, call));
add('macro', 'error in macro', macroCase('@macro\ndef f():\n    raise ValueError("bad")', 'a f() b'));
add('macro', 'puml.error in macro', macroCase('@macro\ndef f():\n    puml.error("bad")', 'a f() b'));
add('macro', 'puml.error in macro, no lines', [run('@macro\ndef f():\n    puml.error("bad")', false), expand('f()')]);
add('macro', 'error in macro, no lines', [run('@macro\ndef f():\n    1 / 0', false), expand('f()')]);
add('macro', 'step limit in macro', macroCase('@macro\ndef f():\n    while True:\n        pass', 'f()'));
add(
  'macro',
  'macro calls _text',
  macroCase('@macro\ndef f(a):\n    emit("in")\n    puml._text("x" + a)\n    return "r"', 'f(1)'),
);
add('macro', '_text expands macros', [
  run('@macro\ndef f():\n    return "F"\npuml._text("a f() b")\npuml._text("c f( d")'),
]);
for (const [name, code] of [
  ['arity', 'macro()'],
  ['arity 2', 'macro("a", "b")'],
  ['number', 'macro(1)'],
  ['none', 'macro(None)'],
  ['bad name digit', 'macro("1bad")'],
  ['bad name dollar', 'macro("$")'],
  ['bad name dollar digit', 'macro("$1")'],
  ['bad name space', 'macro("a b")'],
  ['bad name empty', 'macro("")'],
  ['decorates a function', 'macro("x")(1)'],
  ['decorates 2 args', 'macro("x")(len, len)'],
  ['lambda', 'macro(lambda: 1)'],
  ['class has no name', 'class A:\n    pass\nmacro(A)'],
  ['builtin function', 'macro(len)\nemit(str(puml.macro is macro))'],
  ['bound method', 'macro("x".upper)'],
  ['duplicate', '@macro\ndef f():\n    pass\nmacro(f)'],
  ['duplicate by name', '@macro\ndef f():\n    pass\n@macro("f")\ndef g():\n    pass'],
  ['legacy', '@macro("legacy")\ndef g():\n    pass'],
  ['legacy by function', '@macro\ndef legacy():\n    pass'],
  ['decorator returns the function', '@macro\ndef f():\n    pass\nemit(f.__name__)'],
  ['named decorator returns the function', '@macro("g")\ndef f():\n    pass\nemit(f.__name__)'],
])
  add('macro', `declare ${name}`, [run(code)]);

// ---- runner (PythonRunner.java)
const E = (code) => [run(code)];
for (const expression of [
  'type(puml.version).__name__',
  'puml.version',
  'puml.edition',
  'str(puml.args)',
  'puml.args["b"]',
  'str(puml.metadata)',
  'puml.metadata["nested"]["k"]',
  'str(puml.metadata["list"])',
  'puml.filename',
  'puml.dirpath',
  'puml.filedate',
  'puml.xargs',
  'str(puml.feature("style"))',
  'str(puml.feature("THEME"))',
  'str(puml.feature("nope"))',
  'str(puml.theme())',
  'str(puml.file_exists("/nonexistent/for/sure.txt"))',
  'puml.getenv("NOPE_NOT_SET_ANYWHERE_XYZ")',
  'puml.getenv("NOPE_NOT_SET_ANYWHERE_XYZ", "dflt")',
  'puml.read("a.txt")',
  'str(puml.log("hello"))',
  'str(ord(puml.newline()))',
  'str(ord(puml.n()))',
  'str(ord(puml.breakline()))',
  'str(ord(puml.tab()))',
  'str(ord(puml.left_align()))',
  'str(ord(puml.right_align()))',
  'str(ord(puml.backslash()))',
  'str(puml.random(3, 4))',
  'str(0 <= puml.random() < 2)',
  'str(0 <= puml.random(5) < 5)',
  'str(2 <= puml.random(2, 9) < 9)',
  'str(0 <= puml.random(0, 2147483647) < 2147483647)',
  'str(emit is puml.emit)',
  'str(macro is puml.macro)',
  'str(puml.emit("x"))',
  'str(math.floor(2.5))',
  'json.dumps({"a": 1})',
  'type(math).__name__',
  'type(json).__name__',
  'type(color).__name__',
  'type(time).__name__',
  'type(datetime).__name__',
  'type(puml).__name__',
  // mistakes
  'puml.feature()',
  'puml.feature(1)',
  'puml.feature("a", "b")',
  'puml.getenv()',
  'puml.getenv(1)',
  'puml.getenv("a", 1)',
  'puml.getenv("a", "b", "c")',
  'puml.file_exists()',
  'puml.file_exists(1)',
  'puml.log()',
  'puml.log(1)',
  'puml.log("a", "b")',
  'puml.warning()',
  'puml.warning(1)',
  'puml.warning("a", 2)',
  'puml.newline(1)',
  'puml.n(1)',
  'puml.breakline(1)',
  'puml.tab(1)',
  'puml.left_align(1)',
  'puml.right_align(1)',
  'puml.backslash(1)',
  'puml.random(1, 2, 3)',
  'puml.random("a")',
  'puml.random(1.5)',
  'puml.random(0)',
  'puml.random(-3)',
  'puml.random(5, 5)',
  'puml.random(5, 4)',
  'puml.random(-2147483647 - 1, 2147483647)',
  'puml.random(-2147483647, 2147483647)',
  'puml.random(-1, 2147483647)',
  'puml.read()',
  'puml.read(1)',
  'puml.read("missing")',
  'puml.theme(1)',
  'puml.emit()',
  'puml.emit(1)',
  'puml.emit("a", "b")',
  'puml.error()',
  'puml.error(1)',
  'puml._text()',
  'puml._text(1)',
  'puml._text_in_class()',
  'puml.nosuch',
])
  add('runner', expression, E(`emit(${expression})`));
add('runner', 'puml.warning lines', E('puml.warning("w1", "w2")\nputs = 1\npuml.warning("w3")'));
add('runner', 'emit lines', E('puml.emit("a\\r\\nb\\nc")\nemit("")\nemit("x\\n")'));
add('runner', 'emit is cleared between runs', [run('emit("one")'), run('emit("two")'), run('x = 1')]);
add('runner', 'print is dropped', E('print("hi")\nemit("after")'));
add('runner', 'state kept between runs', [
  run('x = 41'),
  run('emit(str(x + 1))'),
  run('def f():\n    return x\nemit(str(f()))'),
  run('emit(str(f()))'),
]);
add('runner', 'import math', E('import math\nemit(str(math.pi))'));
add('runner', 'puml.error plain message', E('emit("a")\npuml.error("boom")\nemit("b")'));
add('runner', 'puml.error, no lines', [run('puml.error("boom")', false)]);
add('runner', 'puml.error caught', E('try:\n    puml.error("x")\nexcept RuntimeError:\n    emit("caught")'));
add(
  'runner',
  'puml.error caught then same text raised',
  E('try:\n    puml.error("x")\nexcept RuntimeError:\n    pass\nraise RuntimeError("x")'),
);
add(
  'runner',
  'puml.error then other error',
  E('try:\n    puml.error("x")\nexcept RuntimeError:\n    pass\nraise ValueError("x")'),
);
add('runner', 'pumlError reset by the next run', [
  run('try:\n    puml.error("x")\nexcept RuntimeError:\n    pass'),
  run('raise RuntimeError("x")'),
]);
add('runner', 'error: type and text', E('raise ValueError("a b")'));
add('runner', 'error: no text', E('raise ValueError()'));
add('runner', 'error: third line', E('x = 1\ny = 2\nz = 1 / 0\nw = 3'));
add('runner', 'error: no lines', [run('z = 1 / 0', false)]);
add('runner', 'error: user class', E('class MyError(Exception):\n    pass\nraise MyError("m")'));
add('runner', 'error: name', E('x = undefined_name'));
add('runner', 'error in a function of an earlier chunk', [run('def f():\n    return 1 / 0\n'), run('x = 1\ny = f()')]);
add('runner', 'error in a function of a no-lines run', [
  run('def f():\n    return 1 / 0\n', false),
  run('x = 1\ny = f()'),
]);
add('runner', 'syntax error', E('x = 1\ny = = 2'));
add('runner', 'syntax error, no lines', [run('y = = 2', false)]);
add('runner', 'syntax error, indentation', E('x = 1\n  y = 2'));
add('runner', 'syntax error, unterminated string', E('x = "abc'));
add('runner', 'syntax error, last line', E('x = (1'));
add('runner', 'step limit', E('while True:\n    pass'));
add('runner', 'memory limit', E('x = "a" * 1000\nwhile True:\n    x = x + x'));
add('runner', 'recursion limit', E('def f():\n    return f()\nf()'));
add('runner', 'run after an error keeps going', [run('x = 1 / 0'), run('emit("ok")')]);
add('runner', 'class text', E('class A:\n    puml._text_in_class()'));
add('runner', 'chunk numbering', [run('def f():\n    return 1 / 0'), run('x = 1', false), run('y = 2'), run('f()')]);
for (const [text, keep] of [
  ['a !{1 + 1} b', false],
  ['!{"x"}', false],
  ['!!{x} and !!{y}', false],
  ['!{x}', false],
  ['!{x!r}', false],
  ['!{x:>5}', false],
  ['!{x!s:>5}', false],
  ['!{}', false],
  ['!{1/0}', false],
  ['!{1/0}', true],
  ['a !{1/0} b !{2} c', true],
  ['a !{1/0} b !{2} c', false],
  ['!{x', false],
  ['!{x} !{', false],
  ['no interpolation', false],
  ['', false],
  ['!{puml.error("e")}', false],
  ['!{puml.error("e")}', true],
  ['!{undefined_name}', true],
  ['!{x!z}', false],
  ['!{x:{w}}', false],
  ['!{ "}" }', false],
  ['!{"\\u00e9"}', false],
  ['!{[1, 2][0]}', false],
  ['!{{1: 2}[1]}', false],
])
  add('interpolate', `${text} keep=${keep}`, [run('x = "val"'), interp(text, keep)]);
add('interpolate', 'chunk numbering untouched', [interp('!{1}'), run('1 / 0'), interp('!{1}')]);
add('interpolate', 'integer overflow', [interp('!{sum(range(100000000))}')]);

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const spec = (steps) => steps.map((s) => [s.kind, ...s.fields].join('\u001f')).join('\u001d');
const stdout = runDriver(
  'RunnerDriver.java',
  'net.sourceforge.plantuml.tim.RunnerDriver',
  `${cases.map((c) => b64(spec(c.steps))).join('\n')}\n`,
);
const results = JSON.parse(stdout);
if (results.length !== cases.length) throw new Error('count mismatch');
const rows = cases.map(({ group, name, steps }, i) => ({
  group,
  name,
  steps: steps.map(({ kind, fields }) => ({ kind, fields })),
  expected: results[i],
}));
writeExpected('python-runner.expected.json', rows, 'RunnerDriver.java');
console.log(`${rows.length} rows`);
