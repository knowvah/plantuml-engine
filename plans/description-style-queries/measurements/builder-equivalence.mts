/**
 * dsq T1 (from `plans/state-style-queries/measurements/builder-equivalence.mts`): for every description input of the
 * snapshot (svg-snapshot.mts's inputs), the builder the layout thunk answers today (`builderAt(node.styleGeneration)`,
 * `layout-services.ts#styleBuilderThunk`) and the one the parse leaves on the core objects (D2) answer the same
 * `Value#toString` for every property of every style `descriptionEntityStyle`/`annotateLinkStyles` store:
 * - a node with an entity: `entity.getCurrentStyleBuilder()` (`Entity.java:760-773`); a note, json, map or requirement
 *   leaf: `entity.getSkinParam().getCurrentStyleBuilder()` (`EntityImageNote.java:102`, `EntityImageJson.java:144-150`);
 * - a link: `link.link.getStyleBuilder()` (`CommandLinkElement.java:351`, `Link.java:130`);
 * - the stereotype: `entity.getStereotype()` against `rawStereotypeLabels(node.stereotype)`, by their labels.
 * The thunk reads the first page's declarations, as `index.ts` hands description its `firstPageOf(preprocessed)`.
 * Inputs whose thunk answers no builder (`skinparam mode dark`, a rejected `<style>`) are skipped, as layout skips them.
 *
 * Usage: npx tsx plans/description-style-queries/measurements/builder-equivalence.mts
 * Prints one `DIFF` line per difference (the first per element), then the counts.
 */
import '../../../src/index.js';
import { isBlockEmpty } from '../../../src/core/BlockUmlBuilder.js';
import { registry } from '../../../src/core/dispatcher.js';
import { layoutServicesSync } from '../../../src/core/elk/layout-services.js';
import { parseOptionsOf } from '../../../src/core/render-options.js';
import { firstPageOf } from '../../../src/core/preprocessor-first-page.js';
import { commandCutsOf } from '../../../src/core/style-command.js';
import { Stereotype } from '../../../src/core/stereo/Stereotype.js';
import type { PName } from '../../../src/core/style/PName.js';
import type { Style } from '../../../src/core/style/Style.js';
import type { StyleBuilder } from '../../../src/core/style/StyleBuilder.js';
import { linkStylesOf } from '../../../src/core/style/style-reads.js';
import { defaultTheme } from '../../../src/core/theme.js';
import type { DescriptionDiagramAST, DescriptiveNode } from '../../../src/diagrams/description/ast.js';
import {
  descriptionEntityStyle,
  readsDiagramBuilder,
} from '../../../src/diagrams/description/description-entity-style.js';
import { rawStereotypeLabels } from '../../../src/diagrams/description/parse-helpers.js';
import { descriptionCorpusFiles, firstBlockOf, REPO, SkipCounter } from './corpus-inputs.mjs';

const GUILLEMET = { start: '«', end: '»' };

const PROPERTIES: readonly PName[] = [
  'LineColor',
  'BackGroundColor',
  'FontColor',
  'FontSize',
  'FontStyle',
  'FontName',
  'Shadowing',
  'RoundCorner',
  'LineThickness',
  'HorizontalAlignment',
  'MinimumWidth',
  'MaximumWidth',
  'HeadColor',
];

function answers(styles: Readonly<Record<string, Style | undefined>>): string[] {
  return Object.keys(styles)
    .sort()
    .flatMap((key) =>
      PROPERTIES.map((p) => `${key}.${p}=${styles[key]?.value(p).toString() ?? '-'}`),
    );
}

function firstDifference(a: string[], b: string[]): string | undefined {
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return `old ${a[i] ?? '<none>'} new ${b[i] ?? '<none>'}`;
  return undefined;
}

function allNodes(nodes: readonly DescriptiveNode[], out: DescriptiveNode[] = []): DescriptiveNode[] {
  for (const node of nodes) {
    out.push(node);
    allNodes(node.children, out);
  }
  return out;
}

const files = descriptionCorpusFiles();
const skips = new SkipCounter();

let inputs = 0;
let skippedNoBuilder = 0;
let nodesCompared = 0;
let linksCompared = 0;
let differ = 0;
let refusedNow = 0;
for (const path of files) {
  const block = firstBlockOf(path);
  if ('skipped' in block) {
    skips.add(path, block.skipped);
    continue;
  }
  const { first, source } = block;
  let resolution;
  try {
    resolution = registry.resolve(source, parseOptionsOf({}), commandCutsOf(first.preprocessed, first.source), isBlockEmpty(first));
  } catch (e) {
    skips.add(path, `resolve threw: ${(e as Error).message}`);
    continue;
  }
  if (resolution.plugin.type !== 'description') continue;
  const rel = path.slice(REPO.length + 1);
  if (resolution.refusal !== undefined) {
    if (/style/i.test(String((resolution.refusal as { message?: string }).message ?? ''))) {
      refusedNow++;
      console.log(`REFUSED ${rel} ${(resolution.refusal as { message?: string }).message}`);
    }
    continue;
  }
  inputs++;
  const ast = resolution.ast as DescriptionDiagramAST;
  const services = layoutServicesSync(resolution.plugin, ast, { elk: {} } as never, firstPageOf(first.preprocessed));
  const builderAt = services.styleBuilder;
  if (builderAt === undefined) {
    skippedNoBuilder++;
    continue;
  }
  const pages = ast.pages ?? [ast];
  for (const [pageIndex, page] of pages.entries()) {
    for (const node of allNodes(page.nodes)) {
      const entity = node.entity;
      if (entity === undefined) continue;
      const old = builderAt(readsDiagramBuilder(node) ? undefined : node.styleGeneration);
      if (old === undefined) continue;
      const now = readsDiagramBuilder(node)
        ? (entity.getSkinParam().getCurrentStyleBuilder() as unknown as StyleBuilder)
        : entity.getCurrentStyleBuilder();
      nodesCompared++;
      const oldLabels = node.stereotype === undefined ? [] : (rawStereotypeLabels(node.stereotype) ?? []);
      const oldStereo = oldLabels.length === 0 ? undefined : Stereotype.build(oldLabels.join(''));
      const a = oldStereo?.getLabels(GUILLEMET).join('|') ?? '';
      const b = entity.getStereotype()?.getLabels(GUILLEMET).join('|') ?? '';
      const label = `${rel}#${pageIndex} node ${node.id}`;
      if (a !== b) {
        differ++;
        console.log(`DIFF ${label} stereotype old [${a}] new [${b}]`);
        continue;
      }
      const d = firstDifference(
        answers(descriptionEntityStyle(old, node, defaultTheme) as Record<string, Style>),
        answers(descriptionEntityStyle(now, node, defaultTheme) as Record<string, Style>),
      );
      if (d === undefined) continue;
      differ++;
      console.log(`DIFF ${label} ${d}`);
    }
    for (const link of page.links) {
      if (link.link === undefined) continue;
      const old = builderAt(link.styleGeneration, true);
      if (old === undefined) continue;
      const now = link.link.getStyleBuilder() as unknown as StyleBuilder;
      linksCompared++;
      const run = link.stereotypeRun ?? (link.stereotype === undefined ? undefined : `<<${link.stereotype}>>`);
      const stereotype = run === undefined ? undefined : Stereotype.build(run);
      const pick = (b: StyleBuilder): Record<string, Style | undefined> => {
        const s = linkStylesOf(b, stereotype, 'componentDiagram');
        return { arrow: s.arrowStyle, cardinality: s.cardinalityStyle };
      };
      const d = firstDifference(answers(pick(old)), answers(pick(now)));
      if (d === undefined) continue;
      differ++;
      console.log(`DIFF ${rel}#${pageIndex} link ${link.from}->${link.to} gen=${link.styleGeneration ?? '-'} ${d}`);
    }
  }
}
skips.report();
console.log(
  `inputs ${inputs} skipped-no-builder ${skippedNoBuilder} nodes ${nodesCompared} links ${linksCompared} differ ${differ} style-refused ${refusedNow}`,
);
