import { readFileSync, writeFileSync } from 'node:fs';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { combineAssetStores, loadElk, renderSync } from '../../../src/index.js';
import { buildEmojiAssetsStore } from '../../../tests/helpers/emoji-assets-store.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../../tests/helpers/sprite-assets-store.js';
import { buildUtilityAssetsStore } from '../../../tests/helpers/utility-assets-store.js';
import { compareSvg } from '../../../tests/oracle/svg-conformance/compare.js';
const [puml, svg, n, out] = process.argv.slice(2);
if (puml === undefined || svg === undefined) {
  console.error('usage: npx tsx plans/description-style-queries/measurements/row-diffs.mts <puml> <jar-svg> [max-diffs] [out-svg]');
  process.exit(2);
}
const elk = await loadElk();
const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore(), buildUtilityAssetsStore());
const ours = renderSync(readFileSync(puml, 'utf8'), withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), assetStore, includeStore: fixtureIncludeStore(), filename: 'in.puml', elk }));
if (out) writeFileSync(out, ours);
const { diffs } = compareSvg(ours, readFileSync(svg, 'utf8'), 'svg');
for (const d of diffs.slice(0, Number(n ?? 60))) console.log(JSON.stringify(d));
