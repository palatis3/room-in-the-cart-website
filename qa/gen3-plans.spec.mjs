import { test, expect } from '@playwright/test';

const markets = [
  {
    name: 'English', country: 'us', title: 'Compare Free and Household iPhone plans', free: '/free/', household: '/household/', list: '/grocery-list/#worksheet',
    labels: ['Free', 'Household Annual'], roles: ['Purchasing adult', 'Named planner', 'Invited adult'],
    paidClosed: /can’t buy Household in the Mexico App Store/, offerInMexico: 'You can’t buy Household in the Mexico App Store.',
    release: 'No release date yet', datedCopy: 'their copy still shows milk to buy',
    live: 'both lists update', rice: '/iphone/shared-grocery-list/#picking',
  },
  {
    name: 'Mexican Spanish', country: 'mx', title: 'Compara el plan gratis y el plan Hogar para iPhone', free: '/es/plan-gratis/', household: '/es/plan-hogar/', list: '/es/lista-del-super/#worksheet',
    labels: ['Plan gratis', 'Plan Hogar anual'], roles: ['Quien paga', 'Quien tiene un lugar asignado', 'Persona adulta invitada'],
    paidClosed: /En la App Store de México no puedes contratar/, offerInMexico: 'El plan gratis llegará a México.',
    release: 'Aún no hay fecha', datedCopy: 'en la copia sigue pendiente',
    live: 'se actualizan las dos listas', rice: '/es/iphone/lista-del-super-compartida/#picking',
  },
];

for (const market of markets) {
  test(`${market.name} opens the browser list and compares country eligibility and adult roles on both plan pages`, async ({ page }) => {
    await page.setViewportSize({width: 390, height: 844});
    await page.goto(market.free);
    const webList = page.locator('.free-now .button');
    await expect(webList).toHaveAttribute('href', market.list);
    const jump = page.locator('.free-heading a[href$="#compare-plans"]');
    await expect(jump).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.plan-market')).toBeInViewport({ratio: 1});
    expect((await jump.boundingBox()).y).toBeLessThan((await webList.boundingBox()).y);
    await jump.press('Enter');
    const free = page.locator('#free-household');
    await expect(free.getByRole('heading', {level: 2})).toBeInViewport();
    await expect(page).toHaveTitle(new RegExp(market.title));
    await expect(free.locator('input[value=' + market.country + ']')).toBeChecked();
    await expect(free.locator('[data-country=' + market.country + ']')).toBeInViewport({ ratio: 1 });
    await free.locator('input[value=us]').check();
    await expect(free.locator('.plan-choice-row h3')).toHaveText(market.labels);
    await expect(free.locator('.plan-roles dt')).toHaveText(market.roles);
    const cards = free.locator('.plan-choice-row');
    const surfaces = await cards.evaluateAll(rows => rows.map(row => getComputedStyle(row).backgroundColor));
    // Private planning and a paid U.S. household have different scope.
    expect(new Set(surfaces).size).toBe(2);
    const freeJobs = page.locator('#free-tools');
    expect((await free.boundingBox()).y).toBeLessThan((await freeJobs.boundingBox()).y);
    expect((await free.boundingBox()).y).toBeLessThan((await page.locator('#free-example').boundingBox()).y);
    await expect(free.locator('.plan-price').last()).toBeVisible();
    await expect(free.locator('.plan-price').last()).toContainText(market.country === 'us' ? 'USD 24.99 per year' : 'USD 24.99 al año');
    await expect(free.locator('[data-country=us]')).toBeVisible();
    await expect(free.locator('[data-country=us]')).toContainText('USD 24.99');
    await free.locator('input[value=mx]').check();
    await expect(free.locator('[data-country=us]')).toBeHidden();
    await expect(free.locator('[data-country=mx]')).toBeVisible();
    await expect(free.locator('[data-country=mx]')).toContainText(market.paidClosed);
    await expect(free.locator('.plan-annual')).toBeHidden();
    await expect(free.locator('.plan-roles')).toBeHidden();
    await expect(free.locator('.plan-care a').first()).toBeVisible();
    await expect(free.locator('.plan-care a').last()).toHaveAttribute('href', market.household + '#hh-restore');
    await free.getByRole('checkbox').press('Space');
    await expect(free.locator('.plan-example-price')).toContainText('USD 24.99');
    await expect(free.locator('.plan-annual')).toBeVisible();
    await expect(free.locator('input[value=mx]')).toBeChecked();
    await free.locator('#free-share-list summary').press('Space');
    await expect(free.locator('#free-share-list a')).toBeVisible();

    await page.goto(market.household);
    const offer = page.locator('.hh-offer');
    const initialAction = offer.locator('.hh-entry-actions a').first();
    expect((await offer.locator('.hh-region').boundingBox()).y).toBeLessThan((await initialAction.boundingBox()).y);
    await expect(initialAction).toHaveAttribute('href', '#oats-substitute');
    const firstExample = page.locator('#oats-substitute');
    expect((await offer.boundingBox()).y + (await offer.boundingBox()).height).toBeLessThanOrEqual((await firstExample.boundingBox()).y + 1);
    expect((await firstExample.boundingBox()).y).toBeLessThan((await page.locator('#saved-week').boundingBox()).y);
    await expect(offer.locator('.hh-local-status')).toContainText('USD 24.99');
    await expect(offer.locator('.hh-local-status')).toContainText(market.offerInMexico);
    await offer.locator('a[href="#hh-plans"]').press('Enter');
    const household = page.locator('#hh-plans');
    await expect(household.getByRole('heading', {level: 2})).toBeInViewport();
    await expect(household.locator('.plan-choice-row h3')).toHaveText(market.labels);
    await expect(household.locator('.plan-roles dt')).toHaveText(market.roles);
    await expect(household.locator('input[value=mx]')).toBeChecked();
  });

  test(`${market.name} keeps the country selector within reach from a narrow first view`, async ({ page }) => {
    await page.setViewportSize({width: 320, height: 568});
    await page.goto(market.free);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.plan-start a').first()).toBeInViewport({ratio: 1});
    await expect(page.locator('.plan-market')).toBeInViewport();
    await page.locator('.plan-start a').first().click();
    await expect(page.locator('.plan-market')).toBeInViewport({ratio: 1});
  });

  test(`${market.name} comparison and rice example reflow at 320 px with large type`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    for (const [route, section] of [[market.free, '#free-household'], [market.household, '#hh-plans']]) {
      await page.goto(route + section);
      await page.addStyleTag({content: 'html { font-size: 200%; }'});
      await page.locator(section + ' input[value=us]').check();
      for (const row of await page.locator(section + ' .plan-choice-row').all()) {
        const bounds = await row.boundingBox();
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(321);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
    }
    const rice = page.locator('#saved-week');
    const choices = rice.getByRole('checkbox');
    await choices.first().press('Space');
    await expect(rice.locator('strong:visible')).toContainText('700 g');
    await choices.nth(1).press('Space');
    await expect(rice.locator('strong:visible')).toContainText('400 g');
  });
}

test.describe('Storefront and shared shopping at the plan choice without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const market of markets) {
    test(market.name + ' links the Household summary to the full comparison in either country', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(market.household + '#hh-plans');
      const summary = page.locator('#hh-plans');
      const full = summary.locator('a[href="' + market.free + '#compare-plans"]');
      await expect(summary.locator('#plan-steps-title')).toContainText('Mar');
      for (const country of ['us', 'mx']) {
        await summary.locator('input[value=' + country + ']').press('Space');
        await expect(full).toBeVisible();
      }
      await full.press('Enter');
      await expect(page).toHaveURL(url => url.pathname + url.hash === market.free + '#compare-plans');
      await expect(page.locator('#compare-plans')).toBeInViewport();
      await expect(page.locator('#free-household .plan-steps li')).toHaveCount(3);
    });

    test(market.name + ' shows the selected country and opens the free list and live rice example by keyboard', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      for (const path of [market.free, market.household]) {
        await page.goto(path + '#compare-plans');
        const plans = page.locator('.plan-comparison');
        const status = plans.getByRole('status');
        const us = status.locator('[data-country=us]');
        await expect(plans.locator('input[value=' + market.country + ']')).toBeChecked();
        await plans.locator('input[value=us]').press('Space');
        await expect(us).toBeVisible();
        await expect(us).toContainText('USD 24.99');
        await expect(us).toContainText(market.release);
        await expect(status.locator('[data-country=mx]')).toContainText(path.startsWith('/es/') ? 'El plan gratis llegará a México.' : 'Free is planned for iPhone in Mexico.');
        await plans.getByRole('radio').last().press('Space');
        const mexico = status.locator('[data-country=mx]');
        await expect(mexico).toContainText(market.paidClosed);
        await expect(mexico).toContainText(market.release);
        await expect(mexico).toBeInViewport({ ratio: 1 });
        await expect(us).toBeHidden();
        const browserList = plans.locator('.plan-storefront a');
        await expect(browserList).toHaveAttribute('href', market.list);
        await browserList.press('Enter');
        await expect(page).toHaveURL(url => url.pathname + url.hash === market.list);
        await page.goBack();
        await expect(plans.locator('.plan-choice-row').first()).toContainText(market.datedCopy);
        const annual = plans.locator('.plan-annual');
        await plans.locator('input[value=mx]').press('Space');
        await expect(annual).toBeHidden();
        await plans.getByRole('checkbox').press('Space');
        await expect(annual).toBeVisible();
        await expect(annual).toContainText(market.live);
        await expect(annual.locator('a[href$="#oats-substitute"]')).toHaveCount(1);
        await annual.locator('a[href$="#picking"]').press('Enter');
        await expect(page).toHaveURL(url => url.pathname + url.hash === market.rice);
        const example = page.locator('#picking');
        const count = example.getByRole('status').locator('strong:visible');
        await expect(count).toContainText(/2 (of|de) 3/);
        await example.getByRole('checkbox').press('Space');
        await expect(count).toContainText(/3 (of|de) 3/);
      }
    });
  }
});

for (const market of markets) {
  test(market.name + ' remembers a clicked default country and leaves an untouched default unpinned', async ({ page }) => {
    const other = markets.find(candidate => candidate !== market);
    await page.goto(market.free + '#compare-plans');
    const country = code => page.locator('.plan-market input[value=' + code + ']');
    await expect(country(market.country)).toBeChecked();
    await page.locator('.switch-lang').click();
    await expect(page).toHaveURL(url => url.pathname === other.free && !url.searchParams.has('market'));
    await expect(country(other.country)).toBeChecked();

    await country(other.country).click();
    await page.locator('.switch-lang').click();
    await expect(page).toHaveURL(url => url.pathname === market.free && url.searchParams.get('market') === other.country);
    await expect(country(other.country)).toBeChecked();
  });

  test(market.name + ' preserves the App Store country across a language switch from the direct comparison', async ({ page, context }) => {
    const other = markets.find(candidate => candidate !== market);
    await page.goto(market.free + '#compare-plans');
    const comparison = page.locator('#free-household');
    await expect(comparison.getByRole('heading', {level: 2})).toBeInViewport();
    await comparison.locator('input[value=mx]').click();
    await page.locator('.switch-lang').press('Enter');
    await expect(page).toHaveURL(url => url.pathname === other.free && url.hash === '#compare-plans' && url.searchParams.get('market') === 'mx');
    await expect(comparison.locator('input[value=mx]')).toBeChecked();
    await expect(comparison.locator('[data-country=mx]')).toContainText(other.paidClosed);
    await comparison.locator('input[value=us]').check();
    await page.goBack();
    await expect(comparison.locator('input[value=us]')).toBeChecked();
    await page.locator('.switch-lang').click();
    await expect(comparison.locator('input[value=us]')).toBeChecked();
    await expect(comparison.locator('[data-country=us]')).toContainText('USD 24.99');
    const nextVisit = await context.newPage();
    await nextVisit.goto(markets[1].free + '#compare-plans');
    await expect(nextVisit.locator('.plan-market input[value=us]')).toBeChecked();
    await expect(nextVisit.locator('[data-country=us]')).toBeInViewport({ratio: 1});
  });
}

for (const market of markets) {
  test(market.name + ' explains cross-border invitations, sharing and both planning spots at the point of decision', async ({page}) => {
    await page.setViewportSize({width: 320, height: 640});
    const es = market.name === 'Mexican Spanish';
    for (const path of [market.free, market.household]) {
      await page.goto(path + '#compare-plans');
      const comparison = page.locator('.plan-comparison');
      await comparison.locator('input[value=mx]').check();
      const invite = comparison.locator('#cross-border-invite');
      await invite.locator('summary').click();
      await expect(invite.locator('p')).toContainText(es ? 'sin ocupar un lugar de pago' : 'without a paid spot');
      await expect(invite.locator('p')).toContainText(es ? 'te asigne uno de los dos lugares' : 'give you one of the two spots');
      await expect(comparison.locator('.plan-annual')).toBeHidden();
      await comparison.getByRole('checkbox').check();
      const price = comparison.locator('.plan-example-price');
      await expect(price).toContainText(es ? 'Precio previsto en EE. UU. USD 24.99 al año' : 'Planned U.S. price USD 24.99 per year');
      await expect(price.locator('+ .plan-purpose')).toContainText(es ? 'Si tú también quieres planear, ocupa uno de los dos lugares' : 'If you want to plan too, use one of the two spots');
      await expect(comparison.locator('input[value=mx]')).toBeChecked();

      const sharing = comparison.locator('details').filter({has: page.locator('a[href$="#sl-access-title"]')});
      await sharing.locator('summary').click();
      await expect(sharing.locator('p')).toContainText(es ? 'ambas la verán marcada' : 'both of you see the checkmark');
      await sharing.getByRole('link').click();
      const access = page.locator('#sl-access-title');
      await expect(access).toBeInViewport({ratio: 1});
      await expect(access).toHaveText(es ? '¿Quién necesita el plan de pago?' : 'Who needs a paid plan?');
      await expect(page.locator('.sl-related a[href$="#cupboard-check"]')).toHaveAccessibleName(
        es ? /ingrediente.*borrador.*plan Hogar/ : /Household planner.*ingredient.*draft trip/);
      await page.locator('.sl-related').getByRole('link', {name: es ? 'Compara el plan gratuito y el plan Hogar anual' : 'Compare Free and Household Annual'}).click();
      await expect(page).toHaveURL(url => url.pathname === market.free && url.hash === '#compare-plans');
      await expect(page.locator('#compare-plans')).toBeInViewport({ratio: 1});
      await expect(page.locator('.plan-market input[value=mx]')).toBeChecked();
    }
  });
}
