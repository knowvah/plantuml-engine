/**
 * The JSON channel reader (#249, sjc T2): `plantuml-stdlib`'s encoder puts every `.json` file of a bundle outside a
 * skipped `_x_` folder into `json.spm` (SpmBuilder.java:70-110), keyed by its bundle-relative path; the jar
 * lowercases the key on load (Stdlib.java:170).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  deriveJsonKey,
  isSkippedFolder,
  readBundleJson,
} from '../../../../scripts/build-stdlib-packages/read-bundle.js';
import { emitJsonMember } from '../../../../scripts/build-stdlib-packages/emit-module.js';
import { DEFAULT_ASSETS_STDLIB_DIR, readStdlibAssetsBundles } from '../../../../scripts/stdlib-assets-store.js';

describe('isSkippedFolder (SpmBuilder.java:91-100)', () => {
  it.each([
    ['_scripts_', true],
    ['_tests_', true],
    ['__', true],
    ['_examples_', false],
    ['_lead', false],
    ['trail_', false],
    ['Storage', false],
  ])('%s -> %s', (segment, skipped) => {
    expect(isSkippedFolder(segment)).toBe(skipped);
  });
});

describe('deriveJsonKey', () => {
  it('lowercases the relative path and keeps .json', () => {
    expect(deriveJsonKey('Sub/IBM-Theme.json')).toBe('sub/ibm-theme.json');
  });
});

describe('readBundleJson over a synthetic bundle', () => {
  let root: string | undefined;
  afterEach(() => {
    if (root !== undefined) rmSync(root, { recursive: true, force: true });
    root = undefined;
  });

  const write = (rel: string, text: string): void => {
    const file = join(root!, 'lib', rel);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, text);
  };

  it('keeps json outside skipped folders, drops CRs, ignores other extensions', () => {
    root = mkdtempSync(join(tmpdir(), 'sjc-'));
    write('All.json', '{\r\n"a":1}\r\n');
    write('_examples_/e.json', '[1]');
    write('_scripts_/s.json', '[2]');
    write('deep/_tests_/t.json', '[3]');
    write('deep/ok.json', '[4]');
    write('x.JSON', '[5]');
    write('x.puml', 'puml');
    expect(readBundleJson(root, 'lib')).toEqual({
      'all.json': '{\n"a":1}\n',
      '_examples_/e.json': '[1]',
      'deep/ok.json': '[4]',
    });
  });

  // `processSingleJsonFile` stores the bytes with only their CRs removed (SpmBuilder.java:102-136); the jar decodes
  // them with `new String(bytes, UTF_8)` (Stdlib.java:131), which keeps a BOM as U+FEFF.
  it('keeps an empty file, removes a lone CR, and keeps a BOM', () => {
    root = mkdtempSync(join(tmpdir(), 'sjc-'));
    write('empty.json', '');
    write('cr.json', '[1,\r2]');
    write('bom.json', '\uFEFF{"a":1}');
    expect(readBundleJson(root, 'lib')).toEqual({
      'bom.json': '\uFEFF{"a":1}',
      'cr.json': '[1,2]',
      'empty.json': '',
    });
  });

  it('emits a json member that round-trips quotes, backslashes and non-ASCII', async () => {
    root = mkdtempSync(join(tmpdir(), 'sjc-'));
    const text = '{"q":"a \\"b\\"","bs":"c:\\\\d","u":"é ✓ \u2028"}';
    write('all.json', text);
    write('Sub/X.json', '[]');
    const module = join(root, 'lib.mjs');
    writeFileSync(module, `export const lib = {\n${emitJsonMember(root, 'lib')}};\n`);
    const loaded = (await import(pathToFileURL(module).href)) as { lib: { json: Record<string, string> } };
    expect(loaded.lib.json).toEqual({ 'all.json': text, 'sub/x.json': '[]' });
  });

  it('answers undefined when no json file qualifies', () => {
    root = mkdtempSync(join(tmpdir(), 'sjc-'));
    write('_scripts_/only.json', '{}');
    write('a.puml', 'x');
    expect(readBundleJson(root, 'lib')).toBeUndefined();
  });
});

describe('readBundleJson over the vendored assets', () => {
  it('reads office/all.json verbatim', () => {
    const text = readFileSync(join(DEFAULT_ASSETS_STDLIB_DIR, 'office', 'all.json'), 'utf8');
    expect(readBundleJson(DEFAULT_ASSETS_STDLIB_DIR, 'office')).toEqual({ 'all.json': text });
  });

  it.each(['gcp2026', 'C4'])('%s has no json channel', (bundle) => {
    expect(readBundleJson(DEFAULT_ASSETS_STDLIB_DIR, bundle)).toBeUndefined();
  });

  it('readStdlibAssetsBundles carries json on exactly the bundles the jar has json.spm for', () => {
    const withJson = readStdlibAssetsBundles()
      .filter((b) => b.json !== undefined)
      .map((b) => b.name)
      .sort();
    expect(withJson).toEqual(['awslib14', 'awslib20', 'azure', 'ibm', 'material7.4.47', 'office']);
  });

  it('readStdlibAssetsBundles gives alias bundles no json of their own', () => {
    const awslib = readStdlibAssetsBundles().find((b) => b.name === 'awslib');
    expect(awslib).toEqual({ name: 'awslib', aliasOf: 'awslib14', files: {} });
  });
});
