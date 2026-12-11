// Driver of tests/fixtures/python/make-builtin-cases.mjs: runs one Python program through upstream's own interpreter
// (package `sanskrit`) and prints what it wrote, then `PYERR <message>`, `SYNERR <message>` or `EXC <exception>`.
//
// Prerequisites:
//   - a JDK 21 (`javac`; the script runs `/usr/bin/java`);
//   - the upstream checkout ~/git/knowvah/plantuml at b066ee08c, the pin: its `src/main/java/sanskrit/*.java` are the
//     classes this file drives (read with `git -C ~/git/knowvah/plantuml show b066ee08c:src/main/java/sanskrit/<X>.java`);
//   - the classes compiled with this file into one directory, `javac -d <dir> <sanskrit/*.java> Run.java`; the
//     script's optional argument is that directory (default /tmp/ppp-java/out). The script does not compile: it only
//     runs `java -cp <dir> sanskrit.Run <program.py> <clock-ms>`.
// Usage: node tests/fixtures/python/make-builtin-cases.mjs [<dir>] (rewrites tests/unit/core/sanskrit/Builtins.expected.ts).
//
// The tests of tests/unit/core/tim/java-driver (ChunksDriver, RunnerDriver) do not use this file: they run against the
// oracle jar oracle/dist/plantuml-oracle.jar (make-chunks-expected.mjs, make-runner-expected.mjs).
package sanskrit;
import java.nio.file.*;
public class Run { public static void main(String[] a) throws Exception {
  String src = new String(Files.readAllBytes(Paths.get(a[0])), "UTF-8").replace("\r\n", "\n");
  StringBuilder sb = new StringBuilder();
  Interp in = new Interp(s -> sb.append(s));
  // a fixed clock: the instant in milliseconds is the second argument (the programs of time and datetime read it)
  if (a.length > 1) { final long now = Long.parseLong(a[1]); in.setClock(() -> now); }
  try { in.run(src, "t.py"); } catch (PyError e) { sb.append("PYERR ").append(e.getMessage()).append("\n"); }
  catch (PySyntaxError e) { sb.append("SYNERR ").append(e.getMessage()).append("\n"); }
  catch (RuntimeException e) { sb.append("EXC ").append(e).append("\n"); }
  // the UTF-8 bytes straight to System.out: no stream of our own to leave open
  System.out.write(sb.toString().getBytes("UTF-8")); System.out.flush(); } }
