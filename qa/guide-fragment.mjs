import { expect } from '@playwright/test';

export async function openGuideFragment(page, path, id) {
  await page.goto(path + '#' + id);
  // These static, script-free pages can finish jumping to the fragment after load,
  // especially on a cold font load. Wait before moving keyboard focus elsewhere.
  await page.waitForLoadState('networkidle');
  const target = page.locator('#' + id);
  await expect(target).toBeInViewport();
  let previousTop;
  await expect.poll(async () => {
    const { top, fontsReady } = await target.evaluate(element => ({
      top: element.getBoundingClientRect().top,
      fontsReady: document.fonts.status === 'loaded',
    }));
    const settled = fontsReady && previousTop === top;
    previousTop = fontsReady ? top : undefined;
    return settled;
  }).toBe(true);
}
