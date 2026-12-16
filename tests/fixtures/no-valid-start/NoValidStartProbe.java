// Jar probe for #263: renders each given .puml through the library string API,
// SourceStringReader#outputImage(os, FileFormatOption(SVG)) -- the entry point
// whose noValidStartFound (SourceStringReader.java:258-277) draws the
// "no valid @start/@end" error image. The CLI writes no SVG for these sources.
//
// Usage (repo root; deterministic text ON, as scripts/oracle-render.sh renders):
//   java -DPLANTUML_DETERMINISTIC_TEXT=true -Djava.awt.headless=true \
//     -cp oracle/dist/plantuml-oracle.jar tests/fixtures/no-valid-start/NoValidStartProbe.java <out-dir> <puml>...
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import net.sourceforge.plantuml.FileFormat;
import net.sourceforge.plantuml.FileFormatOption;
import net.sourceforge.plantuml.SourceStringReader;

public class NoValidStartProbe {
	public static void main(String[] args) throws Exception {
		final Path out = Paths.get(args[0]);
		Files.createDirectories(out);
		for (int k = 1; k < args.length; k++) {
			final Path in = Paths.get(args[k]);
			final String text = new String(Files.readAllBytes(in), "UTF-8");
			final SourceStringReader reader = new SourceStringReader(text);
			final ByteArrayOutputStream os = new ByteArrayOutputStream();
			reader.outputImage(os, new FileFormatOption(FileFormat.SVG));
			final String name = in.getFileName().toString().replace(".puml", ".svg");
			Files.write(out.resolve(name), os.toByteArray());
			System.out.println(name + "\tblocks=" + reader.getBlocks().size() + "\tmessage=" + reader.getNoValidStartMessage());
		}
	}
}
