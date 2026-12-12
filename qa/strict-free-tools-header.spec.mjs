import { expect, test } from '@playwright/test';

const markets = [
  { home: '/', directory: '/features/', pantry: '/pantry-inventory/', guide: '/iphone/food-inventory/', shared: '/iphone/shared-grocery-list/', help: 'Help', tools: 'Free tools', all: 'All free tools', native: 'iPhone features', edit: 'Edit my pantry inventory', request: 'Ask someone to pick up groceries' },
  { home: '/es/', directory: '/es/funciones/', pantry: '/es/inventario-de-despensa/', guide: '/es/iphone/inventario-de-alimentos/', shared: '/es/iphone/lista-del-super-compartida/', help: 'Ayuda', tools: 'Herramientas gratis', all: 'Todas las herramientas gratis', native: 'Funciones para iPhone', edit: 'Editar mi despensa', request: 'Pide que te compren algo' },
];

for (const m of markets) {
  for (const width of [320, 1280]) {
    test(`working tools and iPhone topics from the sticky header, ${m.home} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.goto(m.guide);
      const header = page.getByRole('banner');
      const menuButton = header.locator('.site-menu > summary');
      async function navigation() {
        if (await menuButton.isVisible()) await menuButton.click();
        return header.getByRole('navigation');
      }
      let nav = await navigation();
      const trigger = nav.locator('.nav-tools > summary');
      await expect(trigger).toHaveAccessibleName(m.tools);
      await trigger.press('Enter');
      const shortcuts = nav.locator('.nav-tools-links a');
      await expect(shortcuts).toHaveCount(6);
      await expect(shortcuts.nth(4)).toHaveAttribute('href', /#second-store-calculator$/);
      const entries = await shortcuts.evaluateAll(links => links.slice(0, 5).map(link => link.getAttribute('href')));
      for (const href of entries) {
        const destination = await page.context().newPage();
        await destination.goto(href);
        await expect(destination.locator(new URL(destination.url()).hash)).toBeVisible();
        if (new URL(destination.url()).hash === '#ingredient-dinners') {
          const amounts = destination.locator('#ingredient-dinners [name=available]');
          await expect(amounts.first()).toBeEnabled();
          expect(await amounts.evaluateAll(inputs => inputs.every(input => !Number(input.value)))).toBe(true);
        }
        await destination.close();
      }
      await shortcuts.first().focus();
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await expect(shortcuts.first()).toBeHidden();
      await trigger.click();
      await nav.getByRole('link', { name: m.edit, exact: true }).click();
      await expect(page).toHaveURL(url => url.pathname === m.pantry && url.hash === '#worksheet');
      const quantity = page.locator('#worksheet tbody tr').first().getByRole('textbox').nth(1);
      await quantity.fill('6');
      await quantity.press('Tab');
      await page.reload();
      await expect(quantity).toHaveValue('6');

      nav = await navigation();
      await nav.getByRole('link', { name: m.native, exact: true }).click();
      await expect(page.locator('#iphone-features')).toBeInViewport();
      await page.locator('.fl-topic-search').click();
      const input = page.locator('#fl-search-input');
      await expect(input).toBeFocused();
      await input.fill(m.edit);
      await expect(page.locator('[data-matches]')).toHaveAttribute('href', new RegExp(m.pantry + '#worksheet$'));
      await input.fill('xyzxyz');
      await expect(page.locator('#web-tools')).toBeHidden();
      nav = await navigation();
      await nav.locator('.nav-tools > summary').click();
      await nav.getByRole('link', { name: m.all }).click();
      await expect(page.locator('#web-tools')).toBeInViewport();
      await expect(page.getByRole('navigation', { name: m.home === '/' ? 'Free web tools' : 'Herramientas web gratis' }).getByRole('link')).toHaveCount(9);
      await expect(input).toHaveValue('');
      await page.goBack();
      await expect(input).toHaveValue('xyzxyz');

      await page.goto(m.directory + '#shopping');
      const request = page.locator('#shopping').getByRole('link', { name: new RegExp(m.request) });
      await request.click();
      await expect(page).toHaveURL(url => url.pathname === m.shared && url.hash === '#request');
    });
  }

  test(`membership help stays in view with large text and the tools closed, ${m.home}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(m.home);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.locator('.site-menu > summary').click();
    const nav = page.getByRole('banner').getByRole('navigation');
    const help = nav.getByRole('link', { name: m.help, exact: true });
    await expect(help).toBeInViewport({ ratio: 1 });
    expect(await help.evaluate(a => {
      const box = a.getBoundingClientRect();
      return a.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    })).toBe(true);
    await page.setViewportSize({ width: 320, height: 256 });
    await expect(page.getByRole('banner')).toHaveCSS('position', 'relative');
    await nav.locator('.nav-tools > summary').click();
    await expect(nav).toHaveCSS('max-height', 'none');
    await help.scrollIntoViewIfNeeded();
    await expect(help).toBeInViewport({ ratio: 1 });
  });
}

test('an early menu tap survives the first page load', async ({ page }) => {
  await page.setViewportSize({width: 320, height: 640});
  let finishLoading;
  const pendingFonts = new Promise(resolve => { finishLoading = resolve; });
  await page.route('**/fonts/*.woff2', async route => {
    await pendingFonts;
    await route.continue();
  });
  const menu = page.locator('.site-menu');
  try {
    await page.goto('/tools/pack-calculator/#pack-calculator', {waitUntil: 'domcontentloaded'});
    await menu.locator(':scope > summary').click();
    await expect(menu).toHaveAttribute('open');
    expect(await page.evaluate(() => document.readyState)).not.toBe('complete');
  } finally {
    finishLoading();
  }
  await page.waitForLoadState('load');
  await menu.locator('.nav-tools > summary').click();
  await expect(menu.locator('.nav-tools-links a').first()).toBeVisible();
});
