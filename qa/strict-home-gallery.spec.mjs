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
        const photo = panel.locator('img');
        await photo.evaluate(img => img.decode());
        await expect(photo).toHaveAccessibleName(/\S/);
        if (keys[index] === 'dates') await expect(photo).toHaveAccessibleName(es ? /limón/ : /lime/);
        if (keys[index] === 'receipts') await expect(photo).toHaveAccessibleName(es ? /jitomates/ : /tomatoes/);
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

  test('Back returns to the preview that led to the guide in ' + lang, async ({page}) => {
    await page.setViewportSize({width: 390, height: 844});
    await page.goto(home);
    const gallery = page.locator('[data-kitchen-gallery]');
    const current = gallery.locator('[aria-pressed=true]');
    await page.evaluate(() => history.replaceState({...history.state, example: 17}, ''));
    const previous = await page.evaluate(() => history.length);
    for (const index of [1, 2, 3, 0]) {
      await gallery.getByRole('button', {name: topics[index], exact: true}).click();
      const cta = gallery.getByRole('article').getByRole('link');
      await cta.click();
      await expect(page).toHaveURL(destinations[index]);
      await page.goBack();
      await expect(page).toHaveURL(home);
      await expect(current).toHaveText(topics[index]);
      await expect(gallery.getByRole('article')).toHaveAttribute('id', 'story-' + keys[index]);
      await expect(cta).toHaveAttribute('href', destinations[index]);
      await expect(gallery.getByRole('button', {name: play})).toBeVisible();
      expect(await page.evaluate(() => history.state?.example)).toBe(17);
      expect(await page.evaluate(() => history.length)).toBe(previous + 1);
    }
  });

  test('an automatic preview keeps its place only on this visit in ' + lang, async ({page}) => {
    await page.emulateMedia({reducedMotion: 'no-preference'});
    await page.clock.install();
    await page.goto(home);
    const gallery = page.locator('[data-kitchen-gallery]');
    const current = gallery.locator('[aria-pressed=true]');
    await gallery.locator('.gallery-stage').scrollIntoViewIfNeeded();
    await expect(gallery).toHaveAttribute('data-rotating', '');
    await page.clock.fastForward(5500);
    await expect(current).toHaveText(topics[1]);
    await gallery.getByRole('article').getByRole('link').click();
    await expect(page).toHaveURL(reminder);
    await page.goBack();
    await expect(current).toHaveText(topics[1]);
    await expect(gallery.getByRole('button', {name: play})).toBeVisible();
    await page.clock.fastForward(11000);
    await expect(current).toHaveText(topics[1]);
    await page.goto(list);
    await page.goto(home);
    await expect(current).toHaveText(topics[0]);
    await expect(gallery.getByRole('button', {name: pause})).toBeVisible();
  });

  test('a browser that blocks history writes can still open a guide in ' + lang, async ({page}) => {
    await page.goto(home);
    await page.evaluate(() => {
      history.replaceState = () => { throw new DOMException('Unavailable', 'SecurityError'); };
    });
    const gallery = page.locator('[data-kitchen-gallery]');
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await gallery.getByRole('button', {name: topics[3], exact: true}).click();
    await gallery.getByRole('article').getByRole('link').click();
    await expect(page).toHaveURL(receipt);
    expect(errors).toEqual([]);
  });

  test('one icon on the artwork leaves grocery labels and tools readable in ' + lang, async ({page}) => {
    await page.goto(home);
    const gallery = page.locator('[data-kitchen-gallery]');
    const control = gallery.getByRole('button', {name: play});
    await expect(control).toHaveText('');
    await expect(control.locator('svg path:visible')).toHaveCount(1);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 761, 1440]) {
      await page.setViewportSize({width, height: 844});
      for (const key of keys) {
        await gallery.locator('[data-scene=' + key + ']').click();
        const panel = gallery.getByRole('article');
        const art = await panel.locator('.gallery-art').boundingBox();
        const box = await control.boundingBox();
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.x).toBeGreaterThan(art.x);
        expect(box.y).toBeGreaterThan(art.y);
        expect(box.x + box.width).toBeLessThan(art.x + art.width);
        expect(box.y + box.height).toBeLessThan(art.y + art.height);
        if (key === 'shopping') {
          const covered = await panel.locator('.gallery-list').evaluate((list, icon) => {
            const walker = document.createTreeWalker(list, NodeFilter.SHOW_TEXT);
            const range = document.createRange();
            for (let node; (node = walker.nextNode());) {
              range.selectNodeContents(node);
              for (const rect of range.getClientRects()) {
                if (rect.right > icon.x && rect.left < icon.x + icon.width &&
                    rect.bottom > icon.y && rect.top < icon.y + icon.height) return node.textContent;
              }
            }
            return null;
          }, box);
          expect(covered).toBeNull();
        }
      }
      const tools = gallery.locator('.gallery-tools a');
      await tools.evaluate(a => a.scrollIntoView({block:'end',behavior:'instant'}));
      if (width <= 390) {
        const pear = await page.locator('.floating-top').boundingBox();
        const action = await tools.boundingBox();
        expect(action.y).toBeGreaterThan(pear.y + pear.height);
        await expect(tools).toBeInViewport({ratio:1});
        await tools.click({trial:true});
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });

  test('rotation pauses, resumes and yields to keyboard selection in ' + lang, async ({page}) => {
    await page.emulateMedia({reducedMotion:'no-preference'});
    const start = new Date('2026-01-02T12:00:00Z');
    await page.clock.install({ time: start });
    await page.goto(home);
    const gallery = page.locator('[data-kitchen-gallery]');
    await page.clock.pauseAt(new Date(+start + 60_000));
    await expect(gallery).not.toHaveAttribute('data-rotating');
    await page.clock.runFor(10000);
    await expect(gallery.getByRole('article')).toHaveAttribute('id','story-dinner');
    await gallery.locator('.gallery-stage').scrollIntoViewIfNeeded();
    await expect(gallery).toHaveAttribute('data-rotating', '');
    const active = gallery.getByRole('article');
    await expect(gallery.getByRole('button',{name:pause})).toBeVisible();
    await expect(gallery.locator('[data-rotation] path:first-child')).toBeVisible();
    await expect(gallery.locator('[data-rotation] path:last-child')).toBeHidden();
    const progress = () => gallery.locator('[data-scene][aria-pressed=true]').evaluate(el => {
      const style = getComputedStyle(el, '::after');
      return [style.animationName, style.animationDuration];
    });
    expect(await progress()).toEqual(['story-time', '5.5s']);
    // All four stories stay long enough to read, then wrap exactly once.
    for (const i of [0, 1, 2, 3, 0]) {
      await page.clock.fastForward(5499);
      await expect(active).toHaveAttribute('id','story-' + keys[i]);
      await page.clock.fastForward(1);
      await expect(active).toHaveAttribute('id','story-' + keys[(i + 1) % keys.length]);
    }
    await gallery.getByRole('button',{name:pause}).click();
    await expect(gallery.locator('[data-rotation] path:first-child')).toBeHidden();
    await expect(gallery.locator('[data-rotation] path:last-child')).toBeVisible();
    expect((await progress())[0]).toBe('none');
    await page.clock.fastForward(20000);
    await expect(active).toHaveAttribute('id','story-dates');
    await gallery.getByRole('button',{name:play}).press('Enter');
    await page.clock.fastForward(2500);
    await gallery.dispatchEvent('pointerleave', { pointerType: 'mouse' });
    await page.clock.fastForward(3000);
    await expect(active).toHaveAttribute('id','story-shopping');
    const last = gallery.getByRole('button',{name:topics[3],exact:true});
    await last.focus();
    await last.press('Enter');
    await page.clock.fastForward(20000);
    await expect(active).toHaveAttribute('id','story-receipts');
    await expect(last).toBeFocused();
    await expect(page).toHaveURL(url => !url.hash);
    await gallery.getByRole('button',{name:play}).press('Enter');
    await expect(gallery).toHaveAttribute('data-rotating', '');
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(gallery).not.toHaveAttribute('data-rotating');
    await page.clock.fastForward(20000);
    await expect(active).toHaveAttribute('id','story-receipts');
    expect((await progress())[0]).toBe('none');
    await expect(gallery.getByRole('button',{name:play})).toBeVisible();
  });

  test('the picture actually advances in landscape and at double text in ' + lang, async ({page}) => {
    const start = new Date('2026-01-03T12:00:00Z');
    await page.clock.install({ time:start });
    await page.emulateMedia({ reducedMotion:'reduce' });
    await page.goto(home);
    await page.evaluate(() => document.fonts.ready);
    await page.clock.pauseAt(new Date(+start + 60_000));
    const gallery = page.locator('[data-kitchen-gallery]');
    const stage = gallery.locator('.gallery-stage');
    const control = gallery.locator('[data-rotation]');
    const active = gallery.getByRole('article');

    for (const [width, height, scale, from, to] of [
      [568, 320, 100, 'story-dinner', 'story-dates'],
      [320, 568, 200, 'story-dates', 'story-shopping'],
    ]) {
      await page.setViewportSize({width,height});
      await page.evaluate(size => { document.documentElement.style.fontSize = size + '%'; }, scale);
      await stage.evaluate(el => {
        const header = document.querySelector('.site-header').getBoundingClientRect();
        window.scrollBy({top:el.getBoundingClientRect().top - Math.max(0,header.bottom) - 2,behavior:'instant'});
      });
      await expect(control).toHaveAccessibleName(play);
      await expect(control).toBeInViewport({ratio:1});
      await page.clock.fastForward(6000);
      await expect(active).toHaveAttribute('id',from);
      await control.click();
      await expect(control).toHaveAccessibleName(pause);
      await expect(gallery).toHaveAttribute('data-rotating','', {timeout:2000});
      await page.clock.fastForward(5500);
      await expect(active).toHaveAttribute('id',to);
      await control.click();
      await expect(control).toHaveAccessibleName(play);
      await expect(gallery).not.toHaveAttribute('data-rotating');
    }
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
