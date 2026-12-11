import { test, expect } from '@playwright/test';
import { useLocalHelp } from './help-host.mjs';

for (const [lang, path, query] of [
  ['en', 'History → Receipts and drafts', 'old receipts'],
  ['es', 'Historial → Recibos y borradores', 'mis tickets anteriores'],
]) {
  test('old receipt instructions fit above the fold on a small phone in ' + lang, async ({page}) => {
    await page.setViewportSize({width:320, height:568});
    await useLocalHelp(page);
    await page.goto('https://help.roominthecart.com/support?lang=' + lang + '#' + lang);
    const article = page.locator('article:visible');
    await article.getByRole('searchbox').fill(query);
    const answer = article.locator('#recovery-' + lang);
    await answer.locator('summary').first().click();
    const firstStep = answer.locator('.answer-copy > :first-child');
    await expect(firstStep).toContainText(path);
    await expect(firstStep).toBeInViewport({ratio:1});
    const header = await page.locator('.site-header').boundingBox();
    expect((await firstStep.boundingBox()).y).toBeGreaterThanOrEqual(header.y + header.height);
  });
}
