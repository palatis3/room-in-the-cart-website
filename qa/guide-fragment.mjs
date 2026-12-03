import { expect } from '@playwright/test';

export async function openGuideFragment(page, path, id) {
  await page.goto(path + '#' + id);
  // These static, script-free pages can finish jumping to the fragment after load,
  // especially on a cold font load. Wait before moving keyboard focus elsewhere.
  await page.waitForLoadState('networkidle');
  const target = page.locator('#' + id);
  await expect(target).toBeInViewport();
  await expect.poll(() => target.evaluate(element => {
    const margin = parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
    return document.fonts.status === 'loaded' && Math.abs(element.getBoundingClientRect().top - margin) <= 1;
  })).toBe(true);
}
