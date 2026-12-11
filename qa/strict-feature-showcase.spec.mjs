import {expect, test} from '@playwright/test';

for (const [lang, path] of [['en-US', '/features/'], ['es-MX', '/es/funciones/']]) {
  const es = lang === 'es-MX';
  test('iPhone feature examples open real screens and retain the chosen guide on Back in ' + lang, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.goto(path + '#iphone-features');
    const frame = page.locator('.fl-evidence');
    const current = frame.locator('[data-sample]:visible');
    const next = frame.locator('[data-step="1"]');
    const previous = frame.locator('[data-step="-1"]');
    await expect(page.locator('.fl-crumb')).toBeInViewport({ratio:1});
    await expect(page.getByRole('searchbox')).toBeInViewport({ratio:1});
    for (const button of [previous, next]) {
      await expect(button).toHaveAccessibleName(/.+/);
      const bounds = await button.boundingBox();
      expect(Math.min(bounds.width, bounds.height)).toBeGreaterThanOrEqual(44);
    }
    for (const [pear, original, guide] of [
      ['detective','01-pantry','#count-one-shelf'],
      ['dinner','build14-dinners-1000','#pantry-dinner'],
      ['shop','08-beans-partial','#shopping-count'],
    ]) {
      await expect(current).toHaveAttribute('data-sample',pear);
      const character = current.locator('.fl-pear-friend');
      await character.evaluate(image => image.decode());
      await expect(character).toHaveAttribute('src', new RegExp('/feature-pear-' + pear + '[.]webp$'));
      const phone = current.locator('[data-zoom]');
      const full = '/' + lang + '/' + original + '.webp';
      expect((await phone.getAttribute('href')).endsWith(full)).toBe(true);
      await phone.press('Enter');
      const dialog = page.locator('#screen-dialog');
      await expect(dialog).toBeVisible();
      await dialog.locator('img').evaluate(image => image.decode());
      expect((await dialog.locator('img').getAttribute('src')).endsWith(full)).toBe(true);
      await page.keyboard.press('Escape');
      await expect(phone).toBeFocused();
      const lesson = current.locator('.fl-lesson');
      expect((await lesson.getAttribute('href')).endsWith(guide)).toBe(true);
      if (pear === 'dinner') {
        await lesson.press('Enter');
        await expect(page.locator(guide)).toBeInViewport();
        await page.goBack();
        await expect(current).toHaveAttribute('data-sample',pear);
        await expect(lesson).toBeFocused();
      }
      await next.click();
    }
    await expect(current).toHaveAttribute('data-sample','detective');
    await previous.click();
    await expect(current).toHaveAttribute('data-sample','shop');
    await page.locator('.switch-lang:visible').click();
    await expect(page.locator('html')).toHaveAttribute('lang', es ? 'en-US' : 'es-MX');
    await expect(current).toHaveAttribute('data-sample','shop');
  });

  test('explicit chapter links override old search terms in ' + lang, async ({page}) => {
    await page.goto(path);
    const search = page.getByRole('searchbox');
    await search.fill(es ? 'receta' : 'recipe');
    const covered = page.locator('#covered-ingredients a');
    await expect(covered).toBeVisible();
    await covered.click();
    await page.locator('main a[href="' + path + '#pantry"]').last().click();
    await expect(search).toHaveValue('');
    await expect(page.locator('#heading-pantry')).toBeFocused();
    await expect(page.locator('#heading-pantry')).toBeInViewport();
    await expect(page.locator('.fl-feature:visible')).toHaveCount(100);
    await search.fill(es ? 'compartir' : 'sharing');
    await expect(page.locator('[data-matches]')).toContainText(es ? 'Hogar de EE. UU.' : 'U.S. Household');
  });

  test('recipe review and confirmation stay paired and zoomable in ' + lang, async ({page}) => {
    await page.setViewportSize({width:320, height:568});
    await page.goto(path);
    const pair = page.locator('#recipes .fl-review-pair');
    await expect(pair).toBeVisible();
    await expect(pair.locator('figcaption')).toContainText(es ? 'quesadillas' : 'rice bowls');
    await expect(pair.locator('[data-zoom]')).toHaveCount(2);
    for (const step of ['review','confirm']) {
      const base = '/screens/' + lang + '/shopping-' + step + '-';
      const proof = pair.locator('a[href$="' + base + '1000.webp"]');
      await proof.scrollIntoViewIfNeeded();
      const img = proof.locator('img');
      await expect(img).toHaveAttribute('alt', es ? /½ taza de queso/ : /¼ cup of corn/);
      await img.evaluate(image => image.decode());
      const bounds = await img.boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
      const caption = proof.locator(':scope > span');
      // The last word and its zoom arrow must share a line.
      expect(await caption.evaluate(node => {
        const text = node.firstChild;
        const last = text.textContent.trimEnd().length;
        const word = document.createRange();
        word.setStart(text, last - 1);
        word.setEnd(text, last);
        return Math.abs(word.getBoundingClientRect().top - node.lastElementChild.getBoundingClientRect().top);
      })).toBeLessThan(3);
      await proof.click();
      const zoom = page.locator('#screen-dialog img');
      await expect(zoom).toBeVisible();
      expect(await zoom.evaluate(async image => { await image.decode(); return image.naturalWidth; })).toBe(1000);
      expect((await zoom.getAttribute('src')).endsWith(base + '1000.webp')).toBe(true);
      await page.keyboard.press('Escape');
      await expect(proof).toBeFocused();
    }
    await page.getByRole('searchbox').fill(es ? 'queso' : 'corn');
    await expect(pair).toBeHidden();
  });
}
