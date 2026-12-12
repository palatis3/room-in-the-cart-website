import { helpAssets as types } from '../help-site/assets.mjs';
import {readFile} from 'node:fs/promises';

// Keep the browser's real cross-host navigation and load the Help files that ship from this repo.
export async function useLocalHelp(page) {
  await page.route('https://help.roominthecart.com/**', async route => {
    const pathname = new URL(route.request().url()).pathname;
    const doc = /^\/(support|privacy)\/?$/.exec(pathname)?.[1];
    if (!doc && !Object.hasOwn(types, pathname)) return route.fulfill({status:404});
    const file = doc ? '/' + doc + '/index.html' : pathname;
    await route.fulfill({contentType:doc ? 'text/html; charset=utf-8' : types[pathname],
      body:await readFile(new URL('../help-site/public' + file, import.meta.url))});
  });
}
