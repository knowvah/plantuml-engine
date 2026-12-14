/**
 * A caller theme's `packageStyle` gives the core group the symbol that is drawn, as `skinparam packageStyle` does
 * (`CommandPackageWithUSymbol.java:194-202`): the cluster is sized and shaped by that symbol, not only coloured.
 */
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';

const BODY = 'package P {\ncomponent A\n}\ncomponent B\nA --> B\n';

const SIZE_RE = /width="(\d+)px" height="(\d+)px"/;
const CLUSTER_POLYGON_RE = /<g class="cluster" data-qualified-name="P"[^>]*><polygon points="([^"]*)"/;

function drawn(source: string, theme?: { packageStyle: 'node' }) {
  const svg = renderSync(`@startuml\n${source}@enduml`, theme === undefined ? {} : { theme });
  return { size: SIZE_RE.exec(svg)!.slice(1, 3), polygon: CLUSTER_POLYGON_RE.exec(svg)?.[1] };
}

describe('caller theme packageStyle', () => {
  it('sizes the node cluster as the skinparam does', () => {
    const viaSkinparam = drawn(`skinparam packageStyle node\n${BODY}`);
    const viaTheme = drawn(BODY, { packageStyle: 'node' });
    expect(viaTheme.size).toEqual(viaSkinparam.size);
    expect(viaTheme.polygon).toBe(viaSkinparam.polygon);
  });

  it('leaves the default folder alone without a theme', () => {
    expect(drawn(BODY).size).not.toEqual(drawn(`skinparam packageStyle node\n${BODY}`).size);
  });
});
