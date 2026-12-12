import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { useLocalHelp } from './help-host.mjs';

// Compare against the actual built website on every run, including its breakpoints,
// font metrics, drawer icons and return control. A platform-local baseline keeps
// typography differences between Chromium and WebKit out of the comparison.
async function appearance(locator) {
  return locator.evaluate(element => {
    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    const properties = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing',
      'color', 'backgroundColor', 'borderBottom', 'borderRadius', 'boxShadow',
      'imageRendering', 'objectFit', 'objectPosition', 'filter', 'opacity', 'visibility'];
    return {
      box: [box.x, box.y, box.width, box.height].map(Math.round),
      ...Object.fromEntries(properties.map(key => [key, style[key]])),
    };
  });
}

// The same PNG scaled to a small icon can be sampled differently on the GPU.
// Check the actual image bytes and rendered styles separately from the other
// header pixels. The comparison also covers the desktop Help active state.
async function openWithIcon(page, url) {
  const [response] = await Promise.all([
    page.waitForResponse(r => /\/(app-icon|favicon|icon)\.png$/.test(new URL(r.url()).pathname)
      && r.request().resourceType() === 'image'),
    page.goto(url),
  ]);
  expect(response.ok()).toBe(true);
  const icon = page.locator('.site-header .brand img:visible');
  expect(await icon.evaluate(img => img.currentSrc)).toBe(response.url());
  return createHash('sha256').update(await response.body()).digest('hex');
}

async function headerPixels(page) {
  await page.evaluate(() => document.fonts.ready);
  const header = page.locator('.site-header');
  const image = await header.screenshot({
    animations: 'disabled',
    mask: [header.locator('.brand img:visible')],
  });
  return createHash('sha256').update(image).digest('hex');
}

async function headerState(page) {
  await page.evaluate(() => document.fonts.ready);
  const row = page.locator('.header-row:visible');
  const parts = [page.locator('.site-header'), row, row.locator('.brand'), row.locator('.brand img'),
    row.locator('.brand span'), row.locator('.list-shortcut'), row.locator('.switch-lang')];
  const compact = await row.locator('.site-menu').isVisible();
  const nav = row.locator(compact ? '.site-menu nav' : '.desktop-links');
  if (compact) {
    const button = row.locator('.site-menu > summary');
    parts.push(button, button.locator('svg'));
    await button.click();
  }
  parts.push(nav);
  const tools = nav.locator('.nav-tools > summary');
  parts.push(tools);
  const entries = await nav.locator(':scope > a').evaluateAll(links => links.map(link => link.textContent));
  await tools.click();
  const destinations = await nav.locator('.nav-tools-links a').evaluateAll(links => links.map(link => {
    const url = new URL(link.href);
    return [link.textContent, url.pathname + url.search + url.hash];
  }));
  parts.push(nav.locator('.nav-tools-links a').first());
  const visuals = await Promise.all(parts.map(appearance));
  const icons = await row.locator('.site-menu svg path').evaluateAll(paths =>
    paths.map(path => [path.getAttribute('d'), getComputedStyle(path).display]));
  await tools.press('Escape');
  await expect(tools).toBeFocused();
  if (compact) {
    await tools.press('Escape');
    await expect(row.locator('.site-menu > summary')).toBeFocused();
  }
  // Deep articles and the website both expose a 44px return link away from the reading text.
  await page.evaluate(() => { window.scrollTo(0, document.documentElement.scrollHeight); });
  const up = page.locator('.floating-top:visible');
  await expect(up).toBeVisible();
  const returnLink = await appearance(up);
  return {compact, entries, destinations, icons, visuals, returnLink};
}

for (const [lang, home] of [['en', '/'], ['es', '/es/']]) {
  // Keep the resize within each navigation mode. Each mode gets its own
  // visit, so a slow mobile browser cannot use the desktop visit's timeout.
  for (const widths of [[320, 390], [1024, 1280]]) {
    test(`Help and Privacy match the website header in ${lang} at ${widths.join(' and ')}px`, async ({page}) => {
      await useLocalHelp(page);
      for (const width of widths) {
        await page.setViewportSize({width, height:844});
        const expectedIcon = await openWithIcon(page, home);
        const expectedPixels = await headerPixels(page);
        const expected = await headerState(page);
        for (const topic of ['support','privacy']) {
          const url = 'https://help.roominthecart.com/' + topic + '?lang=' + lang + '#' + lang;
          expect(await openWithIcon(page, url)).toBe(expectedIcon);
          // Help underlines its current desktop destination. Privacy and closed compact
          // headers have exactly the same pixels as the marketing website.
          if (expected.compact || topic === 'privacy') expect(await headerPixels(page)).toBe(expectedPixels);
          expect(await headerState(page), topic + ' at ' + width + 'px').toEqual(expected);
          const switcher = page.locator('.switch-lang:visible');
          await expect(switcher).toHaveText(lang === 'en' ? 'Español' : 'English');
          const icon = page.locator('.header-row:visible .brand img');
          expect(await icon.evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
          await page.locator('.floating-top:visible').click();
          await expect(page.locator('article:visible')).toBeFocused();
          await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
        }
      }
    });
  }
}
