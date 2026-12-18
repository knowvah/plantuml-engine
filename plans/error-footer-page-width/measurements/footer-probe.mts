import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const R = process.cwd();
const { withJarCompatibleStyleInput } = await import(`${R}/src/core/internal-render-options.ts`);
const { DeterministicMeasurer } = await import(`${R}/src/core/measurer-deterministic.ts`);
const { combineAssetStores, renderSync } = await import(`${R}/src/index.ts`);
const { buildEmojiAssetsStore } = await import(`${R}/tests/helpers/emoji-assets-store.ts`);
const { fixtureIncludeStore } = await import(`${R}/tests/helpers/fixture-include-store.ts`);
const { buildSpriteAssetsStore } = await import(`${R}/tests/helpers/sprite-assets-store.ts`);
const { compareSvg } = await import(`${R}/tests/oracle/svg-conformance/compare.ts`);
const { normalizeSvg } = await import(`${R}/tests/oracle/svg-conformance/normalize.ts`);
const { prepareElkOnce } = await import(`${R}/tests/oracle/svg-conformance/render-fixture-class.ts`);
const elk = await prepareElkOnce();
const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());
function footerPaths(jar: string): string[] {
  const paths: string[] = [];
  const walk = (n: any, path: string): void => {
    const counters: Record<string, number> = {}; let lastRect: string | undefined;
    for (const c of n.children ?? []) {
      if (c.type !== 'element' || c.tag === undefined) continue;
      counters[c.tag] = (counters[c.tag] ?? 0) + 1;
      const childPath = `${path}/${c.tag}[${String(counters[c.tag])}]`;
      if (c.tag === 'rect') lastRect = childPath;
      if (c.tag === 'text') {
        const text = (c.children ?? []).map((t: any) => t.text ?? '').join('');
        if (text.startsWith('PlantUML version')) paths.push(childPath);
        if (text.startsWith('[From ')) { paths.push(childPath); if (lastRect !== undefined) paths.push(lastRect); }
      }
      walk(c, childPath);
    }
  };
  const root = normalizeSvg(jar); walk(root, root.tag ?? 'svg'); return paths;
}
for (const dir of ['class-oneline-body', 'actor-line-routing', 'object-colour-refusal']) {
  const F = `${R}/tests/fixtures/${dir}`;
  for (const f of readdirSync(F).filter((x) => x.endsWith('.puml')).sort()) {
    const row = f.slice(0, -5);
    const jar = readFileSync(join(F, `${row}.svg`), 'utf8');
    if (!jar.includes('PlantUML version')) continue;
    const svg = renderSync(readFileSync(join(F, f), 'utf8'), withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), assetStore, includeStore: fixtureIncludeStore(), filename: 'in.puml', elk }));
    const footer = footerPaths(jar);
    const { diffs } = compareSvg(svg, jar, 'svg');
    const off = diffs.filter((d: any) => !footer.some((p) => d.path === p || d.path.startsWith(`${p}/`)));
    const welcome = jar.includes('Welcome to PlantUML!');
    console.log(`${dir}/${row} welcome=${welcome} total=${diffs.length} off=${off.length} ${off.map((d: any) => d.path + ':' + (d.actual ?? '') + '/' + (d.expected ?? '')).join(' | ').slice(0, 300)}`.trimEnd());
  }
}
