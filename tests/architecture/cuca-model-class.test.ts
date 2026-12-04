/**
 * cmc T11: the class engine stays on the core cuca model (#299, class step, #311).
 *
 * - No `src/diagrams/class` file is an engine-local copy of `CucaDiagram`, `Entity`, `Link`, `Quark`, `HideOrShow`,
 *   `Plasma` or `EntityFactory` in the fork pin (`cuca-fork-pin.json`). One entry is allowed, named with its owner:
 *   `class-usymbol-title-style.ts`'s per-leaf style builder. It waits on the class diagram's skin param carrying the
 *   `<style>` rules, which #308 does (step 4 of umbrella #222; evidence in its comment of 2026-12-04).
 * - No class file declares its own entity store, scope stack, counter or hide fold again: it exports none of the
 *   retired helpers' names, and `ParseState` declares none of the retired fields.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { CucaFork } from '../helpers/cuca-forks.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CLASS_DIR = 'src/diagrams/class/';
const MODEL_CLASSES: ReadonlySet<string> = new Set([
  'CucaDiagram',
  'Entity',
  'Link',
  'Quark',
  'HideOrShow',
  'Plasma',
  'EntityFactory',
]);
/** The one class model copy left, and the issue that retires it (#308, umbrella #222). */
const ALLOWED = new Set(['src/diagrams/class/class-usymbol-title-style.ts Entity']);
/**
 * The retired helpers whose return would mean a second class model: `ensureClassifier`'s creator internals, the
 * by-name resolver, the parse-end hide/remove folds, and the engine-side packers (cmc README "Done when").
 */
const RETIRED_EXPORTS = [
  'resolveClassifierRef',
  'registerPendingLeaf',
  'materializeClassifier',
  'existingGroupAlias',
  'resolveReference',
  'countByName',
  'firstWithName',
  'eventuallyBuildPhantomGroups',
  'computeHiddenIds',
  'computeRemovedIds',
  'filterRemovedEntities',
  'normalizeSameConnectionLengths',
  'packSomePackage',
];
/** The retired `ParseState` fields: the by-name index, the scope stacks, the together log, the counter, the caches. */
const RETIRED_FIELDS = [
  'classifierIndex',
  'activeNamespace',
  'namespaceStack',
  'togetherStack',
  'togetherEvents',
  'creationCounter',
  'lastEntity',
  'tipGroupsSeen',
  'namespaceSeparator',
  'intermediatePackages',
];

/** The 29 class entries of the base pin (`f58a10e41`). */
const BASE_ENTRIES: readonly CucaFork[] = [
  { file: 'src/diagrams/class/ast.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/ast.ts', upstream: 'Entity' },
  { file: 'src/diagrams/class/class-arrow-decor-map.ts', upstream: 'Link' },
  { file: 'src/diagrams/class/class-arrow-grammar.ts', upstream: 'Link' },
  { file: 'src/diagrams/class/class-assoc-circle-group.ts', upstream: 'Link' },
  { file: 'src/diagrams/class/class-classifier-ast.ts', upstream: 'Entity' },
  { file: 'src/diagrams/class/class-classifier-ast.ts', upstream: 'Link' },
  { file: 'src/diagrams/class/class-container.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/class-directives-hide-cascade.ts', upstream: 'Entity' },
  { file: 'src/diagrams/class/class-directives-removal.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/class-directives-removal.ts', upstream: 'Entity' },
  { file: 'src/diagrams/class/class-directives-removal.ts', upstream: 'HideOrShow' },
  { file: 'src/diagrams/class/class-edge-geo.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/class-edge-label-attach.ts', upstream: 'Link' },
  { file: 'src/diagrams/class/class-hideshow-ast.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/class-member-portion.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/class-namespace-pack.ts', upstream: 'Entity' },
  { file: 'src/diagrams/class/class-namespace-resolve.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/class-namespace-resolve.ts', upstream: 'Plasma' },
  { file: 'src/diagrams/class/class-note-decl-ast.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/class-note-endpoint.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/class-notes.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/class-parse-state.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/class-relationship-ast.ts', upstream: 'Link' },
  { file: 'src/diagrams/class/class-relationship-id-grammar.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/class-together.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/class-usymbol-title-style.ts', upstream: 'Entity' },
  { file: 'src/diagrams/class/note-hidden.ts', upstream: 'CucaDiagram' },
  { file: 'src/diagrams/class/renderer-note-connector.ts', upstream: 'Link' },
];

/** The class forks of the model layer a pin lists, minus the allowed one. */
export function classModelForks(forks: readonly CucaFork[]): string[] {
  return forks
    .filter((f) => f.file.startsWith(CLASS_DIR) && MODEL_CLASSES.has(f.upstream))
    .map((f) => `${f.file} ${f.upstream}`)
    .filter((key) => !ALLOWED.has(key));
}

function pin(): CucaFork[] {
  const raw = readFileSync(join(REPO, 'tests/architecture/cuca-fork-pin.json'), 'utf8');
  return (JSON.parse(raw) as { forks: CucaFork[] }).forks;
}

/**
 * Whether `source` exports `name`: a declaration (`function`, `function*`, `const`, `let`, `var`, `class`,
 * `interface`, `type`, `enum`, `namespace`, with any `default`/`declare`/`async`/`abstract`/`const` prefix), or a name
 * in an `export { ... }` / `export type { ... }` list (as written or after `as`).
 */
function exportsName(source: string, name: string): boolean {
  const declaration = new RegExp(
    `export\\s+(?:default\\s+)?(?:declare\\s+)?(?:async\\s+)?(?:abstract\\s+)?(?:const\\s+)?` +
      `(?:function\\s*\\*?|const|let|var|class|interface|type|enum|namespace)\\s+${name}\\b`,
  );
  const list = new RegExp(`export\\s+(?:type\\s+)?\\{[^}]*\\b${name}\\b[^}]*\\}`);
  return declaration.test(source) || list.test(source);
}

function classSources(): Array<[string, string]> {
  return readdirSync(join(REPO, CLASS_DIR))
    .filter((f) => f.endsWith('.ts'))
    .map((name) => [name, readFileSync(join(REPO, CLASS_DIR, name), 'utf8')]);
}

describe('the class engine stays on the core cuca model (cmc T11)', () => {
  it('pins no class fork of CucaDiagram, Entity, Link, Quark, HideOrShow, Plasma or EntityFactory', () => {
    expect(classModelForks(pin())).toEqual([]);
  });

  it('fails on a pin that re-adds any of the 29 base entries except the one #308 owns', () => {
    expect(BASE_ENTRIES).toHaveLength(29);
    for (const fork of BASE_ENTRIES) {
      const key = `${fork.file} ${fork.upstream}`;
      expect(classModelForks([...pin(), fork])).toEqual(ALLOWED.has(key) ? [] : [key]);
    }
  });

  it('exports none of the retired entity-store, resolver, fold or packer helpers', () => {
    const offenders: string[] = [];
    for (const [name, source] of classSources())
      for (const helper of RETIRED_EXPORTS) if (exportsName(source, helper)) offenders.push(`${name} ${helper}`);
    expect(offenders).toEqual([]);
  });

  it('recognises every export form a retired helper could come back in', () => {
    for (const form of [
      'export function h(',
      'export async function h(',
      'export function* h(',
      'export abstract class h {',
      'export enum h {',
      'export const enum h {',
      'export default class h {',
      'export { h };',
      'export { a, h as b };',
      'export { a as h };',
      'export type { h } from "./x.js";',
    ])
      expect(exportsName(form, 'h'), form).toBe(true);
    expect(exportsName('export function hx(', 'h')).toBe(false);
    expect(exportsName('function h(', 'h')).toBe(false);
  });

  it('declares none of the retired ParseState fields', () => {
    const source = readFileSync(join(REPO, CLASS_DIR, 'class-parse-state.ts'), 'utf8');
    const body = /export interface ParseState \{([\s\S]*?)\n\}/.exec(source)?.[1] ?? '';
    expect(body.length).toBeGreaterThan(0);
    expect(RETIRED_FIELDS.filter((field) => new RegExp(`^\\s+${field}\\??:`, 'm').test(body))).toEqual([]);
  });
});
