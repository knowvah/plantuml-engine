/**
 * `%load_json('<bundle/x.json>')` under `render()` (#249, sjc T3, D4/D5): the prefetch scan finds the bracket
 * literals of `%load_json`, resolves their bundles through the `stdlibRegistry`, and the `BackedIncludeStore` it
 * hands the interpreter answers the JSON channel -- the host's `includeStore` first, then those bundles.
 * Jar answers: `plans/stdlib-json-channel/measurements/edge-report.txt` (`plain` 1 10, `alias` 0 29).
 */
import { describe, expect, it, vi } from 'vitest';

import { render } from '../../../../src/index.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { BackedIncludeStore } from '../../../../src/core/backed-include-store.js';
import { prefetchIncludes } from '../../../../src/core/include-resolver.js';
import { jsonBundleOf, loadJsonStdlibNames } from '../../../../src/core/stdlib-json-prefetch.js';
import { MapIncludeStore } from '../../../../src/core/tim/IncludeStore.js';
import { StdlibChunkLoadError, stdlibRegistry } from '../../../../src/core/tim/StdlibRegistry.js';
import { remoteStdlib } from '../../../../src/core/tim/StdlibRemote.js';
import { stdlibStore, withStdlib, type BundleData } from '../../../../src/core/tim/StdlibStore.js';
import { stdlibAssetsRegistry } from '../../../helpers/stdlib-assets-registry.js';

const OFFICE_JSON = '{"a":1}';
const OFFICE: BundleData = { name: 'office', files: {}, json: { 'all.json': OFFICE_JSON } };
const noFetch = (url: string): Promise<string> => Promise.reject(new Error(`unexpected network fetch for ${url}`));

const uml = (target: string, key = 'Servers'): string =>
  [
    '@startuml',
    `!$j = %load_json(${target})`,
    `alice -> bob : %json_key_exists($j, "${key}") %size($j)`,
    '@enduml',
  ].join('\n');

describe('loadJsonStdlibNames (the scan)', () => {
  it('finds each quoted bracket literal, de-bracketed as LoadJson.java:171 does', () => {
    const text = [
      `!$a = %load_json('<office/all.json>')`,
      `!$b = %load_json( ">awslib/all.json>" , '{}')`,
      `!$c = %load_json($file)`,
      `!$d = %load_json('plain.json')`,
      `!$e = %load_json("<x>") + %load_json('<y/z.json>')`,
    ].join('\n');
    expect(loadJsonStdlibNames(text)).toEqual(['office/all.json', 'awslib/all.json', 'x', 'y/z.json']);
  });

  it.each([
    ['office/all.json', 'office'],
    ['awslib14/sub/x.json', 'awslib14'],
    ['office', undefined],
    ['Office/all.json', undefined],
  ])('jsonBundleOf(%s) is %s', (name, bundle) => {
    expect(jsonBundleOf(name)).toBe(bundle);
  });
});

describe('render() with a stdlibRegistry', () => {
  it('loads a json bundle that no include names (plain: 1 10)', async () => {
    const svg = await render(uml(`'<office/all.json>'`), {
      stdlibRegistry: stdlibAssetsRegistry(),
      measurer: new DeterministicMeasurer(),
    });
    expect(svg).toContain('>1 10</text>');
  });

  it('answers the default with no registry (0 0)', async () => {
    const svg = await render(uml(`'<office/all.json>'`), { measurer: new DeterministicMeasurer() });
    expect(svg).toContain('>0 0</text>');
  });

  it('follows a link: alias (alias: 0 29)', async () => {
    const svg = await render(uml(`'<awslib/all.json>'`), {
      stdlibRegistry: stdlibAssetsRegistry(),
      measurer: new DeterministicMeasurer(),
    });
    expect(svg).toContain('>0 29</text>');
  });

  it('prefetches nothing for a computed argument', async () => {
    const thunk = vi.fn(() => Promise.resolve({ office: OFFICE }));
    const source = ['@startuml', `!$f = '<office/all.json>'`, uml('$f', 'a').split('\n').slice(1).join('\n')].join(
      '\n',
    );
    const svg = await render(source, {
      stdlibRegistry: stdlibRegistry({ office: thunk }),
      measurer: new DeterministicMeasurer(),
    });
    expect(thunk).not.toHaveBeenCalled();
    expect(svg).toContain('>0 0</text>');
  });

  it('resolves a remote bundle from its inline json, with no fetch', async () => {
    const fetcher = vi.fn(noFetch);
    const remote = remoteStdlib({
      manifest: { name: 'office', files: {}, json: OFFICE.json },
      baseUrl: 'https://x.invalid/',
      fetcher,
    });
    expect(remote.asBundleData().json).toEqual(OFFICE.json);
    const svg = await render(uml(`'<office/all.json>'`, 'a'), {
      stdlibRegistry: stdlibRegistry({ office: () => Promise.resolve(remote) }),
      measurer: new DeterministicMeasurer(),
    });
    expect(fetcher).not.toHaveBeenCalled();
    expect(svg).toContain('>1 1</text>');
  });

  it('a remote manifest without json answers the default', () => {
    const remote = remoteStdlib({
      manifest: { name: 'c4', files: {} },
      baseUrl: 'https://x.invalid/',
      fetcher: noFetch,
    });
    expect(remote.asBundleData()).toEqual({ name: 'c4', aliasOf: undefined, files: {} });
  });

  it('surfaces StdlibChunkLoadError for a registered bundle whose chunk fails', async () => {
    const cause = new Error('chunk 404');
    const registry = stdlibRegistry({ office: () => Promise.reject(cause) });
    const err = await prefetchIncludes(uml(`'<office/all.json>'`), noFetch, undefined, registry).then(
      () => undefined,
      (e: unknown) => e as StdlibChunkLoadError,
    );
    expect(err).toBeInstanceOf(StdlibChunkLoadError);
    expect(err?.bundle).toBe('office');
  });
});

describe('the scan reads every text the walk reads', () => {
  const LITERAL = `!$j = %load_json('<office/all.json>')`;
  const registry = (): ReturnType<typeof stdlibRegistry> =>
    stdlibRegistry({
      office: () => Promise.resolve({ office: OFFICE }),
      lib: () => Promise.resolve({ lib: { name: 'lib', files: { inner: LITERAL } } }),
    });

  it('finds a literal in a fetched !include', async () => {
    const fetcher = vi.fn((url: string) =>
      url === 'https://x.example.com/inner.puml' ? Promise.resolve(LITERAL) : noFetch(url),
    );
    const store = await prefetchIncludes('!include https://x.example.com/inner.puml', fetcher, undefined, registry());
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(store.getJsonResource?.('office/all.json')).toBe(OFFICE_JSON);
  });

  it('finds a literal in a stdlib file, and render() reads it', async () => {
    const source = [
      '@startuml',
      '!include <lib/inner>',
      'alice -> bob : %json_key_exists($j, "a") %size($j)',
      '@enduml',
    ];
    const svg = await render(source.join('\n'), { stdlibRegistry: registry(), measurer: new DeterministicMeasurer() });
    expect(svg).toContain('>1 1</text>');
  });
});

describe('BackedIncludeStore#recordJsonBundles', () => {
  it('answers undefined with no base store and no recorded bundles', () => {
    expect(new BackedIncludeStore(undefined).getJsonResource('office/all.json')).toBeUndefined();
  });

  it('refuses a second call, which would drop the first bundles', () => {
    const store = new BackedIncludeStore(undefined);
    store.recordJsonBundles([OFFICE]);
    expect(() => store.recordJsonBundles([])).toThrow('already recorded');
    expect(store.getJsonResource('office/all.json')).toBe(OFFICE_JSON);
  });
});

describe('render() with an eager includeStore', () => {
  it('forwards the host store json channel through the prefetch store', async () => {
    const svg = await render(uml(`'<office/all.json>'`, 'a'), {
      includeStore: withStdlib(new MapIncludeStore(), stdlibStore(OFFICE)),
      measurer: new DeterministicMeasurer(),
    });
    expect(svg).toContain('>1 1</text>');
  });

  it('asks the host store first, then the registry bundles', async () => {
    const store = await prefetchIncludes(
      uml(`'<office/all.json>'`),
      noFetch,
      withStdlib(new MapIncludeStore(), stdlibStore({ name: 'office', files: {}, json: { 'all.json': '[1]' } })),
      stdlibRegistry({ office: () => Promise.resolve({ office: OFFICE }) }),
    );
    expect(store.getJsonResource?.('office/all.json')).toBe('[1]');
    expect(store.getJsonResource?.('nobundle/all.json')).toBeUndefined();
  });

  it('falls back to the registry bundles when the host store has no such bundle', async () => {
    const store = await prefetchIncludes(
      uml(`'<office/all.json>'`),
      noFetch,
      new MapIncludeStore(),
      stdlibRegistry({ office: () => Promise.resolve({ office: OFFICE }) }),
    );
    expect(store.getJsonResource?.('office/all.json')).toBe(OFFICE_JSON);
  });
});
