// @vitest-environment node
/**
 * Fitness test for the style engine (sie T13): upstream replaced the linear-scan engine
 * (`StyleStorage`, `StyleSignatureBasic`, `StyleKey`, the old `parser/StyleParser` tokenizer) with
 * the trie-backed `StyleIndex`, `StyleQuery` and `RawStyleParser` in c9d62097ff5
 * (`git -C ~/git/plantuml show --stat c9d62097ff5`). The port followed; this keeps the old engine
 * from coming back:
 *
 * - no file under `src/` or `tests/` imports a module of a removed class;
 * - `src/core/style/` holds no file named after a class c9d62097ff5 removed.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/** The classes c9d62097ff5 removed from `style/` and `style/parser/`. */
export const REMOVED_STYLE_CLASSES: readonly string[] = [
  'StyleStorage',
  'StyleSignature',
  'StyleSignatureBasic',
  'StyleSignatures',
  'StyleKey',
  'StyleParser',
  'Context',
  'CssVariables',
  'StyleToken',
  'StyleTokenType',
];

const STYLE_DIR = 'src/core/style';
/** This file: its detector samples name the removed modules on purpose. */
const SELF = 'tests/architecture/style-engine.test.ts';

/** An `import`/`export … from` or dynamic `import()` naming `style/<Removed>.js` or `style/parser/<Removed>.js`. */
export function importsRemovedStyleClass(source: string): string | undefined {
  const names = REMOVED_STYLE_CLASSES.join('|');
  const re = new RegExp(`(?:from|import\\()\\s*['"][^'"]*style/(?:parser/)?(${names})\\.js['"]`);
  return re.exec(source)?.[1];
}

function tsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...tsFiles(path));
    else if (path.endsWith('.ts')) out.push(path);
  }
  return out;
}

describe('style engine (c9d62097ff5)', () => {
  it('no src/ or tests/ file imports a removed style class', () => {
    const offenders = [...tsFiles('src'), ...tsFiles('tests')]
      .filter((path) => path !== SELF)
      .flatMap((path) => {
        const hit = importsRemovedStyleClass(readFileSync(path, 'utf8'));
        return hit === undefined ? [] : [`${path} imports ${hit}`];
      });
    expect(offenders).toEqual([]);
  });

  it('src/core/style holds no file named after a removed class', () => {
    const removed = new Set(REMOVED_STYLE_CLASSES);
    const offenders = tsFiles(STYLE_DIR)
      .map((path) => relative(STYLE_DIR, path))
      .filter((path) => removed.has(path.replace(/^parser\//, '').replace(/\.ts$/, '')));
    expect(offenders).toEqual([]);
  });

  it('the detector catches a scratch import of each removed module', () => {
    expect(importsRemovedStyleClass("import { StyleSignatureBasic } from '../style/StyleSignatureBasic.js';")).toBe(
      'StyleSignatureBasic',
    );
    expect(importsRemovedStyleClass("import { StyleParser } from './style/parser/StyleParser.js';")).toBe(
      'StyleParser',
    );
    expect(importsRemovedStyleClass("const m = await import('../../src/core/style/StyleStorage.js');")).toBe(
      'StyleStorage',
    );
    expect(importsRemovedStyleClass("import { StyleQuery } from '../style/StyleQuery.js';")).toBeUndefined();
    expect(importsRemovedStyleClass("import { StyleParsingException } from './parser/StyleParsingException.js';")).toBe(
      undefined,
    );
  });
});
