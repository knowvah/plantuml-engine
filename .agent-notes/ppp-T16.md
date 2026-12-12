## Observation: str.format field numbers over int range end the Java program with a JDK exception
- **Context**: porting `Fmt.resolveField` (Fmt.java:986,1003) and diffing against the upstream interpreter.
- **Finding**: `'{99999999999}'.format(1)` and `'{0[99999999999]}'.format([1])` end in `java.lang.NumberFormatException` (`Integer.parseInt`), and `'{2147483647}'.format(1)` in `ArrayIndexOutOfBoundsException: Index -2147483648 ...` (`firstArg + n` wraps), neither a `PyError`, so a Python `except Exception` does not catch them. The port throws plain `Error`s with the JDK's `toString` text; `Fmt.test.ts` pins them.
- **Impact**: the three have no program case (the driver's output would be `EXC ...` and stop the program); a script cannot observe them except as a crash.
- **Confidence**: High (run on the upstream classes, JDK 21)
