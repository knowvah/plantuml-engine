/**
 * A state's `[[...]]` token, built by its command as `new UrlBuilder(topurl, UrlMode.STRICT).getUrl(...)`
 * (`CommandCreateState.java:211-216`): no token, a token that is no url, `topurl` prefixing a relative target but not an
 * absolute one, and the tooltip defaulting to the target.
 */
import { describe, expect, it } from 'vitest';

import { parseState } from '../../../src/diagrams/state/parser.js';
import type { StateUrl } from '../../../src/diagrams/state/state-geo-types.js';
import { parseRefusalOf } from '../../../src/core/parse-refusal.js';
import { parseStyledState, stateBlockOf } from '../../helpers/state-style-source.js';

const TOP = 'http://top.org/';

function sourceOf(token: string, topurl?: string): string {
  const skinparam = topurl === undefined ? [] : [`skinparam topurl ${topurl}`];
  return ['@startuml', ...skinparam, `state A ${token}`, '@enduml'].join('\n');
}

function linkOf(token: string, topurl?: string): StateUrl | undefined {
  return parseStyledState(sourceOf(token, topurl)).states[0]!.link;
}

describe("a state's url", () => {
  it('is undefined when the state has no url, with or without a topurl', () => {
    expect(linkOf('')).toBeUndefined();
    expect(linkOf('', TOP)).toBeUndefined();
  });

  it.each(['[[]]', '[[ ]]', 'http://a.com/x'])('%j is no url, so the line is no state', (token) => {
    expect(parseRefusalOf(parseState(stateBlockOf(sourceOf(token)).source))).toMatchObject({
      kind: 'syntax',
      message: 'Syntax Error?',
    });
  });

  it('keeps an absolute url as it is, its tooltip defaulting to it', () => {
    expect(linkOf('[[http://a.com/x]]')).toEqual({ url: 'http://a.com/x', tooltip: 'http://a.com/x' });
  });

  it('takes the tooltip from a `{...}` part', () => {
    expect(linkOf('[[http://a.com/x{tip}]]')).toEqual({ url: 'http://a.com/x', tooltip: 'tip' });
  });

  it('prefixes a relative url with the topurl, tooltip included', () => {
    expect(linkOf('[[page.html]]', TOP)).toEqual({
      url: 'http://top.org/page.html',
      tooltip: 'http://top.org/page.html',
    });
    expect(linkOf('[[page.html{t2}]]', TOP)).toEqual({ url: 'http://top.org/page.html', tooltip: 't2' });
  });

  it('leaves an absolute url unprefixed when a topurl is set', () => {
    expect(linkOf('[[http://a.com/x]]', TOP)).toEqual({ url: 'http://a.com/x', tooltip: 'http://a.com/x' });
  });
});
