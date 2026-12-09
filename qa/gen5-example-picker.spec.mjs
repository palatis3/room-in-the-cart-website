import { expect, test } from '@playwright/test';

for (const [home, directory, receipts, food] of [
  ['/', '/features/', '/receipt-to-pantry/', '/iphone/food-inventory/'],
  ['/es/', '/es/funciones/', '/es/del-ticket-a-la-despensa/', '/es/iphone/inventario-de-alimentos/'],
]) {
  test('choose a specific iPhone workflow on mobile at ' + home, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(home + '#app-features');
    const scan = page.locator(`#app-features a[href="${directory}#review-receipt-photo"]`);
    await scan.press('Enter');
    const receipt = page.locator('#review-receipt-photo');
    await expect(receipt.locator('summary')).toBeInViewport();
    await expect(receipt).toHaveAttribute('open', '');
    await receipt.getByRole('link').press('Enter');
    await expect(page).toHaveURL(url => url.pathname === receipts);

    await page.goto(home + '#app-features');
    const update = page.locator(`#app-features a[href="${food}#talk-or-type"]`);
    const box = await update.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    await update.click();
    await expect(page).toHaveURL(url => url.pathname === food && url.hash === '#talk-or-type');
    await page.reload();
    await expect(page.locator('#talk-or-type')).toBeInViewport();
  });
}
