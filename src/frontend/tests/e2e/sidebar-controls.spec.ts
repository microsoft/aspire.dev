import { expect, test, type Page } from '@playwright/test';
import { dismissCookieConsentIfVisible } from './helpers';

async function openSidebar(page: Page, path: string) {
  await page.goto(path);
  await dismissCookieConsentIfVisible(page);
  const menu = page.locator('starlight-menu-button button');
  if (await menu.isVisible()) await menu.click();
  return page.locator('#starlight__sidebar');
}

// The tree scrolls in `.sidebar-scroll` beside the static footer on wider
// viewports and in the whole pane on phones.
async function treeScroller(page: Page) {
  const inner = page.locator('#starlight__sidebar .topics-sidebar > .sidebar-scroll');
  const scrolls = await inner.evaluate((el) => getComputedStyle(el).overflowY !== 'visible');
  return scrolls ? inner : page.locator('#starlight__sidebar');
}

test.describe('sidebar controls', () => {
  test('expand/collapse all toggles every group and tracks manual changes', async ({ page }) => {
    const sidebar = await openSidebar(page, '/integrations/');
    const toggle = sidebar.locator('.sidebar-toggle-all');
    const groups = sidebar.locator('sl-sidebar-state-persist details');

    await expect(toggle).toHaveAttribute('aria-label', 'Expand all');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-label', 'Collapse all');
    expect(
      await groups.evaluateAll((all) => all.every((d) => (d as HTMLDetailsElement).open))
    ).toBe(true);

    await groups.first().locator(':scope > summary').click();
    await expect(toggle).toHaveAttribute('aria-label', 'Expand all');

    await toggle.click();
    await toggle.click();
    expect(await groups.evaluateAll((all) => all.some((d) => (d as HTMLDetailsElement).open))).toBe(
      false
    );
    await expect(toggle).toHaveAttribute('aria-label', 'Expand all');
  });

  test('filter row stays pinned while long lists scroll and labels wrap', async ({ page }) => {
    const sidebar = await openSidebar(page, '/integrations/');
    await sidebar.locator('.sidebar-toggle-all').click();
    const scroller = await treeScroller(page);
    await scroller.evaluate((el) => (el.scrollTop = 1500));

    const row = sidebar.locator('.sidebar-filter-row');
    await expect
      .poll(async () => {
        const [rowBox, scrollerBox] = await Promise.all([row.boundingBox(), scroller.boundingBox()]);
        return Math.round((rowBox?.y ?? -1) - (scrollerBox?.y ?? 0));
      })
      .toBe(0);

    const [rowColor, paneColor] = await Promise.all([
      row.evaluate((el) => getComputedStyle(el).backgroundColor),
      sidebar.evaluate((el) => getComputedStyle(el).backgroundColor),
    ]);
    expect(rowColor).toBe(paneColor);
    expect(await sidebar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });

  test('badged entries wrap instead of overflowing the sidebar', async ({ page }) => {
    const sidebar = await openSidebar(page, '/extensibility/typescript-hosting-integrations/');
    const badged = sidebar.locator('a[aria-current="page"]:has(> .sl-badge)');
    await expect(badged).toBeVisible();
    const [link, pane] = await Promise.all([badged.boundingBox(), sidebar.boundingBox()]);
    expect((link?.x ?? 0) + (link?.width ?? 0)).toBeLessThanOrEqual(
      (pane?.x ?? 0) + (pane?.width ?? 0)
    );
    expect(await sidebar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });

  test('sidebar footer stays pinned while the page list scrolls', async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-chromium',
      'Persistent sidebar toggle is desktop-only'
    );
    await page.setViewportSize({ width: 1800, height: 900 });
    const sidebar = await openSidebar(page, '/integrations/');
    const bottom = (selector: string) =>
      page.locator(selector).evaluate((el) => Math.round(el.getBoundingClientRect().bottom));
    await sidebar.locator('.sidebar-toggle-all').click();
    const before = await bottom('#sidebar-toggle');
    const scroller = await treeScroller(page);
    await scroller.evaluate((el) => (el.scrollTop = 1500));
    await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    await expect.poll(() => bottom('#sidebar-toggle')).toBe(before);
    expect(before).toBeGreaterThan(900 - 80);  });

  for (const [name, path] of [
    ['topic', '/get-started/first-app/'],
    ['API', '/reference/api/csharp/aspire.hosting.kubernetes/'],
  ] as const) {
    test(`${name} sidebar scrolls its menu and then the page`, async ({
      page,
    }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop-chromium', 'Persistent sidebar is desktop-only');
      const sidebar = await openSidebar(page, path);
      const scroller = await treeScroller(page);
      if (name === 'API') {
        await expect(sidebar.locator('[data-api-sidebar-tree-state="loaded"]')).toBeAttached();
      }
      await sidebar.locator('.sidebar-toggle-all').click();
      await expect
        .poll(() => scroller.evaluate((el) => el.scrollHeight - el.clientHeight))
        .toBeGreaterThan(300);
      await scroller.evaluate((el) => (el.scrollTop = 0));
      await page.evaluate(() => window.scrollTo(0, 0));
      await scroller.hover();
      await page.mouse.wheel(0, 300);
      await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);

      await scroller.evaluate((el) => (el.scrollTop = el.scrollHeight));
      await page.mouse.wheel(0, 600);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

      await sidebar.locator('#sidebar-toggle').click();
      await expect(sidebar.locator('#sidebar-toggle')).toHaveAttribute('aria-expanded', 'false');
      await page.evaluate(() => window.scrollTo(0, 0));
      await sidebar.locator('.starlight-sidebar-topics').hover();
      await page.mouse.wheel(0, 600);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    });
  }
});

test.describe('tooltips', () => {
  test('auto-dismiss after touch input even while :hover sticks', async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-chromium',
      'Needs a hover-capable pointer to pin :hover'
    );
    const sidebar = await openSidebar(page, '/integrations/');
    // Touch browsers keep :hover on the tapped element; reproduce that by marking the last pointer
    // as touch and leaving the mouse parked over the trigger.
    await page.evaluate(() =>
      document.dispatchEvent(
        new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true })
      )
    );
    await sidebar.locator('.sidebar-toggle-all').hover();
    await expect(page.locator('.tippy-box')).toBeVisible();
    await expect(page.locator('.tippy-box')).toHaveCount(0, { timeout: 3000 });
  });
});
