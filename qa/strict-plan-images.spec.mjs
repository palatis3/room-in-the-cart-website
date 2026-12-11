import {test, expect} from '@playwright/test';

for (const [locale,free,household] of [
  ['en-US','/free/','/household/'],
  ['es-MX','/es/plan-gratis/','/es/plan-hogar/'],
]) {
  test('the Plans entry shows the right comparison and the milk example is reversible in ' + locale, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(free + '#compare-plans');
    await page.evaluate(() => document.fonts.ready);
    const pair = page.locator('.plan-picks');
    const personal = pair.locator('.plan-pick-free');
    const paid = pair.locator('.plan-pick-paid');
    const invitation = pair.locator('.plan-invite');
    await expect(personal.locator('.plan-pick-cta')).toBeInViewport({ratio:1});
    if (locale === 'es-MX') {
      await expect(paid).toBeHidden();
      await expect(invitation).toBeInViewport({ratio:1});
      await expect(invitation).toHaveAttribute('href','#cross-border-invite');
      await page.locator('.plan-show-example input').check();
      await expect(page.locator('.plan-preview-hint')).toBeVisible();
      await expect(paid).toBeVisible();
      await expect(page.locator('.plan-market [value=mx]')).toBeChecked();
    } else {
      await expect(invitation).toBeHidden();
      await expect(paid.locator('.plan-pick-cta')).toBeInViewport({ratio:1});
      await expect(page.locator('.plan-fine')).toBeInViewport({ratio:1});
    }
    await expect(paid).toHaveAttribute('href', household);
    for (const card of [personal,paid]) {
      const img = card.locator('img');
      await img.evaluate(el => el.decode());
      const label = card.locator(':scope > span').nth(1);
      const cta = card.locator('.plan-pick-cta');
      expect((await img.boundingBox()).y + (await img.boundingBox()).height).toBeLessThanOrEqual((await label.boundingBox()).y + 1);
      expect((await cta.boundingBox()).width).toBeGreaterThanOrEqual((await label.boundingBox()).width - 1);
    }
    const demo = page.locator('[data-check-milk]');
    const copy = page.locator('#milk-outcome > div').first();
    const initial = await copy.innerText();
    await expect(demo).toHaveAttribute('aria-pressed','false');
    await demo.press('Space');
    await expect(demo).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#milk-outcome [data-after]')).toBeVisible();
    expect(await copy.innerText()).toEqual(initial);
    await page.locator('.switch-lang').click();
    await expect(page.locator('html')).toHaveAttribute('lang',locale === 'en-US' ? 'es-MX' : 'en-US');
    await expect(demo).toHaveAttribute('aria-pressed','true');
    await demo.press('Enter');
    await expect(demo).toHaveAttribute('aria-pressed','false');
    await expect(page.locator('#milk-outcome [data-before]')).toBeVisible();
  });

  test('localized plan screenshots open the full capture and return focus in ' + locale, async ({page}) => {
    await page.setViewportSize({width:1280,height:870});
    for (const [route,stems] of [[free,['list','copy']],[household,['soup','invitation']]]) {
      await page.goto(route);
      for (const stem of stems) {
        const suffix = '/screens/' + locale + '/plan-' + stem;
        const link = page.locator('a[data-zoom][href$="' + suffix + '.webp"]');
        await expect(link).toHaveCount(1);
        await expect(link.locator('img')).toHaveAttribute('alt',/.+/);
        await link.press('Enter');
        const image = page.locator('#screen-dialog img');
        await expect(image).toBeVisible();
        expect((await image.getAttribute('src')).endsWith(suffix + '.webp')).toBe(true);
        expect(await image.evaluate(async el => {await el.decode();return el.naturalWidth})).toBeGreaterThan(1000);
        await page.keyboard.press('Escape');
        await expect(link).toBeFocused();
      }
    }
  });
}
