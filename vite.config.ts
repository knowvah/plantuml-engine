import { defineConfig, type Plugin } from 'vite';
import dts from 'vite-plugin-dts';
import { cpSync } from 'fs';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

/**
 * #180 D7: core ships the Apache-2.0 themes `mars`, `toy` and `vibrant`, so
 * their licence text ships with them. Copies `src/core/licenses/*` to
 * `dist/licenses/` once the bundle is written; `dist` is in `package.json`
 * `files`. No dependency: `fs.cpSync` does it.
 */
function copyLicenses(): Plugin {
  return {
    name: 'plantuml-engine:copy-licenses',
    apply: 'build',
    closeBundle() {
      cpSync(resolve(__dirname, 'src/core/licenses'), resolve(__dirname, 'dist/licenses'), { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [
    dts({
      include: ['src'],
      // vite-plugin-dts 5 re-bases onto `unplugin-dts` and renames
      // `rollupTypes` to `bundleTypes`. Same behaviour: roll the emitted
      // declarations up into one dist/<entry>.d.ts per library entry
      // (dist/plantuml-engine.d.ts for `types`, dist/image-providers.d.ts for the
      // `./image-providers` subpath).
      bundleTypes: true,
    }),
    copyLicenses(),
  ],
  build: {
    lib: {
      // Two entries: the core, and the opt-in network/browser image providers
      // (decisions.md D3) so core consumers never load network code.
      entry: {
        'plantuml-engine': resolve(__dirname, 'src/index.ts'),
        'image-providers': resolve(__dirname, 'src/image-providers/index.ts'),
      },
      name: 'PlantUmlEngine',
      // Entry keys are the output basenames, so the root stays `plantuml-engine.{js,cjs,d.ts}`.
      fileName: (format, entryName) => `${entryName}.${format === 'es' ? 'js' : 'cjs'}`,
      formats: ['es', 'cjs'],
    },
    rollupOptions: {
      // Runtime dependencies are imported, not inlined. `@knowvah/dot-engine`
      // is EPL-2.0 and this package is MIT: leaving it external means we
      // DEPEND on it rather than redistribute it inside our own artifact,
      // which is the distinction the licenses turn on. All of them are declared
      // in `dependencies`, so npm installs them for consumers either way; the
      // published bundle just stops carrying their code. `@knowvah/elk-engine`
      // (EPL-2.0), the ELK backend, is external for the same reason; it is
      // reached through one dynamic `import()` (`src/core/elk/load-elk.ts`).
      // `@xmldom/xmldom` (MIT, plain JS) feeds the SAX sprite parser
      // (`src/core/klimt/sprite/sax/sax-events.ts`); it is imported, not inlined.
      external: ['katex', '@knowvah/dot-engine', '@knowvah/elk-engine', 'pako', /^@xmldom\/xmldom(\/|$)/],
    },
    sourcemap: true,
  },
});
