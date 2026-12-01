// dsq planning probe (2026-11-30): caller-theme reach on a description diagram, against the built dist.
// Usage: npm run build && node plans/description-style-queries/measurements/caller-theme-probe.mjs
import { renderSync } from '../../../dist/plantuml-engine.js';
const src = `@startuml
package P <<tag>> {
component A
[B] <<s>>
}
node N
actor U
usecase UC
U --> A : go
A ..> B
U --> UC
@enduml`;
const base = renderSync(src, {});
const s = x => typeof x === 'string' ? x : x.svg;
const modes = {
  elements: { theme: { colors: { elements: { component: { background: '#ABCDEF', border: '#123456' }, package: { background: '#FEDCBA' }, arrow: { border: '#0F0F0F' } } } } },
  graph: { theme: { colors: { graph: { packageBackground: '#FEDCBA', packageBorder: '#0A0A0A', arrowThickness: 3, descriptionCascadeArrowColor: '#0B0B0B' }, arrow: '#0C0C0C' } } },
  font: { theme: { fontSize: 20, fontFamily: 'Courier' } },
  sketchy: { theme: 'sketchy' },
};
for (const [k, o] of Object.entries(modes)) {
  const out = s(renderSync(src, o));
  const a = s(base).split(/(?=<)/), b = out.split(/(?=<)/);
  let n = 0, first;
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { n++; first ??= b[i]?.slice(0, 160); }
  console.log(k, 'diff elems', n, first ?? '');
}
