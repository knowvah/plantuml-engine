/**
 * `state-url.ts#stateUrlOf`: a state's `[[...]]` token built as `new UrlBuilder(topurl, UrlMode.STRICT).getUrl(...)`
 * (`CommandCreatePackageState.java:181-186`): no token, a token that does not parse, `topurl` prefixing a relative
 * target but not an absolute one, and the tooltip defaulting to the target.
 */
import { describe, expect, it } from 'vitest';

import { stateUrlOf } from '../../../src/diagrams/state/state-url.js';

const TOP = 'http://top.org/';

describe('stateUrlOf', () => {
  it('is undefined when the state has no url, with or without a topurl', () => {
    expect(stateUrlOf({}, {})).toBeUndefined();
    expect(stateUrlOf({}, { topurl: TOP })).toBeUndefined();
  });

  it('is undefined for an empty or unparseable token', () => {
    for (const url of ['', '[[]]', '[[ ]]', 'http://a.com/x']) {
      expect(stateUrlOf({ url }, {}), url).toBeUndefined();
    }
  });

  it('keeps an absolute url as it is, its tooltip defaulting to it', () => {
    expect(stateUrlOf({ url: '[[http://a.com/x]]' }, {})).toEqual({ url: 'http://a.com/x', tooltip: 'http://a.com/x' });
  });

  it('takes the tooltip from a `{...}` part', () => {
    expect(stateUrlOf({ url: '[[http://a.com/x{tip}]]' }, {})).toEqual({ url: 'http://a.com/x', tooltip: 'tip' });
  });

  it('prefixes a relative url with the topurl, tooltip included', () => {
    expect(stateUrlOf({ url: '[[page.html]]' }, { topurl: TOP })).toEqual({
      url: 'http://top.org/page.html',
      tooltip: 'http://top.org/page.html',
    });
    expect(stateUrlOf({ url: '[[page.html{t2}]]' }, { topurl: TOP })).toEqual({
      url: 'http://top.org/page.html',
      tooltip: 't2',
    });
  });

  it('leaves an absolute url unprefixed when a topurl is set', () => {
    expect(stateUrlOf({ url: '[[http://a.com/x]]' }, { topurl: TOP })).toEqual({
      url: 'http://a.com/x',
      tooltip: 'http://a.com/x',
    });
  });
});
