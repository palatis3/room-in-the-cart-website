import { expect, test } from '@playwright/test';

const locales = {
  en: ['/tools/pack-calculator/', '/meal-planner/', '/tools/grocery-cost-estimator/'],
  mx: ['/es/herramientas/comparar-paquetes/', '/es/plan-de-comidas/', '/es/herramientas/calcular-gasto-del-super/'],
};

test.use({ viewport: { width: 412, height: 823 } });

async function waitForStyledLayout(page) {
  await page.waitForFunction(() => {
    const stylesheets = [...document.querySelectorAll('link[rel="stylesheet"]')];
    return stylesheets.length > 0 && stylesheets.every(link => link.sheet);
  });
  await page.evaluate(async () => {
    document.body.getBoundingClientRect();
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(resolve));
  });
}

for (const [locale, [packs, planner, trip]] of Object.entries(locales)) {
  test(`mobile hero loads a responsive local dinner photo and defers the full pantry screen in ${locale}`, async ({ page }) => {
    await page.goto(locale === 'mx' ? '/es/' : '/', { waitUntil: 'networkidle' });
    const heroArt = page.locator('.overview-photo img');
    const screen = page.locator('.overview-screen img');
    await expect(heroArt).toHaveAttribute('fetchpriority', 'high');
    await expect(heroArt).toBeInViewport();
    await expect(screen).toHaveAttribute('loading', 'lazy');
    expect(await heroArt.evaluate(image => new URL(image.currentSrc).pathname)).toMatch(locale === 'mx' ? /\/egg-quesadillas-480\.avif$/ : /\/rice-bowl-480\.avif$/);
    const bytes = await heroArt.evaluate(async image => {
      await image.decode();
      return performance.getEntriesByName(image.currentSrc).at(-1).encodedBodySize;
    });
    expect(bytes).toBeGreaterThan(0);
    expect(bytes).toBeLessThan(40_000);
    // The distance for native lazy loading differs by platform. Include the
    // entire card grid in this budget, even when the local browser defers it.
    await page.locator('.overview-cards img').evaluateAll(images => Promise.all(
      images.map(image => {
        image.loading = 'eager';
        return image.decode();
      })
    ));
    const initialBytes = await page.evaluate(() => [
      ...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource'),
    ].reduce((total, entry) => total + entry.encodedBodySize, 0));
    expect(initialBytes).toBeLessThan(195_000);
    // Scrolling is the first time the back-to-top mascot is needed.
    const pearLoads = () => page.evaluate(() => performance.getEntriesByType('resource')
      .filter(entry => entry.name.endsWith('/pear-up.webp')).length);
    expect(await pearLoads()).toBe(0);
    const fonts = await page.evaluate(() => performance.getEntriesByType('resource')
      .map(entry => new URL(entry.name).pathname.split('/').pop()).filter(name => name.endsWith('.woff2')));
    expect(fonts.sort()).toEqual(['bitter-latin-800.woff2', 'figtree-latin-wght-normal.woff2']);

    const zoom = page.locator('.overview-screen');
    const original = await zoom.evaluate(link => link.href);
    const pantryCapture = `/screens/${locale === 'mx' ? 'es-MX' : 'en-US'}/build14-pantry`;
    expect(original.endsWith(pantryCapture + '-1000.webp')).toBe(true);
    await screen.scrollIntoViewIfNeeded();
    await expect(page.locator('.floating-top img.ready')).toBeVisible();
    expect(await pearLoads()).toBe(1);
    await expect(screen).toHaveAccessibleName(locale === 'mx' ? /Mi despensa.*huevos/ : /My Pantry.*beans/);
    const thumbnail = await screen.evaluate(async image => {
      await image.decode();
      return new URL(image.currentSrc).pathname;
    });
    expect(thumbnail.endsWith(pantryCapture + '-240.webp')).toBe(true);
    expect(await page.evaluate(url => performance.getEntriesByName(url).length, original)).toBe(0);
    await zoom.click();
    const full = page.locator('#screen-dialog img');
    await expect(full).toHaveAttribute('src', original);
    expect(await full.evaluate(async image => { await image.decode(); return image.naturalWidth; })).toBe(1000);
  });

  test(`mobile pantry preview stays sharp with larger default text in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
    await page.goto(locale === 'mx' ? '/es/' : '/');
    await page.locator('.overview-screen img').scrollIntoViewIfNeeded();
    const dimensions = await page.locator('.overview-screen img').evaluate(async thumbnail => {
      await thumbnail.decode();
      const source = new Image();
      source.src = thumbnail.currentSrc;
      await source.decode();
      return { rendered: thumbnail.clientWidth, pixels: source.naturalWidth };
    });
    expect(dimensions.rendered).toBeGreaterThan(page.viewportSize().width / 2);
    expect(dimensions.pixels).toBeGreaterThanOrEqual(dimensions.rendered);
  });

  for (const [toolName, url, module, section, position] of [
    ['pack', packs, '**/pack-calculator.mjs', '#pack-calculator', '[data-pack-results]'],
    ['trip', trip, '**/trip-estimator.mjs', '#trip-estimator', '.te-links'],
  ]) {
    test(`${toolName} layout stays in place during startup in ${locale}`, async ({ page }) => {
      let release;
      const held = new Promise(resolve => { release = resolve; });
      await page.route(module, async route => {
        await held;
        await route.continue();
      });
      try {
        await page.goto(url, { waitUntil: 'commit' });
        const landmark = page.locator(position);
        await expect(landmark).toBeVisible();
        await waitForStyledLayout(page);
        const form = page.locator(section + ' form');
        await expect(form).toHaveAttribute('inert', '');
        if (toolName === 'trip') {
          const warnings = page.locator('[data-subtotal-missing]');
          const message = locale === 'mx' ? 'Falta el precio de 1 producto' : '1 item still needs a price';
          await expect(warnings).toHaveText([message, message]);
          expect(await warnings.evaluateAll(items => items.every(item => item.offsetHeight > 0))).toBe(true);
        }
        const before = await landmark.boundingBox();
        release();
        await expect(form).not.toHaveAttribute('inert', '');
        const after = await landmark.boundingBox();
        expect(Math.abs(before.y - after.y)).toBeLessThanOrEqual(2);
      } finally {
        release();
      }
    });
  }

  test(`weekly dinners stay in place during startup in ${locale}`, async ({ page }) => {
    let release;
    const held = new Promise(resolve => { release = resolve; });
    await page.route(/\/weekly-menu\.js(?:\?.*)?$/, async route => {
      await held;
      await route.continue();
    });
    try {
      await page.goto(planner, { waitUntil: 'commit' });
      const dinnerList = page.locator('.wm-nights');
      await expect(dinnerList).toBeVisible();
      await waitForStyledLayout(page);
      const before = await dinnerList.boundingBox();
      release();
      await expect(page.locator('#weekly-menu')).toHaveAttribute('data-ready', 'true');
      const after = await dinnerList.boundingBox();
      expect(Math.abs(before.y - after.y)).toBeLessThanOrEqual(2);
    } finally {
      release();
    }
  });

  test(`worked examples remain readable when scripts fail in ${locale}`, async ({ page }) => {
    await page.route(/\.m?js(?:\?.*)?$/, route => route.abort());
    await page.goto(planner);
    const dinner = page.locator('details[data-night]').first();
    await dinner.locator('summary').click();
    await expect(dinner.locator('.wm-static li').first()).toBeVisible();
    await expect(dinner.locator('form.wm-interactive')).toBeHidden();
    await expect(page.locator('#ingredient-dinners .wm-static')).toBeVisible();

    await page.goto(trip);
    const calculator = page.locator('#trip-estimator');
    await expect(calculator.getByRole('table')).toBeVisible();
    await expect(calculator.locator('tbody tr')).toHaveCount(3);
    await expect(calculator.locator('form')).toBeHidden();
    await expect(calculator.locator('[data-subtotal]')).toContainText(locale === 'mx' ? /58[.,]00/ : /4[.,]90/);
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
    await expect(page.locator('#pack-needUnit')).toBeFocused();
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
