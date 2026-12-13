// Planning measurement for #232, valid on the base only: after T1 the page itself prints `next`.
import { readFileSync } from 'node:fs';
const R = new URL('../../../', import.meta.url).href;
const { PSystemVersion } = await import(R + 'src/diagrams/version/PSystemVersion.ts');
const { PreprocessingArtifact } = await import(R + 'src/core/tim/PreprocessingArtifact.ts');
const { DeterministicMeasurer } = await import(R + 'src/core/measurer-deterministic.ts');
const { DOT_ENGINE_VERSION } = await import(R + 'src/core/version.ts');
const { compareSvg } = await import(R + 'tests/oracle/svg-conformance/compare.ts');
const { weightedScore } = await import(R + 'tests/oracle/svg-conformance/compare.ts');
const src = { lines: ['version'], type: 'sequence' };
const jar = readFileSync(new URL(R + 'tests/fixtures/utility/cov-version.svg'), 'utf8');
const base = PSystemVersion.createShowVersion(src, new PreprocessingArtifact());
const l = [...base.getLines()];
const next = [...l.slice(0, 5), `<b>@knowvah/dot-engine</b> ""${DOT_ENGINE_VERSION}""`, ...l.slice(7)];
for (const [n, lines] of [['base', l], ['next', next]] as const) {
  const svg = new PSystemVersion(src, true, lines, new PreprocessingArtifact()).exportDiagram(0, new DeterministicMeasurer());
  const r = compareSvg(svg, jar, 'deterministic');
  console.log(n, lines, r.diffs.length, 'weighted', weightedScore(r.diffs), svg.match(/width="\d+px" height="\d+px"/)?.[0], svg.match(/<image[^>]*? y="[\d.]+"/)?.[0]);
}
