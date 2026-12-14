/**
 * Where a path is looked up, and what its store keys are (plans/include-resolution/decisions.md, D2 and D3).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/PathSystem.java#getInputFile
 */
import { describe, expect, it } from 'vitest';

import type { NFolder } from '../../../../src/core/nio/NFolder.js';
import { NFolderRegular } from '../../../../src/core/nio/NFolderRegular.js';
import { NFolderStdlib } from '../../../../src/core/nio/NFolderStdlib.js';
import { NFolderZip } from '../../../../src/core/nio/NFolderZip.js';
import { PathSystem } from '../../../../src/core/nio/PathSystem.js';
import { MapIncludeStore } from '../../../../src/core/tim/IncludeStore.js';
import { ARCHIVE } from '../../../helpers/include-literals.js';

const inside = (folder: NFolder): PathSystem => new PathSystem().withCurrentDir(folder);
const inLib = (): PathSystem => inside(new NFolderRegular('lib'));
const keysOf = (paths: PathSystem, path: string): (readonly string[])[] => paths.candidates(path).map((f) => f.keys);

describe('PathSystem: a path named in the diagram', () => {
  it.each([
    ['a.iuml', ['a.iuml']],
    ['./a.iuml', ['./a.iuml', 'a.iuml']],
    ['lib/../a.iuml', ['lib/../a.iuml', 'a.iuml']],
    ['lib//a.iuml', ['lib//a.iuml', 'lib/a.iuml']],
    ['../a.iuml', ['../a.iuml']],
    ['/x/../a.iuml', ['/x/../a.iuml', '/a.iuml']],
    ['/../a.iuml', ['/../a.iuml', '/a.iuml']],
    ['~/x/../a.iuml', ['~/x/../a.iuml', '~/a.iuml']],
    ['~/../a.iuml', ['~/../a.iuml']],
    ['c:/x', ['c:/x']],
    // Two colons are no scheme.
    ['ab::c', ['ab::c']],
  ])('%s keeps its key, then the normalised one', (path, keys) => {
    expect(keysOf(new PathSystem(), path)).toEqual([keys]);
  });

  it('is one file however it is written', () => {
    const identities = ['./a.iuml', 'a.iuml', 'lib/../a.iuml'].map(
      (path) => new PathSystem().candidates(path)[0]?.identity,
    );
    expect(identities).toEqual(['a.iuml', 'a.iuml', 'a.iuml']);
  });

  it('names no file when it is the folder itself', () => {
    expect(keysOf(new PathSystem(), '.')).toEqual([]);
    expect(keysOf(inLib(), '..')).toEqual([]);
    expect(keysOf(new PathSystem(), '/')).toEqual([]);
    expect(keysOf(new PathSystem(), '')).toEqual([]);
    expect(keysOf(new PathSystem(), '::')).toEqual([]);
  });
});

describe('PathSystem: a path named in lib/a.iuml', () => {
  it.each([
    ['b.iuml', 'lib/b.iuml'],
    ['./b.iuml', 'lib/b.iuml'],
    ['../c.iuml', 'c.iuml'],
    ['../../c.iuml', '../c.iuml'],
    ['sub/d.iuml', 'lib/sub/d.iuml'],
  ])('%s is looked up at %s', (path, key) => {
    expect(keysOf(inLib(), path)).toEqual([[key]]);
  });

  it.each(['https://h.example/x', 'HTTPS://h.example/x', 'http://h.example/x', 'repo:x', '/x', '~/x'])(
    '%s is never joined to the folder',
    (path) => {
      expect(keysOf(inLib(), path)).toEqual([[path]]);
    },
  );

  it.each([
    ['::x.iuml', ['x.iuml', '::x.iuml']],
    ['::/x.iuml', ['x.iuml', '::/x.iuml']],
    ['::./s/../x.iuml', ['x.iuml', '::./s/../x.iuml']],
  ])('%s starts from the root, and no archive is searched', (path, keys) => {
    const paths = inLib();
    paths.addImportFile(ARCHIVE);
    expect(keysOf(paths, path)).toEqual([keys]);
  });

  it('~/x searches no archive', () => {
    const paths = inLib();
    paths.addImportFile(ARCHIVE);
    expect(keysOf(paths, '~/x')).toEqual([['~/x']]);
  });
});

describe('PathSystem: the parent folder of a file', () => {
  const nested = (path: string, from: string): (readonly string[])[] => {
    const folder = new PathSystem().candidates(path)[0]?.parentFolder;
    return folder === undefined ? [] : keysOf(inside(folder), from);
  };

  it.each([
    ['lib/a.iuml', 'lib/b.iuml'],
    ['a.iuml', 'b.iuml'],
    ['/a.iuml', '/b.iuml'],
    ['/x/a.iuml', '/x/b.iuml'],
    ['~/a.iuml', '~/b.iuml'],
    ['::lib/a.iuml', 'lib/b.iuml'],
  ])('%s moves the lookup of b.iuml to %s', (path, key) => {
    expect(nested(path, 'b.iuml')).toEqual([[key]]);
  });

  it('is undefined for a url, which does not move the folder', () => {
    expect(new PathSystem().candidates('https://h.example/x')).toEqual([
      { keys: ['https://h.example/x'], identity: undefined, parentFolder: undefined },
    ]);
  });
});

describe("PathSystem: a name of the host's own", () => {
  it('is a file that does not move the folder', () => {
    expect(inLib().candidates('repo:x')).toEqual([{ keys: ['repo:x'], identity: 'repo:x', parentFolder: undefined }]);
  });

  it('is never an archive', () => {
    const paths = new PathSystem();
    for (const path of ['repo:arch.zip', 'https://h.example/arch.zip', '<lib/arch.zip>']) paths.addImportFile(path);
    expect(paths.importCount).toBe(0);
  });
});

describe('PathSystem: archives', () => {
  it('searches the current folder, then each archive at its root, in order', () => {
    const paths = inLib();
    paths.addImportFile('::one.zip');
    paths.addImportFile('::arch.zip');
    expect(keysOf(paths, 'zf/f.iuml')).toEqual([['lib/zf/f.iuml'], ['one.zip/zf/f.iuml'], ['arch.zip/zf/f.iuml']]);
  });

  it('registers an archive in the current folder first, then from the root', () => {
    const paths = inLib();
    paths.addImportFile(ARCHIVE);
    expect(keysOf(paths, 'x')).toEqual([['lib/x'], ['lib/arch.zip/x'], ['arch.zip/x']]);
  });

  it('registers an archive once', () => {
    const paths = new PathSystem();
    paths.addImportFile('./arch.zip');
    paths.addImportFile('arch.zip/');
    expect(keysOf(paths, 'x')).toEqual([['x'], ['arch.zip/x']]);
  });

  // `NFolderZip#toString` is the file name and the path inside, and `addImportFile` compares that (:446-452).
  it('knows an archive by its file name, whatever its folder', () => {
    const paths = new PathSystem();
    paths.addImportFile('a/x.zip');
    paths.addImportFile('b/x.zip');
    expect(keysOf(paths, 'one')).toEqual([['one'], ['a/x.zip/one']]);
    expect(paths.importCount).toBe(1);
  });

  it.each([
    ['~/arch.zip', '~/arch.zip/x'],
    ['../evil.zip', '../evil.zip/x'],
    ['/abs/arch.zip', '/abs/arch.zip/x'],
  ])('registers %s under its own path', (archive, key) => {
    const paths = new PathSystem();
    paths.addImportFile(archive);
    expect(keysOf(paths, 'x')).toEqual([['x'], [key]]);
  });

  it('registers nothing for a name that is empty', () => {
    const paths = new PathSystem();
    for (const path of ['', '.', '/', '::']) paths.addImportFile(path);
    expect(paths.importCount).toBe(0);
  });

  it('shares the list with every derived PathSystem', () => {
    const paths = new PathSystem();
    paths.withCurrentDir(new NFolderRegular('lib')).addImportFile('::arch.zip');
    expect(keysOf(paths, 'x')).toEqual([['x'], ['arch.zip/x']]);
  });

  // FileSystem.java#getFile is the only lookup left there (TContext.java:800-801).
  it('registers from the root only when the import is inside an archive or a library', () => {
    for (const folder of [new NFolderZip(ARCHIVE, 'lib'), NFolderStdlib.of('c4/c4')]) {
      const paths = new PathSystem();
      paths.withCurrentDir(folder).addImportFile('two.zip');
      expect(keysOf(paths, 'x')).toEqual([['x'], ['two.zip/x']]);
    }
  });

  it('gives an archived file no identity, so it is never remembered', () => {
    const paths = new PathSystem();
    paths.addImportFile(ARCHIVE);
    expect(paths.candidates('x').map((f) => f.identity)).toEqual(['x', undefined]);
  });

  it('stays inside the archive, then tries each archive at its root', () => {
    const paths = new PathSystem();
    paths.addImportFile(ARCHIVE);
    const inner = paths.withCurrentDir(new NFolderZip(ARCHIVE, 'lib'));
    expect(keysOf(inner, 'zf/f.iuml')).toEqual([['arch.zip/lib/zf/f.iuml'], ['arch.zip/zf/f.iuml']]);
    expect(keysOf(inner, '/zf/f.iuml')).toEqual([['arch.zip/zf/f.iuml'], ['arch.zip/zf/f.iuml']]);
    expect(keysOf(inner, '..\\c.iuml')).toEqual([['arch.zip/c.iuml']]);
  });

  it('offers no key for a path that climbs out of the archive', () => {
    const paths = new PathSystem();
    paths.addImportFile(ARCHIVE);
    const inner = paths.withCurrentDir(new NFolderZip(ARCHIVE, 'lib'));
    const store = new MapIncludeStore({ 'arch.zip/../x': 'out', x: 'local', '../x': 'up' });
    expect(keysOf(inner, '../../x')).toEqual([]);
    expect(inner.getInputFile(store, '../../x')).toBeUndefined();
    expect(inner.getInputFile(store, 'x')).toBeUndefined();
    expect(keysOf(paths, '../x')).toEqual([['../x']]);
  });
});

describe('PathSystem: a stdlib file', () => {
  it('moves into the library, to its own path and not to its parent', () => {
    const [file] = new PathSystem().candidates('<Lib/Root.puml>');
    expect(file?.keys).toEqual(['<Lib/Root.puml>']);
    expect(file?.identity).toBeUndefined();
    const inner = inside(file!.parentFolder!);
    inner.addImportFile(ARCHIVE);
    expect(keysOf(inner, 'themes/x.puml')).toEqual([['<lib/root.puml/themes/x.puml>']]);
    expect(keysOf(inner, '/x')).toEqual([]);
  });

  it('takes empty brackets for the name of a file', () => {
    expect(new PathSystem().candidates('<>')).toEqual([
      { keys: ['<>'], identity: '<>', parentFolder: new NFolderRegular() },
    ]);
  });

  it('keeps a name without a slash readable for a host that supplies it', () => {
    const [file] = new PathSystem().candidates('<lib>');
    expect(keysOf(inside(file!.parentFolder!), 'x')).toEqual([['<lib/x>']]);
  });
});

describe('PathSystem#getInputFile', () => {
  it('takes the first place that the store holds', () => {
    const paths = new PathSystem();
    paths.addImportFile(ARCHIVE);
    const store = new MapIncludeStore({ 'arch.zip/x': 'zip', 'arch.zip/y': 'zip', y: 'local' });
    expect(paths.getInputFile(store, 'x')).toMatchObject({ key: 'arch.zip/x', content: 'zip' });
    expect(paths.getInputFile(store, 'y')).toMatchObject({ key: 'y', content: 'local' });
    expect(paths.getInputFile(store, 'z')).toBeUndefined();
  });

  it('takes the key as written before the normalised one', () => {
    const store = new MapIncludeStore({ './a': 'written', a: 'normal' });
    expect(new PathSystem().getInputFile(store, './a')?.content).toBe('written');
    expect(new PathSystem().getInputFile(store, 'b/../a')?.content).toBe('normal');
  });

  it('reads a stdlib file from its key, then from the bundle seam', () => {
    const store = { get: () => undefined, has: () => false, getPumlResource: (name: string) => `bundle ${name}` };
    expect(new PathSystem().getInputFile(store, '<C4/C4>')?.content).toBe('bundle C4/C4');
    expect(new PathSystem().getInputFile(new MapIncludeStore({ '<C4/C4>': 'key' }), '<C4/C4>')?.content).toBe('key');
    expect(new PathSystem().getInputFile(new MapIncludeStore(), '<C4/C4>')).toBeUndefined();
  });
});
