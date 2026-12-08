import { test, expect } from '@playwright/test';

const markets = [
  {
    name: 'English', free: '/free/', household: '/household/', list: '/grocery-list/#worksheet',
    labels: ['Free', 'Household Annual'], qualifier: /planned U.S. App Store price is USD 49.99/i,
    jobs: ['One dinner at a time', 'A week you can reuse'],
  },
  {
    name: 'Mexican Spanish', free: '/es/plan-gratis/', household: '/es/plan-hogar/', list: '/es/lista-del-super/#worksheet',
    labels: ['Plan gratis', 'Plan Hogar anual'], qualifier: /En México todavía no se puede contratar/,
    jobs: ['Una cena a la vez', 'Un menú para repetir'],
  },
];

for (const market of markets) {
  test(`${market.name} keeps the browser action first and compares the same two jobs on each plan page`, async ({ page }) => {
    await page.setViewportSize({width: 390, height: 844});
    await page.goto(market.free);
    const webList = page.locator('.free-now .button');
    await expect(webList).toHaveAttribute('href', market.list);
    await expect(webList).toBeInViewport();
    const jump = page.locator('.free-heading a[href$="#free-household"]');
    expect((await webList.boundingBox()).y).toBeLessThan((await jump.boundingBox()).y);
    await jump.press('Enter');
    const free = page.locator('#free-household');
    await expect(free.getByRole('heading', {level: 2})).toBeInViewport();
    await expect(free.locator('.plan-choice-label')).toHaveText(market.labels);
    await expect(free.getByRole('heading', {level: 3})).toHaveText(market.jobs);
    await expect(free.locator('.free-market')).toHaveText(market.qualifier);
    await free.locator('summary').press('Space');
    await expect(free.locator('details a')).toBeVisible();

    await page.goto(market.household);
    const offer = page.locator('.hh-offer');
    const initialAction = offer.locator('.hh-entry-actions a').first();
    expect((await offer.locator('.hh-region').boundingBox()).y).toBeLessThan((await initialAction.boundingBox()).y);
    if (market.name === 'Mexican Spanish') {
      await expect(initialAction).toHaveAttribute('href', '/es/plan-de-comidas/#weekly-menu');
      await expect(offer.locator('.hh-local-status')).toHaveText(market.qualifier);
    } else {
      await expect(initialAction).toHaveAttribute('href', '#saved-week');
      await expect(offer.locator('.hh-local-status')).toContainText('USD 49.99 per year');
    }
    await offer.locator('a[href="#hh-plans"]').press('Enter');
    const household = page.locator('#hh-plans');
    await expect(household.getByRole('heading', {level: 2})).toBeInViewport();
    await expect(household.locator('.plan-choice-label')).toHaveText(market.labels);
    await expect(household.getByRole('heading', {level: 3})).toHaveText(market.jobs);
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
