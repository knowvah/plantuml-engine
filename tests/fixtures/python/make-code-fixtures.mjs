// Regenerates tests/fixtures/python/code-sha256.json from upstream at the pin: the SHA-256 of
// Code.disassemble() of CodeGen.compile(PyParser.parse(source), "t.py") for every
// tests/fixtures/python/scripts/**/*.py (or of "ERR <message>" for the PySyntaxError it throws), run on the upstream
// classes. tests/unit/core/sanskrit/CodeGen.test.ts compiles the same scripts and compares the hashes. A script that
// the upstream compile rejects is a script the port must reject with the same message.
// Usage: node tests/fixtures/python/make-code-fixtures.mjs [path to the upstream checkout]
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const PIN = 'b066ee08c';
const here = dirname(fileURLToPath(import.meta.url));
const upstream = process.argv[2] ?? join(homedir(), 'git/knowvah/plantuml');
const work = mkdtempSync(join(tmpdir(), 'ppp-code-'));

execFileSync('git', ['-C', upstream, 'archive', PIN, '--output', join(work, 'src.tar'), 'src/main/java/sanskrit']);
execFileSync('tar', ['-x', '-C', work, '-f', join(work, 'src.tar')]);

const HARNESS = `package sanskrit;
import java.nio.file.*;
public class CodeDump {
  // a lone surrogate in a string constant cannot be written to stdout: it is escaped as a backslash, u and four hex digits before hashing
  static String escape(String s) {
    java.util.regex.Matcher m = java.util.regex.Pattern.compile("(?<![\\uD800-\\uDBFF])[\\uDC00-\\uDFFF]|[\\uD800-\\uDBFF](?![\\uDC00-\\uDFFF])").matcher(s);
    StringBuffer sb = new StringBuffer();
    while (m.find()) m.appendReplacement(sb, java.util.regex.Matcher.quoteReplacement(String.format("\\\\u%04x", (int) m.group().charAt(0))));
    m.appendTail(sb);
    return sb.toString();
  }
  public static void main(String[] a) throws Exception {
    for (String f : a) {
      String src = new String(Files.readAllBytes(Paths.get(f)), "UTF-8").replace("\\r\\n", "\\n");
      System.out.println("=== " + f);
      try { System.out.print(escape(CodeGen.compile(PyParser.parse(src), "t.py").disassemble())); }
      catch (PySyntaxError e) { System.out.println("ERR " + e.getMessage()); }
    }
  }
}
`;
mkdirSync(join(work, 'h/sanskrit'), { recursive: true });
writeFileSync(join(work, 'h/sanskrit/CodeDump.java'), HARNESS);
const classes = join(work, 'classes');
mkdirSync(classes);
const sources = readdirSync(join(work, 'src/main/java/sanskrit')).map((f) => join(work, 'src/main/java/sanskrit', f));
execFileSync('javac', ['-d', classes, ...sources, join(work, 'h/sanskrit/CodeDump.java')]);

// Fixture scripts are stored as NAME.py.txt so CodeQL does not extract them (PY_FIXTURE_SUFFIX in
// tests/helpers/sanskrit-cases.ts); manifest keys keep the upstream NAME.py.
const PY_FIXTURE_SUFFIX = '.txt';
const scripts = join(here, 'scripts');
const walk = (d) =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith(`.py${PY_FIXTURE_SUFFIX}`) ? [join(d, e.name)] : [],
  );
const files = walk(scripts).sort();
const out = execFileSync('java', ['-cp', classes, 'sanskrit.CodeDump', ...files], {
  encoding: 'utf8',
  maxBuffer: 1 << 30,
});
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
writeFileSync(join(here, 'code-sha256.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`${files.length} scripts hashed`);
