/**
 * The prefetch walk applies upstream's network gate to every http(s) include
 * target (`SURL#isUrlOk`, per `RenderOptions.securityProfile`), and bounds
 * every fetch by the profile's `getTimeout()` -- the jar waits
 * `result.get(getTimeout(), MILLISECONDS)` (SURL.java:357-358) and a miss
 * surfaces as `EaterException("Cannot open URL")` (PreprocessorUtils.java:157-159).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  IncludeResolveError,
  fetchInclude,
  prefetchIncludes,
  prepareIncludeStore,
  MapIncludeStore,
} from '../../src/core/include-resolver.js';
import { SecurityProfile } from '../../src/core/security/SecurityProfile.js';
import { render } from '../../src/index.js';
import { expectErrorDiagram } from '../helpers/error-diagram.js';

const PUBLIC = 'https://example.com/lib/x.puml';
const INTERNAL = 'http://127.0.0.1:8080/admin.puml';
const LEGACY_TIMEOUT_MS = 60000;
const INTERNET_TIMEOUT_MS = 10000;

function blocked(url: string, profile: string): string {
  return `Cannot open URL ${url}: blocked by security profile ${profile}`;
}

function timedOut(url: string, ms: number): string {
  return `Cannot open URL ${url}: no response within ${ms} ms`;
}

describe('prefetch — security profile gate', () => {
  it('the default (LEGACY) refuses an internal address without calling the fetcher', async () => {
    const fetcher = vi.fn().mockResolvedValue('');
    const err = (await prefetchIncludes(`!include ${INTERNAL}`, fetcher).catch((e: unknown) => e)) as Error;
    expect(err).toBeInstanceOf(IncludeResolveError);
    expect(err.message).toBe(blocked(INTERNAL, 'LEGACY'));
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('the default (LEGACY) fetches a public url', async () => {
    const fetcher = vi.fn().mockResolvedValue('A -> B');
    const store = await prepareIncludeStore(`!include ${PUBLIC}`, { fetcher });
    expect(store.get(PUBLIC)).toBe('A -> B');
  });

  it('gates the scheme case-insensitively (HTTP://…)', async () => {
    const upper = 'HTTP://127.0.0.1/x.puml';
    const fetcher = vi.fn().mockResolvedValue('');
    const err = (await prepareIncludeStore(`!includeurl ${upper}`, { fetcher }).catch((e: unknown) => e)) as Error;
    expect(err.message).toBe(blocked(upper, 'LEGACY'));
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('SANDBOX refuses even a public url', async () => {
    const fetcher = vi.fn().mockResolvedValue('');
    const options = { fetcher, securityProfile: SecurityProfile.SANDBOX };
    const err = (await prepareIncludeStore(`!include ${PUBLIC}`, options).catch((e: unknown) => e)) as Error;
    expect(err.message).toBe(blocked(PUBLIC, 'SANDBOX'));
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('ALLOWLIST fetches only allowlisted urls', async () => {
    const fetcher = vi.fn().mockResolvedValue('ok');
    const options = { fetcher, securityProfile: SecurityProfile.ALLOWLIST, urlAllowlist: ['https://example.com/lib/'] };
    expect((await prepareIncludeStore(`!include ${PUBLIC}`, options)).get(PUBLIC)).toBe('ok');
    const other = 'https://example.org/x.puml';
    const err = (await prepareIncludeStore(`!include ${other}`, options).catch((e: unknown) => e)) as Error;
    expect(err.message).toBe(blocked(other, 'ALLOWLIST'));
  });

  it('INSECURE fetches an internal address', async () => {
    const fetcher = vi.fn().mockResolvedValue('internal');
    const options = { fetcher, securityProfile: SecurityProfile.INSECURE };
    expect((await prepareIncludeStore(`!include ${INTERNAL}`, options)).get(INTERNAL)).toBe('internal');
  });

  it('a nested include is gated too', async () => {
    const fetcher = vi.fn((url: string) => Promise.resolve(url === PUBLIC ? `!include ${INTERNAL}` : ''));
    const err = (await prepareIncludeStore(`!include ${PUBLIC}`, { fetcher }).catch((e: unknown) => e)) as Error;
    expect(err.message).toBe(blocked(INTERNAL, 'LEGACY'));
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('content the caller already supplied is never gated (no fetch happens)', async () => {
    const includeStore = new MapIncludeStore({ [INTERNAL]: 'supplied' });
    const options = { includeStore, securityProfile: SecurityProfile.SANDBOX };
    expect((await prepareIncludeStore(`!include ${INTERNAL}`, options)).get(INTERNAL)).toBe('supplied');
  });

  it('non-url targets are the fetcher’s business, not the gate’s', async () => {
    const fetcher = vi.fn().mockResolvedValue('local');
    const options = { fetcher, securityProfile: SecurityProfile.SANDBOX };
    expect((await prepareIncludeStore('!include local.puml', options)).get('local.puml')).toBe('local');
  });

  it.each([
    ['protocol-relative', '//127.0.0.1/x.puml'],
    ['backslashes', '\\\\127.0.0.1\\x.puml'],
    ['one slash after the scheme', 'http:/127.0.0.1/x.puml'],
    ['no slash after the scheme', 'https:127.0.0.1/x.puml'],
    ['a tab that the url parser drops', '/\t/127.0.0.1/x.puml'],
  ])('gates a target that `fetch` would resolve to another host: %s', async (_what, target) => {
    const fetcher = vi.fn().mockResolvedValue('');
    const err = (await prepareIncludeStore(`!include ${target}`, { fetcher }).catch((e: unknown) => e)) as Error;
    expect(err).toBeInstanceOf(IncludeResolveError);
    expect(err.message).toBe(blocked(target, 'LEGACY'));
    expect(fetcher).not.toHaveBeenCalled();
  });

  // The jar resolves these hosts through DNS and refuses them. `fetch` reads each one as the loopback address.
  it.each([
    'https://0x7f.0.0.1/x',
    'https://0x7f.1/x',
    'https://localhost./x',
    'https://local\thost.//x',
    'http://localhost:80/x.puml',
    '//0x7f.1/x',
  ])('refuses another spelling of an internal address: %j', async (target) => {
    for (const securityProfile of [SecurityProfile.LEGACY, SecurityProfile.INTERNET]) {
      const fetcher = vi.fn().mockResolvedValue('');
      const err = (await prepareIncludeStore(`!include ${target}`, { fetcher, securityProfile }).catch(
        (e: unknown) => e,
      )) as Error;
      expect(err.message).toBe(blocked(target, securityProfile));
      expect(fetcher).not.toHaveBeenCalled();
    }
  });

  it.each(['//example.com/x.puml', 'https:example.com/x.puml', 'HTTPS://example.com/x.puml'])(
    'holds %s to SANDBOX and to the allowlist, in a nested folder too',
    async (target) => {
      const asked = async (securityProfile: SecurityProfile, urlAllowlist: string[]): Promise<string[]> => {
        const fetcher = vi.fn(async (t: string) => Promise.resolve(t === 'lib/a.iuml' ? `!include ${target}` : 'ok'));
        await prepareIncludeStore('!include lib/a.iuml', { fetcher, securityProfile, urlAllowlist }).catch(
          () => 'blocked',
        );
        return fetcher.mock.calls.map(([t]) => t);
      };
      const allowed = ['https://example.com/'];

      expect(await asked(SecurityProfile.SANDBOX, allowed)).toEqual(['lib/a.iuml']);
      expect(await asked(SecurityProfile.ALLOWLIST, ['https://example.org/'])).toEqual(['lib/a.iuml']);
      expect(await asked(SecurityProfile.ALLOWLIST, allowed)).toEqual(['lib/a.iuml', target]);
    },
  );

  // In the diagram it names another host. Joined to a folder it is the odd name of a file, as it is to the jar.
  it('takes a nested path with backslashes for a file', async () => {
    const fetcher = vi.fn(async (t: string) => Promise.resolve(t === 'lib/a' ? '!include \\\\h.example\\x' : 'ok'));
    await prepareIncludeStore('!include lib/a', { fetcher, securityProfile: SecurityProfile.SANDBOX });
    expect(fetcher.mock.calls).toEqual([['lib/a'], ['lib/\\\\h.example\\x']]);
  });

  it('reads an entry of the allowlist as `fetch` would read it', async () => {
    const options = { securityProfile: SecurityProfile.ALLOWLIST, urlAllowlist: ['https://example.com/é/'] };
    const ask = async (url: string): Promise<string> =>
      prepareIncludeStore(`!include ${url}`, { ...options, fetcher: async () => Promise.resolve('ok') }).then(
        (store) => store.get(url) ?? '',
        (e: unknown) => (e as Error).message,
      );
    const climbing = 'https://example.com/é/../x';

    expect(await ask('https://example.com/é/x')).toBe('ok');
    expect(await ask(climbing)).toBe(blocked(climbing, 'ALLOWLIST'));
  });

  it('hands an allowed protocol-relative target to the fetcher verbatim', async () => {
    const target = '//example.com/x.puml';
    const fetcher = vi.fn().mockResolvedValue('ok');
    expect((await prepareIncludeStore(`!include ${target}`, { fetcher })).get(target)).toBe('ok');
    expect(fetcher.mock.calls).toEqual([[target]]);
  });

  it.each(['../up/x.puml', '/abs/x.puml', 'C:/x.puml', 'C:\\x.puml', 'repo:shared.puml', 'data:text/plain,A'])(
    'leaves a target that stays off the network to the fetcher: %s',
    async (target) => {
      const fetcher = vi.fn().mockResolvedValue('local');
      const options = { fetcher, securityProfile: SecurityProfile.SANDBOX };
      expect((await prepareIncludeStore(`!include ${target}`, options)).get(target)).toBe('local');
    },
  );

  it('render() draws the error diagram for a blocked include', async () => {
    const fetcher = vi.fn().mockResolvedValue('');
    const svg = await render(`@startuml\n!include ${INTERNAL}\nA -> B\n@enduml`, { fetcher });
    expectErrorDiagram(svg, 'Cannot open URL');
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe('prefetch — every fetch is bounded by the profile timeout', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const never = (): Promise<string> => new Promise<string>(() => undefined);

  it('a never-resolving caller fetcher rejects after LEGACY’s 60 s, not before', async () => {
    let settled: unknown = 'pending';
    const pending = prepareIncludeStore(`!include ${PUBLIC}`, { fetcher: never }).then(
      () => 'resolved',
      (e: unknown) => e,
    );
    void pending.then((v) => (settled = v));
    await vi.advanceTimersByTimeAsync(LEGACY_TIMEOUT_MS - 1);
    expect(settled).toBe('pending');
    await vi.advanceTimersByTimeAsync(1);
    const err = (await pending) as Error;
    expect(err).toBeInstanceOf(IncludeResolveError);
    expect(err.message).toBe(timedOut(PUBLIC, LEGACY_TIMEOUT_MS));
  });

  it('INTERNET bounds a fetch at 10 s', async () => {
    const options = { fetcher: never, securityProfile: SecurityProfile.INTERNET };
    const pending = prepareIncludeStore(`!include ${PUBLIC}`, options).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(INTERNET_TIMEOUT_MS);
    expect(((await pending) as Error).message).toBe(timedOut(PUBLIC, INTERNET_TIMEOUT_MS));
  });

  it('a local (non-url) target through a hung fetcher is bounded as well', async () => {
    const pending = prepareIncludeStore('!include local.puml', { fetcher: never }).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(LEGACY_TIMEOUT_MS);
    expect(((await pending) as Error).message).toBe(timedOut('local.puml', LEGACY_TIMEOUT_MS));
  });

  it('a fetcher that answers in time clears its timer', async () => {
    const store = await prepareIncludeStore(`!include ${PUBLIC}`, { fetcher: () => Promise.resolve('ok') });
    expect(store.get(PUBLIC)).toBe('ok');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('the built-in fetcher passes an abort signal to fetch and maps its timeout', async () => {
    let seen: AbortSignal | undefined;
    vi.stubGlobal('fetch', (_url: string, init?: RequestInit) => {
      seen = init?.signal ?? undefined;
      return new Promise((_resolve, reject) => {
        // Like real fetch: reject with the signal's abort reason (an Error here).
        seen?.addEventListener('abort', () => reject(seen?.reason as Error));
      });
    });
    const pending = fetchInclude(PUBLIC, INTERNET_TIMEOUT_MS).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(INTERNET_TIMEOUT_MS);
    const err = (await pending) as Error;
    expect(seen?.aborted).toBe(true);
    expect(err).toBeInstanceOf(IncludeResolveError);
    expect(err.message).toBe(timedOut(PUBLIC, INTERNET_TIMEOUT_MS));
  });
});
