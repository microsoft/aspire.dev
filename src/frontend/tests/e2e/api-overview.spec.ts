import { expect, test } from '@playwright/test';
import { dismissCookieConsentIfVisible } from '@tests/e2e/helpers';

const overviewPath = '/reference/api/';

test.describe('API reference overview', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(overviewPath);
    await dismissCookieConsentIfVisible(page);
  });

  test('keeps the page title for assistive tech while the hero heading leads', async ({ page }) => {
    const title = page.locator('main h1#_top');
    await expect(title).toHaveText('API reference');
    await expect(title).toHaveCSS('position', 'absolute');
    await expect(page.getByRole('heading', { level: 1, name: 'API reference' })).toBeAttached();
    await expect(page.locator('#api-overview-heading')).toBeVisible();
  });

  test('lists the TypeScript, C#, and Go references in order with live counts', async ({ page }) => {
    const cards = page.locator('.api-lang-card');
    await expect(cards).toHaveCount(3);
    await expect(cards.locator('h3')).toHaveText(['TypeScript', 'C#', 'Go']);
    expect(await cards.evaluateAll((links) => links.map((link) => link.getAttribute('href')))).toEqual([
      '/reference/api/typescript/',
      '/reference/api/csharp/',
      '/reference/api/go/',
    ]);

    for (const value of await page.locator('.api-lang-stats dd').allTextContents()) {
      expect(Number(value.replace(/,/g, ''))).toBeGreaterThan(0);
    }
  });

  test('links the example path and agent features to pages that exist', async ({ page, request }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chromium', 'Link targets do not depend on the viewport.');
    const hrefs = await page
      .locator('.api-path a, .api-agent-features a')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
    expect(hrefs).toHaveLength(6);

    for (const href of hrefs) {
      const response = await request.get(href);
      expect(response.status(), href).toBe(200);
    }
  });

  test('uses the Reference topic sidebar with Overview selected', async ({ page }) => {
    await expect(page.locator('.topics-sidebar[data-topic-nav]')).toBeAttached();
    await expect(page.locator('.topics-sidebar[data-api-ref]')).toHaveCount(0);
    await expect(
      page.locator('.topics-sidebar a[href="/reference/api/"][aria-current="page"]')
    ).toBeAttached();
    const widths = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        sidebar: style.getPropertyValue('--sl-sidebar-width').trim(),
        standard: style.getPropertyValue('--aspire-sidebar-width').trim(),
      };
    });
    expect(widths.standard).not.toBe('');
    expect(widths.sidebar).toBe(widths.standard);
  });

  test('does not scroll horizontally', async ({ page }) => {
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      )
    ).toBeLessThanOrEqual(0);
  });
});

test('the API overview serves a Markdown companion', async ({ request }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'The response does not depend on the viewport.');
  const response = await request.get('/reference/api.md');
  expect(response.status()).toBe(200);
  const body = await response.text();
  expect(body).toContain('# API reference');
  expect(body).toContain('/reference/api/typescript.md');
});

test('the reference overview leads its API cards with the API overview', async ({ page }) => {
  await page.goto('/reference/overview/');
  const firstApiCard = page
    .locator('h2#api-reference')
    .locator('xpath=following::a[contains(@class, "bento-card")][1]');
  await expect(firstApiCard).toHaveAttribute('href', overviewPath);
});
