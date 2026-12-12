// Driver of make-fdlibm-expected.mjs: reads `<function> <16 hex digits of the argument's raw bits>` lines and prints,
// for each, the 16 hex digits of the raw bits of the JDK's result. `asin acos atan sinh cosh tanh expm1 log1p` call
// java.lang.Math, as upstream's sanskrit/MathLib.java does: on JDK 21 each delegates to StrictMath, so FdLibm
// (Math.java:240,258,279,2670,2698,2738,2806,2843). `exp` calls StrictMath.exp, the FdLibm.Exp that StrictMath.sinh and
// StrictMath.cosh use (FdLibm.java:3156,3164,3225,3231,3239); Math.exp itself is an intrinsic candidate (Math.java:330).
import java.nio.file.Files;
import java.nio.file.Paths;

public class FdLibmDriver {
  private static double apply(String f, double x) {
    switch (f) {
      case "asin": return Math.asin(x);
      case "acos": return Math.acos(x);
      case "atan": return Math.atan(x);
      case "sinh": return Math.sinh(x);
      case "cosh": return Math.cosh(x);
      case "tanh": return Math.tanh(x);
      case "expm1": return Math.expm1(x);
      case "log1p": return Math.log1p(x);
      case "exp": return StrictMath.exp(x);
      default: throw new IllegalArgumentException(f);
    }
  }

  public static void main(String[] a) throws Exception {
    StringBuilder sb = new StringBuilder();
    for (String line : Files.readAllLines(Paths.get(a[0]))) {
      if (line.isEmpty()) continue;
      String[] p = line.split(" ");
      double x = Double.longBitsToDouble(Long.parseUnsignedLong(p[1], 16));
      long r = Double.doubleToRawLongBits(apply(p[0], x));
      sb.append(String.format("%016x", r)).append('\n');
    }
    System.out.write(sb.toString().getBytes("UTF-8"));
    System.out.flush();
  }
}
