import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const { destinations } = JSON.parse(readFileSync(new URL('./feature-directory-baseline.json', import.meta.url)));
const tools = { pantry:'stock', restock:'stock', list:'stock', meals:'cook', recipes:'cook', scaler:'cook',
  calculator:'math', estimate:'math', secondstore:'math' };

for (const [locale, directory] of [['en-US', '/features/'], ['es-MX', '/es/funciones/']]) {
  test('Jump to a group, tap the explanation, and return to the same free tool in ' + locale, async ({ page }) => {
    await page.setViewportSize({ width:390, height:844 });
    await page.goto(directory + '#web-tools');
    const jumps = page.locator('.fl-tool-skips a');
    await expect(jumps).toHaveCount(3);
    await expect(page.locator('.fl-quick li')).toHaveCount(9);
    for (const [i, group] of ['stock','cook','math'].entries()) {
      const heading = page.locator('#tools-' + group);
      await jumps.nth(i).click();
      await expect(heading).toBeFocused();
      await expect(heading).toBeInViewport({ ratio:1 });
      await expect(heading.locator('img')).toHaveAttribute('src', new RegExp('/tool-pear-' + group + '[.]webp$'));
      const first = page.locator('.fl-tool-shelf').nth(i).locator('li').first();
      const link = first.locator('a');
      const href = await link.getAttribute('href');
      // Check the actual hit target below the label without clicking through another element.
      const point = await first.locator('p').evaluate(p => {
        const box = p.getBoundingClientRect();
        const x = box.left + box.width / 2, y = box.top + box.height / 2;
        return document.elementFromPoint(x, y)?.closest('a') === p.previousElementSibling ? {x,y} : null;
      });
      expect(point).not.toBeNull();
      await page.mouse.click(point.x, point.y);
      await expect(page).toHaveURL(url => url.pathname + url.search + url.hash === href);
      await page.goBack();
      await expect(link).toBeFocused();
    }
  });

  for (const group of ['stock','cook','math']) {
    test('The ' + group + ' tools show real localized iPhone examples with usable exits in ' + locale, async ({page}) => {
      for (const [key, pear] of Object.entries(tools)) {
        if (pear !== group) continue;
        await page.setViewportSize({ width:390, height:844 });
        await page.goto(destinations['task-' + key][locale]);
        await expect(page.locator('body')).toHaveAttribute('data-tool', key);
        const back = page.locator('.ks-workspace-intro .ks-kicker a');
        await expect(back).toHaveAttribute('href', directory + '#web-tools');
        await expect(back).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        const stem = key === 'list' ? 'grocery-pear-cart' : 'tool-pear-' + pear;
        const art = page.locator('.ks-workspace-intro img[src$="' + stem + '.webp"]');
        await expect(art).toBeVisible();
        await page.setViewportSize({ width:1440, height:900 });
        const frame = await art.boundingBox();
        expect(Math.abs(frame.width - frame.height), 'Keep the character fully visible').toBeLessThan(1);
        await page.setViewportSize({ width:390, height:844 });
        const example = page.locator('main .ft-example');
        const open = example.locator('[data-zoom]');
        await expect(example.locator('figcaption')).toHaveText(/.{20}/);
        await expect(open.locator('img')).toHaveAttribute('src', new RegExp('/' + locale + '/webtool-' + key + '-350[.]webp$'));
        await open.scrollIntoViewIfNeeded();
        await open.press('Enter');
        const dialog = page.locator('#screen-dialog');
        await expect(dialog).toBeVisible();
        await expect(dialog.locator('img')).toHaveAttribute('src', new RegExp('/' + locale + '/webtool-' + key + '-900[.]webp$'));
        await expect.poll(() => dialog.locator('img').evaluate(img => img.naturalWidth)).toBe(900);
        await dialog.locator('[data-close-zoom]').click();
        await expect(open).toBeFocused();
        await page.setViewportSize({ width:320, height:640 });
        await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
        expect(await example.evaluate(el => el.scrollWidth - el.clientWidth), key).toBeLessThanOrEqual(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), key).toBe(320);
      }
    });
  }
}

for (const locale of ['en-US', 'es-MX']) {
  test('Ingredient names stay readable with large text on a tablet in ' + locale, async ({page}) => {
    await page.setViewportSize({ width:1024, height:768 });
    await page.goto(destinations['task-meals'][locale] + '?from=tools#ingredient-dinners');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    const picker = page.locator('.wm-food-value').first();
    await expect(picker).toBeVisible();
    const bounds = await picker.boundingBox();
    expect(bounds.width).toBeGreaterThan(350);
    expect(bounds.height).toBeLessThan(185);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1024);
  });
}

for (const locale of ['en-US', 'es-MX']) {
  test('Large type stacks travel costs and serving choices before labels fragment in ' + locale, async ({page}) => {
    const tools = {secondstore:768, scaler:320};
    for (const [key,width] of Object.entries(tools)) {
      await page.setViewportSize({ width, height:768 });
      await page.goto(destinations['task-' + key][locale]);
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      const first = selector => page.locator(selector).first().boundingBox();
      if (key === 'secondstore') {
        const title = await first('.ss-basket-heading .ss-label');
        expect(title.width).toBeGreaterThan(290);
        expect(title.height).toBeLessThan(140);
      } else {
        for (const selector of ['.rs-presets button', '.rs-ledger .rs-key']) {
          expect((await first(selector)).width).toBeGreaterThan(width * .60);
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });
}

test('All three Editar links fit their shelf rows on desktop', async ({page}) => {
  await page.setViewportSize({width:1440, height:900});
  await page.goto(destinations['task-restock']['es-MX']);
  const links = page.locator('.stock-edit');
  await expect(links).toHaveCount(3);
  await page.evaluate(() => document.fonts.ready);
  for (const link of await links.all()) {
    await expect(link).toBeVisible();
    expect(await link.evaluate(el => {
      const words = document.createRange();
      words.selectNodeContents(el);
      return words.getClientRects().length === 1 && el.clientWidth >= el.scrollWidth - 1;
    })).toBe(true);
  }
});

for (const locale of ['en-US', 'es-MX']) {
  test('A dinner keeps its ingredient details open when portions change in ' + locale, async ({page}) => {
    const es = locale === 'es-MX';
    await page.goto(destinations['task-meals'][locale]);
    const meal = page.locator(es ? '[data-match-id=enfrijoladas]' : '[data-match-id=quesadillas]');
    const details = meal.locator('.wm-dinner-amounts');
    await details.locator('summary').click();
    const original = await details.locator('dl').innerText();
    await page.locator('#wm-match-servings').selectOption('4');
    await expect(details.locator('dl')).toBeVisible();
    await expect(details.locator('summary')).toContainText(es ? '4 porciones' : '4 servings');
    await expect(page.locator('[data-dinner-context]')).toContainText(es ? '4 porciones' : '4 servings');
    expect(await details.locator('dl').innerText()).not.toEqual(original);
    await page.locator('#wm-match-servings').selectOption('2');
    await expect(details.locator('dl')).toHaveText(original, {useInnerText:true});
  });
  test('Phone zoom keeps secondary actions and travel amounts readable in ' + locale, async ({page}) => {
    await page.setViewportSize({width:320, height:640});
    for (const [key, selector] of [
      ['recipes', '.cook-basket .button'], ['meals', '.se-smaller-dinner .se-screen > span'], ['secondstore','.ss-allowance strong']
    ]) {
      await page.goto(destinations['task-' + key][locale]);
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      const control = page.locator(selector);
      await expect(control).toBeVisible();
      expect((await control.boundingBox()).height, key).toBeLessThan(230);
      if (key === 'recipes') {
        // Complete words must fit even when the phone needs several lines.
        expect(await control.evaluate(el => {
          const text = el.firstChild;
          return [...text.data.matchAll(/\S+/g)].every(match => {
            const range = document.createRange();
            const start = match.index;
            range.setStart(text, start);
            range.setEnd(text, start + match[0].length);
            return range.getClientRects().length === 1;
          });
        })).toBe(true);
      }
      expect(await control.evaluate(el => el.scrollWidth - el.clientWidth), key).toBeLessThanOrEqual(1);
    }
  });
}

test('Back retains the manually scrolled cost row after the directory settles', async ({page}) => {
  await page.setViewportSize({width:393,height:659});
  async function settleDirectory() {
    // The directory aligns its hash after font layout and two paint frames.
    // Use the same settled position for the outbound and return measurements.
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
    });
  }
  await page.goto('/es/funciones/#web-tools');
  await settleDirectory();
  const link = page.locator('.fl-quick a[href*="gasto-del-super"]');
  await link.evaluate(el => window.scrollBy({top:el.getBoundingClientRect().top - 225, behavior:'instant'}));
  await settleDirectory();
  const top = (await link.boundingBox()).y;
  expect(Math.abs(top - 225)).toBeLessThanOrEqual(1);
  await expect(link).toBeInViewport({ratio:1});
  await link.click();
  await expect(page.locator('#trip-estimator')).toBeVisible();
  await page.goBack();
  await expect(link).toBeFocused();
  await settleDirectory();
  expect(Math.abs((await link.boundingBox()).y - top)).toBeLessThanOrEqual(3);
});
