// SPDX-License-Identifier: MIT
//
// Serve the remote stdlib bundles the playground registers (awslib14, its
// alias awslib, the legacy aws, and tupadr3) from the docs site itself, at
// /stdlib/<bundle>/<relPath> -- the "self-hosted assets" recipe in
// docs/stdlib-remote.md (plans/playground-stdlib D2). The packages are the
// source: each one's own `copy-assets` script decides what its `assets/`
// holds, and this copies that tree byte-for-byte (awslib14 is CC BY-ND 2.0,
// so no read-and-rewrite). Each served bundle carries its own licence texts,
// `licenses/<bundle>/*`, at its root: one package can hold bundles under
// different licences, and stdlib-aws does (plans/stdlib-aws-v1 D5). The
// package's LICENSES.md and whole `licenses/` tree are served beside them,
// because LICENSES.md links into that tree. So /stdlib/aws/licenses/awslib14/
// holds CC BY-ND text too; the licence of a bundle is the one at its root.
//
// The copies are gitignored; `docs:dev` and `docs:build` run this first (see
// package.json), the same shape as copy-brand-assets.mjs.

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = fileURLToPath(new URL('../', import.meta.url));
const STDLIB_PUBLIC_DIR = fileURLToPath(new URL('./public/stdlib/', import.meta.url));
const VENDORED_STDLIB_DIR = join(REPO_ROOT, 'assets', 'stdlib');
const LICENSE_FILE = 'LICENSE';
const LICENSES_INDEX = 'LICENSES.md';
const LICENSES_DIR = 'licenses';

/** Served folder → the workspace package whose `assets/<folder>/` backs it. */
const BUNDLES = {
  awslib14: 'stdlib-aws',
  aws: 'stdlib-aws',
  tupadr3: 'stdlib-tupadr3',
};

function fail(message) {
  process.stderr.write(`copy-stdlib-assets: ${message}\n`);
  process.exit(1);
}

/** Run the package's own `copy-assets` script, which fills its `assets/`. */
function copyPackageAssets(pkg) {
  const script = join(REPO_ROOT, 'packages', pkg, 'scripts', 'copy-assets.mjs');
  const { status, signal, error } = spawnSync(process.execPath, [script], { stdio: 'inherit' });
  if (status === 0) return;
  const reason = error?.message ?? (signal ? `signal ${signal}` : `exit code ${status}`);
  fail(`${relative(REPO_ROOT, script)} failed with ${reason}.`);
}

/**
 * Copy the bundle's own licence texts to the root of `target`, with the
 * package's `LICENSES.md` and its whole `licenses/` directory.
 */
function copyLicenses(packageDir, folder, target) {
  const bundleLicenses = join(packageDir, LICENSES_DIR, folder);
  for (const required of [join(bundleLicenses, LICENSE_FILE), join(packageDir, LICENSES_INDEX)]) {
    if (!existsSync(required)) {
      fail(`${relative(REPO_ROOT, required)} is missing; refusing to serve ${folder} without it.`);
    }
  }
  cpSync(bundleLicenses, target, { recursive: true });
  for (const name of [LICENSES_INDEX, LICENSES_DIR]) {
    cpSync(join(packageDir, name), join(target, name), { recursive: true });
  }
}

for (const folder of Object.keys(BUNDLES)) {
  if (!existsSync(join(VENDORED_STDLIB_DIR, folder))) {
    fail(
      `assets/stdlib/${folder}/ is missing. Restore the vendored stdlib (CI: ` +
        `./.github/actions/vendored-stdlib) and run \`npm run build:stdlib\` first.`,
    );
  }
}

rmSync(STDLIB_PUBLIC_DIR, { recursive: true, force: true });
mkdirSync(STDLIB_PUBLIC_DIR, { recursive: true });

// Once per package: stdlib-aws backs two bundles.
for (const pkg of new Set(Object.values(BUNDLES))) copyPackageAssets(pkg);

for (const [folder, pkg] of Object.entries(BUNDLES)) {
  const packageDir = join(REPO_ROOT, 'packages', pkg);
  const target = join(STDLIB_PUBLIC_DIR, folder);
  cpSync(join(packageDir, 'assets', folder), target, { recursive: true });
  copyLicenses(packageDir, folder, target);
  process.stderr.write(`copy-stdlib-assets: packages/${pkg}/assets/${folder} -> docs-site/public/stdlib/${folder}\n`);
}
