/**
 * A throwaway repo tree for the two stdlib copy scripts. Both scripts find the
 * repo root from their own location, so copies of them run against this tree
 * and never touch the real `packages/*\/assets/` or `docs-site/public/`.
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const AWS_COPY_ASSETS = 'packages/stdlib-aws/scripts/copy-assets.mjs';
export const TUPADR3_COPY_ASSETS = 'packages/stdlib-tupadr3/scripts/copy-assets.mjs';
export const COPY_STDLIB_ASSETS = 'docs-site/copy-stdlib-assets.mjs';

/** The real files the scripts need: themselves, and each package's licence texts. */
const COPIED_PATHS = [
  AWS_COPY_ASSETS,
  TUPADR3_COPY_ASSETS,
  COPY_STDLIB_ASSETS,
  'packages/stdlib-aws/licenses',
  'packages/stdlib-aws/LICENSES.md',
  'packages/stdlib-tupadr3/licenses',
  'packages/stdlib-tupadr3/LICENSES.md',
];

const BUNDLE_FOLDERS = ['awslib14', 'aws', 'tupadr3'];

export interface ScriptResult {
  readonly status: number | null;
  readonly stderr: string;
}

export interface StdlibCopyFixture {
  path(relPath: string): string;
  write(relPath: string, content: string): void;
  append(relPath: string, content: string): void;
  remove(relPath: string): void;
  run(scriptRelPath: string): ScriptResult;
  dispose(): void;
}

/** Each bundle starts with one vendored file, `Sample.puml`, holding its folder's name. */
export function createStdlibCopyFixture(): StdlibCopyFixture {
  const root = mkdtempSync(join(tmpdir(), 'stdlib-copy-'));
  const path = (relPath: string): string => join(root, ...relPath.split('/'));
  const write = (relPath: string, content: string): void => {
    mkdirSync(dirname(path(relPath)), { recursive: true });
    writeFileSync(path(relPath), content);
  };

  for (const relPath of COPIED_PATHS) cpSync(join(REPO_ROOT, relPath), path(relPath), { recursive: true });
  for (const folder of BUNDLE_FOLDERS) write(`assets/stdlib/${folder}/Sample.puml`, folder);

  return {
    path,
    write,
    append: (relPath, content) => appendFileSync(path(relPath), content),
    remove: (relPath) => rmSync(path(relPath), { recursive: true }),
    run: (scriptRelPath) => {
      const { status, stderr } = spawnSync(process.execPath, [path(scriptRelPath)], { encoding: 'utf8' });
      return { status, stderr };
    },
    dispose: () => rmSync(root, { recursive: true, force: true }),
  };
}
