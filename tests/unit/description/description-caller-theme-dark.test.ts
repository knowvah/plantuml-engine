/**
 * dsq D4: a caller-themed `skinparam mode dark` description render stays unannotated (`index.ts#layoutSync`, #312), so
 * its links keep the pre-dsq theme expression whole, a caller's `descriptionCascadeArrowColor` included
 * (`renderer-edge.ts#edgeLineColor`). Without the dark mode a link draws its own arrow style, caller theme or not.
 */
import { describe, expect, it } from 'vitest';

import type { Theme } from '../../../src/core/theme.js';
import { renderSync, type RenderOptions } from '../../../src/index.js';

const CASCADE = '#0B0B0B';
/** A caller `Partial<Theme>` setting the one field, as `RenderOptions.theme` deep-merges it (the style-caller-theme cast). */
const CALLER_CASCADE: RenderOptions = {
  theme: { colors: { graph: { descriptionCascadeArrowColor: CASCADE } } } as unknown as Partial<Theme>,
};

function linkStroke(source: string, options: RenderOptions): string | undefined {
  const svg = renderSync(source, options);
  return /<path[^>]*d="M[^"]*"[^>]*style="[^"]*stroke:(#[0-9A-Fa-f]+)/.exec(svg)?.[1];
}

function sourceOf(dark: boolean): string {
  return [
    '@startuml',
    ...(dark ? ['skinparam mode dark'] : []),
    'component A',
    'component B',
    'A --> B',
    '@enduml',
  ].join('\n');
}

describe('description caller theme under skinparam mode dark (dsq D4)', () => {
  it("a caller's descriptionCascadeArrowColor reaches the unannotated dark links", () => {
    expect([linkStroke(sourceOf(true), {}), linkStroke(sourceOf(true), CALLER_CASCADE)]).toEqual(['#E7E7E7', CASCADE]);
  });

  it('an annotated link draws its own arrow style and ignores the caller field', () => {
    expect([linkStroke(sourceOf(false), {}), linkStroke(sourceOf(false), CALLER_CASCADE)]).toEqual([
      '#181818',
      '#181818',
    ]);
  });
});
