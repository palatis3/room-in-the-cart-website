import { expect, test } from '@playwright/test';

const locales = [
  {
    code: 'en-US', home: '/', household: '/household/', pickup: '/grocery-pickup-shortages/',
    guides: ['food-inventory', 'recipe-organizer', 'batch-cooking-planner', 'shared-grocery-list',
      'grocery-shopping', 'grocery-price-book', 'weekly-grocery-budget'],
  },
  {
    code: 'es-MX', home: '/es/', household: '/es/plan-hogar/', pickup: '/es/compra-del-super-incompleta/',
    guides: ['inventario-de-alimentos', 'organizador-de-recetas', 'plan-de-cocina-por-lotes',
      'lista-del-super-compartida', 'compras-del-super', 'historial-de-precios-del-super', 'presupuesto-semanal-del-super'],
  },
];

for (const locale of locales) {
  const mx = locale.code === 'es-MX';
  const guides = locale.guides.map(slug => locale.home + 'iphone/' + slug + '/');

  test.describe(`Household decisions without JavaScript in ${locale.code}`, () => {
    test.use({ javaScriptEnabled: false });

    test('removing dinners preserves other rice and rounds up to whole bags', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(locale.household);
      const status = page.locator('.hh-local-status');
      await expect(status).toContainText(mx ? 'El plan gratis llegará a México.' : 'You can’t buy Household in the Mexico App Store');
      await expect(status).toContainText('USD 49.99');
      await page.locator('.hh-entry-actions a[href="#oats-substitute"]').press('Enter');
      const tryWeek = page.locator('#oats-substitute a[href="#saved-week"]');
      await tryWeek.press('Enter');
      await expect(page).toHaveURL(url => url.hash === '#saved-week');
      const week = page.locator('#saved-week');
      const tuesday = week.getByRole('checkbox', { name: mx ? /Cena del martes/ : /Tuesday dinner/ });
      const thursday = week.getByRole('checkbox', { name: mx ? /Cena del jueves/ : /Thursday dinner/ });
      await expect(week.getByRole('status')).toHaveCount(1);
      const amount = week.getByRole('status').locator('strong:visible');
      const two = mx ? '2 bolsas' : '2 bags';
      await expect(tuesday).not.toBeChecked();
      await expect(thursday).not.toBeChecked();
      await expect(amount).toHaveText('1,000 g · ' + two);
      await tuesday.press('Space');
      await expect(amount).toHaveText('700 g · ' + two);
      await thursday.press('Space');
      await expect(amount).toHaveText('400 g · ' + (mx ? '1 bolsa' : '1 bag'));
      await tuesday.press('Space');
      await expect(thursday).toBeChecked();
      await expect(amount).toHaveText('700 g · ' + two);
      await thursday.press('Space');
      await expect(amount).toHaveText('1,000 g · ' + two);
    });

    test('Free and Household distinguish meal planning, billing and shop permissions', async ({ page }) => {
      await page.goto(mx ? '/es/plan-gratis/' : '/free/');
      await expect(page.locator('#free-tools')).toContainText(mx ? 'una cena a la vez' : 'one dinner at a time');
      const comparison = page.locator('#free-household');
      await expect(comparison.locator('[data-country=us]')).toContainText('49.99');
      await comparison.locator('input[value=mx]').check();
      await expect(comparison.locator('[data-country=us]')).toBeHidden();
      await expect(comparison.locator('[data-country=mx]')).toBeVisible();
      const questions = page.locator('#free-questions details');
      await expect(questions).toHaveCount(3);
      await questions.first().locator('summary').press('Enter');
      await expect(questions.first().locator('a[href$="#copy"]')).toBeVisible();
      await expect(questions.first().getByRole('link', { name: mx ? /qué funciona sin conexión/ : /offline tools/ })).toHaveAttribute(
        'href', `https://help.roominthecart.com/support?lang=${mx ? 'es#offline-es' : 'en#offline-en'}`);
      await page.goto(locale.household);
      await expect(page.locator('.hh-seat')).toContainText(mx ? 'hasta dos lugares, cada uno a nombre de una persona adulta' : 'up to two named adult planners');
      const billing = page.locator('#hh-restore');
      await billing.locator('summary').press('Enter');
      await expect(billing.locator('p').first()).toContainText(mx ? 'cuenta de Apple con la que pagaste' : 'Apple Account that paid');
      await expect(billing.locator('p').nth(1)).toContainText(mx ? '¿Pagó otra persona?' : 'Someone else paid?');
      await expect(billing.locator('p').nth(1).locator('b')).toHaveText(mx ? 'Actualizar mi acceso a la planificación' : 'Refresh my planning access');
    });

    test('a five-minute delay makes only the extra store stop miss dinner', async ({ page }) => {
      await page.goto(locale.pickup + '#backup-dinner');
      const backup = page.locator('#backup-dinner');
      const start = mx ? 'Empezar a las ' : 'Start at ';
      const options = backup.locator('details');
      const finishTimes = backup.getByRole('definition');
      await expect(finishTimes).toHaveText(['5:50', '5:56']);
      await options.getByText(start + '5:45', { exact: true }).press('Enter');
      await expect(finishTimes).toHaveText(['5:55', '6:01']);
      await expect(backup.getByText(mx ? /servirías un minuto/ : /one minute past six/)).toBeVisible();
      await options.getByText(start + '5:40', { exact: true }).press('Space');
      await expect(finishTimes).toHaveText(['5:50', '5:56']);
    });

    test('the cooking handoff distinguishes accepting, declining and returning a step', async ({ page }) => {
      await page.goto(guides[1] + '#share-a-step');
      const handoff = page.locator('#share-a-step');
      await expect(handoff.getByRole('heading', { name: mx ? '¿Qué puede hacer Luis?' : 'What can Luis do?' })).toBeVisible();
      const choices = mx ? [
        ['Aceptar el paso', /marcar el avance por separado/],
        ['Rechazar la solicitud', /calentar las tortillas ella misma/],
        ['Devolver el paso después de aceptar', /Antes de las seis devuelve el paso/],
      ] : [
        ['Accept the step', /cooking progress is marked separately/],
        ['Decline the request', /warm the tortillas herself/],
        ['Give it back after accepting', /releases the step before six/],
      ];
      for (const [i, [label, reply]] of choices.entries()) {
        const summary = handoff.getByText(label, { exact: true });
        await expect(summary).toBeVisible();
        if (i) await summary.press('Enter');
        await expect(handoff.getByText(reply)).toBeVisible();
        await expect(handoff.locator('details[open]')).toHaveCount(1);
      }
    });
  });

  for (const width of [320, 1280]) {
    test(`keyboard navigation reaches all seven iPhone guides via the feature directory at ${width}px in ${locale.code}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 680 });
      await page.goto(locale.home);
      const header = page.getByRole('banner');
      if (width === 320) {
        const trigger = header.locator('.site-menu > summary');
        await trigger.press('Enter');
        await page.keyboard.press('Tab');
        await expect(header.locator('.site-menu .nav-tools > summary')).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(header.getByRole('link', { name: mx ? 'Funciones para iPhone' : 'iPhone features' })).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(header.locator('.site-menu')).not.toHaveAttribute('open');
        await expect(trigger).toBeFocused();
        await trigger.press('Enter');
      }
      const features = header.getByRole('link', { name: mx ? 'Funciones para iPhone' : 'iPhone features' });
      await features.press('Enter');
      await expect(page).toHaveURL(url => url.pathname === (mx ? '/es/funciones/' : '/features/'));
      const directory = page.locator('.fl-directory');
      const links = directory.getByRole('link');
      await links.first().focus();
      const found = new Set();
      const count = await links.count();
      for (let step = 0; step < count; step++) {
        const tabStop = directory.locator('a:focus');
        await expect(tabStop).toHaveCount(1);
        const href = await tabStop.getAttribute('href');
        if (guides.includes(href)) found.add(href);
        await page.keyboard.press('Tab');
      }
      expect([...found].sort()).toEqual([...guides].sort());
    });
  }
}
