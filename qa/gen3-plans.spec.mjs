import { test, expect } from '@playwright/test';

const markets = [
  {
    name: 'English', free: '/free/', household: '/household/', list: '/grocery-list/#worksheet',
    labels: ['Free', 'Household Annual'], roles: ['Purchasing adult', 'Named planner', 'Invited adult'],
    paidClosed: /unavailable in Mexico/i,
  },
  {
    name: 'Mexican Spanish', free: '/es/plan-gratis/', household: '/es/plan-hogar/', list: '/es/lista-del-super/#worksheet',
    labels: ['Plan gratis', 'Plan Hogar anual'], roles: ['Quien paga', 'Quien tiene un lugar asignado', 'Persona adulta invitada'],
    paidClosed: /En México todavía no se puede contratar/,
  },
];

for (const market of markets) {
  test(`${market.name} opens the browser list and compares country eligibility and adult roles on both plan pages`, async ({ page }) => {
    await page.setViewportSize({width: 390, height: 844});
    await page.goto(market.free);
    const webList = page.locator('.free-now .button');
    await expect(webList).toHaveAttribute('href', market.list);
    await expect(webList).toBeInViewport();
    const jump = page.locator('.free-heading a[href$="#compare-plans"]');
    expect((await webList.boundingBox()).y).toBeLessThan((await jump.boundingBox()).y);
    await jump.press('Enter');
    const free = page.locator('#free-household');
    await expect(free.getByRole('heading', {level: 2})).toBeInViewport();
    await expect(free.locator('.plan-choice-row h3')).toHaveText(market.labels);
    await expect(free.locator('.plan-roles dt')).toHaveText(market.roles);
    await expect(free.locator('[data-country=us]')).toBeVisible();
    await expect(free.locator('[data-country=us]')).toContainText('USD 49.99');
    await free.locator('input[value=mx]').check();
    await expect(free.locator('[data-country=us]')).toBeHidden();
    await expect(free.locator('[data-country=mx]')).toBeVisible();
    await expect(free.locator('[data-country=mx]')).toContainText(market.paidClosed);
    await free.locator('summary').press('Space');
    await expect(free.locator('details a')).toBeVisible();

    await page.goto(market.household);
    const offer = page.locator('.hh-offer');
    const initialAction = offer.locator('.hh-entry-actions a').first();
    expect((await offer.locator('.hh-region').boundingBox()).y).toBeLessThan((await initialAction.boundingBox()).y);
    await expect(initialAction).toHaveAttribute('href', '#oats-substitute');
    await expect(offer.locator('.hh-local-status')).toContainText('USD 49.99');
    await expect(offer.locator('.hh-local-status')).toContainText(market.paidClosed);
    await offer.locator('a[href="#hh-plans"]').press('Enter');
    const household = page.locator('#hh-plans');
    await expect(household.getByRole('heading', {level: 2})).toBeInViewport();
    await expect(household.locator('.plan-choice-row h3')).toHaveText(market.labels);
    await expect(household.locator('.plan-roles dt')).toHaveText(market.roles);
    await expect(household.locator('input[value=mx]')).toBeChecked();
  });

  test(`${market.name} comparison and rice example reflow at 320 px with large type`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    for (const [route, section] of [[market.free, '#free-household'], [market.household, '#hh-plans']]) {
      await page.goto(route + section);
      await page.addStyleTag({content: 'html { font-size: 200%; }'});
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

for (const market of markets) {
  test(market.name + ' preserves the App Store country across a language switch from the direct comparison', async ({ page }) => {
    const other = markets.find(candidate => candidate !== market);
    await page.goto(market.free + '#compare-plans');
    const comparison = page.locator('#free-household');
    await expect(comparison.getByRole('heading', {level: 2})).toBeInViewport();
    await comparison.locator('input[value=mx]').press('Space');
    await page.locator('.switch-lang').press('Enter');
    await expect(page).toHaveURL(url => url.pathname === other.free && url.hash === '#compare-plans' && url.searchParams.get('market') === 'mx');
    await expect(comparison.locator('input[value=mx]')).toBeChecked();
    await expect(comparison.locator('[data-country=mx]')).toContainText(other.paidClosed);
    await comparison.locator('input[value=us]').check();
    await page.locator('.switch-lang').click();
    await expect(comparison.locator('input[value=us]')).toBeChecked();
    await expect(comparison.locator('[data-country=us]')).toContainText('USD 49.99');
  });
}
