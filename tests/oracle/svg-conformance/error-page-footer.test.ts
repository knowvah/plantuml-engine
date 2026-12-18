import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { fullDescription } from '../../../src/core/version.js';
import { compareSvg } from './compare.js';
import {
  FOOTER_FROM,
  FOOTER_VERSION,
  WIDTH_PATHS,
  errorPageFooter,
  footerPaths,
  isJarVersionText,
  nonFooterDiffs,
  versionWidthRefusal,
} from './error-page-footer.js';
import { normalizeSvg } from './normalize.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const OCB_LONG = readFileSync(join(HERE, '../../fixtures/class-oneline-body/ocb-long.svg'), 'utf8');

/** The jar fixtures' version text: the oracle jar is built with its version placeholders unfilled. */
const JAR_VERSION = 'PlantUML version $version$ / $git.commit.id$ [Unknown compile time]';
const OURS_VERSION = fullDescription();
/** The version line's `textLength` on the `ocb-long` pages. */
const JAR_VERSION_LENGTH = 371.25;
const OURS_VERSION_LENGTH = 345.975;
/** Every line's `x`: the page's left margin (`PSystemError.java:134`). */
const LEFT = 5;
/** The longest `textLength` at `LEFT` that stays within a version block: its own plus its right margin 2 (`:128`). */
const tieLength = (versionLength: number): number => versionLength + 2;
const JAR_PAGE_WIDTH = 384;
const OURS_PAGE_WIDTH = 358;

interface PageShape {
  readonly version: string;
  readonly versionLength: number;
  readonly width: number;
  readonly viewBoxWidth?: number;
  readonly extra?: string;
}

/** A minimal error page: the version line, the `[From ` box behind its rect, and a body text. */
function page({ version, versionLength, width, viewBoxWidth = width, extra = '' }: PageShape): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}px" height="106px" ` +
    `viewBox="0 0 ${String(viewBoxWidth)} 106"><g>` +
    `<text x="${String(LEFT)}" y="17" textLength="${String(versionLength)}">${version}</text>` +
    '<rect x="5" y="25" width="184.613" height="20"/>' +
    `<text x="6" y="40" textLength="182.613">${FOOTER_FROM}in.puml (line 2) ]</text>` +
    `<text x="${String(LEFT)}" y="60" textLength="290.25">body line</text>` +
    `${extra}</g></svg>`
  );
}

const jarPage = (shape: Partial<PageShape> = {}): string =>
  page({ version: JAR_VERSION, versionLength: JAR_VERSION_LENGTH, width: JAR_PAGE_WIDTH, ...shape });
const oursPage = (shape: Partial<PageShape> = {}): string =>
  page({ version: OURS_VERSION, versionLength: OURS_VERSION_LENGTH, width: OURS_PAGE_WIDTH, ...shape });
const bodyText = (textLength: number, text = 'body'): string =>
  `<text x="${String(LEFT)}" y="80" textLength="${String(textLength)}">${text}</text>`;

const JAR = jarPage();
const OURS = oursPage();
const IMAGE = '<image x="0" y="0" width="1" height="1"/>';

const jarRefusal = (svg: string): string | undefined => versionWidthRefusal(normalizeSvg(svg), isJarVersionText);
const jarFooterPaths = (svg: string): string[] => footerPaths(normalizeSvg(svg));

describe('footer constants', () => {
  it('names the version line and the source box by their prefixes', () => {
    expect(FOOTER_VERSION).toBe('PlantUML version');
    expect(FOOTER_FROM).toBe('[From ');
  });

  it('exempts only the width axis', () => {
    expect(WIDTH_PATHS).toEqual(['svg/@width', 'svg/@viewBox[2]']);
  });
});

describe('footerPaths', () => {
  it('finds the jar ocb-long footer: version text, [From text, and the rect behind it', () => {
    expect(jarFooterPaths(OCB_LONG)).toEqual(['svg/g[1]/text[1]', 'svg/g[1]/text[2]', 'svg/g[1]/rect[1]']);
  });

  it('finds nothing on a page without a footer', () => {
    expect(jarFooterPaths('<svg><g><text x="1">hello</text></g></svg>')).toEqual([]);
  });

  it('takes only the text when no rect precedes the [From text', () => {
    expect(jarFooterPaths('<svg><g><text x="6">[From in.puml (line 2) ]</text></g></svg>')).toEqual([
      'svg/g[1]/text[1]',
    ]);
  });

  it('takes the last rect before the [From text, not an earlier or a later one', () => {
    const rects = '<svg><g><rect/><rect/><text>[From in.puml (line 2) ]</text><rect/></g></svg>';
    expect(jarFooterPaths(rects)).toEqual(['svg/g[1]/text[1]', 'svg/g[1]/rect[2]']);
  });
});

describe('versionWidthRefusal', () => {
  it('is undefined when the version block (text + right margin 2) is the widest block', () => {
    expect(jarRefusal(JAR)).toBeUndefined();
    expect(jarRefusal(OCB_LONG)).toBeUndefined();
  });

  it('is undefined when the version edge ties the widest other block', () => {
    expect(jarRefusal(jarPage({ extra: bodyText(tieLength(JAR_VERSION_LENGTH)) }))).toBeUndefined();
  });

  it('refuses when a body text reaches past the version edge', () => {
    expect(jarRefusal(jarPage({ extra: bodyText(tieLength(JAR_VERSION_LENGTH) + 0.01) }))).toBe(
      'a block reaches 378.26, past the version block at 378.25',
    );
  });

  it('refuses when a rect reaches past the version edge', () => {
    expect(jarRefusal(jarPage({ extra: '<rect x="0" y="0" width="400" height="10"/>' }))).toBe(
      'a block reaches 400, past the version block at 378.25',
    );
  });

  it('counts a text with no textLength by its x alone, and one with no x from 0', () => {
    expect(jarRefusal(jarPage({ extra: '<text x="380" y="80">x</text>' }))).toBe(
      'a block reaches 380, past the version block at 378.25',
    );
    expect(jarRefusal(jarPage({ extra: '<text y="80" textLength="379">x</text>' }))).toBe(
      'a block reaches 379, past the version block at 378.25',
    );
  });

  it('refuses when an edge is not a number', () => {
    expect(jarRefusal(jarPage({ extra: '<text x="5" textLength="wide">x</text>' }))).toBe(
      'a block reaches NaN, past the version block at 378.25',
    );
  });

  it.each([
    ['image', IMAGE],
    ['path', '<path d="M0,0"/>'],
    ['polygon', '<polygon points="0,0 1,1"/>'],
  ])('refuses a page that draws an <%s> (banner or Welcome logo)', (tag, shape) => {
    expect(jarRefusal(jarPage({ extra: shape }))).toBe(`the page draws <${tag}>`);
  });

  it('refuses when no version text is found', () => {
    expect(versionWidthRefusal(normalizeSvg(JAR), (t) => t === OURS_VERSION)).toBe('no version line was found');
  });

  it('measures the last of two version texts', () => {
    const echoed = jarPage({ extra: bodyText(100, `${FOOTER_VERSION} 1`) });
    expect(jarRefusal(echoed)).toBe('a block reaches 295.25, past the version block at 107');
  });

  it('refuses when the page width does not follow the version edge', () => {
    const right = 'the version block and the page margin 5 end at 383.25';
    expect(jarRefusal(jarPage({ width: 385 }))).toBe(`the page is 385 wide (viewBox 385), but ${right}`);
    expect(jarRefusal(jarPage({ width: 383 }))).toBe(`the page is 383 wide (viewBox 383), but ${right}`);
    expect(jarRefusal(jarPage({ viewBoxWidth: 390 }))).toBe(`the page is 384 wide (viewBox 390), but ${right}`);
  });
});

describe('errorPageFooter', () => {
  it('exempts the footer elements and anything under them', () => {
    const { exempts } = errorPageFooter(OURS, JAR);
    expect(exempts('svg/g[1]/text[1]')).toBe(true);
    expect(exempts('svg/g[1]/text[1]/@textLength')).toBe(true);
    expect(exempts('svg/g[1]/text[2]')).toBe(true);
    expect(exempts('svg/g[1]/rect[1]/@width')).toBe(true);
  });

  it('does not treat a sibling with a longer index as under a footer path', () => {
    expect(errorPageFooter(OURS, JAR).exempts('svg/g[1]/text[10]')).toBe(false);
  });

  it('exempts the width axis, never the height axis, when the version line is widest on both pages', () => {
    const { exempts, widthRefusal } = errorPageFooter(OURS, JAR);
    expect(widthRefusal).toBeUndefined();
    expect(exempts('svg/@width')).toBe(true);
    expect(exempts('svg/@viewBox[2]')).toBe(true);
    expect(exempts('svg/@height')).toBe(false);
    expect(exempts('svg/@viewBox[3]')).toBe(false);
  });

  it('does not exempt the width when a body text on ours outreaches our version edge (ocr-desc-map-dup shape)', () => {
    const { exempts, widthRefusal } = errorPageFooter(oursPage({ width: 383, extra: bodyText(372.925) }), JAR);
    expect(widthRefusal).toBe('our page: a block reaches 377.925, past the version block at 352.975');
    expect(exempts('svg/@width')).toBe(false);
    expect(exempts('svg/@viewBox[2]')).toBe(false);
  });

  it('does not exempt the width when the jar page draws an image (Welcome logo shape)', () => {
    const { exempts, widthRefusal } = errorPageFooter(OURS, jarPage({ extra: IMAGE }));
    expect(widthRefusal).toBe("the jar's page: the page draws <image>");
    expect(exempts('svg/@width')).toBe(false);
  });

  it('does not exempt the width when ours prints the jar version text instead of fullDescription()', () => {
    const { exempts, widthRefusal } = errorPageFooter(JAR, JAR);
    expect(widthRefusal).toBe('our page: no version line was found');
    expect(exempts('svg/@width')).toBe(false);
  });

  it('exempts nothing when the jar page has no footer', () => {
    const { exempts } = errorPageFooter(OURS, '<svg><g><text x="1">hello</text></g></svg>');
    expect(exempts('svg/g[1]/text[1]')).toBe(false);
    expect(exempts('svg/@width')).toBe(false);
  });

  it('never exempts a body text or a rect after the footer box', () => {
    const { exempts } = errorPageFooter(OURS, jarPage({ extra: '<rect x="5" y="80" width="9" height="9"/>' }));
    expect(exempts('svg/g[1]/text[3]')).toBe(false);
    expect(exempts('svg/g[1]/rect[2]')).toBe(false);
  });

  it('names the page that is not parseable', () => {
    const bad = '<svg><g><text>hi</g></svg>';
    expect(() => errorPageFooter(bad, JAR)).toThrow('our error page is not parseable SVG');
    expect(() => errorPageFooter(OURS, bad)).toThrow("the jar's error page is not parseable SVG");
  });
});

describe('nonFooterDiffs', () => {
  it('drops every diff a version line and its page width make, by the paths compareSvg names', () => {
    const paths = compareSvg(OURS, JAR, 'svg').diffs.map((d) => d.path);
    expect(paths).toEqual(expect.arrayContaining([...WIDTH_PATHS]));
    expect(nonFooterDiffs(OURS, JAR)).toEqual([]);
  });

  it('keeps a width diff that is not exempt, with the reason', () => {
    const kept = nonFooterDiffs(oursPage({ width: 370 }), JAR);
    const reason =
      'width not exempt: our page: the page is 370 wide (viewBox 370), but the version block and the page margin 5 end ' +
      'at 357.975';
    expect(kept).toHaveLength(WIDTH_PATHS.length);
    for (const diff of kept) expect(diff).toContain(reason);
  });

  it('keeps a height diff without a width reason', () => {
    const tall = OURS.replace('height="106px"', 'height="120px"');
    const kept = nonFooterDiffs(tall, JAR);
    expect(kept).toHaveLength(1);
    expect(kept[0]).toContain('svg/@height');
    expect(kept[0]).not.toContain('width not exempt');
  });
});
