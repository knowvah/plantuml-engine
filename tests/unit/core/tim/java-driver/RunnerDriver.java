package net.sourceforge.plantuml.tim;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import net.sourceforge.plantuml.text.StringLocated;
import net.sourceforge.plantuml.warning.Warning;

/**
 * Runs upstream's PythonRunner, PythonMacros, PythonColorModule and PythonHint at the oracle pin
 * on the cases of `make-runner-expected.mjs`. Compile and run (the members are package-private):
 * javac -cp oracle/dist/plantuml-oracle.jar -d /tmp/runner-out RunnerDriver.java
 * java -cp /tmp/runner-out:oracle/dist/plantuml-oracle.jar net.sourceforge.plantuml.tim.RunnerDriver cases.b64
 * Each input line is the base64 of a case: steps split on U+001D, each `kind` + fields split on U+001F.
 * The output is a JSON array, one entry per case: the results of its steps, then its warnings.
 */
public class RunnerDriver {

	static String q(String s) {
		if (s == null)
			return "null";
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

	static String list(List<String> l) {
		final StringBuilder sb = new StringBuilder("[");
		for (int i = 0; i < l.size(); i++)
			sb.append(i == 0 ? "" : ",").append(q(l.get(i)));
		return sb.append(']').toString();
	}

	static String err(PythonRunner.EaterExceptionMessage e) {
		return "{\"err\":" + q(e.getMessage()) + ",\"at\":" + q(e.at == null ? null : e.at.getString()) + "}";
	}

	static PythonRunner runner(List<String> warnings) {
		final Map<String, String> arguments = new LinkedHashMap<>();
		arguments.put("a", "1");
		arguments.put("b", "two");
		final Map<String, Object> nested = new LinkedHashMap<>();
		nested.put("k", "v");
		final Map<String, Object> metadata = new LinkedHashMap<>();
		metadata.put("title", "T");
		metadata.put("list", Arrays.<Object>asList("x", "y"));
		metadata.put("nested", nested);
		final Map<String, String> diagram = new HashMap<>();
		diagram.put("filename", "f.puml");
		diagram.put("dirpath", "/d");
		diagram.put("filedate", "2020-01-02");
		diagram.put("xargs", "@startuml x y");
		final Map<String, String> theme = new LinkedHashMap<>();
		theme.put("name", "t");
		theme.put("version", "1");
		return new PythonRunner("V1", arguments, metadata, diagram, () -> theme,
				name -> name.equals("missing") ? null : "text of " + name, w -> warnings.add(w.asSingleLine()),
				name -> name.equals("legacy"));
	}

	static String step(PythonRunner r, String[] f) {
		try {
			switch (f[0]) {
			case "run": {
				final String code = f[1];
				List<StringLocated> lines = null;
				if (f[2].equals("1")) {
					lines = new ArrayList<>();
					final String[] src = code.split("\n", -1);
					for (int i = 0; i < src.length; i++)
						lines.add(new StringLocated("@" + (i + 1) + " " + src[i], null));
				}
				return "{\"ok\":" + list(r.run(code, lines)) + "}";
			}
			case "expand":
				return "{\"ok\":" + q(r.expandMacros(f[1], new StringLocated("AT " + f[1], null))) + "}";
			case "interp":
				return "{\"ok\":" + q(r.interpolate(f[1], f[2].equals("1"))) + "}";
			case "hint":
				return "{\"ok\":" + q(PythonHint.hint(new StringLocated(f[1], null))) + "}";
			case "ismacro":
				return "{\"ok\":" + r.isMacro(f[1]) + "}";
			case "hasmacros":
				return "{\"ok\":" + r.hasMacros() + "}";
			default:
				throw new IllegalArgumentException(f[0]);
			}
		} catch (PythonRunner.EaterExceptionMessage e) {
			return err(e);
		} catch (RuntimeException e) {
			return "{\"throw\":" + q(e.getClass().getSimpleName() + ": " + e.getMessage()) + "}";
		}
	}

	public static void main(String[] args) throws Exception {
		final StringBuilder out = new StringBuilder("[");
		boolean first = true;
		final Pattern steps = Pattern.compile("\u001d");
		for (String line : Files.readAllLines(Paths.get(args[0]), StandardCharsets.UTF_8)) {
			final String spec = new String(Base64.getDecoder().decode(line), StandardCharsets.UTF_8);
			final List<String> warnings = new ArrayList<>();
			final PythonRunner r = runner(warnings);
			final StringBuilder res = new StringBuilder("{\"steps\":[");
			boolean firstStep = true;
			for (String s : steps.split(spec, -1)) {
				res.append(firstStep ? "" : ",").append(step(r, s.split("\u001f", -1)));
				firstStep = false;
			}
			res.append("],\"warnings\":").append(list(warnings)).append('}');
			out.append(first ? "" : ",\n").append(res);
			first = false;
		}
		System.out.println(out.append(']'));
	}
}
