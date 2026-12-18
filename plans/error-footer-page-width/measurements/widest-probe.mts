import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const R = process.cwd();
const { withJarCompatibleStyleInput } = await import(`${R}/src/core/internal-render-options.ts`);
const { DeterministicMeasurer } = await import(`${R}/src/core/measurer-deterministic.ts`);
const { combineAssetStores, renderSync } = await import(`${R}/src/index.ts`);
const { fullDescription } = await import(`${R}/src/core/version.ts`);
const { buildEmojiAssetsStore } = await import(`${R}/tests/helpers/emoji-assets-store.ts`);
const { fixtureIncludeStore } = await import(`${R}/tests/helpers/fixture-include-store.ts`);
const { buildSpriteAssetsStore } = await import(`${R}/tests/helpers/sprite-assets-store.ts`);
const { normalizeSvg } = await import(`${R}/tests/oracle/svg-conformance/normalize.ts`);
const { prepareElkOnce } = await import(`${R}/tests/oracle/svg-conformance/render-fixture-class.ts`);
const elk = await prepareElkOnce();
const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());
function widest(svg: string, isVersion: (t: string) => boolean) {
  let ver = -1, other = -1;
  const walk = (n: any) => { for (const c of n.children ?? []) { if (c.type !== 'element') continue;
    const a = c.attrs ?? c.attributes ?? {};
    if (c.tag === 'text') { const t = (c.children ?? []).map((x: any) => x.text ?? '').join(''); const r = Number(a.x ?? 0) + Number(a.textLength ?? 0);
      if (isVersion(t)) ver = r + 2; else other = Math.max(other, r); }
    if (c.tag === 'rect') other = Math.max(other, Number(a.x ?? 0) + Number(a.width ?? 0));
    if (c.tag === 'image' || c.tag === 'path' || c.tag === 'polygon') other = Math.max(other, 1e9);
    walk(c); } };
  walk(normalizeSvg(svg)); return { ver, other, versionWidest: ver >= other };
}
for (const dir of ['class-oneline-body', 'actor-line-routing', 'object-colour-refusal']) {
  const F = `${R}/tests/fixtures/${dir}`;
  for (const f of readdirSync(F).filter((x) => x.endsWith('.puml')).sort()) {
    const row = f.slice(0, -5);
    const jar = readFileSync(join(F, `${row}.svg`), 'utf8');
    if (!jar.includes('PlantUML version') || jar.includes('Welcome to PlantUML!')) continue;
    const svg = renderSync(readFileSync(join(F, f), 'utf8'), withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), assetStore, includeStore: fixtureIncludeStore(), filename: 'in.puml', elk }));
    const j = widest(jar, (t) => t.startsWith('PlantUML version'));
    const o = widest(svg, (t) => t === fullDescription());
    console.log(row, 'jar', JSON.stringify(j), 'ours', JSON.stringify(o));
  }
}
