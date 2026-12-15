/**
 * The behaviour upstream changed between `b066ee08c` and `1b659af4e`, held to the jar built at `1b659af4e`.
 *
 * `<area>__<name>` fixtures are upstream's own (`src/test/resources/vega`), with `!pragma layout smetana` removed where
 * they had it: their SVG is graphviz's. The rest are authored here for a branch upstream covers in Java tests only.
 *
 * `conformant/`: `compareSvg` finds no difference. `error/`: both draw an error page with the same message.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { renderSync } from '../../src/index.js';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import { buildEmojiAssetsStore } from '../../scripts/emoji-assets-store.js';
import { buildSpriteAssetsStore } from '../../scripts/sprite-assets-store.js';
import { fixtureIncludeStore } from '../helpers/fixture-include-store.js';
import { compareSvg } from '../oracle/svg-conformance/compare.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../fixtures/repin-1b659af4e');
const RE_TEXT = /<text[^>]*>([^<]*)<\/text>/g;

const assetStore = { ...buildSpriteAssetsStore(), ...buildEmojiAssetsStore() };
const includeStore = fixtureIncludeStore();

function names(group: string): string[] {
  return readdirSync(join(FIXTURES, group))
    .filter((f) => f.endsWith('.puml'))
    .map((f) => f.slice(0, -'.puml'.length));
}

function load(group: string, name: string): { ours: string; jar: string } {
  const read = (ext: string): string => readFileSync(join(FIXTURES, group, `${name}.${ext}`), 'utf-8');
  const measurer = new DeterministicMeasurer();
  const ours = renderSync(read('puml'), { measurer, assetStore, includeStore });
  return { ours, jar: read('svg') };
}

function messageOf(svg: string): string | undefined {
  return [...svg.matchAll(RE_TEXT)].at(-1)?.[1];
}

describe('behaviour new at upstream 1b659af4e', () => {
  it.each(names('conformant'))('%s draws what the jar draws', (name) => {
    const { ours, jar } = load('conformant', name);
    expect(compareSvg(ours, jar, 'deterministic').diffs).toEqual([]);
  });

  it.each(names('error'))('%s names the same error', (name) => {
    const { ours, jar } = load('error', name);
    expect(messageOf(ours)).toBe(messageOf(jar));
  });
});
