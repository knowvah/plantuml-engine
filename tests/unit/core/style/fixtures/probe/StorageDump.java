import java.lang.reflect.Field;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import net.sourceforge.plantuml.BlockUml;
import net.sourceforge.plantuml.SourceStringReader;
import net.sourceforge.plantuml.TitledDiagram;
import net.sourceforge.plantuml.core.Diagram;
import net.sourceforge.plantuml.style.LevelConstraint;
import net.sourceforge.plantuml.style.PName;
import net.sourceforge.plantuml.style.Style;
import net.sourceforge.plantuml.style.StyleAtom;
import net.sourceforge.plantuml.style.StyleBuilder;
import net.sourceforge.plantuml.style.StyleIndex;
import net.sourceforge.plantuml.style.StyleQuery;
import net.sourceforge.plantuml.style.value.Value;

/**
 * Dumps the final StyleBuilder's StyleIndex (StyleIndex#getAllStyles, load order) of the diagram
 * parsed from argv[0], in the shape of tests/unit/core/style/fixtures/*-storage.json. Compiled
 * against oracle/dist/plantuml-oracle.jar alone (upstream's c9d62097ff5 engine).
 *
 * Each style: {atoms, level, star, values: {PName: [light, dark, specificity]}}, where atoms is
 * the query's AtomArray in its own (sorted) order, StyleAtom#toString each (an SName, or
 * ".stereotype"); level/star are the LevelConstraint's; specificity is Specificity#toString.
 *
 * Private members read by reflection, none with a public accessor:
 *   StyleBuilder.index (StyleBuilder.java:52), StyleQuery.atoms and StyleQuery.levelConstraint
 *   (StyleQuery.java:57-58; getAtoms/getLevelConstraint are package-private), Style.map
 *   (Style.java:71), ValueImpl.value (value/ValueImpl.java), DarkString.value1/value2/specificity
 *   (value/DarkString.java:40-42), and the mindmap Idea/Branch fields walked for "ideas".
 */
public class StorageDump {
	static Object field(Object o, String name) throws Exception {
		Class<?> c = o.getClass();
		while (c != null) {
			try {
				Field f = c.getDeclaredField(name);
				f.setAccessible(true);
				return f.get(o);
			} catch (NoSuchFieldException e) {
				c = c.getSuperclass();
			}
		}
		throw new NoSuchFieldException(name);
	}

	static String q(String s) {
		if (s == null)
			return "null";
		StringBuilder sb = new StringBuilder("\"");
		for (char ch : s.toCharArray()) {
			if (ch == '"' || ch == '\\')
				sb.append('\\').append(ch);
			else if (ch < 0x20)
				sb.append(String.format("\\u%04x", (int) ch));
			else
				sb.append(ch);
		}
		return sb.append('"').toString();
	}

	public static void main(String[] args) throws Exception {
		String src = new String(Files.readAllBytes(Paths.get(args[0])), "UTF-8");
		SourceStringReader r = new SourceStringReader(src);
		BlockUml b = r.getBlocks().get(0);
		Diagram d = b.getDiagram();
		StyleBuilder sb = ((TitledDiagram) d).getCurrentStyleBuilder();
		StyleIndex index = (StyleIndex) field(sb, "index");
		String storageJson = stylesJson(index.getAllStyles());
		if (args.length < 2 || !args[1].equals("ideas")) {
			System.out.println(storageJson);
			return;
		}
		// {storage, ideas}: every Idea.getStyle(), regular branch then reverse, preorder
		List<String> ideas = new ArrayList<>();
		for (Object mm : (List<?>) field(d, "mindmaps"))
			for (String br : new String[] { "regular", "reverse" }) {
				Object root = field(field(mm, br), "root");
				if (root != null)
					walk(root, br, ideas);
			}
		System.out.println("{\"storage\":" + storageJson + ",\"ideas\":[\n" + String.join(",\n", ideas) + "\n]}");
	}

	static void walk(Object idea, String branch, List<String> out) throws Exception {
		Object label = field(idea, "label");
		StringBuilder lab = new StringBuilder();
		for (Object cs : (List<?>) field(label, "displayData"))
			lab.append(cs.toString());
		java.lang.reflect.Method gl = idea.getClass().getMethod("getLevel");
		gl.setAccessible(true);
		java.lang.reflect.Method gs = idea.getClass().getMethod("getStyle");
		gs.setAccessible(true);
		int level = (Integer) gl.invoke(idea);
		Style st = (Style) gs.invoke(idea);
		out.add("{\"branch\":" + q(branch) + ",\"label\":" + q(lab.toString()) + ",\"level\":" + level + ",\"style\":"
				+ styleJson(st) + "}");
		for (Object c : (List<?>) field(idea, "children"))
			walk(c, branch, out);
	}

	static String stylesJson(List<Style> styles) throws Exception {
		List<String> out = new ArrayList<>();
		for (Style st : styles)
			out.add(styleJson(st));
		return "[\n" + String.join(",\n", out) + "\n]";
	}

	static String styleJson(Style st) throws Exception {
		StyleQuery query = st.getQuery();
		StringBuilder s = new StringBuilder("{\"atoms\":[");
		boolean first = true;
		for (StyleAtom atom : (Iterable<StyleAtom>) field(query, "atoms")) {
			s.append(first ? "" : ",").append(q(atom.toString()));
			first = false;
		}
		LevelConstraint lc = (LevelConstraint) field(query, "levelConstraint");
		s.append("],\"level\":").append(lc.getLevel()).append(",\"star\":").append(lc.isStar());
		s.append(",\"values\":{");
		@SuppressWarnings("unchecked")
		Map<PName, Value> map = (Map<PName, Value>) field(st, "map");
		first = true;
		for (PName p : PName.values()) {
			Value v = map.get(p);
			if (v == null)
				continue;
			Object ds = field(v, "value");
			s.append(first ? "" : ",").append(q(p.name())).append(":[").append(q((String) field(ds, "value1")))
					.append(",").append(q((String) field(ds, "value2"))).append(",")
					.append(q(field(ds, "specificity").toString())).append("]");
			first = false;
		}
		s.append("}}");
		return s.toString();
	}
}
