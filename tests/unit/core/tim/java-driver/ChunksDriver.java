package net.sourceforge.plantuml.tim;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Base64;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;

import net.sourceforge.plantuml.text.PythonLine;
import net.sourceforge.plantuml.text.StringLocated;

/**
 * Runs the upstream PythonChunks / PythonLine at the oracle pin on the inputs of
 * `make-chunks-expected.mjs`, so the unit tests take their expected values from
 * the jar's own classes. Compile and run (the package-private members need this package):
 * javac -cp oracle/dist/plantuml-oracle.jar -d /tmp/chunks-out ChunksDriver.java
 * java -cp /tmp/chunks-out:oracle/dist/plantuml-oracle.jar net.sourceforge.plantuml.tim.ChunksDriver cases.b64
 * Each input line is `cmd base64(arg)...` (UTF-8); the output is a JSON array, one entry per line.
 */
public class ChunksDriver {

	static String q(String s) {
		final StringBuilder sb = new StringBuilder("\"");
		for (int i = 0; i < s.length(); i++) {
			final char c = s.charAt(i);
			if (c == '"' || c == '\\')
				sb.append('\\').append(c);
			else if (c < 0x20 || c > 0x7e)
				sb.append(String.format("\\u%04x", (int) c));
			else
				sb.append(c);
		}
		return sb.append('"').toString();
	}

	static String d(String b64) {
		return new String(Base64.getDecoder().decode(b64), StandardCharsets.UTF_8);
	}

	static String collapse(String joined) {
		final List<StringLocated> body = new ArrayList<>();
		for (String l : joined.split("\u001e", -1))
			body.add(new StringLocated(l, null));
		final Map<StringLocated, List<StringLocated>> sources = new IdentityHashMap<>();
		final List<StringLocated> out = PythonChunks.collapse(body, sources);
		final StringBuilder sb = new StringBuilder("[");
		for (StringLocated sl : out) {
			if (sb.length() > 1)
				sb.append(',');
			final List<StringLocated> src = sources.get(sl);
			if (src == null) {
				sb.append("{\"line\":").append(q(sl.getString())).append("}");
				continue;
			}
			sb.append("{\"code\":").append(q(PythonChunks.code(sl))).append(",\"sources\":[");
			for (int i = 0; i < src.size(); i++)
				sb.append(i == 0 ? "" : ",").append(q(src.get(i).getString()));
			sb.append("]}");
		}
		return sb.append(']').toString();
	}

	public static void main(String[] args) throws Exception {
		final StringBuilder out = new StringBuilder("[");
		boolean first = true;
		for (String line : Files.readAllLines(Paths.get(args[0]), StandardCharsets.UTF_8)) {
			final String[] f = line.split(" ", -1);
			String r;
			switch (f[0]) {
			case "text":
				r = q(PythonChunks.textToPython(d(f[1])));
				break;
			case "interp":
				r = q(PythonChunks.interpolationCode(d(f[1])));
				break;
			case "close":
				r = Integer.toString(PythonChunks.closingBrace(d(f[1]), Integer.parseInt(f[2])));
				break;
			case "unescape":
				r = q(PythonLine.unescapeBang(d(f[1])));
				break;
			case "collapse":
				r = collapse(d(f[1]));
				break;
			default:
				throw new IllegalArgumentException(line);
			}
			out.append(first ? "" : ",\n").append(r);
			first = false;
		}
		System.out.println(out.append(']'));
	}
}
