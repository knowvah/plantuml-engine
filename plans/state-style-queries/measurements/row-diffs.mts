import { readFileSync } from 'node:fs';
import { withJarCompatibleStyleInput } from '/Users/scottseely/git/knowvah/plantuml-engine/src/core/internal-render-options.js';
import { DeterministicMeasurer } from '/Users/scottseely/git/knowvah/plantuml-engine/src/core/measurer-deterministic.js';
import { renderSync } from '/Users/scottseely/git/knowvah/plantuml-engine/src/index.js';
import { compareSvg } from '/Users/scottseely/git/knowvah/plantuml-engine/tests/oracle/svg-conformance/compare.js';
const [puml, svg, n] = process.argv.slice(2);
const ours = renderSync(readFileSync(puml, 'utf8'), withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), filename: 'in.puml' }));
const { diffs } = compareSvg(ours, readFileSync(svg, 'utf8'), 'svg');
for (const d of diffs.slice(0, Number(n ?? 60))) console.log(JSON.stringify(d));
