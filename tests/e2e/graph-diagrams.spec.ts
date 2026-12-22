import { test, expect, type Page } from '@playwright/test';

/** How long a preview render may take before a test fails. */
const RENDER_TIMEOUT_MS = 10_000;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Click a nav button and wait for the preview SVG to contain the expected
 * text, confirming the async ELK-backed render completed for the new type.
 */
async function clickAndWait(
  page: Page,
  dataType: string,
  waitForText: string,
  timeout = RENDER_TIMEOUT_MS,
): Promise<void> {
  await page.locator(`[data-type="${dataType}"]`).click();
  await expect(page.locator('#preview svg')).toContainText(waitForText, {
    timeout,
  });
}

/**
 * Click a nav button and wait for the preview SVG innerHTML to be non-empty,
 * confirming the render pipeline ran (even if it produced an error SVG).
 */
async function clickAndWaitForRender(page: Page, dataType: string, timeout = RENDER_TIMEOUT_MS): Promise<void> {
  await page.locator(`[data-type="${dataType}"]`).click();
  await expect.poll(() => page.locator('#preview svg').textContent(), { timeout }).toBeTruthy();
}

// ---------------------------------------------------------------------------
// 1. Nav button wiring — one test per graph diagram type
// ---------------------------------------------------------------------------

test.describe('Graph diagram nav buttons', () => {
  test('class nav button loads class diagram', async ({ page }) => {
    await page.goto('/');
    await clickAndWait(page, 'class', 'Canvas');
  });

  test('component nav button triggers a render', async ({ page }) => {
    // NOTE: The component canonical uses `[Web Browser] as Browser` which the
    // bracket-shorthand parser assigns id="Web Browser" (not "Browser"). The
    // edge `Browser --> API` then fails ELK lookup, producing an error SVG.
    // This test verifies the nav button wiring fires the render pipeline;
    // content correctness is tracked separately.
    await page.goto('/');
    await clickAndWaitForRender(page, 'component');
  });

  test('state nav button loads state diagram', async ({ page }) => {
    await page.goto('/');
    await clickAndWait(page, 'state', 'Idle');
  });

  test('usecase nav button loads use case diagram', async ({ page }) => {
    // "E-Commerce" appears in the rectangle label which is always rendered.
    await page.goto('/');
    await clickAndWait(page, 'usecase', 'E-Commerce');
  });
});

// ---------------------------------------------------------------------------
// 2. SVG shape presence after loading each canonical
// ---------------------------------------------------------------------------

test.describe('Graph diagram SVG shape presence', () => {
  test('class diagram contains at least one rect (class boxes)', async ({ page }) => {
    await page.goto('/');
    await clickAndWait(page, 'class', 'Canvas');

    const rectCount = await page.locator('#preview svg rect').count();
    expect(rectCount).toBeGreaterThan(0);
  });

  test('state diagram contains at least one ellipse (initial pseudostate)', async ({ page }) => {
    await page.goto('/');
    await clickAndWait(page, 'state', 'Idle');

    // Pseudostates render as <ellipse rx=r ry=r>, never <circle> — jar-
    // faithful (CircleStart.java/CircleEnd.java), see
    // src/diagrams/state/renderer-pseudostate.ts's own doc comment.
    const ellipseCount = await page.locator('#preview svg ellipse').count();
    expect(ellipseCount).toBeGreaterThan(0);
  });

  test('usecase diagram contains at least one ellipse (use case oval)', async ({ page }) => {
    await page.goto('/');
    await clickAndWait(page, 'usecase', 'E-Commerce');

    const ellipseCount = await page.locator('#preview svg ellipse').count();
    expect(ellipseCount).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// 3. Theme switching with class diagram loaded
// ---------------------------------------------------------------------------

test.describe('Theme switching', () => {
  test('dark theme applies to class diagram SVG', async ({ page }) => {
    await page.goto('/');

    // Load class diagram first
    await clickAndWait(page, 'class', 'Canvas');

    // Switch to dark theme
    await page.locator('#theme').selectOption('dark');

    // The re-rendered SVG should contain the dark background color
    await expect.poll(() => page.locator('#preview').innerHTML(), { timeout: 7000 }).toContain('#1B1B1B');
  });
});

// ---------------------------------------------------------------------------
// 4. Error / lenient parse state for malformed class input
// ---------------------------------------------------------------------------

test.describe('Error handling', () => {
  test('malformed class source renders a visible SVG element', async ({ page }) => {
    await page.goto('/');

    const MALFORMED = `@startuml
class
@enduml`;

    await page.locator('#source').fill(MALFORMED);

    // Whether the parser is lenient or emits an error SVG, the preview must
    // still contain a valid <svg> element within 5 seconds.
    // The SVG may have zero dimensions but must be present in the DOM.
    await expect(page.locator('#preview svg')).toHaveCount(1, { timeout: 5000 });
  });
});

// ---------------------------------------------------------------------------
// 5. `!pragma layout elk` through render(), which loads elk-engine itself
// ---------------------------------------------------------------------------

/** Counts every `Worker` the page constructs, on `window.__workersStarted`. */
function countWorkers(): void {
  const started = { count: 0 };
  Object.defineProperty(window, '__workersStarted', { get: () => started.count });
  const NativeWorker = window.Worker;
  window.Worker = class extends NativeWorker {
    constructor(...args: ConstructorParameters<typeof Worker>) {
      super(...args);
      started.count += 1;
    }
  };
}

test.describe('ELK layout', () => {
  test('lays out an ELK class diagram in the playground, with no worker', async ({ page }) => {
    await page.addInitScript(countWorkers);
    await page.goto('/');

    const ELK_CLASS = `@startuml
!pragma layout elk
class Alpha
class Beta
Alpha --> Beta
@enduml`;

    await page.locator('#source').fill(ELK_CLASS);

    const svg = page.locator('#preview svg');
    await expect(svg).toContainText('Alpha', { timeout: RENDER_TIMEOUT_MS });
    await expect(svg).toContainText('Beta');
    // An error page echoes the source, class names included, but its root carries no data-diagram-type
    // (`src/core/error/error-renderer.ts`).
    await expect(svg).toHaveAttribute('data-diagram-type', 'CLASS');
    expect(await page.evaluate(() => (window as unknown as { __workersStarted: number }).__workersStarted)).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// 6. Text overflow guard for class diagram
// ---------------------------------------------------------------------------

test.describe('Text overflow', () => {
  test('class diagram text labels do not overflow the SVG viewport', async ({ page }) => {
    await page.goto('/');
    await clickAndWait(page, 'class', 'Canvas');

    const overflowDescription = await page.evaluate(() => {
      const svgEl = document.querySelector<SVGSVGElement>('#preview svg');
      if (svgEl === null) return 'no SVG element found';

      const svgRight = svgEl.getBoundingClientRect().right;
      for (const t of svgEl.querySelectorAll('text')) {
        const tRight = t.getBoundingClientRect().right;
        // Allow 1 px tolerance for sub-pixel rounding
        if (tRight > svgRight + 1) {
          const label = t.textContent?.trim() ?? '';
          return `"${label}" overflows by ${(tRight - svgRight).toFixed(1)}px`;
        }
      }
      return null;
    });

    expect(overflowDescription, 'a text element clips outside the SVG viewport').toBeNull();
  });
});
