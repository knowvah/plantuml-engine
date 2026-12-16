/**
 * Reads one vendored bundle folder into `BundleData`'s two text channels.
 *
 * `files` (the PUML channel) holds the `.puml` files -- `StdlibStore.ts`'s
 * `BundleData.files` JSDoc: 'PUML file content, keyed lowercase with the
 * `.puml` extension stripped.' `json` (the JSON channel, #249) holds the
 * `.json` files outside skipped `_x_` folders, which `%load_json('<b/x.json>')`
 * resolves through `Stdlib.java#getJsonResource` (Stdlib.java:117-138) --
 * see {@link readBundleJson}. Other payloads (`README.md`, `_scripts_/*.sh`,
 * `.gitignore`) are vendored for provenance only.
 *
 * Content is read as UTF-8 text and embedded VERBATIM (no transform --
 * `plans/si5b-stdlib/decisions.md` D1/D3): the round-trip sha256 proof in
 * `tests/unit/stdlib-packages.test.ts` re-encodes the runtime string back to
 * UTF-8 bytes and checks it against the vendored file's own bytes and the
 * committed manifest hash.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { walkFiles } from '../vendor-stdlib/walk.js';

const PUML_SUFFIX = '.puml';
const JSON_SUFFIX = '.json';
/** The one `_x_` folder the encoder keeps (SpmBuilder.java:95-96, plantuml#2716). */
const EXAMPLES_FOLDER = '_examples_';
const FOLDER_MARK = '_';

/** `Stdlib.java`'s key transform: lowercase, then strip every `.puml`
 * occurrence (not just a trailing one -- Java's `String#replace` is a global
 * literal replace). Mirrors `resolvePumlResource`'s `cleaned` computation in
 * `src/core/tim/StdlibStore.ts` exactly, applied to the file's path relative
 * to its bundle root (the part after the bundle-name/first-slash split). */
export function derivePumlKey(relPath: string): string {
  return relPath.toLowerCase().split(PUML_SUFFIX).join('');
}

function isPumlFile(relPath: string): boolean {
  return relPath.toLowerCase().endsWith(PUML_SUFFIX);
}

/** Reads every `.puml` file under `assetsStdlibDir/assetFolder`, keyed per
 * {@link derivePumlKey}. Deterministic (sorted) file order, matching
 * `walkFiles`. */
export function readBundleFiles(assetsStdlibDir: string, assetFolder: string): Record<string, string> {
  const bundleRoot = join(assetsStdlibDir, assetFolder);
  const files: Record<string, string> = {};

  for (const { relPath, absPath } of walkFiles(bundleRoot)) {
    if (!isPumlFile(relPath)) {
      continue;
    }
    files[derivePumlKey(relPath)] = readFileSync(absPath, 'utf8');
  }

  return files;
}

/**
 * `SpmBuilder.isSkippedFolder` (plantuml-stdlib SpmBuilder.java:91-100): a
 * folder named `_x_` is meta and never encoded, except `_examples_`.
 */
export function isSkippedFolder(segment: string): boolean {
  if (segment === EXAMPLES_FOLDER) return false;
  return segment.startsWith(FOLDER_MARK) && segment.endsWith(FOLDER_MARK);
}

/** The JSON channel key: the bundle-relative path lowercased (Stdlib.java:170), `.json` kept (SpmBuilder.java:102-110). */
export function deriveJsonKey(relPath: string): string {
  return relPath.toLowerCase();
}

/** `processDir` recurses only into folders {@link isSkippedFolder} keeps (SpmBuilder.java:84-85). */
function inEncodedFolder(relPath: string): boolean {
  return !relPath.split('/').slice(0, -1).some(isSkippedFolder);
}

/**
 * The bundle's JSON channel (`json.spm`): every file whose name ends with
 * `.json` (case-sensitive, `name.endsWith(".json")`, SpmBuilder.java:78-79)
 * outside a skipped folder, with its carriage returns removed
 * (`removeCarriageReturns`, SpmBuilder.java:107,121-136), keyed per
 * {@link deriveJsonKey}. `undefined` when no file qualifies: the encoder writes
 * no `json.spm` then (SolidFolderWriter.java:25-27), and the jar answers the
 * default (`plans/stdlib-json-channel/decisions.md` D1).
 */
export function readBundleJson(assetsStdlibDir: string, assetFolder: string): Record<string, string> | undefined {
  const json: Record<string, string> = {};
  let found = false;
  for (const { relPath, absPath } of walkFiles(join(assetsStdlibDir, assetFolder))) {
    if (!relPath.endsWith(JSON_SUFFIX) || !inEncodedFolder(relPath)) continue;
    json[deriveJsonKey(relPath)] = readFileSync(absPath, 'utf8').replaceAll('\r', '');
    found = true;
  }
  return found ? json : undefined;
}
