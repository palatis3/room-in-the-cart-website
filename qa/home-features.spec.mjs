import { expect, test } from '@playwright/test';

for (const [url, locale, firstLink] of [
  ['/', 'en-US', '/household/#hh-basket'],
  ['/es/', 'es-MX', '/es/plan-gratis/'],
]) {
  test('feature slider works with buttons, keys and native scrolling in ' + locale, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(url + '#app-highlights');
    const slider = page.locator('[data-feature-slider]');
    const track = slider.locator('.hf-track');
    const cards = track.locator('article');
    const position = slider.locator('[data-position]');
    const back = slider.locator('[data-step="-1"]');
    const next = slider.locator('[data-step="1"]');
    await expect(cards).toHaveCount(6);
    await expect(back).toHaveAttribute('aria-disabled', 'true');
    await expect(cards.first().getByRole('link')).toHaveAttribute('href', firstLink);

    for (let index = 1; index < 6; index++) {
      await next.click();
      await expect(position).toHaveText((index + 1) + ' / 6');
      await expect.poll(() => cards.nth(index).evaluate(card =>
        Math.abs(card.getBoundingClientRect().left - card.parentElement.getBoundingClientRect().left)
      )).toBeLessThan(2);
    }
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    await back.click();
    await track.focus();
    await track.press('Home');
    await expect(position).toHaveText('1 / 6');
    await track.press('ArrowRight');
    await expect(position).toHaveText('2 / 6');
    await track.press('End');
    await expect(position).toHaveText('6 / 6');
    await track.evaluate(el => el.scrollTo({ left: 0, behavior: 'instant' }));
    await expect(position).toHaveText('1 / 6');
    await expect(slider.getByRole('status')).toContainText(await cards.first().locator('h3').innerText());
    await expect(page.locator('html')).toHaveAttribute('lang', locale);

    await track.focus();
    await track.press('ArrowRight');
    await track.press('ArrowRight');
    await page.keyboard.press('Tab');
    const currentGuide = cards.nth(2).getByRole('link');
    await expect(currentGuide).toBeFocused();
    const guidePath = await currentGuide.getAttribute('href');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(href => href.pathname + href.hash === guidePath);
  });

  test('a swipe reveals the pantry capture and carries that feature to the other language in ' + locale, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    try {
      const page = await context.newPage();
      await page.goto(baseURL + url + '#app-highlights');
      const track = page.locator('.hf-track');
      await expect(track).toBeInViewport();
      await expect(track.locator('#feature-pantry img')).toHaveCount(0);
      const rect = await track.boundingBox();
      const y = Math.round(rect.y + Math.min(rect.height / 2, 130));
      const start = Math.round(rect.x + rect.width * .86);
      const distance = Math.round(rect.width * .74);
      const touch = await context.newCDPSession(page);
      const send = (type, x) => touch.send('Input.dispatchTouchEvent', {
        type, touchPoints: x === null ? [] : [{ x, y }],
      });
      await send('touchStart', start);
      for (let step = 1; step <= 10; step++) {
        await send('touchMove', start - Math.round(distance * step / 10));
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
      }
      await send('touchEnd', null);
      await expect(page.locator('[data-position]')).toHaveText('2 / 6');
      await expect(track.locator('#feature-pantry img')).toBeInViewport();
      await expect(page).toHaveURL(/#feature-pantry$/);
      await page.locator('.switch-lang').click();
      await expect(page).toHaveURL(/#feature-pantry$/);
      await expect(page.locator('[data-position]')).toHaveText('2 / 6');
      await expect(page.locator('html')).toHaveAttribute('lang', locale === 'en-US' ? 'es-MX' : 'en-US');
    } finally {
      await context.close();
    }
  });

  test('all six app features and guides are readable without JS in ' + locale, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 568 } });
    const page = await context.newPage();
    await page.goto(test.info().project.use.baseURL + url + '#app-highlights');
    const section = page.locator('[data-feature-slider]');
    await expect(section.locator('article h3')).toHaveCount(6);
    await expect(section.getByRole('button')).toHaveCount(0);
    const last = section.locator('article a').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
    await last.click();
    await expect(page).toHaveURL(locale === 'es-MX' ? /compra-del-super-incompleta/ : /receipt-to-pantry/);
    await context.close();
  });
}
