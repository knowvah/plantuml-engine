/** Merged styles of a source's own declarations, for the tests of core's query functions. */
import { currentStyleBuilderOf } from '../../src/core/document-back-color.js';
import { preprocess } from '../../src/core/preprocessor.js';
import type { PName } from '../../src/core/style/PName.js';
import type { StyleBuilder } from '../../src/core/style/StyleBuilder.js';
import type { StyledQuery } from '../../src/core/style/StyledQuery.js';

/** The style builder a document of `lines` ends with. */
export const builderOf = (...lines: readonly string[]): StyleBuilder =>
  currentStyleBuilderOf(preprocess(['@startuml', ...lines, '@enduml'].join('\n')));

/** {@link builderOf} one `<style>` block. */
export const styled = (...rules: readonly string[]): StyleBuilder => builderOf('<style>', ...rules, '</style>');

/** One value of a merged style, as text. */
export const read = (merged: StyledQuery | undefined, pname: PName): string | null | undefined =>
  merged?.style.value(pname).asString();
