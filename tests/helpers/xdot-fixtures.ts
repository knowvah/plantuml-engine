/**
 * What the xdot gates over a folder of fixtures share: the names and sources of the fixtures, and the two lists a
 * gate compares, the elements of a picture and the groups of our SVG of the same source.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { XdotElement } from '../../src/core/xdot-export/xdot-picture.js';
import { ELK_RENDER_SYNC_UNSUPPORTED } from '../../src/core/elk/layout-services.js';
import type { RenderOptions, XdotResult } from '../../src/index.js';
import { fixtureIncludeStore } from './fixture-include-store.js';

const FIXTURES = join(process.cwd(), 'tests', 'fixtures');

/** Every `.puml` of the folders, as `folder/file`. */
export function fixtureNames(folders: readonly string[]): string[] {
  return folders.flatMap((folder) =>
    readdirSync(join(FIXTURES, folder))
      .filter((file) => file.endsWith('.puml'))
      .map((file) => `${folder}/${file}`),
  );
}

/** Every `.puml` of a folder and of the folders inside it, as `folder/…/file`, in the order of their names. */
export function fixtureNamesDeep(folder: string): string[] {
  const entries = readdirSync(join(FIXTURES, folder), { withFileTypes: true, recursive: true });
  const files = entries.filter((entry) => entry.isFile() && entry.name.endsWith('.puml'));
  return files.map((entry) => relative(FIXTURES, join(entry.parentPath, entry.name)).split(sep).join('/')).sort();
}

export const fixtureSource = (name: string): string => readFileSync(join(FIXTURES, name), 'utf8');

/** The options a fixture is rendered with: its includes from the fixture store, under the name the jar was given. */
export function fixtureOptions(): RenderOptions {
  return { includeStore: fixtureIncludeStore(), filename: 'in.puml' };
}

/**
 * What enlarges the SVG, or renames its groups, and changes nothing in the xdot: `scale`, the dpi (a factor of the
 * same scale, `TextBlockExporter.java:316-320`) and `!option svgIdPrefix`. The SVG is asked of the source without
 * them. A theme may set the dpi, so under a theme the first page also ends with the default one. That line moves no
 * other; it is not added elsewhere, because a `skinparam` line fixes the order of the styles written so far.
 */
const SCALE_LINE = /^[ \t]*scale\b.*$/gm;
const DPI_LINE = /^([ \t]*skinparam\s+dpi)\s+\d+[ \t]*$/gim;
const ID_PREFIX_LINE = /^[ \t]*!option\s+svgIdPrefix\b.*$/gim;
const THEME_LINE = /^[ \t]*!theme\b/m;
const END_OF_FIRST_PAGE = /^[ \t]*(?:newpage\b.*|@enduml[ \t]*)$/m;
const DEFAULT_DPI = 'skinparam dpi 96';

/** The source with the default dpi at the end of its first page, if a theme may have set another. */
function underDefaultDpi(source: string): string {
  return THEME_LINE.test(source) ? source.replace(END_OF_FIRST_PAGE, (end) => `${DEFAULT_DPI}\n${end}`) : source;
}

export function unscaled(source: string): string {
  const plain = source
    .replace(SCALE_LINE, "' no scale")
    .replace(DPI_LINE, '$1 96')
    .replace(ID_PREFIX_LINE, "' no id prefix");
  return underDefaultDpi(plain);
}

/** Whether a source has a line that {@link unscaled} takes out. */
export const isScaled = (source: string): boolean => unscaled(source) !== source;

/**
 * Whether the export was asked for a diagram under `!pragma layout elk` without a backend for it, as `renderSync` says
 * it needs. Such a fixture is compared in `elk-xdot-fixtures.test.ts`, which has one.
 */
export function needsElk(result: XdotResult): boolean {
  return result.kind === 'error' && result.message === ELK_RENDER_SYNC_UNSUPPORTED;
}

/** The uid of each element of a picture, and of every element inside it. */
export function elementUids(elements: readonly XdotElement[]): string[] {
  return elements.flatMap((element) => [element.uid, ...elementUids(element.children)]);
}

/** The `id` of each group of the SVG with one of these classes. */
export function groupIds(svg: string, ...classes: string[]): string[] {
  return classes.flatMap((name) =>
    [...svg.matchAll(new RegExp(`<g class="${name}"[^>]* id="([^"]+)"`, 'g'))].map((match) => match[1]!),
  );
}
