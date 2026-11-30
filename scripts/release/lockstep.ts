/**
 * Lockstep versioning for the root package and every `packages/*` workspace
 * package (PUBLISHING.md). All ten publish at one version, so a release
 * rewrites each `version`, each internal `dependencies`/`peerDependencies`
 * range, and `src/core/version.ts`'s `VERSION`, which the error banner and
 * the `version` page print. semantic-release runs `set-version` as its
 * prepare step (`.releaserc.json`); the result is published, never committed
 * (main requires signed commits).
 *
 * Usage:
 *   jiti scripts/release/lockstep.ts set-version <X.Y.Z>
 *   jiti scripts/release/lockstep.ts order      # publish order, one dir per line
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** The fields of a `package.json` this script reads or rewrites. */
export interface Manifest {
  readonly name: string;
  readonly version: string;
  readonly dependencies?: Readonly<Record<string, string>>;
  readonly peerDependencies?: Readonly<Record<string, string>>;
  readonly [field: string]: unknown;
}

/** A manifest and its directory relative to the repository root (`.` for the root package). */
export interface WorkspaceManifest {
  readonly dir: string;
  readonly manifest: Manifest;
}

/** Fields whose lockstep entries carry a published range. `devDependencies` stay `file:../..`. */
const RANGE_FIELDS = ['dependencies', 'peerDependencies'] as const;
const RELEASE_VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const VERSION_CONSTANT = /^export const VERSION = '[^']*';$/gm;

function assertReleaseVersion(version: string): void {
  if (!RELEASE_VERSION.test(version)) {
    throw new Error(`not a release version: ${version}`);
  }
}

function withLockstepRanges(
  ranges: Readonly<Record<string, string>>,
  version: string,
  lockstep: ReadonlySet<string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(ranges).map(([name, range]) => [name, lockstep.has(name) ? `^${version}` : range]),
  );
}

/**
 * Returns `manifest` at `version`, with every dependency or peer range on a
 * `lockstep` package set to `^version`. The input is not modified.
 */
export function withLockstepVersion(manifest: Manifest, version: string, lockstep: ReadonlySet<string>): Manifest {
  assertReleaseVersion(version);
  const next: Record<string, unknown> = { ...manifest, version };
  for (const field of RANGE_FIELDS) {
    const ranges = manifest[field];
    if (ranges !== undefined) {
      next[field] = withLockstepRanges(ranges, version, lockstep);
    }
  }
  return next as Manifest;
}

/** Returns `source` (`src/core/version.ts`) with its `VERSION` literal set to `version`. */
export function withVersionConstant(source: string, version: string): string {
  assertReleaseVersion(version);
  const found = source.match(VERSION_CONSTANT)?.length ?? 0;
  if (found !== 1) {
    throw new Error(`expected exactly one \`export const VERSION = '…';\` line, found ${found}`);
  }
  return source.replace(VERSION_CONSTANT, `export const VERSION = '${version}';`);
}

function lockstepDependencies(manifest: Manifest, names: ReadonlySet<string>): string[] {
  return RANGE_FIELDS.flatMap((field) => Object.keys(manifest[field] ?? {})).filter((name) => names.has(name));
}

/**
 * Directories in an order where each package follows every lockstep package
 * it depends on or peers with, so npm can resolve it the moment it lands.
 * Ties go by directory name, so the order is stable.
 */
export function publishOrder(workspaces: readonly WorkspaceManifest[]): string[] {
  const names = new Set(workspaces.map(({ manifest }) => manifest.name));
  const published = new Set<string>();
  const order: string[] = [];
  let pending = [...workspaces].sort((a, b) => a.dir.localeCompare(b.dir));
  while (pending.length > 0) {
    const ready = pending.filter(({ manifest }) =>
      lockstepDependencies(manifest, names).every((name) => published.has(name)),
    );
    if (ready.length === 0) {
      throw new Error(`dependency cycle among: ${pending.map(({ manifest }) => manifest.name).join(', ')}`);
    }
    for (const { dir, manifest } of ready) {
      order.push(dir);
      published.add(manifest.name);
    }
    pending = pending.filter((workspace) => !ready.includes(workspace));
  }
  return order;
}

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const VERSION_SOURCE = join(REPO, 'src', 'core', 'version.ts');

function readWorkspaces(): WorkspaceManifest[] {
  const dirs = [
    '.',
    ...readdirSync(join(REPO, 'packages'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => join('packages', entry.name)),
  ];
  return dirs.map((dir) => ({
    dir,
    manifest: JSON.parse(readFileSync(join(REPO, dir, 'package.json'), 'utf8')) as Manifest,
  }));
}

function setVersion(version: string): void {
  const workspaces = readWorkspaces();
  const names = new Set(workspaces.map(({ manifest }) => manifest.name));
  for (const { dir, manifest } of workspaces) {
    const next = withLockstepVersion(manifest, version, names);
    writeFileSync(join(REPO, dir, 'package.json'), `${JSON.stringify(next, null, 2)}\n`);
  }
  writeFileSync(VERSION_SOURCE, withVersionConstant(readFileSync(VERSION_SOURCE, 'utf8'), version));
  console.log(`${workspaces.length} packages and src/core/version.ts set to ${version}`);
}

function main(argv: readonly string[]): void {
  const [command, version] = argv;
  if (command === 'set-version' && version !== undefined) {
    setVersion(version);
  } else if (command === 'order') {
    console.log(publishOrder(readWorkspaces()).join('\n'));
  } else {
    throw new Error('usage: lockstep.ts set-version <X.Y.Z> | lockstep.ts order');
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main(process.argv.slice(2));
}
