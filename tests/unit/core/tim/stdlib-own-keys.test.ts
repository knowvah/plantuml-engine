/**
 * The PUML channel reads only a bundle's OWN file keys. `files` is a plain object, so without the own-key check
 * `<c4/constructor>` and `<c4/__proto__>` read `Object.prototype` members, where the jar's map
 * (`Stdlib.java#loadPumlResource`) answers `null`: a miss, the same as any absent file.
 */
import { describe, expect, it } from 'vitest';

import { render, renderSync } from '../../../../src/index.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { MapIncludeStore } from '../../../../src/core/tim/IncludeStore.js';
import { stdlibRegistry } from '../../../../src/core/tim/StdlibRegistry.js';
import { remoteStdlib } from '../../../../src/core/tim/StdlibRemote.js';
import { stdlibStore, withStdlib, type BundleData } from '../../../../src/core/tim/StdlibStore.js';
import { errorPagesOf } from '../../../helpers/error-pages.js';

const C4: BundleData = { name: 'c4', files: { c4: 'class X' } };
const INHERITED = ['constructor', '__proto__', 'tostring', 'hasownproperty'];
const noFetch = (url: string): Promise<string> => Promise.reject(new Error(`unexpected network fetch for ${url}`));

describe('own file keys only', () => {
  it.each(INHERITED)('stdlibStore#getPumlResource misses c4/%s', (key) => {
    expect(stdlibStore(C4).getPumlResource(`c4/${key}`)).toBeUndefined();
  });

  it.each(INHERITED)('stdlibRegistry#resolveResource misses an eager c4/%s', async (key) => {
    const registry = stdlibRegistry({ c4: () => Promise.resolve({ c4: C4 }) });
    expect(await registry.resolveResource('c4', key)).toBeUndefined();
  });

  it.each(INHERITED)('remoteStdlib has/fetch miss %s with no fetch', async (key) => {
    const remote = remoteStdlib({
      manifest: { name: 'c4', files: { c4: 'c4.puml' } },
      baseUrl: 'https://x.invalid/',
      fetcher: noFetch,
    });
    expect(remote.has(key)).toBe(false);
    expect(await remote.fetch(key)).toBeUndefined();
  });

  const uml = (target: string): string => ['@startuml', `!include <${target}>`, 'a -> b', '@enduml'].join('\n');
  const errorOf = (target: string): string | undefined =>
    errorPagesOf(() =>
      renderSync(uml(target), {
        measurer: new DeterministicMeasurer(),
        includeStore: withStdlib(new MapIncludeStore(), stdlibStore(C4)),
      }),
    )[0]
      ?.getFirstError()
      .getError();

  it.each(['constructor', '__proto__'])('!include <c4/%s> fails as an absent file does', (key) => {
    expect(errorOf(`c4/${key}`)).toBe(errorOf('c4/nosuchfile')?.replaceAll('nosuchfile', key));
    expect(errorOf('c4/nosuchfile')).toMatch(/c4\/nosuchfile/);
  });

  it('render() with a remote bundle draws, not rejects, for <c4/constructor>', async () => {
    const remote = remoteStdlib({
      manifest: { name: 'c4', files: {} },
      baseUrl: 'https://x.invalid/',
      fetcher: noFetch,
    });
    const svg = await render(uml('c4/constructor'), {
      measurer: new DeterministicMeasurer(),
      stdlibRegistry: stdlibRegistry({ c4: () => Promise.resolve(remote) }),
    });
    expect(svg).toContain('c4/constructor');
  });
});
