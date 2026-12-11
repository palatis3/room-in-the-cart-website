import { test, expect } from '@playwright/test';

for (const [home, lang] of [['/', 'en'], ['/es/', 'es']]) {
  const es = lang === 'es';
  const topics = es ? ['Cena', 'Fechas', 'Lista', 'Tickets'] : ['Dinner', 'Food dates', 'Grocery list', 'Receipts'];
  const keys = ['dinner', 'dates', 'shopping', 'receipts'];
  const pause = es ? 'Pausar los ejemplos' : 'Pause feature rotation';
  const play = es ? 'Reproducir los ejemplos' : 'Play feature rotation';

  test('read or choose a kitchen story on a small phone in ' + lang, async ({page}) => {
    await page.setViewportSize({width:320,height:680});
    await page.goto(home);
    const gallery = page.locator('[data-kitchen-gallery]');
    const group = gallery.getByRole('group');
    await expect(group.getByRole('button')).toHaveText(topics);
    for (const button of await group.getByRole('button').all()) await expect(button).toBeInViewport({ratio:1});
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
      expect(await link.getAttribute('href')).toMatch(es ? /^\/es\// : /^\/(?!es\/)/);
      await panel.locator('img').evaluate(img => img.decode());
      await expect(page.locator('h1')).toHaveText(fixedHeadline);
      const after = await page.locator('#app-features').evaluate(el => el.getBoundingClientRect().top + scrollY);
      expect(Math.abs(after - before)).toBeLessThanOrEqual(2);
    }
    await expect(gallery.getByRole('button', {name:play})).toBeVisible();
    await expect(page.locator('.kitchen-chef')).toHaveCSS('animation-name','none');
  });

  test('rotation pauses, resumes and yields to keyboard selection in ' + lang, async ({page}) => {
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.clock.install();
    await page.goto(home);
    const gallery = page.locator('[data-kitchen-gallery]');
    await gallery.scrollIntoViewIfNeeded();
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
      await expect(gallery.getByRole('navigation').getByRole('link')).toHaveText(topics);
      await gallery.getByRole('navigation').getByRole('link').last().click();
      await expect(page).toHaveURL(url => url.pathname === (es ? '/es/del-ticket-a-la-despensa/' : '/receipt-to-pantry/'));
    } finally { await page.close(); }
  });
}
