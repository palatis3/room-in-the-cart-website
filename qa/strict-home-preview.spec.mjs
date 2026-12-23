import { expect, test } from '@playwright/test';

for (const [locale, path, shopping] of [
  ['en-US', '/', '/grocery-list/#worksheet'],
  ['es-MX', '/es/', '/es/lista-del-super/#worksheet'],
]) {
  const es = locale === 'es-MX';
  test('the dinner preview clears both actions from compact through desktop in ' + locale, async ({page}) => {
    await page.goto(path);
    await expect(page.locator('.hero-intro .context-label')).toHaveText(es ? 'Gratis en tu navegador · Sin cuenta' : 'Free in your browser · No account needed');
    await expect(page.locator('.hero-scene .phone-caption')).toHaveText(es ? 'Vista previa en iPhone' : 'iPhone preview');
    await expect(page.locator('.overview-photo img')).toHaveAccessibleName(es ? /Quesadillas de huevo/ : /Egg quesadillas/);
    await expect(page.locator('.capability-receipt img')).toHaveAccessibleName(es ? /renglones impresos/ : /printed grocery lines/);
    await expect(page.locator('.capability-voice img')).toHaveAccessibleName(es ? /quedan 6 de las 8/ : /6 tortillas left/);
    await expect(page.locator('.kitchen-chef')).toHaveAttribute('alt', '');
    const phone = page.locator('.hero-phone');
    await expect(phone).toHaveAccessibleName(es ? /Ampliar.*iPhone/ : /Enlarge.*iPhone/);
    await expect(phone).toHaveAttribute('href', new RegExp('/' + locale + '/build15-dinners-1000.webp$'));
    for (const [width,height] of [[320,568],[360,780],[390,844],[430,932],[760,1000],[768,1024],[1024,768],[1440,960]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(() => document.fonts.ready);
      const intro = await page.locator('.hero-intro').boundingBox();
      const frame = await page.locator('.phone-window').boundingBox();
      const expand = await page.locator('.expand-icon').boundingBox();
      const content = await page.locator('.hero-intro h1').boundingBox();
      expect(frame.height).toBeGreaterThan(140);
      expect(Math.min(expand.height, expand.width)).toBeGreaterThanOrEqual(44);
      expect(expand.x).toBeGreaterThan(frame.x + frame.width);
      if (width < 761) {
        expect(frame.y).toBeGreaterThan(intro.y + intro.height);
        // Measure inside the bezel, before the decorative tilt changes its bounding box.
        const screen = await phone.locator('img').evaluate(async img => {
          await img.decode();
          return {
            source: img.naturalWidth / img.naturalHeight,
            displayed: img.clientWidth / img.clientHeight,
            fit: getComputedStyle(img).objectFit,
          };
        });
        expect(screen.fit).toBe('contain');
        expect(Math.abs(screen.source - 360 / 782)).toBeLessThan(.006);
        expect(Math.abs(screen.displayed - screen.source)).toBeLessThan(.006);
        const caption = await page.locator('.hero-scene .phone-caption').boundingBox();
        for (const element of [frame, await page.locator('.overview-photo').boundingBox(),
          await page.locator('.hero-scene .kitchen-chef').boundingBox()]) {
          expect(caption.y).toBeGreaterThan(element.y + element.height);
        }
      } else expect(frame.x).toBeGreaterThan(content.x + content.width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (width === 390) {
        await expect(phone).toBeInViewport({ratio:.95});
        await expect(page.locator('.hero-actions a').first()).toBeInViewport({ratio:1});
        await expect(page.locator('.overview-action')).toBeInViewport({ratio:1});
      }
    }
  });

  test('open the localized phone and recipe, return and make a list in ' + locale, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(path);
    const viewer = page.locator('#screen-dialog');
    for (const [selector, stem] of [['.hero-phone','dinners'], ['.recipe-screen','recipe']]) {
      const link = page.locator(selector);
      const filename = '/' + locale + '/build15-' + stem + '-1000.webp';
      expect(await page.evaluate(suffix => performance.getEntriesByType('resource').some(r => r.name.endsWith(suffix)),filename)).toBe(false);
      if (stem === 'dinners') await link.locator('.expand-icon').click();
      else await link.press('Enter');
      await expect(viewer).toBeVisible();
      expect((await viewer.locator('img').getAttribute('src')).endsWith(filename)).toBe(true);
      await viewer.locator('img').evaluate(img => img.decode());
      await page.keyboard.press('Escape');
      await expect(viewer).toBeHidden();
      await expect(link).toBeFocused();
    }
    await expect(page.locator('.stock-story li').last()).toContainText(es ? '½ taza de queso' : '½ cup of shredded cheese');
    for (const img of await page.locator('.overview-cards img').all()) {
      await img.scrollIntoViewIfNeeded();
      const error = await img.evaluate(async element => {
        await element.decode();
        const aspect = element.getAttribute('width') / element.getAttribute('height');
        return Math.abs(aspect - element.naturalWidth / element.naturalHeight);
      });
      expect(error).toBeLessThan(.01);
    }
    await page.locator('.last-call a').click();
    await expect(page).toHaveURL(url => url.pathname + url.hash === shopping);
    await expect(page.locator('#worksheet')).toBeInViewport();
  });

  test('closing one preview keeps the next keyboard choice in ' + locale, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(path);
    const viewer = page.locator('#screen-dialog');
    const recipe = page.locator('.recipe-screen');
    await page.locator('.hero-phone').press('Enter');
    await expect(viewer).toBeVisible();
    // Select the next screenshot after the close handler runs, but before its
    // deferred focus restoration. Do not rely on a busy runner for this order.
    await page.evaluate(() => {
      window.addEventListener('popstate', () => {
        document.querySelector('.recipe-screen').focus();
      }, {once:true});
    });
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expect(recipe).toBeFocused({timeout:1000});
    await page.keyboard.press('Enter');
    await expect(viewer).toBeVisible();
    await expect(viewer.locator('img')).toHaveAttribute('src', await recipe.evaluate(link => link.href));
  });

  test('direct paths survive a gallery script failure in ' + locale, async ({page}) => {
    await page.route('**/kitchen-gallery.js', route => route.abort());
    await page.goto(path);
    await expect(page.locator('.gallery-choices')).toBeHidden();
    const links = page.locator('.gallery-direct a');
    await expect(links).toHaveCount(4);
    for (const link of await links.all()) await expect(link).toBeVisible();
    await links.nth(2).click();
    await expect(page).toHaveURL(url => url.pathname + url.hash === shopping);
  });
}
