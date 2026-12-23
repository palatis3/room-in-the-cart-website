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
      ['dinner','build15-dinners-1000','#pantry-dinner'],
      ['shop','08-beans-partial','#shopping-count'],
    ]) {
      await expect(current).toHaveAttribute('data-sample',pear);
      const character = current.locator('.fl-pear-friend');
      // Decode only the settled WebKit source, and check the phone as well as the pear.
      for (const image of [character, current.locator('.fl-phone img')]) {
        await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
        await image.evaluate(img => img.decode());
      }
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

  test('guide links keep the dinner heading in view after a late layout change in ' + lang, async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.addInitScript(() => {
      // Reproduce a late shift in an earlier guide section on the frame after
      // focus. Disable browser anchoring to exercise the site's own recovery.
      if (location.hash !== '#pantry-dinner') return;
      document.addEventListener('focusin', event => {
        if (!event.target.matches('#pantry-dinner h2')) return;
        requestAnimationFrame(() => {
          document.documentElement.style.overflowAnchor = 'none';
          document.querySelector('#record-food').style.paddingBottom = '120vh';
          document.documentElement.dataset.guideShift = 'true';
        });
      });
    });
    await page.goto(path + '#iphone-features');
    const frame = page.locator('.fl-evidence');
    await frame.locator('[data-step="1"]').click();
    const dinner = frame.locator('[data-sample=dinner] .fl-lesson');
    await expect(dinner).toBeVisible();
    await dinner.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-guide-shift','true');
    const heading = page.locator('#pantry-dinner h2');
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport({ratio:1});
    await expect.poll(() => heading.evaluate(h => h.getBoundingClientRect().top >=
      document.querySelector('.site-header').getBoundingClientRect().bottom - 1)).toBeTruthy();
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
    await expect(page.locator('.fl-feature:visible')).toHaveCount(119);
    await search.fill(es ? 'compartir' : 'sharing');
    await expect(page.locator('[data-matches]')).toContainText(es ? 'Hogar de EE. UU.' : 'U.S. Household');
  });

  test('shopping import review and confirmation stay paired and zoomable in ' + lang, async ({page}) => {
    await page.setViewportSize({width:320, height:568});
    await page.goto(path);
    const pair = page.locator('#recipes .fl-review-pair');
    await expect(pair).toBeVisible();
    await expect(pair.locator('figcaption')).toContainText(es ? 'seis productos' : 'six groceries');
    await expect(pair.locator('[data-zoom]')).toHaveCount(2);
    for (const step of ['review','confirm']) {
      const base = '/screens/' + lang + '/shopping-' + step + '-';
      const proof = pair.locator('a[href$="' + base + '1000.webp"]');
      await proof.scrollIntoViewIfNeeded();
      const img = proof.locator('img');
      await expect(img).toHaveAttribute('alt', es ? /seis productos/ : /six groceries/);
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

for (const [locale, path] of [['en-US', '/features/'], ['es-MX', '/es/funciones/']]) {
  test('slow dinner art never replaces a ready sample or overtakes a later tap in ' + locale, async ({ page }) => {
    await page.setViewportSize({width:390, height:844});
    let resume;
    const hold = new Promise(resolve => { resume = resolve; });
    let waiting = false;
    await page.route('**/screens/' + locale + '/build15-dinners-*.webp', async route => {
      waiting = true;
      await hold;
      await route.continue();
    });
    try {
      await page.goto(path, {waitUntil:'domcontentloaded'});
      const frame = page.locator('.fl-evidence');
      const current = frame.locator('[data-sample]:visible');
      const next = frame.locator('[data-step="1"]');
      const previous = frame.locator('[data-step="-1"]');
      await expect(current.locator('.fl-phone img')).toHaveJSProperty('complete',true);
      await next.click();
      await expect.poll(() => waiting).toBe(true);
      expect(await current.getAttribute('data-sample')).toBe('detective');
      await expect(frame.locator('.fl-samples')).toHaveAttribute('aria-busy','true');
      await next.click();
      await expect(current).toHaveAttribute('data-sample','shop');
      await expect(frame.locator('.fl-steps b')).toHaveText('3');
      resume();
      await expect(frame.locator('[data-sample=dinner] .fl-phone img')).toHaveJSProperty('complete',true);
      await expect(current).toHaveAttribute('data-sample','shop');
      await previous.click();
      await expect(current).toHaveAttribute('data-sample','dinner');
      await expect(frame.locator('.fl-samples')).not.toHaveAttribute('aria-busy','true');
      expect(await current.locator('img').evaluateAll(images =>
        images.length === 2 && images.every(img => img.complete && img.naturalWidth > 0))).toBe(true);
    } finally {
      resume();
    }
  });

  test('a missing preview keeps the localized dinner description and guide usable in ' + locale, async ({ page }) => {
    await page.setViewportSize({width:320, height:568});
    await page.route('**/screens/' + locale + '/build15-dinners-*.webp', route => route.abort());
    await page.goto(path);
    const frame = page.locator('.fl-evidence');
    const sample = frame.locator('[data-sample="dinner"]');
    const alt = await sample.locator('.fl-phone img').getAttribute('alt');
    await frame.locator('[data-step="1"]').click();
    await expect(sample.locator('.fl-image-description')).toBeVisible();
    await expect(sample.locator('.fl-image-description')).toHaveText(alt);
    await expect(sample.locator('.fl-art')).toBeHidden();
    await expect(sample.locator('.fl-lesson')).toHaveAttribute('href', /#pantry-dinner$/);
    await frame.locator('[data-step="1"]').click();
    await expect(frame.locator('[data-sample=shop] .fl-phone')).toBeVisible();
  });
}

test('a slow language change shows the translated dinner description until the phone is ready', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/features/');
  await page.locator('.fl-steps [data-step="1"]').click();
  await expect(page.locator('[data-sample=dinner] .fl-phone')).toBeVisible();
  let resume;
  const hold = new Promise(resolve => { resume = resolve; });
  await page.route('**/screens/es-MX/build15-dinners-*.webp', async route => {
    await hold;
    await route.continue();
  });
  try {
    await page.locator('.switch-lang:visible').click({noWaitAfter:true});
    await expect(page.locator('html')).toHaveAttribute('lang','es-MX');
    const dinner = page.locator('[data-sample=dinner]');
    const text = dinner.locator('.fl-image-description');
    await expect(text).toBeVisible();
    await expect(text).toHaveText(await dinner.locator('.fl-phone img').getAttribute('alt'));
    await expect(dinner.locator('.fl-lesson')).toBeVisible();
    await expect(dinner.locator('.fl-art')).toBeHidden();
    resume();
    await expect(dinner.locator('.fl-phone')).toBeVisible();
    await expect(text).toBeHidden();
  } finally { resume(); }
});
