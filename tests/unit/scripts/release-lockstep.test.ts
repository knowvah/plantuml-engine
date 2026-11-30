/**
 * Unit tests for scripts/release/lockstep.ts: the release step that moves the
 * root package and every workspace package to one version (PUBLISHING.md),
 * and the order `scripts/release/publish.sh` publishes them in.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  publishOrder,
  withLockstepVersion,
  withVersionConstant,
  type Manifest,
  type WorkspaceManifest,
} from '../../../scripts/release/lockstep.js';

const ROOT = '@knowvah/plantuml-engine';
const STDLIB = '@knowvah/plantuml-stdlib';
const STDLIB_ALL = '@knowvah/plantuml-stdlib-all';
const ALL = '@knowvah/plantuml-all';
const DOT_ENGINE = '@knowvah/dot-engine';
const LOCKSTEP = new Set([ROOT, STDLIB, STDLIB_ALL, ALL]);
const NEXT = '0.3.0';
const REPO = join(import.meta.dirname, '..', '..', '..');

describe('withLockstepVersion', () => {
  it('sets the version and every lockstep dependency and peer range to ^version', () => {
    const manifest: Manifest = {
      name: STDLIB_ALL,
      version: '0.2.0',
      dependencies: { [STDLIB]: '^0.2.0', [DOT_ENGINE]: '^2.12.3' },
      peerDependencies: { [ROOT]: '^0.2.0' },
      devDependencies: { [ROOT]: 'file:../..' },
    };
    expect(withLockstepVersion(manifest, NEXT, LOCKSTEP)).toEqual({
      name: STDLIB_ALL,
      version: NEXT,
      dependencies: { [STDLIB]: '^0.3.0', [DOT_ENGINE]: '^2.12.3' },
      peerDependencies: { [ROOT]: '^0.3.0' },
      devDependencies: { [ROOT]: 'file:../..' },
    });
  });

  it('leaves the input manifest unchanged', () => {
    const manifest: Manifest = { name: STDLIB, version: '0.2.0', peerDependencies: { [ROOT]: '^0.2.0' } };
    withLockstepVersion(manifest, NEXT, LOCKSTEP);
    expect(manifest).toEqual({ name: STDLIB, version: '0.2.0', peerDependencies: { [ROOT]: '^0.2.0' } });
  });

  it('adds no dependency blocks a manifest does not have', () => {
    expect(withLockstepVersion({ name: ROOT, version: '0.2.0' }, NEXT, LOCKSTEP)).toEqual({
      name: ROOT,
      version: NEXT,
    });
  });

  it('accepts a prerelease version', () => {
    expect(withLockstepVersion({ name: ROOT, version: '0.2.0' }, '0.3.0-beta.1', LOCKSTEP).version).toBe(
      '0.3.0-beta.1',
    );
  });

  it('rejects a version that is not X.Y.Z', () => {
    expect(() => withLockstepVersion({ name: ROOT, version: '0.2.0' }, 'v0.3.0', LOCKSTEP)).toThrow(
      'not a release version: v0.3.0',
    );
  });
});

describe('withVersionConstant', () => {
  const SOURCE = "/** doc */\nexport const VERSION = '0.2.0';\nexport const COMMIT = 'unknown';\n";

  it('rewrites the VERSION literal and nothing else', () => {
    expect(withVersionConstant(SOURCE, NEXT)).toBe(
      "/** doc */\nexport const VERSION = '0.3.0';\nexport const COMMIT = 'unknown';\n",
    );
  });

  it('throws when the source has no VERSION constant', () => {
    expect(() => withVersionConstant("export const COMMIT = 'unknown';\n", NEXT)).toThrow(
      "expected exactly one `export const VERSION = '…';` line, found 0",
    );
  });
});

describe('publishOrder', () => {
  const workspace = (dir: string, manifest: Manifest): WorkspaceManifest => ({ dir, manifest });

  it('publishes a package only after every lockstep package it depends on or peers with', () => {
    const order = publishOrder([
      workspace('packages/all', { name: ALL, version: '0.2.0', dependencies: { [STDLIB_ALL]: '^0.2.0' } }),
      workspace('packages/stdlib-all', {
        name: STDLIB_ALL,
        version: '0.2.0',
        dependencies: { [STDLIB]: '^0.2.0' },
        peerDependencies: { [ROOT]: '^0.2.0' },
      }),
      workspace('packages/stdlib', { name: STDLIB, version: '0.2.0', peerDependencies: { [ROOT]: '^0.2.0' } }),
      workspace('.', { name: ROOT, version: '0.2.0', dependencies: { [DOT_ENGINE]: '^2.12.3' } }),
    ]);
    expect(order).toEqual(['.', 'packages/stdlib', 'packages/stdlib-all', 'packages/all']);
  });

  it('orders independent packages by directory name', () => {
    const order = publishOrder([
      workspace('packages/b', { name: '@knowvah/b', version: '0.2.0' }),
      workspace('packages/a', { name: '@knowvah/a', version: '0.2.0' }),
    ]);
    expect(order).toEqual(['packages/a', 'packages/b']);
  });

  it('throws on a dependency cycle, naming the packages left', () => {
    expect(() =>
      publishOrder([
        workspace('packages/a', { name: '@knowvah/a', version: '0.2.0', dependencies: { '@knowvah/b': '^0.2.0' } }),
        workspace('packages/b', { name: '@knowvah/b', version: '0.2.0', dependencies: { '@knowvah/a': '^0.2.0' } }),
      ]),
    ).toThrow('dependency cycle among: @knowvah/a, @knowvah/b');
  });
});

/**
 * Fitness function on the committed manifests: the repository is always in
 * the state `set-version` produces, so a release rewrites versions and never
 * has to repair a range someone forgot.
 */
describe('committed manifests', () => {
  const readManifest = (dir: string): Manifest =>
    JSON.parse(readFileSync(join(REPO, dir, 'package.json'), 'utf8')) as Manifest;
  const dirs = [
    '.',
    ...readdirSync(join(REPO, 'packages'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => join('packages', entry.name)),
  ];
  const manifests = dirs.map((dir) => ({ dir, manifest: readManifest(dir) }));
  const names = new Set(manifests.map(({ manifest }) => manifest.name));
  const rootVersion = readManifest('.').version;

  it.each(manifests)('$dir is already at the lockstep version', ({ manifest }) => {
    expect(withLockstepVersion(manifest, rootVersion, names)).toEqual(manifest);
  });

  it.each(manifests)('$dir pins @knowvah publishes to npmjs over .npmrc', ({ manifest }) => {
    expect(manifest['publishConfig']).toEqual({
      access: 'public',
      registry: 'https://registry.npmjs.org/',
      '@knowvah:registry': 'https://registry.npmjs.org/',
    });
  });

  // npm normalizes any other form at publish time and warns on every package
  // (`npm pkg fix`); provenance checks this URL against the publishing repo.
  it.each(manifests)('$dir names the repository in the form npm publishes', ({ manifest }) => {
    expect((manifest['repository'] as { url?: unknown } | undefined)?.url).toBe(
      'git+https://github.com/knowvah/plantuml-engine.git',
    );
  });

  it('src/core/version.ts VERSION equals the lockstep version', () => {
    const source = readFileSync(join(REPO, 'src', 'core', 'version.ts'), 'utf8');
    expect(withVersionConstant(source, rootVersion)).toBe(source);
  });
});
