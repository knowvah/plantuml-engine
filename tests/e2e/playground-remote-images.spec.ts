import { test, expect } from '@playwright/test';

import { openWith, TEST_TIMEOUT_MS } from '../helpers/playground.js';

const CHECKBOX = 'Fetch remote images';
// Served by `page.route` below, so the test never touches the network.
const ICON_URL = 'https://images.example.test/icon.png';
// A valid 1x1 PNG.
const ICON_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const DIAGRAM = `@startuml\nrectangle "<img:${ICON_URL}>" as R\n@enduml`;
const CANNOT_DECODE = `(Cannot decode: ${ICON_URL})`;
// The renderer writes word gaps as no-break spaces.
const NBSP = /\u00a0/g;

test.describe('playground remote images', () => {
  test.setTimeout(TEST_TIMEOUT_MS);

  test('the checkbox swaps the "Cannot decode" text for the fetched image', async ({ page }) => {
    let fetches = 0;
    await page.route(ICON_URL, async (route) => {
      fetches += 1;
      await route.fulfill({
        status: 200,
        contentType: 'image/png',
        headers: { 'access-control-allow-origin': '*' },
        body: Buffer.from(ICON_PNG_BASE64, 'base64'),
      });
    });

    await openWith(page, DIAGRAM);
    const checkbox = page.getByRole('checkbox', { name: CHECKBOX });
    await expect(checkbox).not.toBeChecked();
    await expect(page.locator('.pu-svg svg image')).toHaveCount(0);
    const text = (await page.locator('.pu-svg svg').textContent()) ?? '';
    expect(text.replace(NBSP, ' ')).toContain(CANNOT_DECODE);
    expect(fetches).toBe(0);

    await checkbox.check();
    const image = page.locator('.pu-svg svg image');
    await expect(image).toHaveCount(1);
    await expect(image).toHaveAttribute('xlink:href', `data:image/png;base64,${ICON_PNG_BASE64}`);
    expect(fetches).toBe(1);

    await checkbox.uncheck();
    await expect(page.locator('.pu-svg svg image')).toHaveCount(0);
  });
});
