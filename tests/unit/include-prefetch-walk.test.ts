/**
 * Where the prefetch walk looks for a file: in the places that the interpreter will look in, in the same order, and
 * under the same store keys (decision D6 of `plans/include-resolution/decisions.md`).
 *
 * What each diagram draws is held by `tests/integration/include-resolution.test.ts`. Here: what is asked for, and
 * which failure is reported.
 */
import { describe, expect, it, vi } from 'vitest';

import {
  CircularIncludeError,
  IncludeResolveError,
  MapIncludeStore,
  prefetchForRender,
  prepareIncludeStore,
} from '../../src/core/include-resolver.js';
import { renderSync } from '../../src/index.js';
import type { IncludeStore } from '../../src/core/tim/IncludeStore.js';
import { stdlibRegistry } from '../../src/core/tim/StdlibRegistry.js';
import { ARCHIVE, INCLUDE_URL, ZZ_THEME_FILE } from '../helpers/include-literals.js';

interface Walked {
  readonly asked: readonly string[];
  readonly store: IncludeStore | undefined;
  readonly error: unknown;
}

/** Walk `source` with a fetcher that serves `served`, and note what it is asked for. */
async function walk(
  source: string,
  served: Readonly<Record<string, string>>,
  options: Parameters<typeof prepareIncludeStore>[1] = {},
): Promise<Walked> {
  const asked: string[] = [];
  const fetcher = async (target: string): Promise<string> => {
    asked.push(target);
    const content = served[target];
    return content === undefined ? Promise.reject(new Error(`404 ${target}`)) : Promise.resolve(content);
  };
  return prepareIncludeStore(source, { ...options, fetcher }).then(
    (store) => ({ asked, store, error: undefined }),
    (error: unknown) => ({ asked, store: undefined, error }),
  );
}

describe('prefetchForRender: the failure as a value, with its line (#427)', () => {
  const SERVED: Readonly<Record<string, string>> = {
    'ok.iuml': 'rectangle ok',
    'outer.iuml': 'rectangle outer\n!include inner/missing.iuml',
  };
  const fetcher = async (target: string): Promise<string> =>
    SERVED[target] ?? Promise.reject(new Error(`404 ${target}`));

  it('gives the store when every include is read', async () => {
    const fetched = await prefetchForRender('@startuml\n!include ok.iuml\n@enduml', { fetcher });
    expect(fetched.ok && fetched.store.get('ok.iuml')).toBe('rectangle ok');
  });

  it('gives what the fetcher rejected with, and the line of the source that names the file', async () => {
    const source = 'intro\n@startuml\n!include ok.iuml\n\n!include gone.iuml\n@enduml';
    const fetched = await prefetchForRender(source, { fetcher });
    expect(fetched).toMatchObject({ ok: false, line: 4 });
    expect(!fetched.ok && fetched.error).toEqual(new Error('404 gone.iuml'));
  });

  it('gives the line of the source for a file that an included file names', async () => {
    const fetched = await prefetchForRender('@startuml\nrectangle a\n!include outer.iuml\n@enduml', { fetcher });
    expect(fetched).toMatchObject({ ok: false, line: 2 });
    expect(!fetched.ok && fetched.error).toEqual(new Error('404 inner/missing.iuml'));
  });

  it('counts the lines of the source, not those of the theme of the caller above it', async () => {
    const options = { fetcher, theme: { handwritten: true } };
    const fetched = await prefetchForRender('@startuml\n!include gone.iuml\n@enduml', options);
    expect(fetched).toMatchObject({ ok: false, line: 1 });
  });

  it('never rejects: a source that is not a string is a failure with no line', async () => {
    const fetched = await prefetchForRender(null as unknown as string, { fetcher });
    expect(fetched.ok).toBe(false);
    expect(fetched).not.toHaveProperty('line');
    expect(!fetched.ok && fetched.error).toBeInstanceOf(TypeError);
  });

  it('is what prepareIncludeStore rejects with: the same error', async () => {
    const source = '@startuml\n!include gone.iuml\n@enduml';
    const failure = new Error('refused');
    const refusing = { fetcher: () => Promise.reject(failure) };
    const fetched = await prefetchForRender(source, refusing);
    expect(!fetched.ok && fetched.error).toBe(failure);
    await expect(prepareIncludeStore(source, refusing)).rejects.toBe(failure);
  });
});

describe('a relative target takes the folder of its text', () => {
  it('asks for each file once, by its path from the diagram', async () => {
    const { asked, store } = await walk('!include lib/a.iuml', { 'lib/a.iuml': '!include b.iuml', 'lib/b.iuml': 'B' });

    expect(asked).toEqual(['lib/a.iuml', 'lib/b.iuml']);
    expect(store?.get('lib/b.iuml')).toBe('B');
    expect(store?.get('b.iuml')).toBeUndefined();
  });

  it('names the resolved path when it is missing', async () => {
    const { error } = await walk('!include lib/a.iuml', { 'lib/a.iuml': '!include ../x.iuml' });
    expect(error).toEqual(new Error('404 x.iuml'));
  });

  it('asks once for a file with two spellings, and stores both', async () => {
    const { asked, store } = await walk('!include ./a.iuml\n!include a.iuml', { './a.iuml': 'A' });

    expect(asked).toEqual(['./a.iuml']);
    expect([store?.get('./a.iuml'), store?.get('a.iuml')]).toEqual(['A', 'A']);
  });

  // `//host/x` and `/host/x` are one file to the jar, but the first one leaves the page when it is fetched.
  it('never answers a path with the text of a url', async () => {
    const served = { '//example.com/x': 'REMOTE', '/example.com/x': 'LOCAL' };
    const { asked, store } = await walk('!include //example.com/x\n!include /example.com/x', served);

    expect(asked).toEqual(['//example.com/x', '/example.com/x']);
    expect(store?.get('/example.com/x')).toBe('LOCAL');
  });

  it('keeps the folder of the caller in a url and in a theme', async () => {
    const url = INCLUDE_URL;
    const { asked } = await walk('!include lib/a.iuml', {
      'lib/a.iuml': `!include ${url}\n!theme zz from ../themes`,
      [url]: '!include b.iuml',
      'lib/b.iuml': '',
      [`themes/${ZZ_THEME_FILE}`]: '!include c.iuml',
      'lib/c.iuml': '',
    });

    expect(asked).toEqual(['lib/a.iuml', url, `themes/${ZZ_THEME_FILE}`, 'lib/b.iuml', 'lib/c.iuml']);
  });

  it('scans a text again in each folder that it runs in, and asks for it once', async () => {
    const url = INCLUDE_URL;
    const { asked } = await walk('!include a/a.iuml\n!include b/b.iuml', {
      'a/a.iuml': `!include ${url}`,
      'b/b.iuml': `!include ${url}`,
      [url]: '!include x.iuml',
      'a/x.iuml': '',
      'b/x.iuml': '',
    });
    expect(asked).toEqual(['a/a.iuml', 'b/b.iuml', url, 'a/x.iuml', 'b/x.iuml']);
  });
});

describe('an archive', () => {
  it('is searched after the folder, and the first failure is the one reported', async () => {
    const { asked, error } = await walk(`!import ${ARCHIVE}\n!include x.iuml`, {});

    expect(asked).toEqual(['x.iuml', `${ARCHIVE}/x.iuml`]);
    expect(error).toEqual(new Error('404 x.iuml'));
  });

  it('serves a text that was walked before the archive was imported', async () => {
    const { asked, store } = await walk('!include lib/i.iuml\n!include lib/b.iuml', {
      'lib/i.iuml': `!include deep/i.iuml`,
      'lib/deep/i.iuml': `!import ../../${ARCHIVE}`,
      'lib/b.iuml': '!include x.iuml',
      [`${ARCHIVE}/x.iuml`]: 'X',
    });

    expect(store?.get(`${ARCHIVE}/x.iuml`)).toBe('X');
    expect(asked.filter((target) => target === 'lib/x.iuml')).toHaveLength(1);
  });

  it('never asks for a path that climbs out of it', async () => {
    const { asked, error } = await walk(`!import ${ARCHIVE}\n!include lib/esc.iuml`, {
      [`${ARCHIVE}/lib/esc.iuml`]: '!include ../../outside.iuml',
      'outside.iuml': 'OUTSIDE',
    });

    expect(asked).toEqual(['lib/esc.iuml', `${ARCHIVE}/lib/esc.iuml`]);
    expect(error).toBeInstanceOf(IncludeResolveError);
    expect(error).toMatchObject({
      url: '../../outside.iuml',
      message:
        `Cannot resolve !include '../../outside.iuml', named in ${ARCHIVE}/lib/esc.iuml: ` +
        'it climbs out of the archive, or names a folder in it',
    });
  });
});

describe('a body that runs where it is called', () => {
  const PROCEDURE = '!procedure $go()\n!include c.iuml\n!endprocedure';

  it('is looked up in the folder of its text and of each text above it', async () => {
    const { asked } = await walk('!include lib/a.iuml', {
      'lib/a.iuml': PROCEDURE,
      'lib/c.iuml': 'LIB',
      'c.iuml': 'ROOT',
    });
    expect(asked).toEqual(['lib/a.iuml', 'lib/c.iuml', 'c.iuml']);
  });

  it('fails only when every folder does', async () => {
    const one = await walk('!include lib/a.iuml', { 'lib/a.iuml': PROCEDURE, 'c.iuml': 'ROOT' });
    expect(one.store?.get('c.iuml')).toBe('ROOT');

    const none = await walk('!include lib/a.iuml', { 'lib/a.iuml': PROCEDURE });
    expect(none.error).toEqual(new Error('404 lib/c.iuml'));
  });

  it('is found in the folder of a text below it, which may be the one that calls it', async () => {
    const { store } = await walk(`${PROCEDURE}\n!include lib/a.iuml`, { 'lib/a.iuml': '$go()', 'lib/c.iuml': 'LIB' });
    expect(store?.get('lib/c.iuml')).toBe('LIB');
  });

  it.each([
    ['after the end of the body', `${PROCEDURE}\n!include d.iuml`],
    ['after a function of one line', '!function $f() !return 1\n!include d.iuml'],
  ])('does not cover a target %s', async (_where, text) => {
    const { asked } = await walk('!include lib/a.iuml', { 'lib/a.iuml': text, 'lib/c.iuml': '', 'c.iuml': '' });
    expect(asked).not.toContain('d.iuml');
    expect(asked).toContain('lib/d.iuml');
  });

  // Which of the two runs is for the interpreter to say, and with it whether the file that is missing matters.
  it('leaves what is below it to the interpreter when two folders have the file', async () => {
    const { asked, error } = await walk('!include lib/a.iuml', {
      'lib/a.iuml': PROCEDURE,
      'lib/c.iuml': '!include gone.iuml',
      'c.iuml': 'ROOT',
    });
    expect(asked).toContain('lib/gone.iuml');
    expect(error).toBeUndefined();
  });
});

describe('a text that the host supplies', () => {
  it('is never a reason to fetch, or to fail', async () => {
    const includeStore = new MapIncludeStore({ 'lib/a.iuml': '!include b.iuml\n!include https://example.com/x' });
    const { asked, error } = await walk('!include lib/a.iuml', {}, { includeStore });

    expect(asked).toEqual([]);
    expect(error).toBeUndefined();
  });

  it('is read for the archives that it imports, through the texts it names', async () => {
    const includeStore = new MapIncludeStore({
      'lib/a.iuml': '!include b.iuml',
      'lib/b.iuml': `!import ../${ARCHIVE}`,
    });
    const { store } = await walk(
      '!include x.iuml\n!include lib/a.iuml',
      { [`${ARCHIVE}/x.iuml`]: 'X' },
      { includeStore },
    );

    expect(store?.get(`${ARCHIVE}/x.iuml`)).toBe('X');
  });

  it('wins over a file that an earlier place might serve', async () => {
    const includeStore = new MapIncludeStore({ [`${ARCHIVE}/x.iuml`]: 'X' });
    const { asked } = await walk(`!import ${ARCHIVE}\n!include x.iuml`, { 'x.iuml': 'LOCAL' }, { includeStore });
    expect(asked).toEqual([]);
  });
});

describe('a file that is missing', () => {
  it('is asked for once, however often and wherever it is named', async () => {
    const { asked, error } = await walk('!include x\n!include ./x\n!include lib/a', { 'lib/a': '!include ../x' });
    expect(asked).toEqual(['x', 'lib/a']);
    expect(error).toEqual(new Error('404 x'));
  });

  it('is left to the interpreter when it is a theme', async () => {
    expect(await walk('!theme nope', {})).toMatchObject({ asked: ['puml-theme-nope.puml'], error: undefined });
  });

  it('names a folder', async () => {
    const { asked, error } = await walk('!includesub .!X', {});
    expect(asked).toEqual([]);
    expect(error).toEqual(new IncludeResolveError("Cannot resolve !includesub '.': it names a folder", '.'));
  });

  it('names no file in the form that upstream never finished', async () => {
    expect(await walk('!include [x]', {})).toMatchObject({ asked: [], error: undefined });
  });

  // The walk drops the failure of `$p`, and the page of the interpreter would otherwise advise to call render().
  it('has its reason in the error of the interpreter when that computes the name', async () => {
    const { store: includeStore } = await walk('!$p = "x"\n!include $p', {});
    if (includeStore === undefined) throw new Error('the walk reported the failure');

    expect(renderSync('@startuml\n!include $p\n@enduml', { includeStore })).toContain('Fetching it failed: 404 $p');
    expect(renderSync('@startuml\n!$p = "x"\n!include $p\n@enduml', { includeStore })).toContain(
      'render() fetched none of these: it computes no name that it reads',
    );
  });
});

describe('a target that only the interpreter can compute (#352)', () => {
  it.each([
    ['a variable', '!$p = "lib.iuml"\n!include $p', '$p'],
    ['a definition', '!define LIB lib\n!include LIB/a.iuml', 'LIB/a.iuml'],
    ['a definition below it', '!include LIB/a.iuml\n!define LIB lib', 'LIB/a.iuml'],
    ['a parameter', '!unquoted procedure INC(file)\n!include file\n!endprocedure', 'file'],
  ])('is asked for as it is written, and its failure is dropped: %s', async (_what, source, target) => {
    const { asked, error } = await walk(source, {});
    expect(asked).toEqual([target]);
    expect(error).toBeUndefined();
  });

  it('is known by a name that an included file defines', async () => {
    const { error } = await walk('!include defs.iuml\n!include LIB/a.iuml', { 'defs.iuml': '!define LIB lib' });
    expect(error).toBeUndefined();
  });

  it('may be a relative path, when the name of an archive is computed', async () => {
    const relative = await walk('!$z = "arch.zip"\n!import $z\n!include x.iuml', {});
    expect(relative).toMatchObject({ asked: ['x.iuml'], error: undefined });

    const url = await walk('!$z = "arch.zip"\n!import $z\n!include https://example.com/x', {});
    expect(url.error).toEqual(new Error('404 https://example.com/x'));
  });

  it('is not a url with a percent escape', async () => {
    const url = 'https://example.com/a%20b.iuml';
    const { asked, error } = await walk(`!include ${url}`, {});
    expect(asked).toEqual([url]);
    expect(error).toEqual(new Error(`404 ${url}`));
  });
});

describe('a target that names a block of a file above it', () => {
  it('is another include, not a cycle', async () => {
    const self = '@startuml\n!include self!1\n@enduml\n@startuml\n@enduml';
    expect(await walk('!include self!0', { self })).toMatchObject({ asked: ['self'], error: undefined });
  });

  it('still is a cycle without a selector', async () => {
    const { error } = await walk('!include self!0', { self: '!include self' });
    expect(error).toBeInstanceOf(CircularIncludeError);
  });
});

/** A fetcher that serves `served`, each file after its own number of milliseconds. */
function slowly(served: Readonly<Record<string, readonly [ms: number, text: string]>>) {
  return async (target: string): Promise<string> => {
    const [ms, text] = served[target]!;
    await new Promise((resolve) => setTimeout(resolve, ms));
    return text;
  };
}

describe('the order of the answers', () => {
  it.each([
    [1, 20, 1],
    [20, 1, 1],
    [1, 1, 20],
  ])('does not decide whether a cycle is one: %i, %i and %i ms', async (x, y, z) => {
    const fetcher = slowly({ x: [x, '!include y'], y: [y, '!include x'], z: [z, '!include y'] });
    const error: unknown = await prepareIncludeStore('!include x\n!include z', { fetcher }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(CircularIncludeError);
    expect(error).toMatchObject({ url: 'x', chain: ['x', 'y'] });
  });
});

describe('the walk ends', () => {
  it('when two files that the diagram names include each other', async () => {
    const { asked } = await walk('!include a\n!include b', { a: '!include b', b: '!include a' });
    expect(asked).toEqual(['a', 'b']);
  });

  it('on a cycle through a subfolder, with the paths in the chain', async () => {
    const { error } = await walk('!include lib/a.iuml', {
      'lib/a.iuml': '!include ../b.iuml',
      'b.iuml': '!include lib/a.iuml',
    });

    expect(error).toBeInstanceOf(CircularIncludeError);
    expect(error).toMatchObject({ url: 'lib/a.iuml', chain: ['lib/a.iuml', 'b.iuml'] });
  });

  it('when a server answers every path', async () => {
    const fetcher = vi.fn(async () => Promise.resolve('!include lib/a.iuml'));

    await expect(prepareIncludeStore('!include lib/a.iuml', { fetcher })).rejects.toThrow('more than 100 files deep');
    expect(fetcher).toHaveBeenCalledTimes(101);
  });

  it('with no error at a depth of exactly 100', async () => {
    const files = Object.fromEntries(
      Array.from({ length: 100 }, (_, i) => [`f${i + 1}`, i === 99 ? 'END' : `!include f${i + 2}`]),
    );
    const { asked, store, error } = await walk('!include f1', files);

    expect(error).toBeUndefined();
    expect(asked).toHaveLength(100);
    expect(store?.get('f100')).toBe('END');
  });

  it('with the end of the chain in the message, and no more of a long name than its end', async () => {
    const fetcher = async (): Promise<string> => Promise.resolve('!include lib/a.iuml');
    const error = (await prepareIncludeStore('!include lib/a.iuml', { fetcher }).catch((e: unknown) => e)) as Error;
    const key = `…${'lib/'.repeat(30)}a.iuml`.slice(0, 1) + `${'lib/'.repeat(30)}a.iuml`.slice(-80);

    expect(error).toBeInstanceOf(IncludeResolveError);
    expect(error.message).toBe(
      `Cannot resolve !include '${key}': it is more than 100 files deep, the fixed limit of plantuml-engine.\n` +
        `The chain ends with: ${key} → ${key} → ${key}`,
    );
  });

  // Each text names two new paths, so each level has twice the files of the one above it.
  it('when a server answers every path with two others', async () => {
    const fetcher = vi.fn(async () => Promise.resolve('!include a/x\n!include b/x'));

    await expect(prepareIncludeStore('!include x', { fetcher })).rejects.toThrow(/names more than 1000 files/);
    expect(fetcher).toHaveBeenCalledTimes(1000);
  });

  it('when a store of the host answers every path with two others', async () => {
    const includeStore = { has: () => true, get: () => '!include a/x\n!include b/x' };
    expect(await walk('!include x', {}, { includeStore })).toMatchObject({ asked: [], error: undefined });
  });

  it('when a text of the host includes itself', async () => {
    const includeStore = new MapIncludeStore({ a: '!include a' });
    expect(await walk('!include a', {}, { includeStore })).toMatchObject({ asked: [], error: undefined });
  });

  // Each body is looked up beside each file that may call it. No failed search is made again.
  it('after one request for each body and folder', async () => {
    const folders = Array.from({ length: 12 }, (_, i) => `d${i}`);
    const bodies = Array.from({ length: 12 }, (_, i) => `!include m${i}`).join('\n');
    const source = `!procedure $p()\n${bodies}\n!endprocedure\n${folders.map((d) => `!include ${d}/a`).join('\n')}`;
    const { asked, error } = await walk(source, Object.fromEntries(folders.map((d) => [`${d}/a`, 'A'])));

    expect(asked).toHaveLength(12 + 12 + 12 * 12);
    expect(new Set(asked).size).toBe(asked.length);
    expect(error).toEqual(new Error('404 m0'));
  });
});

it('reports the first failure in document order, not the first to arrive', async () => {
  const slow = new Promise<void>((resolve) => setTimeout(resolve, 5));
  const fetcher = async (target: string): Promise<string> => {
    if (target === 'slow.iuml') await slow;
    throw new Error(`404 ${target}`);
  };
  await expect(prepareIncludeStore('!include slow.iuml\n!include fast.iuml', { fetcher })).rejects.toThrow(
    '404 slow.iuml',
  );
});

it('asks for a relative target of a library file only in a body, and never reports it', async () => {
  const lib = { name: 'lib', files: { root: '!include b.iuml\n!procedure $p()\n!include c.iuml\n!endprocedure' } };
  const registry = stdlibRegistry({ lib: async () => Promise.resolve({ lib }) });
  const { asked, error } = await walk('!include <lib/root>', {}, { stdlibRegistry: registry });

  // The procedure is the exception: the diagram may call it, and then it runs beside the diagram.
  expect(asked).toEqual(['c.iuml']);
  expect(error).toBeUndefined();
});

it('rejects a source that is no text, as it does not turn it into one', async () => {
  const noText = undefined as unknown as string;

  await expect(prepareIncludeStore(noText)).rejects.toThrow(TypeError);
});
