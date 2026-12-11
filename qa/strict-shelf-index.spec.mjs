import { expect, test } from '@playwright/test';

const pages = ['/features/', '/es/funciones/'];

function resultIds(page) {
  return page.locator('.fl-feature:visible, .fl-directory li:visible a').evaluateAll(rows => rows.map(row => row.id));
}

for (const [index, path] of pages.entries()) {
  const other = pages[1 - index];
  const locale = index ? 'es-MX' : 'en-US';

  test('grocery aliases return the same tasks before and after changing language in ' + locale, async ({ page }) => {
    await page.goto(path);
    const input = page.getByRole('searchbox');
    for (const [terms, task, tool] of [
      [['receipt', 'ticket', 'recibo', 'receipts', 'recibos'], 'review-receipt-photo', 'task-receipt'],
      [['pantry', 'despensa', 'alacena'], 'food-by-location', 'task-pantry'],
    ]) {
      let entries;
      for (const term of terms) {
        await input.fill(term);
        const current = await resultIds(page);
        expect(current).toContain(task);
        expect(current).toContain(tool);
        if (entries) expect(current).toEqual(entries);
        entries = current;
      }
      await page.locator('[data-matches]').click();
      const fragment = new URL(page.url()).hash;
      await page.locator('.switch-lang').click();
      await expect(page).toHaveURL(url => url.pathname === other && url.hash === fragment && !url.search);
      await expect(input).toHaveValue(terms.at(-1));
      expect(await resultIds(page)).toEqual(entries);
      await expect(page.locator(fragment)).toBeInViewport();
      await page.locator('.switch-lang').click();
      await expect(page).toHaveURL(url => url.pathname === path && url.hash === fragment && !url.search);
      await expect(input).toHaveValue(terms.at(-1));
      expect(await resultIds(page)).toEqual(entries);
    }
  });

  test('a selected topic and its matching tasks survive guide navigation and the language switch in ' + locale, async ({page}) => {
    const topic = page.locator('[data-topic-filter=pickup]');
    const input = page.getByRole('searchbox');
    const visible = page.locator('.fl-feature:visible');
    await page.goto(path);
    const total = await visible.count();
    await topic.click();
    await expect(topic).toHaveAttribute('aria-current', 'true');
    await expect(visible).toHaveCount(13);
    await page.reload();
    await expect(visible).toHaveCount(13);
    await page.locator('[data-search-scope]').click();
    await input.fill('recibo');
    const entries = await resultIds(page);
    expect(entries).toContain('review-receipt-photo');
    expect(entries).not.toContain('task-receipt');
    await page.locator('#review-receipt-photo a').click();
    await page.goBack();
    await expect(input).toHaveValue('recibo');
    expect(await resultIds(page)).toEqual(entries);
    await page.locator('#review-receipt-photo a').click();
    await page.getByRole('main').locator('a[href="' + path + '"]').first().click();
    await expect(input).toHaveValue('recibo');
    expect(await resultIds(page)).toEqual(entries);
    await page.locator('.switch-lang').click();
    await expect(page).toHaveURL(url => url.pathname === other && !url.search);
    await expect(topic).toHaveAttribute('aria-current', 'true');
    expect(await resultIds(page)).toEqual(entries);
    await page.locator('[data-clear]').click();
    await expect(visible).toHaveCount(total);
    await expect(page.locator('.fl-directory a:visible')).toHaveCount(20);
  });

  test('direct named and ordinal bookmarks reveal the same disclosure in ' + locale, async ({page}) => {
    for (const hash of ['count-one-shelf', 'feature-pantry-4']) {
      await page.goto(path + '#' + hash);
      await expect(page.locator('#count-one-shelf')).toHaveAttribute('open');
      await expect(page.locator('#count-one-shelf p')).toBeVisible();
      await expect(page.locator('#feature-pantry-4')).toBeInViewport();
    }
  });
}

test.describe('Shelf browsing without JavaScript', () => {
  test.use({javaScriptEnabled:false, viewport:{width:390, height:844}});
  for (const [index, path] of pages.entries()) {
    test('all native actions have named bookmarks and readable scope before the web tools on ' + path, async ({page}) => {
      await page.goto(path);
      const native = page.locator('.fl-feature');
      const ids = await native.evaluateAll(nodes => nodes.map(row => row.id));
      expect(ids.length).toBeGreaterThanOrEqual(99);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.every(id => /^[a-z][a-z0-9-]+$/.test(id))).toBe(true);
      for (const selector of ['.fl-access', 'a[href]']) {
        await expect(native.filter({hasNot: page.locator(selector)})).toHaveCount(0);
      }
      const shot = page.locator('.fl-proof');
      await expect(shot).toBeInViewport({ratio:1});
      await expect(shot).toHaveAttribute('href', new RegExp('/' + (index ? 'es-MX' : 'en-US') + '/01-pantry.webp$'));
      await page.locator('.fl-evidence .fl-lesson:visible').click();
      await expect(page).toHaveURL(url => url.hash === '#count-one-shelf');
      const section = page.locator('#count-one-shelf');
      await expect(section.locator('summary')).toBeInViewport();
      if (!await section.evaluate(row => row.open)) await section.locator('summary').click();
      await expect(section.locator('p')).toContainText(index ? /recuento/i : /count/i);
    });
  }
});

for (const [index, path] of pages.entries()) {
  test('an unmatched search offers localized next steps and clears on recovery at ' + path, async ({page}) => {
    await page.goto(path);
    const search = page.getByRole('search');
    const input = search.getByRole('searchbox');
    const fallback = search.locator('[data-no-results-links]');
    await expect(fallback).toBeHidden();
    await input.fill('zzqx998');
    await expect(fallback).toBeVisible();
    const dinner = fallback.getByRole('link', {name: index ? /cenar por ingrediente/ : /dinner by ingredient/});
    const help = fallback.getByRole('link', {name: index ? /Ayuda/ : /Help/});
    await expect(help).toHaveAttribute('href', 'https://help.roominthecart.com/support?lang=' + (index ? 'es#es' : 'en#en'));
    await dinner.click();
    await expect(page).toHaveURL(url => url.pathname === (index ? '/es/plan-de-comidas/' : '/meal-planner/') && url.hash === '#ingredient-dinners' && !url.search);
    await page.goBack();
    await expect(input).toHaveValue('zzqx998');
    await input.fill(index ? 'ticket' : 'receipt');
    await expect(fallback).toBeHidden();
  });
}
