import {expect, test} from '@playwright/test';

for (const [home, previous] of [['/', '/grocery-list/'], ['/es/', '/es/lista-del-super/']]) {
  test('Back, Forward and explicit dismissal share one screenshot step on ' + home, async ({page}) => {
    await page.goto(previous);
    await page.goto(home + '#guides');
    const opener = page.locator('main a[data-zoom]').nth(1);
    await opener.scrollIntoViewIfNeeded();
    await opener.focus();
    const position = await page.evaluate(() => ({y:scrollY, count:history.length}));
    const viewer = page.locator('#screen-dialog');
    const zoom = viewer.locator('[data-toggle-zoom]');
    await opener.press('Enter');
    await expect(viewer).toBeVisible();
    const image = await viewer.locator('img').getAttribute('src');
    await zoom.click();
    await expect(zoom).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => history.length)).toBe(position.count + 1);
    await page.goBack();
    await expect(viewer).toBeHidden();
    await expect(opener).toBeFocused();
    expect(new URL(page.url()).hash).toBe('#guides');
    expect(Math.abs(await page.evaluate(() => scrollY) - position.y)).toBeLessThanOrEqual(2);
    await page.goForward();
    await expect(viewer).toBeVisible();
    await expect(viewer.locator('img')).toHaveAttribute('src', image);
    await expect(zoom).toHaveAttribute('aria-pressed', 'true');
    await viewer.locator('[data-close-zoom]').click();
    await expect(opener).toBeFocused();
    await expect(viewer).toBeHidden();
    await page.goBack();
    await expect(page).toHaveURL(url => url.pathname === previous);

    await page.goForward();
    const another = page.locator('main a[data-zoom]').first();
    await another.click();
    await expect(viewer).toBeVisible();
    await page.reload();
    await expect(viewer).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(another).toBeFocused();
    await expect(viewer).toBeHidden();
    await page.goBack();
    await expect(page).toHaveURL(url => url.pathname === previous);
  });

  test('a plain screenshot link opens the image when scripts are disabled on ' + home, async ({browser, baseURL}) => {
    const context = await browser.newContext({baseURL, javaScriptEnabled:false});
    try {
      const page = await context.newPage();
      await page.goto(home);
      const opener = page.locator('main a[data-zoom]').first();
      const url = await opener.getAttribute('href');
      await opener.click();
      await expect(page).toHaveURL(new URL(url, baseURL).href);
    } finally {
      await context.close();
    }
  });
}
