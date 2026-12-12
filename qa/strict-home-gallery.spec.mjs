import { test, expect } from '@playwright/test';

for (const [home, lang] of [['/', 'en'], ['/es/', 'es']]) {
  const es = lang === 'es';
  const topics = es ? ['Cena', 'Poner un recordatorio', 'Vista de la lista', 'Escanear un ticket'] : ['Dinner', 'Set a reminder', 'List preview', 'Scan a receipt'];
  const tool = es ? '/es/plan-de-comidas/#ingredient-dinners' : '/meal-planner/#ingredient-dinners';
  const list = es ? '/es/lista-del-super/#worksheet' : '/grocery-list/#worksheet';
  const reminder = es ? '/es/iphone/inventario-de-alimentos/#package-date' : '/iphone/food-inventory/#package-date';
  const receipt = es ? '/es/del-ticket-a-la-despensa/#example' : '/receipt-to-pantry/#example';
  const destinations = [tool, reminder, list, receipt];
  const dish = es ? 'Enfrijoladas con queso fresco' : 'Skillet black bean quesadillas';
  const shortage = es ? '300 g' : '3 oz';
  const keys = ['dinner', 'dates', 'shopping', 'receipts'];
  const pause = es ? 'Pausar los ejemplos' : 'Pause feature rotation';
  const play = es ? 'Reproducir los ejemplos' : 'Play feature rotation';

  test('read or choose a kitchen story on a small phone in ' + lang, async ({page}) => {
    await page.setViewportSize({width:320,height:680});
    await page.goto(home);
    const gallery = page.locator('[data-kitchen-gallery]');
    const group = gallery.getByRole('group');
    await expect(group.getByRole('button')).toHaveText(topics);
    await group.scrollIntoViewIfNeeded();
    for (const button of await group.getByRole('button').all()) {
      await expect(button).toBeInViewport({ratio:1});
      const box = await button.boundingBox();
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    }
    const picture = gallery.locator('.gallery-art:visible');
    expect((await group.boundingBox()).y + (await group.boundingBox()).height).toBeLessThanOrEqual((await picture.boundingBox()).y + 1);
    await expect(gallery.getByRole('button', {name:play})).toBeVisible();
    const fixedHeadline = await page.locator('h1').innerText();
    const before = await page.locator('#app-features').evaluate(el => el.getBoundingClientRect().top + scrollY);
    for (const [index, name] of topics.entries()) {
      const choice = group.getByRole('button', {name,exact:true});
      await choice.click();
      await expect(choice).toHaveAttribute('aria-pressed','true');
      const panel = gallery.getByRole('article');
      await expect(panel).toHaveCount(1);
      await expect(panel).toHaveAttribute('id','story-' + keys[index]);
      const link = panel.getByRole('link');
      await expect(link).toHaveAttribute('href', destinations[index]);
      if (keys[index] === 'shopping') {
        const rows = panel.getByRole('listitem');
        await expect(rows).toHaveCount(3);
        await expect(rows.last()).toContainText(es ? '3 latas' : '3 cans');
        await expect(rows.last()).toContainText(es ? 'Frijoles negros' : 'Black beans');
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
      } else {
        await panel.locator('img').evaluate(img => img.decode());
      }
      await expect(page.locator('h1')).toHaveText(fixedHeadline);
      const after = await page.locator('#app-features').evaluate(el => el.getBoundingClientRect().top + scrollY);
      expect(Math.abs(after - before)).toBeLessThanOrEqual(2);
    }
    await expect(gallery.getByRole('button', {name:play})).toBeVisible();
    await expect(page.locator('.kitchen-chef')).toHaveCSS('animation-name','none');
  });

  test('the illustrated dinner matches the finder and reopening tools keeps personal entries in ' + lang, async ({page}) => {
    await page.goto(home);
    const tools = page.getByRole('link',{name:es ? 'Ver las 9 herramientas gratis' : 'Browse all 9 free tools',exact:true});
    await expect(tools).toHaveAttribute('href', es ? '/es/funciones/#web-tools' : '/features/#web-tools');
    const dinner = page.locator('#story-dinner');
    await expect(dinner.getByRole('heading')).toHaveText(dish);
    await expect(dinner.locator('p:not(.context-label)')).toContainText(shortage);
    await dinner.getByRole('link').click();
    const finder = page.locator('#ingredient-dinners');
    const first = finder.locator('[data-match-results] article').first();
    await expect(first.getByRole('heading')).toHaveText(dish);
    await expect(first.getByRole('listitem')).toContainText(shortage);
    const amount = finder.locator('[name=available]').first();
    await amount.fill('9');
    await amount.blur();
    await page.goto(home);
    await dinner.getByRole('link').click();
    await expect(amount).toHaveValue('9');

    await page.goto(home);
    const preview = page.getByRole('button', {name:topics[2],exact:true});
    await preview.click();
    const open = page.locator('#story-shopping').getByRole('link');
    await open.click();
    await expect(page).toHaveURL(url => url.pathname + url.hash === list);
    const entry = page.locator('[data-quick-grocery] input[name=grocery]');
    const custom = es ? 'Chile guajillo' : 'Smoked paprika';
    await entry.fill(custom);
    await entry.press('Enter');
    await page.goto(home);
    await preview.click();
    await open.click();
    await expect(page.locator('#worksheet tbody input[type=text]').first()).toHaveValue(custom);
  });

  test('rotation pauses, resumes and yields to keyboard selection in ' + lang, async ({page}) => {
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.clock.install();
    await page.goto(home);
    const gallery = page.locator('[data-kitchen-gallery]');
    await expect(gallery).not.toHaveAttribute('data-rotating');
    await page.clock.runFor(10000);
    await expect(gallery.getByRole('article')).toHaveAttribute('id','story-dinner');
    await gallery.locator('.gallery-stage').scrollIntoViewIfNeeded();
    await expect(gallery).toHaveAttribute('data-rotating', '');
    const active = gallery.getByRole('article');
    await expect(gallery.getByRole('button',{name:pause})).toBeVisible();
    await page.clock.runFor(9500);
    await expect(active).toHaveAttribute('id','story-dates');
    await gallery.getByRole('button',{name:pause}).click();
    await page.clock.fastForward(20000);
    await expect(active).toHaveAttribute('id','story-dates');
    await gallery.getByRole('button',{name:play}).press('Enter');
    await page.clock.runFor(9500);
    await expect(active).toHaveAttribute('id','story-shopping');
    const last = gallery.getByRole('button',{name:topics[3],exact:true});
    await last.focus();
    await last.press('Enter');
    await page.clock.fastForward(20000);
    await expect(active).toHaveAttribute('id','story-receipts');
    await expect(last).toBeFocused();
    await expect(page).toHaveURL(url => !url.hash);
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(gallery.getByRole('button',{name:play})).toBeVisible();
  });

  test('all four guides are reachable without animation or scripts in ' + lang, async ({browser,baseURL}) => {
    const page = await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:320,height:568}});
    try {
      await page.goto(home);
      const gallery = page.locator('[data-kitchen-gallery]');
      await expect(gallery.getByRole('button')).toHaveCount(0);
      const links = gallery.getByRole('navigation').getByRole('link');
      await expect(links).toHaveCount(destinations.length);
      for (const [i, path] of destinations.entries()) {
        await expect(links.nth(i)).toHaveAttribute('href', path);
      }
      await links.last().click();
      await expect(page).toHaveURL(url => url.pathname + url.hash === receipt);
      await expect(page.locator('[data-receipt-demo]')).toBeInViewport();
    } finally { await page.close(); }
  });
}
