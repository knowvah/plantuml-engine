/**
 * cmde T9 (#272): a hidden description leaf keeps its image's `<!--entity X-->` comment and draws nothing else
 * (`SvekResult.java:84` draws it through `UHidden`; `AbstractUGraphic.java:199-202` writes a comment before the
 * hidden test at `:217`; `SvgGraphics.java:1197-1202` drops the empty group). #273's repro is the source.
 */
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';

const REPRO = '@startuml\ncomponent A\ncomponent B\ncomponent C\nA --> B\nhide @unlinked\n@enduml';

describe('hidden entity comment (#272)', () => {
  it('writes the hidden leaf comment where the visible leaves write theirs, and no group for it', () => {
    const svg = renderSync(REPRO);
    expect(svg.match(/<!--[^>]*-->/g)).toEqual([
      '<!--entity A-->',
      '<!--entity B-->',
      '<!--entity C-->',
      '<!--link A to B-->',
    ]);
    expect(svg).not.toContain('data-qualified-name="C"');
    expect(svg).toContain('data-qualified-name="A"');
  });
});
