/**
 * Pure seams of `scripts/generate-utility-data.ts` (ufp T0e, D4/D5): the
 * Java-order helpers, the decoders, the oracle-SVG extractors and the module
 * emitters. The IO half (reading `~/git/plantuml`, shelling out to
 * `scripts/oracle-render.sh`) is not exercised here -- it needs Java and the
 * upstream checkout, which CI does not have. Byte-stability of the checked-in
 * modules is pinned instead by re-emitting each one from its own exported data
 * and comparing the bytes on disk (the file is a fixed point of its emitter).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  archimateSpriteNames,
  emitModules,
  javaTreeSetOrder,
  readLines,
  stdlibCatalog,
  svgTexts,
  type GeneratedData,
} from '../../../scripts/generate-utility-data.js';
import { ARCHIMATE_SPRITE_NAMES } from '../../../src/core/klimt/sprite/archimate-sprite-names.js';
import { SKINPARAMETER_NAMES } from '../../../src/diagrams/donors/skinparameter-names.js';
import { OPENICONIC_ALL } from '../../../src/diagrams/openiconic/openiconic-all.js';
import { STDLIB_CATALOG } from '../../../src/diagrams/version/stdlib-catalog.js';

const REPO = join(import.meta.dirname, '..', '..', '..');

describe('javaTreeSetOrder (TreeSet<String>, ResourcesUtils.java:89-99)', () => {
  it('sorts by UTF-16 code unit, so "-" (0x2d) sorts before "." (0x2e)', () => {
    expect(javaTreeSetOrder(['assessment.svg', 'assessment-filled.svg', 'Zeta', 'alpha'])).toEqual([
      'Zeta',
      'alpha',
      'assessment-filled.svg',
      'assessment.svg',
    ]);
  });

  it('drops duplicates, as a Set does (SkinParam.java:577-578 adds MinClassWidth twice)', () => {
    expect(javaTreeSetOrder(['b', 'a', 'b'])).toEqual(['a', 'b']);
  });
});

describe('archimateSpriteNames (PSystemListArchimateSprites.java:67-72)', () => {
  it('keeps only .png/.svg entries and splits off the 3-letter format', () => {
    expect(archimateSpriteNames('archimate', ['', 'actor.svg', 'access.png', 'README.md'])).toEqual([
      { folder: 'archimate', name: 'access', format: 'png' },
      { folder: 'archimate', name: 'actor', format: 'svg' },
    ]);
  });
});

describe('readLines (BufferedReader.readLine)', () => {
  it('splits on \\n, \\r\\n and \\r and yields no trailing empty line', () => {
    expect(readLines('a\nb\r\nc\rd\n')).toEqual(['a', 'b', 'c', 'd']);
  });

  it('keeps an interior empty line, as readLine does', () => {
    expect(readLines('a\n\nb')).toEqual(['a', '', 'b']);
  });
});

describe('svgTexts (oracle extraction)', () => {
  it('reads every <text> body in document order, XML-unescaped', () => {
    const svg = '<g><text x="1" y="2">A &amp; B</text><text x="1" y="3">&lt;b&gt;</text></g>';
    expect(svgTexts(svg)).toEqual(['A & B', '<b>']);
  });
});

describe('stdlibCatalog (Stdlib.java:166-176, 204-211, 320-331)', () => {
  it('lowercases folder names, TreeSet-orders them and follows `link` for version and source', () => {
    const manifest = {
      bundles: {
        C4: { version: '2.13.0', source: 'https://c4' },
        awslib: { link: 'awslib14', source: 'https://ignored' },
        awslib14: { version: '14.0.0', source: 'https://aws' },
      },
    };
    expect(stdlibCatalog(manifest)).toEqual([
      { name: 'awslib', version: '14.0.0', source: 'https://aws' },
      { name: 'awslib14', version: '14.0.0', source: 'https://aws' },
      { name: 'c4', version: '2.13.0', source: 'https://c4' },
    ]);
  });

  it('throws on a dangling link rather than inventing metadata', () => {
    expect(() => stdlibCatalog({ bundles: { a: { link: 'b' } } })).toThrow('stdlib bundle "a"');
  });
});

describe('emitted modules are fixed points of the emitter (byte-stable on rerun)', () => {
  const data: GeneratedData = {
    openiconicAll: OPENICONIC_ALL,
    archimateSpriteNames: ARCHIMATE_SPRITE_NAMES,
    skinparameterNames: SKINPARAMETER_NAMES,
    stdlibCatalog: STDLIB_CATALOG,
  };

  it('re-emits every list module byte-identical to the checked-in file, twice', async () => {
    const first = await emitModules(data);
    const second = await emitModules(data);
    expect(second).toEqual(first);
    expect(first.size).toBe(4);
    for (const [path, text] of first) expect(text, path).toBe(readFileSync(join(REPO, path), 'utf8'));
  });
});
