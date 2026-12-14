// `!include <bundle/…>` in the docs playground (issue #172). Every asserted
// string was checked against the oracle jar's SVG for the same source
// (scripts/oracle-render.sh; plans/playground-stdlib/decision-journal.md, T1).
import { test, expect, type Page } from '@playwright/test';

import { AWS_V1_DIAGRAM } from '../helpers/aws-v1-diagram.js';
import { DOCS_SITE_URL } from '../helpers/docs-site.js';
import { FIRST_LOAD_TIMEOUT_MS, openWith, PLAYGROUND_URL, TEST_TIMEOUT_MS } from '../helpers/playground.js';

const RENDER_SYNC_GUARD = 'not supported in renderSync';
// Playground.vue's toolbar indicator (role="status").
const PENDING_TEXT = 'Loading stdlib…';

/** A `<text>` whose whole content is `label`. The error page echoes the source
 *  line (`Person(visitor, "Wanderer")`), so a substring match passes on it. */
function drawnLabel(page: Page, label: string) {
  const exact = new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
  return page.locator('.pu-svg svg text', { hasText: exact });
}

// Eager bundle, from @knowvah/plantuml-stdlib (decisions.md D1).
const C4_DIAGRAM = `@startuml
!include <C4/C4_Container>
Person(visitor, "Wanderer")
System(engine, "Lighthouse")
Rel(visitor, engine, "Uses")
@enduml`;

// Remote bundle, served from /stdlib/awslib14/ (D2). The awslib14 counterpart
// of the issue's repro: SimpleStorageService(e_alias, e_label, e_techn) is
// declared at assets/stdlib/awslib14/Storage/SimpleStorageService.puml:16.
const AWSLIB14_DIAGRAM = `@startuml
!include <awslib14/AWSCommon>
!include <awslib14/Storage/SimpleStorageService>
SimpleStorageService(site, "www.insecurity.co", "")
@enduml`;

// Archimate.puml names `themes/shared_style.puml` in its dead
// `!if ($ARCH_LOCAL)` branch; the include prefetch walk must not request it
// (knowvah/plantuml-engine#228).
const ARCHIMATE_DIAGRAM = `@startuml
!include <archimate/Archimate>
archimate #LightGreen "Competency" as SMC <<strategy-resource>>
@enduml`;
const ARCHIMATE_DEAD_INCLUDE = 'themes/shared_style.puml';
const ARCHIMATE_THEME_INCLUDE = '/shared_style.puml';

// Oracle: tests/fixtures/archimate-includes/oracle/theme-only.svg draws `B`
// for the same source.
const ARCHIMATE_THEME_DIAGRAM = `@startuml
!theme archimate-saturated from <archimate/themes>
rectangle B
@enduml`;

// The C4 chunk: `c4.js` on the dev server (packages/stdlib/generated/c4.js),
// `c4.<hash>.js` in a built site.
const C4_CHUNK = /\/c4(\.[\w-]+)?\.js(\?|$)/;

/** The path of every request `page` sends from here on. */
function recordRequests(page: Page): string[] {
  const requested: string[] = [];
  page.on('request', (request) => requested.push(new URL(request.url()).pathname));
  return requested;
}

test.describe('playground stdlib includes', () => {
  test.describe.configure({ timeout: TEST_TIMEOUT_MS });

  test('draws an eager bundle (C4)', async ({ page }) => {
    await openWith(page, C4_DIAGRAM);
    await expect(drawnLabel(page, 'Wanderer')).toHaveCount(1);
    await expect(drawnLabel(page, 'Lighthouse')).toHaveCount(1);
    await expect(page.locator('.pu-output')).not.toContainText(RENDER_SYNC_GUARD);
  });

  test('draws a remote bundle (awslib14)', async ({ page }) => {
    await openWith(page, AWSLIB14_DIAGRAM);
    await expect(drawnLabel(page, 'www.insecurity.co')).toHaveCount(1);
    await expect(page.locator('.pu-output')).not.toContainText(RENDER_SYNC_GUARD);
  });

  test('shows a pending state while a chunk loads', async ({ page }) => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(C4_CHUNK, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto(PLAYGROUND_URL);
    await page.waitForSelector('.pu-svg svg', { timeout: FIRST_LOAD_TIMEOUT_MS });
    await page.fill('.pu-input', C4_DIAGRAM);
    await expect(page.getByRole('status')).toHaveText(PENDING_TEXT);
    // The previous drawing stays up while the chunk loads.
    await expect(page.locator('.pu-svg svg')).toHaveCount(1);
    release();
    await expect(drawnLabel(page, 'Wanderer')).toHaveCount(1);
    await expect(page.getByRole('status')).toHaveCount(0);
  });

  test('reports a chunk that fails to load in the error pane', async ({ page }) => {
    await page.route(C4_CHUNK, (route) => route.abort());
    await openWith(page, C4_DIAGRAM);
    // The walk asks the registry for the lowercased name
    // (src/core/stdlib-content.ts, `bundlesFor`), and StdlibChunkLoadError
    // names the bundle exactly as requested.
    await expect(page.locator('.pu-error')).toContainText("Failed to load the 'c4' stdlib bundle");
  });

  test('draws the issue repro (legacy aws v1)', async ({ page }) => {
    await openWith(page, AWS_V1_DIAGRAM);
    await expect(drawnLabel(page, 'www.insecurity.co')).toHaveCount(1);
    await expect(drawnLabel(page, 'logs.insecurity.co')).toHaveCount(1);
  });

  // stdlib-aws holds two bundles under different licences: awslib14's artwork
  // is CC BY-ND 2.0 and aws v1 is MIT (plans/stdlib-aws-v1/decisions.md D5).
  for (const { bundle, own, other } of [
    { bundle: 'aws', own: 'Copyright (c) 2015 Chris Passarello', other: 'Creative Commons' },
    { bundle: 'awslib14', own: 'Creative Commons Attribution-NoDerivs 2.0', other: 'Chris Passarello' },
  ]) {
    test(`serves the ${bundle} bundle with its own licence`, async ({ request }) => {
      const license = await request.get(`${DOCS_SITE_URL}/stdlib/${bundle}/LICENSE`);
      expect(license.status()).toBe(200);
      expect(await license.text()).toContain(own);
      expect(await license.text()).not.toContain(other);

      const index = await request.get(`${DOCS_SITE_URL}/stdlib/${bundle}/LICENSES.md`);
      expect(index.status()).toBe(200);
      expect(await index.text()).toContain('# Licenses — @knowvah/plantuml-stdlib-aws');
    });
  }

  test('draws an archimate bundle diagram', async ({ page }) => {
    const requested = recordRequests(page);
    await openWith(page, ARCHIMATE_DIAGRAM);
    await expect(drawnLabel(page, 'Competency')).toHaveCount(1);
    expect(requested.filter((path) => path.endsWith(ARCHIMATE_DEAD_INCLUDE))).toEqual([]);
  });

  // A theme body resolves beside the diagram, so its relative include is
  // requested once, and the theme's dead branch tolerates the miss.
  test('draws a diagram with an archimate theme', async ({ page }) => {
    const requested = recordRequests(page);
    await openWith(page, ARCHIMATE_THEME_DIAGRAM);
    await expect(drawnLabel(page, 'B')).toHaveCount(1);
    expect(requested.filter((path) => path.endsWith(ARCHIMATE_THEME_INCLUDE))).toHaveLength(1);
  });
});
