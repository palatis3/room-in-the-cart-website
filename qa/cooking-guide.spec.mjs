import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';

const en = '/recipes/', es = '/es/recetas/';
const origin = 'https://roominthecart.com';
const votes = '/_ratings/tomato-eggs';
const extract = page => page.locator('#recipe-data').evaluate(el => JSON.parse(el.textContent));

// Serve the entire production origin from the local build. No request,
// including a vote or a media request, is ever forwarded to a public host.
async function exerciseRatings(page, respond) {
  await page.route('**/*', async route => {
    const request = route.request();
    const target = new URL(request.url());
    if (target.protocol !== 'https:' || target.origin !== origin) return route.abort();
    if (target.pathname === votes) return respond(route, request);
    if (request.method() !== 'GET') return route.abort();
    if (![en,es].includes(target.pathname) && !target.pathname.startsWith('/assets/')) return route.abort();
    const resource = target.pathname.endsWith('/') ? target.pathname + 'index.html' : target.pathname;
    const path = fileURLToPath(new URL('../dist' + resource, import.meta.url));
    return route.fulfill({path, ...(resource.endsWith('.mjs') && {contentType:'text/javascript'})});
  });
}

for (const path of [en, es]) {
  const spanish = path === es;
  test('each illustrated recipe step links to its own instructions and video chapter ' + path, async ({page}) => {
    // Exercise the browser controls even on CI images without the H.264 codec.
    await page.addInitScript(() => {
      const media = HTMLVideoElement.prototype;
      media.canPlayType = () => 'probably';
      media.play = function () {
        this.dataset.requested = 'yes';
        return Promise.resolve();
      };
      media.pause = function () { this.dataset.requested = 'no'; };
      Object.defineProperty(media,'readyState',{get(){return 1;}});
      Object.defineProperty(media,'currentTime',{set(s){this.dataset.second = String(s);}});
    });
    await page.goto(path);
    await page.setViewportSize({width:320,height:680});
    const data = await extract(page);
    const player = page.locator('#cook-video');
    const back = page.locator('[data-cook-return]');
    await expect(back).toBeHidden();
    for (const [i, description] of data.recipeInstructions.entries()) {
      const id = new URL(description.url).hash;
      const item = page.locator(id);
      const second = [5, 11, 17, 23][i];
      await page.goto(path + id);
      await expect(item.locator('.cook-step-name')).toHaveText(description.name);
      await expect(item.locator('.cook-step-name a')).toHaveAttribute('href',id);
      await expect(item.locator('.cook-step-name')).toBeInViewport();
      await expect(item.locator('.cook-step-text')).toHaveText(description.text);
      await expect(item.locator('img')).toHaveAttribute('src',new URL(description.image).pathname);
      expect(await item.locator('img').evaluate(async image => {await image.decode();return image.naturalWidth > 0;})).toBe(true);
      const [nameBox,sceneBox] = await Promise.all([item.locator('.cook-step-name').boundingBox(),item.locator('img').boundingBox()]);
      expect(nameBox.y).toBeLessThan(sceneBox.y + sceneBox.height / 2);
      const watch = item.getByRole('button');
      await expect(watch).toHaveAccessibleName(new RegExp(description.name));
      await watch.click();
      await expect(player).toBeInViewport();
      await expect(player).toHaveAttribute('data-requested','yes');
      await expect(player).toHaveAttribute('data-second',String(second));
      await expect(back).toHaveAttribute('href',id);
      await back.click();
      await expect(player).toHaveAttribute('data-requested','no');
      await expect(item.locator('.cook-step-name')).toBeInViewport();
    }
  });

  test('recipe steps, video and print use the same visible dish ' + path, async ({page}) => {
    await page.goto(path);
    const data = await extract(page);
    const video = page.locator('#watch video');
    const card = page.locator('[download].cook-save-card');
    await expect(card).toHaveAttribute('href', await page.locator('#recipe-imports a[href$=".png"]').getAttribute('href'));
    await expect(card).toHaveAttribute('href', new RegExp('recipe-card-' + data.inLanguage + '[.]png$'));
    await expect(video).toHaveAttribute('preload', 'none');
    await expect(video).toHaveAttribute('poster', new URL(data.video.thumbnailUrl).pathname);
    await expect(video).toHaveAttribute('src', new URL(data.video.contentUrl).pathname);
    await expect(video).toHaveAccessibleName(data.video.name);
    await expect(video).toHaveAttribute('aria-details', 'cook-method');
    await expect(video).toHaveAccessibleDescription(spanish ? 'Animación sin sonido · 36 segundos' : 'Silent animation · 36 seconds');
    const clock = await page.locator('.cook-clock time').evaluateAll(list => list.map(time => time.dateTime));
    expect(clock).toEqual([data.prepTime, data.cookTime, data.totalTime]);
    await page.locator('.cook-jumps [href="#watch"]').click();
    await expect(video).toBeInViewport();
    const open = page.locator('[data-cook-open]');
    const dialog = page.locator('#cook-view');
    const next = dialog.locator('[data-cook-next]');
    const back = dialog.locator('[data-cook-back]');
    await open.focus();
    await open.press('Enter');
    await expect(dialog).toBeVisible();
    await expect(next).toBeFocused();
    await expect(back).toBeDisabled();
    await expect(dialog.locator('[data-cook-rate]')).toBeHidden();
    for (const {text} of data.recipeInstructions) {
      await expect(page.locator('#cook-current')).toHaveText(text);
      await next.press('Enter');
    }
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
    await open.click();
    await next.click();
    await back.click();
    await expect(page.locator('#cook-current')).toHaveText(data.recipeInstructions[0].text);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
    await page.locator('.cook-nutrition summary').click();
    await expect(page.locator('.cook-nutrition p')).toContainText(spanish ? '½ cucharadita' : '½ teaspoon');
    await page.evaluate(() => { window.print = () => window.printing = true; });
    await page.locator('[data-print-recipe]').click();
    expect(await page.evaluate(() => window.printing)).toBe(true);
    await page.emulateMedia({media:'print'});
    await expect(page.locator('#recipe-card h2')).toBeVisible();
    await expect(page.locator('#cook-method')).toBeVisible();
    await expect(page.locator('#recipe-imports')).toBeHidden();
    await expect(video).toBeHidden();
  });

  test('the base recipe works when scripts are off ' + path, async ({browser, baseURL}) => {
    const context = await browser.newContext({javaScriptEnabled:false, viewport:{width:320, height:700}});
    try {
      const page = await context.newPage();
      await page.goto(baseURL + path);
      await expect(page.locator('.cook-ingredients li')).toHaveCount(3);
      await expect(page.locator('#cook-method li')).toHaveCount(4);
      await expect(page.locator('[data-cook-open]')).toBeHidden();
      await expect(page.locator('[data-recipe-feedback]')).toBeHidden();
      await expect(page.locator('[data-print-recipe]')).toBeHidden();
      await expect(page.locator('video')).toBeVisible();
      await expect(page.locator('[data-recipe-servings]')).toHaveAttribute('href', /tomato-eggs/);
      await expect(page.locator('[data-recipe-address]')).toHaveAttribute('href', origin + path);
    } finally {
      await context.close();
    }
  });

  test('readable dialog and timing strip at large type ' + path, async ({page}) => {
    await page.setViewportSize({width:320,height:568});
    await page.goto(path);
    await page.evaluate(() => {document.documentElement.style.fontSize = '200%';});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
    await page.locator('[data-cook-open]').click();
    await expect(page.locator('[data-cook-count]')).toBeInViewport();
    await page.locator('[data-cook-next]').click();
    await expect(page.locator('[data-cook-count]')).toBeFocused();
    const dialog = page.locator('#cook-view');
    expect(await dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    // At this enlargement the title and the next instruction cannot always
    // share a screen. Keep the upcoming step and focus in the reading area.
    await expect(page.locator('[data-cook-count]')).toBeInViewport();
    await expect(page.locator('#cook-current')).toBeInViewport();
    await page.locator('[data-cook-close]').click();
    await expect(page.locator('[data-cook-open]')).toBeInViewport();
    await expect(dialog).toBeHidden();
  });
}

test('a reader must opt in and can edit or withdraw across languages', async ({page, hasTouch}) => {
  let token, rating;
  const calls = [];
  await exerciseRatings(page, async (route, request) => {
    if (request.method() === 'POST') {
      const body = request.postDataJSON();
      expect(Object.keys(body).sort()).toEqual(['rating','token']);
      if (!token) token = body.token;
      expect(token).toMatch(/^[0-9a-f]{64}$/);
      expect(body.token).toBe(token);
      calls.push(body.rating);
      rating = body.rating;
    }
    await route.fulfill({json:{count:rating ? 1 : 0, sum:rating || 0}});
  });
  const rate = page.locator('[data-rate-editor]');
  const summary = page.locator('[data-ratings-average]');
  const confirm = page.locator('.cook-confirm input');
  const save = rate.locator('[type=submit]');
  await page.goto(origin + en);
  await expect(summary).toHaveText('No ratings yet.');
  expect((await extract(page)).aggregateRating).toBeUndefined();
  await page.locator('[data-cook-open]').click();
  await expect(page.locator('[data-cook-rate]')).toBeHidden();
  for (const step of (await extract(page)).recipeInstructions.slice(1)) {
    await page.locator('[data-cook-next]').click();
    await expect(page.locator('#cook-current')).toHaveText(step.text);
  }
  await page.locator('[data-cook-rate]').click();
  await expect(rate.locator('summary')).toBeFocused();
  await expect(confirm).not.toBeChecked();
  await expect(rate.locator('input:checked')).toHaveCount(0);
  expect(calls).toEqual([]);
  await rate.locator('[value="4"]').check();
  await save.click();
  expect(calls).toEqual([]);
  await confirm.check();
  if (hasTouch) await save.tap();
  else await save.click();
  await expect(summary).toHaveText('★ 4.0 out of 5 · 1 rating');
  await expect(page.locator('[data-rating-status]')).toBeInViewport();
  await expect(rate.locator('summary')).toBeFocused();
  expect((await extract(page)).aggregateRating).toEqual({
    '@type':'AggregateRating', ratingCount:1, ratingValue:4, bestRating:5, worstRating:1
  });
  await page.goto(origin + es);
  await expect(summary).toHaveText('★ 4.0 de 5 · 1 calificación');
  await rate.locator('summary').click();
  await rate.locator('[value="3"]').check();
  await confirm.check();
  if (hasTouch) await save.tap();
  else await save.click();
  await expect(summary).toHaveText('★ 3.0 de 5 · 1 calificación');
  await expect(page.locator('[data-rating-status]')).toBeInViewport();
  await rate.locator('summary').click();
  await page.locator('[data-rating-remove]').click();
  await expect(summary).toHaveText('Aún no hay calificaciones.');
  expect((await extract(page)).aggregateRating).toBeUndefined();
  expect(calls).toEqual([4,3,null]);
  await page.reload();
  await rate.locator('summary').click();
  await expect(page.locator('[data-rating-remove]')).toBeHidden();
});

test('rating failures do not invent data, prevent edits or strand the reader', async ({page}) => {
  let attempt = 0;
  await exerciseRatings(page, async (route, request) => {
    if (request.method() === 'POST') {
      attempt++;
      if (attempt === 1) return route.fulfill({status:429});
      if (attempt === 2) return route.abort();
      return route.fulfill({json:{count:4,sum:14}});
    }
    return route.fulfill({json:{count:3,sum:10}});
  });
  await page.goto(origin + en);
  const average = page.locator('[data-ratings-average]');
  const message = page.locator('[data-rating-status]');
  const remove = page.locator('[data-rating-remove]');
  const save = page.locator('[data-rate-editor] [type=submit]');
  await expect(average).toHaveText('★ 3.3 out of 5 · 3 ratings');
  expect((await extract(page)).aggregateRating.ratingValue).toEqual(3.3);
  await page.locator('[data-rate-editor] summary').click();
  await page.locator('[name=stars][value="4"]').check();
  await page.locator('.cook-confirm input').check();
  await save.press('Enter');
  await expect(message).toContainText('in a minute');
  await expect(save).toBeFocused();
  await expect(remove).toBeHidden();
  await save.click();
  await expect(message).toContainText('couldn’t confirm');
  await expect(average).toHaveText('★ 3.3 out of 5 · 3 ratings');
  await expect(remove).toBeVisible();
  await save.click();
  await expect(average).toHaveText('★ 3.5 out of 5 · 4 ratings');
});

test('a broken rating service cannot break the recipe', async ({page}) => {
  await exerciseRatings(page, route => route.fulfill({json:{count:1,sum:8}}));
  await page.goto(origin + en);
  await expect(page.locator('[data-cook-open]')).toBeVisible();
  await expect(page.locator('[data-recipe-feedback]')).toBeHidden();
  expect((await extract(page)).aggregateRating).toBeUndefined();
});
