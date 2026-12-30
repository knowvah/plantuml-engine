/**
 * A named `RenderOptions.theme` through the public API (ctc T2): config lines after every `@start` line, so the
 * document's own declarations win. The jar's renders of the same themes are `tests/fixtures/caller-theme/`.
 */
import { describe, expect, it, vi } from 'vitest';
import type { RenderOptions } from '../../src/index.js';
import { prepareIncludeStore, render, renderAll, renderSync, SecurityProfile } from '../../src/index.js';

const DARK_PAGE = 'background:#1B1B1B;';
const named = (theme: string): RenderOptions => ({ theme }) as RenderOptions;
const PAGE_COLOR = 'skinparam backgroundColor #123456';
const COLORED_PAGE = 'background:#123456;';
const uml = (...lines: string[]): string => ['@startuml', ...lines, '@enduml'].join('\n');

describe('a named theme', () => {
  it('leaves codeLine as it is without a theme', () => {
    const lineOf = (svg: string): string | undefined => /codeLine="(\d+)"/.exec(svg)?.[1];
    const source = uml('', 'class A', 'class B', 'A --> B');
    expect(lineOf(renderSync(source))).toBe('4');
    expect(lineOf(renderSync(source, named('dark')))).toBe('4');
    // A handwritten link is a `UPath` of the hand's own, and no code line comes with it
    // (`klimt/drawing/hand/UGraphicHandwritten.java:89-92`; `tests/fixtures/caller-theme/class.sketchy.svg` has none).
    expect(lineOf(renderSync(source, named('sketchy')))).toBeUndefined();
  });

  it("is under the document's own !theme", () => {
    // The theme's lines are no lines of the document, so only the written `skinparam` moves the class down a line.
    const sourceLine = (svg: string): string | undefined => /data-source-line="(\d+)"/.exec(svg)?.[1];
    const unnumbered = (svg: string): string => svg.replace(/ data-source-line="\d+"/g, '');
    const source = uml('!theme cerulean', 'class A');
    const dark = renderSync(source, named('dark'));
    const written = renderSync(uml('skinparam mode dark', '!theme cerulean', 'class A'));
    expect(unnumbered(dark)).toBe(unnumbered(written));
    expect([sourceLine(dark), sourceLine(written)]).toEqual(['2', '3']);
    expect(dark).not.toBe(renderSync(uml('class A'), named('dark')));
  });

  it('reaches each block of renderAll once', async () => {
    const onWarning = vi.fn();
    const pages = await renderAll(`${uml('A -> B')}\n${uml('class C')}`, { theme: 'dark', onWarning });
    expect(pages.map((svg) => svg.includes(DARK_PAGE))).toEqual([true, true]);
    expect(pages[0]).toBe(renderSync(uml('A -> B'), named('dark')));
    expect(onWarning).not.toHaveBeenCalled();
  });

  it('writes its lines into a block once', async () => {
    // A second `!theme` line would be the document's line 3, and the error page counts it.
    const [page] = await renderAll(uml('A -> B'), named('nosuch'));
    expect(page).toBe(renderSync(uml('A -> B'), named('nosuch')));
    expect(page!.match(/!theme nosuch/gu)).toHaveLength(1);
  });

  it('is fetched for every block of renderAll', async () => {
    const fetcher = vi.fn().mockResolvedValue(PAGE_COLOR);
    const pages = await renderAll(`${uml('A -> B')}\n${uml('class C')}`, { ...named('mine'), fetcher });
    expect(pages.map((svg) => svg.includes(COLORED_PAGE))).toEqual([true, true]);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('that cannot be fetched fails each block of renderAll, after one request', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('no such file'));
    const pages = await renderAll(`${uml('A -> B')}\n${uml('class C')}`, { ...named('mine'), fetcher });
    expect(pages.map((svg) => svg.includes('Cannot load theme mine'))).toEqual([true, true]);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("leaves a block's own failing include to that block", async () => {
    const fetcher = vi.fn((url: string) =>
      url.includes('theme') ? Promise.resolve(PAGE_COLOR) : Promise.reject(new Error('no such file')),
    );
    const source = `${uml('!include nosuch.puml')}\n${uml('class C')}`;
    const pages = await renderAll(source, { ...named('mine'), fetcher });
    expect(pages.map((svg) => svg.includes('no such file'))).toEqual([true, false]);
    expect(pages[1]).toContain(COLORED_PAGE);
  });

  it('draws the jar\'s "Cannot load theme" page for an unknown name', () => {
    expect(renderSync(uml('A -> B'), named('nosuch'))).toContain('Cannot load theme nosuch');
  });

  it('is fetched when it is not bundled, as a !theme line is', async () => {
    const fetcher = vi.fn().mockResolvedValue(PAGE_COLOR);
    const svg = await render(uml('A -> B'), { ...named('mine'), fetcher });
    expect(fetcher.mock.calls.map(([url]) => url as string)).toEqual(['puml-theme-mine.puml']);
    expect(svg).toContain(COLORED_PAGE);
  });

  it('is in the store prepareIncludeStore returns, for renderSync', async () => {
    const source = uml('A -> B');
    const options = { ...named('mine'), fetcher: vi.fn().mockResolvedValue(PAGE_COLOR) };
    const includeStore = await prepareIncludeStore(source, options);
    expect(renderSync(source, { ...options, includeStore })).toContain(COLORED_PAGE);
    expect(renderSync(source, options)).toContain('Cannot load theme mine');
  });
});

describe('a theme name with a url', () => {
  const source = uml('A -> B');

  it('is fetched where the profile allows it', async () => {
    const fetcher = vi.fn().mockResolvedValue(PAGE_COLOR);
    const svg = await render(source, { ...named('mine from https://example.com/a%20b'), fetcher });
    expect(fetcher.mock.calls.map(([url]) => url as string)).toEqual([
      'https://example.com/a%20b/puml-theme-mine.puml',
    ]);
    expect(svg).toContain(COLORED_PAGE);
  });

  it.each([
    ['a link-local address', 'http://169.254.169.254/latest', {}],
    ['a url off the allowlist', 'https://example.com/t', { securityProfile: SecurityProfile.ALLOWLIST }],
  ])('is not requested when the profile refuses it: %s', async (_name, url, profile) => {
    const fetcher = vi.fn().mockResolvedValue(PAGE_COLOR);
    const svg = await render(source, { ...named(`mine from ${url}`), fetcher, ...profile });
    expect(fetcher).not.toHaveBeenCalled();
    expect(svg).toContain(`Cannot load theme mine in ${url}`);
  });
});
