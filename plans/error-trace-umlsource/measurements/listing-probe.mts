// For every row whose jar SVG is an error page: our error page's text lines vs the jar's.
// Run alone, from the repo root: npx jiti plans/error-trace-umlsource/measurements/listing-probe.mts <out.json>
// Verdicts name what differs. `height` alone is the clock-driven messages.yaml banner (PSystemError.java:248).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const R = process.cwd();
const { withJarCompatibleStyleInput } = await import(`${R}/src/core/internal-render-options.ts`);
const { setErrorPageObserver } = await import(`${R}/src/core/error/error-renderer.ts`);
const { DeterministicMeasurer } = await import(`${R}/src/core/measurer-deterministic.ts`);
const { combineAssetStores, renderSync } = await import(`${R}/src/index.ts`);
const { buildEmojiAssetsStore } = await import(`${R}/tests/helpers/emoji-assets-store.ts`);
const { fixtureIncludeStore } = await import(`${R}/tests/helpers/fixture-include-store.ts`);
const { buildSpriteAssetsStore } = await import(`${R}/tests/helpers/sprite-assets-store.ts`);
const { prepareElkOnce } = await import(`${R}/tests/oracle/svg-conformance/render-fixture-class.ts`);
const elk = await prepareElkOnce();
const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());
/** `s` without its tags. Repeats until nothing changes, so a tag split by another is not left behind. */
function stripTags(s: string): string {
  let prev: string;
  let out = s;
  do {
    prev = out;
    out = prev.replace(/<[^>]*>/g, '');
  } while (out !== prev);
  return out;
}
const dec = (s: string) => stripTags(s).replace(/&#160;|\u00a0/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, '&');
const texts = (svg: string) => [...svg.matchAll(/<text\b[^>]*>(.*?)<\/text>/gsu)].map((m) => dec(m[1]!));
interface Page { from: string[]; listing: string[]; label: string; welcome: boolean; height: string }
function page(svg: string): Page | undefined {
  const t = texts(svg);
  const v = t.findIndex((x) => /^(PlantUML|plantuml-engine) version/.test(x));
  if (v === -1) return undefined;
  const rest = t.slice(v + 1);
  let i = 0; const from: string[] = [];
  while (i < rest.length && rest[i]!.startsWith('[From ')) from.push(/\(line (\d+)\)/.exec(rest[i++]!)![1]!);
  const body = rest.slice(i);
  return { from, listing: body.slice(0, -1).map((s) => s.trim()).filter((s) => s !== ''), label: (body.at(-1) ?? '').trim(), welcome: svg.includes('Welcome to PlantUML!'), height: /height="(\d+)/.exec(svg)?.[1] ?? '' };
}
const files: string[] = [];
const walk = (d: string) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.svg')) files.push(p); } };
walk('test-results/dot-cache'); walk('tests/fixtures');
const pumlIndex = new Map<string, string>();
const walkP = (d: string) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) walkP(p); else if (e.name.endsWith('.puml')) pumlIndex.set(p.slice(0, -5), p); } };
walkP('test-results/dot-cache'); walkP('tests/fixtures');
const out: any[] = []; const n: Record<string, number> = {}; const bump = (k: string) => (n[k] = (n[k] ?? 0) + 1);
for (const f of files.sort()) {
  const jarSvg = readFileSync(f, 'utf8');
  const jar = page(jarSvg); if (jar === undefined || jar.from.length === 0) continue;
  const base = f.slice(0, -4);
  const puml = pumlIndex.get(base) ?? pumlIndex.get(base.replace(/\/oracle\//, '/'));
  if (puml === undefined) { bump('no-puml'); out.push({ row: base, verdict: 'no-puml' }); continue; }
  let pages = 0; setErrorPageObserver(() => { pages++; });
  let svg = ''; let threw = '';
  try { svg = renderSync(readFileSync(puml, 'utf8'), withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), assetStore, includeStore: fixtureIncludeStore(), filename: 'in.puml', elk })); } catch (e) { threw = String(e); }
  setErrorPageObserver(undefined);
  const ours = pages > 0 ? page(svg) : undefined;
  let verdict: string;
  if (threw) verdict = 'threw'; else if (ours === undefined) verdict = 'we-draw';
  else {
    const d: string[] = [];
    if (ours.label !== jar.label) d.push('label');
    if (ours.from.join() !== jar.from.join()) d.push('line');
    if (ours.listing.join('\n') !== jar.listing.join('\n')) d.push('listing');
    if (ours.welcome !== jar.welcome) d.push('welcome');
    if (d.length === 0 && ours.height !== jar.height) d.push('height');
    verdict = d.length ? d.join('+') : 'same';
  }
  bump(verdict); out.push({ row: base, verdict, jar, ours });
}
writeFileSync(process.argv[2]!, JSON.stringify(out, null, 1));
console.log(JSON.stringify(n, null, 1));
