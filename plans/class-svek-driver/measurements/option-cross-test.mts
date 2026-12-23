/**
 * The option cross-test of csd T18 (decision journal row 31): class and object sources crossed with skinparam, style,
 * pragma and theme preambles, for the pairs no corpus row holds. Run it after an engine moves onto a core class.
 *
 * Prints one line per combination, `<file>|<preamble>\t<ok|error|throw>\t<message>`. `REPO` renders with another
 * checkout's `src/` over the same sources, so a new error page is a line of
 * `diff <(REPO=<base checkout> npx tsx ... 0/1 | sort) <(npx tsx ... 0/1 | sort)`.
 *
 * The full run is about 4100 combinations; give each of n processes its shard.
 *
 * Usage: npx tsx plans/class-svek-driver/measurements/option-cross-test.mts <shard>/<shards> [stride]
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const REPO = process.env['REPO'] ?? HERE;
const { renderSync } = await import(`${REPO}/src/index.ts`);
const { withJarCompatibleStyleInput } = await import(`${REPO}/src/core/internal-render-options.ts`);
const { DeterministicMeasurer } = await import(`${REPO}/src/core/measurer-deterministic.ts`);
const { fixtureIncludeStore } = await import(`${HERE}/tests/helpers/fixture-include-store.ts`);

/** Every twelfth corpus source: 120 of them, with this mission's own fixtures. */
const DEFAULT_STRIDE = 12;
/** Longer sources take most of the time and add no pair. */
const MAX_SOURCE_LENGTH = 6000;
const CORPUS = ['class', 'object'].map((type) => join(HERE, 'test-results/dot-cache', type));
const FIXTURES = join(HERE, 'tests/fixtures/class-svek');

/** What goes after `@startuml`, by name. */
const PREAMBLES: Readonly<Record<string, readonly string[]>> = {
  none: [],
  ortho: ['skinparam linetype ortho'],
  polyline: ['skinparam linetype polyline'],
  leftToRight: ['left to right direction'],
  hideStereotype: ['hide stereotype'],
  hideMembers: ['hide members'],
  handwritten: ['skinparam handwritten true'],
  groupInheritance: ['skinparam groupInheritance 2'],
  sameClassWidth: ['skinparam sameClassWidth true'],
  strictUml: ['skinparam style strictuml'],
  themeCerulean: ['!theme cerulean'],
  themeSketchy: ['!theme sketchy-outline'],
  shadowing: ['skinparam shadowing true'],
  monochrome: ['skinparam monochrome true'],
  gradientArrow: ['skinparam ArrowColor #red/blue'],
  arrowSpec: ['skinparam ArrowColor #red;text:blue;line.dashed'],
  gradientBack: ['skinparam backgroundColor #red/blue', 'skinparam classBackgroundColor #red-blue'],
  transparent: ['skinparam backgroundColor transparent'],
  kermor: ['!pragma kermor true'],
  scale: ['scale 2'],
  dpi: ['skinparam dpi 200'],
  noSeparator: ['set separator none'],
  wrap: ['skinparam wrapWidth 60', 'skinparam maxMessageSize 40'],
  padding: ['skinparam padding 5'],
  hideUnlinked: ['hide @unlinked'],
  arrowStyle: [
    '<style>',
    'arrow {',
    'LineStyle 3;3',
    'LineThickness 3',
    'FontColor red',
    'BackGroundColor yellow',
    '}',
    '</style>',
  ],
  rootStyle: [
    '<style>',
    'root {',
    'ShowStereotype false',
    'FontSize 20',
    'MaximumWidth 50',
    '}',
    'note {',
    'ShowStereotype false',
    '}',
    'package {',
    'RoundCorner 20',
    'LineColor #red/blue',
    '}',
    '</style>',
  ],
  packageStyle: [
    'skinparam packageStyle rect',
    'skinparam packageTitleAlignment left',
    'skinparam stereotypePosition bottom',
  ],
  arrowThickness: ['skinparam arrowThickness 4'],
  smetana: ['!pragma layout smetana'],
  interactive: ['!pragma svginteractive true', 'skinparam svgLinkTarget _blank'],
  chrome: ['legend top', 'x', 'endlegend', 'title T', 'caption c', 'header h', 'footer f'],
  mixing: ['allowmixing', 'rectangle zzR', 'package zzE <<Database>> {', '}', 'zzR --> zzE'],
  notes: ['note as zzN', 'x <<s>>', 'end note', 'package zzP <<foo>> #red {', '}', 'zzN .. zzP'],
  automaticColors: [
    'skinparam packageBackgroundColor #333',
    'skinparam packageFontColor automatic',
    'skinparam noteFontColor automatic',
  ],
};

function pumlFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .map((name) => join(dir, name))
    .flatMap((path) => (statSync(path).isDirectory() ? pumlFiles(path) : path.endsWith('.puml') ? [path] : []));
}

/** Our error page has a black back, which no source here asks for. */
const ERROR_PAGE = /background:#000000/i;

function outcomeOf(source: string): readonly [status: string, message: string] {
  try {
    const svg: string = renderSync(
      source,
      withJarCompatibleStyleInput({
        measurer: new DeterministicMeasurer(),
        filename: 'in.puml',
        includeStore: fixtureIncludeStore(),
      }),
    );
    if (!ERROR_PAGE.test(svg)) return ['ok', ''];
    return ['error', [...svg.matchAll(/<text[^>]*fill="#F00"[^>]*>([^<]*)</g)].map((m) => m[1]).join(' ')];
  } catch (error) {
    return ['throw', error instanceof Error ? error.message : String(error)];
  }
}

const [shard, shards] = (process.argv[2] ?? '0/1').split('/').map(Number) as [number, number];
const stride = Number(process.argv[3] ?? DEFAULT_STRIDE);
const sources = [
  ...CORPUS.flatMap(pumlFiles)
    .sort()
    .filter((_, i) => i % stride === 0),
  ...pumlFiles(FIXTURES),
].filter((_, i) => i % shards === shard);

for (const path of sources) {
  const source = readFileSync(path, 'utf8');
  if (source.length > MAX_SOURCE_LENGTH) continue;
  for (const [name, lines] of Object.entries(PREAMBLES)) {
    const crossed = source.replace(/@startuml[^\n]*\n/, (start) => [start, ...lines.map((l) => `${l}\n`)].join(''));
    console.log([`${relative(HERE, path)}|${name}`, ...outcomeOf(crossed)].join('\t'));
  }
}
