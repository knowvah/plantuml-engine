// Regenerates the parser fixtures of tests/unit/core/sanskrit/PyParser.test.ts from upstream at the pin:
//   tests/fixtures/python/python-ast/        <- src/test/resources/python-ast/ (the reference dumps PyParserTest reads)
//   tests/fixtures/python/ast-sha256.json    <- SHA-256 of AstDump.dump(PyParser.parse(source)) for every
//                                               tests/fixtures/python/scripts/**/*.py, run on the upstream classes
// PyParserTest compares each script's dump with CPython's (tools/dump_ast.py); the upstream parser is what that
// test holds equal to CPython, so its dump is the oracle here, kept as a hash to avoid ~160 large dump files.
// Usage: node tests/fixtures/python/make-ast-fixtures.mjs [path to the upstream checkout]
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const PIN = 'b066ee08c';
const here = dirname(fileURLToPath(import.meta.url));
const upstream = process.argv[2] ?? join(homedir(), 'git/knowvah/plantuml');
const work = mkdtempSync(join(tmpdir(), 'ppp-ast-'));

execFileSync('git', [
  '-C',
  upstream,
  'archive',
  PIN,
  '--output',
  join(work, 'src.tar'),
  'src/main/java/sanskrit',
  'src/test/resources/python-ast',
]);
execFileSync('tar', ['-x', '-C', work, '-f', join(work, 'src.tar')]);

const HARNESS = `package sanskrit;
import java.nio.file.*;
public class Dump {
  public static void main(String[] a) throws Exception {
    for (String f : a) {
      String src = new String(Files.readAllBytes(Paths.get(f)), "UTF-8").replace("\\r\\n", "\\n");
      System.out.println("=== " + f);
      try { System.out.print(AstDump.dump(PyParser.parse(src))); }
      catch (PySyntaxError e) { System.out.println("ERR " + e.getMessage()); }
    }
  }
}
`;
mkdirSync(join(work, 'h/sanskrit'), { recursive: true });
writeFileSync(join(work, 'h/sanskrit/Dump.java'), HARNESS);
const classes = join(work, 'classes');
mkdirSync(classes);
const sources = readdirSync(join(work, 'src/main/java/sanskrit')).map((f) => join(work, 'src/main/java/sanskrit', f));
execFileSync('javac', ['-d', classes, ...sources, join(work, 'h/sanskrit/Dump.java')]);

// Fixture scripts are stored as NAME.py.txt so CodeQL does not extract them (PY_FIXTURE_SUFFIX in
// tests/helpers/sanskrit-cases.ts); manifest keys keep the upstream NAME.py.
const PY_FIXTURE_SUFFIX = '.txt';

const astOut = join(here, 'python-ast');
mkdirSync(astOut, { recursive: true });
cpSync(join(work, 'src/test/resources/python-ast'), astOut, { recursive: true });
for (const f of readdirSync(astOut))
  if (f.endsWith('.py')) renameSync(join(astOut, f), join(astOut, `${f}${PY_FIXTURE_SUFFIX}`));

const scripts = join(here, 'scripts');
const walk = (d) =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith(`.py${PY_FIXTURE_SUFFIX}`) ? [join(d, e.name)] : [],
  );
const files = walk(scripts).sort();
const out = execFileSync('java', ['-cp', classes, 'sanskrit.Dump', ...files], { encoding: 'utf8', maxBuffer: 1 << 30 });
const manifest = {};
let current;
let text = '';
const flush = () => {
  if (current !== undefined)
    manifest[relative(scripts, current).slice(0, -PY_FIXTURE_SUFFIX.length)] = createHash('sha256')
      .update(text)
      .digest('hex');
};
const lines = out.split('\n');
lines.pop(); // the empty piece after the final newline
for (const line of lines) {
  if (line.startsWith('=== ')) {
    flush();
    current = line.slice(4);
    text = '';
  } else {
    text += `${line}\n`;
  }
}
flush();
writeFileSync(join(here, 'ast-sha256.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`${files.length} scripts hashed`);
