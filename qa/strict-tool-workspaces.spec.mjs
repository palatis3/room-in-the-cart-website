import {expect, test} from '@playwright/test';

for (const [locale, path] of [
  ['en-US', '/tools/grocery-cost-estimator/'],
  ['es-MX', '/es/herramientas/calcular-gasto-del-super/'],
]) {
  test('keeps the editable subtotal and its breakdown together on phones in ' + locale, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.goto(path + '#trip-estimator');
    const jump = page.locator('.te-entry-total');
    await expect(jump).toBeInViewport({ratio:1});
    await page.locator('[data-trip-row] [data-price]').first().fill('17.63');
    const subtotal = await page.locator('#trip-total [data-subtotal]').innerText();
    await expect(jump.locator('strong')).toHaveText(subtotal);
    await jump.focus();
    await jump.press('Enter');
    await expect(page.locator('#trip-summary-heading')).toBeFocused();
    await expect(page.locator('#trip-total [data-subtotal]')).toBeInViewport();

    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.setViewportSize({width:320, height:568});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await jump.scrollIntoViewIfNeeded();
    await expect(jump).toBeInViewport({ratio:1});
    await expect(jump.locator('[data-subtotal-example]')).toContainText(
      locale === 'es-MX' ? /Ejemplos incluidos.*MXN/ : /Examples included.*USD/
    );
    const header = await page.locator('.site-header').boundingBox();
    const label = await jump.locator('[data-cost-label]').boundingBox();
    expect(label.y).toBeGreaterThanOrEqual(header.y + header.height - 1);

    await page.setViewportSize({width:1280, height:900});
    await expect(jump).toBeHidden();
    await page.emulateMedia({media:'print'});
    await expect(page.locator('.te-result-link')).toBeHidden();
    await expect(page.locator('#trip-total [data-subtotal]')).toHaveText(subtotal);
    await expect(page.locator('#trip-total')).toBeVisible();
  });
}
