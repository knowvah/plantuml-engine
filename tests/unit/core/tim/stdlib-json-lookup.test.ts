/**
 * `%load_json('<bundle/file.json>')` through the include store's JSON channel (#249, sjc T1).
 *
 * The lookup is `Stdlib.getJsonResource` (Stdlib.java:117-138): split on the first `/`, a bundle folder the jar
 * does not have (case-sensitive, folders are lowercase) or a bundle with no `json.spm` answers the default, and a
 * channel that lacks the (not lowercased) key crashes with a `NullPointerException` (`new String(null, UTF_8)`,
 * Stdlib.java:131-132). Jar answers: `plans/stdlib-json-channel/measurements/edge-report.txt`.
 */
import { describe, expect, it } from 'vitest';

import { renderSync } from '../../../../src/index.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { NullPointerException } from '../../../../src/core/real/AbstractReal.js';
import { MapIncludeStore } from '../../../../src/core/tim/IncludeStore.js';
import { themeStore, withThemes } from '../../../../src/core/tim/ThemeStore.js';
import { stdlibStore, withStdlib, type BundleData } from '../../../../src/core/tim/StdlibStore.js';
import { splitStdlibJsonPath } from '../../../../src/core/tim/stdlib-path.js';
import { errorPagesOf, missingKeyError } from '../../../helpers/error-pages.js';

const OFFICE_JSON = '{"a":1}';
const AWS_JSON = '{"Servers":{},"b":2}';
const OFFICE: BundleData = { name: 'office', files: {}, json: { 'all.json': OFFICE_JSON } };
const AWSLIB14: BundleData = { name: 'awslib14', files: {}, json: { 'all.json': AWS_JSON } };
const AWSLIB: BundleData = { name: 'awslib', aliasOf: 'awslib14', files: {} };
const C4: BundleData = { name: 'c4', files: { c4: 'x' } };

const store = stdlibStore(OFFICE, AWSLIB14, AWSLIB, C4);

describe('stdlibStore#getJsonResource (Stdlib.getJsonResource)', () => {
  it('answers the raw text of a hit', () => {
    expect(store.getJsonResource?.('office/all.json')).toBe(OFFICE_JSON);
  });

  it.each([
    ['Office/all.json', 'bundle segment not lowercase: no such jar folder'],
    ['nobundle/x.json', 'unknown bundle'],
    ['office', 'no slash'],
    ['c4/x.json', 'bundle without a json channel'],
  ])('answers undefined for %s (%s)', (fullname) => {
    expect(store.getJsonResource?.(fullname)).toBeUndefined();
  });

  it.each(['office/ALL.json', 'office/nope.json', 'office/all', 'awslib/ALL.json'])(
    'throws NullPointerException for a key missing from a present channel: %s',
    (fullname) => {
      expect(() => store.getJsonResource?.(fullname)).toThrow(NullPointerException);
    },
  );

  it('follows the link: alias to the bundle that holds the channel', () => {
    expect(store.getJsonResource?.('awslib/all.json')).toBe(AWS_JSON);
  });

  it('treats an alias cycle as an unknown bundle', () => {
    const cyclic = stdlibStore({ name: 'a', aliasOf: 'b', files: {} }, { name: 'b', aliasOf: 'a', files: {} });
    expect(cyclic.getJsonResource?.('a/all.json')).toBeUndefined();
  });

  it('keeps the rest of the path after the first slash as the key', () => {
    const nested = stdlibStore({ name: 'ibm', files: {}, json: { 'sub/theme.json': '[1,2]' } });
    expect(nested.getJsonResource?.('ibm/sub/theme.json')).toBe('[1,2]');
  });
});

describe('splitStdlibJsonPath (Stdlib.java:117-138)', () => {
  it.each([
    ['office/all.json', { bundle: 'office', file: 'all.json' }],
    ['ibm/Sub/Theme.json', { bundle: 'ibm', file: 'Sub/Theme.json' }],
    ['office', undefined],
    ['Office/all.json', undefined],
  ])('%s -> %j', (fullname, parts) => {
    expect(splitStdlibJsonPath(fullname)).toEqual(parts);
  });
});

describe('withStdlib forwards getJsonResource', () => {
  it('reaches the stdlib store', () => {
    const combined = withStdlib(new MapIncludeStore(), store);
    expect(combined.getJsonResource?.('office/all.json')).toBe(OFFICE_JSON);
  });

  it('survives a withThemes wrapper in either order', () => {
    const inner = withThemes(withStdlib(new MapIncludeStore(), store), themeStore());
    expect(inner.getJsonResource?.('office/all.json')).toBe(OFFICE_JSON);
    const outer = withStdlib(withThemes(new MapIncludeStore(), themeStore()), store);
    expect(outer.getJsonResource?.('awslib/all.json')).toBe(AWS_JSON);
  });

  it('withThemes over a store without the channel answers undefined', () => {
    const themed = withThemes(new MapIncludeStore(), themeStore());
    expect(themed.getJsonResource?.('office/all.json')).toBeUndefined();
  });

  it('withThemes lets the NullPointerException of a missing key through', () => {
    const themed = withThemes(withStdlib(new MapIncludeStore(), store), themeStore());
    expect(() => themed.getJsonResource?.('office/nope.json')).toThrow(NullPointerException);
  });

  it('answers undefined when the stdlib store has no JSON channel method', () => {
    const combined = withStdlib(new MapIncludeStore(), { getPumlResource: () => undefined });
    expect(combined.getJsonResource?.('office/all.json')).toBeUndefined();
  });
});

const sourceFor = (target: string): string =>
  ['@startuml', `!$j = %load_json(${target})`, 'alice -> bob : %json_key_exists($j, "a") %size($j)', '@enduml'].join(
    '\n',
  );

const renderOf = (target: string, withStore: boolean): string =>
  renderSync(sourceFor(target), {
    measurer: new DeterministicMeasurer(),
    ...(withStore ? { includeStore: withStdlib(new MapIncludeStore(), store) } : {}),
  });

describe('%load_json bracket form under renderSync', () => {
  it.each([`'<office/all.json>'`, `"<office/all.json>"`, `'>office/all.json>'`])(
    'loads the stdlib json for %s',
    (target) => {
      expect(renderOf(target, true)).toContain('>1 1</text>');
    },
  );

  it('answers the default {} when no include store is given', () => {
    expect(renderOf(`'<office/all.json>'`, false)).toContain('>0 0</text>');
  });

  it('answers the second argument when the bundle has no json channel', () => {
    expect(renderOf(`'<c4/x.json>', '{"a":5}'`, true)).toContain('>1 1</text>');
  });

  it('answers the default {} through a bare store that lacks the channel member', () => {
    const svg = renderSync(sourceFor(`'<office/all.json>'`), {
      measurer: new DeterministicMeasurer(),
      includeStore: new MapIncludeStore(),
    });
    expect(svg).toContain('>0 0</text>');
  });

  it('draws an error page where the jar crashes (key missing from a present channel)', () => {
    const pages = errorPagesOf(() => renderOf(`'<office/nope.json>'`, true));
    expect(pages).toHaveLength(1);
    expect(pages[0]?.getFirstError().getError()).toBe(missingKeyError('nope.json', 'office'));
    expect(pages[0]?.getFirstError().getPosition()).toBe(1);
  });

  it('reports a malformed stdlib json as a JSON parse issue', () => {
    const bad = stdlibStore({ name: 'office', files: {}, json: { 'all.json': '{' } });
    const pages = errorPagesOf(() =>
      renderSync(sourceFor(`'<office/all.json>'`), {
        measurer: new DeterministicMeasurer(),
        includeStore: withStdlib(new MapIncludeStore(), bad),
      }),
    );
    expect(pages[0]?.getFirstError().getError()).toMatch(/^JSON parse issue in source <office\/all\.json>/);
  });
});
