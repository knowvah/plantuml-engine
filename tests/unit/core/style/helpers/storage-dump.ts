/**
 * Reads a port `StyleBuilder`'s index back into the jar dump shape, and expands the compact
 * `../fixtures/style-parser-storage.json` cases into the full index the jar dumped.
 *
 * Every case is dumped by `../fixtures/probe/run.sh <case>.puml`: the oracle jar's final
 * `MindMapDiagram.getCurrentStyleBuilder()` index (`StyleIndex#getAllStyles`, load order).
 * `corpus-<slug>` cases are `test-results/dot-cache/mindmap/<slug>/in.puml` verbatim (every corpus
 * mindmap with a `<style>` block and no skinparam/`!theme`/`skin` line); `authored-*` cases were
 * written for parser branches the corpus lacks.
 *
 * A `<style>` block folds into the skin's entries in place and appends new queries
 * (StyleIndex.java:154-169), so a case is stored either `full`, or as its `length` plus the
 * entries that differ, by position, from `plantuml-skin-storage.json` (the dump of
 * `plantuml.skin` alone).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { StyleBuilder } from '../../../../../src/core/style/StyleBuilder.js';
import type { StyleIndex } from '../../../../../src/core/style/StyleIndex.js';
import { dumpStyle, skinStorageDump, type DumpedStyle } from './style-fixture.js';

interface FullCase {
  readonly source: string;
  readonly full: readonly DumpedStyle[];
}

interface DeltaCase {
  readonly source: string;
  readonly length: number;
  readonly changed: Readonly<Record<string, DumpedStyle>>;
}

type StorageCase = FullCase | DeltaCase;

export interface JarStorageCase {
  readonly name: string;
  readonly source: string;
  readonly storage: readonly DumpedStyle[];
}

function expand(c: StorageCase): readonly DumpedStyle[] {
  if ('full' in c) return c.full;
  const base = skinStorageDump();
  const result: DumpedStyle[] = [];
  for (let i = 0; i < c.length; i++) {
    const style = c.changed[String(i)] ?? base[i];
    if (style === undefined) throw new Error(`case [${i}] has no base style`);
    result.push(style);
  }
  return result;
}

/** Every jar-dumped case, expanded. */
export function jarStorageCases(): readonly JarStorageCase[] {
  const url = new URL('../fixtures/style-parser-storage.json', import.meta.url);
  const raw = JSON.parse(readFileSync(fileURLToPath(url), 'utf8')) as Record<string, StorageCase>;
  return Object.entries(raw).map(([name, c]) => ({ name, source: c.source, storage: expand(c) }));
}

/** The builder's private `index` (StyleBuilder.java:52), dumped in load order. */
export function dumpStorage(builder: StyleBuilder): readonly DumpedStyle[] {
  const index = (builder as unknown as { readonly index: StyleIndex }).index;
  return index.getAllStyles().map(dumpStyle);
}
