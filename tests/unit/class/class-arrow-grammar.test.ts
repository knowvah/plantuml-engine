/**
 * An arrow outside `CommandLinkClass`'s ARROW (`getRegexDecors1() ([-=.]+) ... getRegexDecors2()`, ported as
 * `class-link-type.ts#arrowGroupsOf`) fails the command's regex, so no class command takes the line and the jar builds
 * "Syntax Error?" at it (`PSystemCommandFactory.java:169-175`). The port's relationship and couple tokenizers are
 * wider; the commands now refuse those lines before creating anything.
 *
 * Each row is a jar error page (`tests/fixtures/class-arrow-grammar/`, `scripts/oracle-render.sh`); ours must be our
 * error page with the same text, the version footer aside (the 2026-10-10 error-page ruling, docs/svg-conformance.md).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { hasOurErrorBanner } from '../../helpers/our-error-banner.js';

const DIR = new URL('../../fixtures/class-arrow-grammar/', import.meta.url);

const read = (name: string, ext: string): string => readFileSync(new URL(`${name}.${ext}`, DIR), 'utf8');

/** The page's `<text>` values, without the footer the error-page ruling exempts. */
function pageText(svg: string): string[] {
  return (svg.match(/<text[^>]*>[^<]*<\/text>/g) ?? [])
    .map((t) => t.replace(/<[^>]+>/g, ''))
    .filter((t) => !/^(PlantUML|plantuml-engine) version/.test(t) && !t.startsWith('[From ') && t.trim() !== '');
}

describe("a relationship arrow outside CommandLinkClass's grammar", () => {
  for (const name of ['brace-head', 'circle-tail', 'couple-bad-arrow']) {
    it(`${name} refuses with the jar's syntax error`, () => {
      const ours = renderSync(read(name, 'puml'));
      const jar = read(name, 'svg');
      expect(hasOurErrorBanner(ours)).toBe(true);
      expect(pageText(ours)).toEqual(pageText(jar));
      expect(pageText(ours).at(-1)).toBe('Syntax Error? (Assumed diagram type: class)');
    });
  }
});
