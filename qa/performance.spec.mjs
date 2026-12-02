import { expect, test } from '@playwright/test';

const locales = {
  en: ['/tools/pack-calculator/', '/meal-planner/', '/tools/grocery-cost-estimator/'],
  mx: ['/es/herramientas/comparar-paquetes/', '/es/plan-de-comidas/', '/es/herramientas/calcular-gasto-del-super/'],
};

test.use({ viewport: { width: 412, height: 823 } });

for (const [locale, [packs, planner, trip]] of Object.entries(locales)) {
  test(`mobile hero uses its small crop and keeps full resolution for zoom in ${locale}`, async ({ page }) => {
    await page.goto(locale === 'mx' ? '/es/' : '/');
    const photo = page.locator('.hp-recipe img');
    const screen = page.locator('.hp-phone img');
    await expect(photo).toHaveAttribute('fetchpriority', 'high');
    expect(await photo.evaluate(image => image.currentSrc)).toMatch(/guide-pantry-square\.webp$/);
    expect(await screen.evaluate(image => image.currentSrc)).toMatch(/01-pantry-(320|560|720)\.webp$/);
    await expect(page.locator('.hp-phone')).toHaveAttribute('href', /01-pantry\.webp$/);
    await expect(screen).toBeVisible();
    expect(await screen.evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  });

  test(`pack results stay in place during startup in ${locale}`, async ({ page }) => {
    let release;
    const held = new Promise(resolve => { release = resolve; });
    const results = page.locator('[data-pack-results]');
    await page.route(/pack-calculator[^/]*\.mjs(?:\?.*)?$/, async route => {
      await held;
      await route.continue();
    });
    try {
      await page.goto(packs, { waitUntil: 'commit' });
      await expect(results).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const form = page.locator('#pack-calculator form');
      await expect(form).toHaveAttribute('inert', '');
      const before = await results.boundingBox();
      release();
      await expect(form).not.toHaveAttribute('inert', '');
      const after = await results.boundingBox();
      expect(Math.abs(before.y - after.y)).toBeLessThanOrEqual(2);
    } finally {
      release();
    }
  });

  test(`forced colors distinguish pack mode focus and selection in ${locale}`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto(packs);
    const whole = page.locator('#pack-mode-whole');
    const unit = page.locator('#pack-mode-unit');
    const style = radio => radio.evaluate(input => {
      const label = input.nextElementSibling;
      return {
        selected: getComputedStyle(label, '::after').borderTopStyle === 'double',
        focused: getComputedStyle(label).outlineStyle === 'solid',
      };
    });
    await page.locator('#pack-need').focus();
    await page.keyboard.press('Tab');
    await expect(whole).toBeFocused();
    expect(await style(whole)).toEqual({ selected: true, focused: true });
    await page.keyboard.press('ArrowRight');
    await expect(unit).toBeFocused();
    expect(await style(unit)).toEqual({ selected: true, focused: true });
    await page.keyboard.press('Tab');
    expect(await style(unit)).toEqual({ selected: true, focused: false });
    await page.keyboard.press('Shift+Tab');
    await expect(unit).toBeFocused();
    expect(await style(unit)).toEqual({ selected: true, focused: true });
  });

  test(`measure representative tool interactions in ${locale}`, async ({ page }, testInfo) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const samples = [];
    // The click-to-second-frame interval provides a paint opportunity on every run.
    // Preserve timings for release comparisons while gating on the actual tool result.
    await page.addInitScript(() => {
      window.clickFrames = [];
      document.addEventListener('click', event => {
        const start = event.timeStamp;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          window.clickFrames.push(performance.now() - start);
        }));
      }, true);
    });
    for (const [url, selector] of [[packs, '[data-need="12"]'], [planner, '[data-picked]'], [trip, '[data-add]']]) {
      await page.goto(url);
      const control = page.locator(selector).first();
      await control.click();
      if (url === packs) await expect(control).toHaveAttribute('aria-pressed', 'true');
      if (url === planner) await expect(control).toBeChecked();
      if (url === trip) await expect(page.locator('[data-trip-row]')).toHaveCount(4);
      await page.waitForFunction(() => window.clickFrames.length > 0);
      samples.push({ url, clickToSecondFrameMs: await page.evaluate(() => window.clickFrames[0]) });
    }
    console.info('Tool interaction timings', JSON.stringify({ locale, cpuSlowdown: 4, samples }));
    await testInfo.attach('interaction-timings', {
      body: JSON.stringify({ cpuSlowdown: 4, samples }, null, 2),
      contentType: 'application/json',
    });
  });
}
