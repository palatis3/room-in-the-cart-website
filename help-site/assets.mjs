import {readFile} from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../qa/help-captures.json', import.meta.url)));
export const helpAssets = {
  '/icon.png': 'image/png', '/app-icon.png': 'image/png', '/shell.css': 'text/css', '/pear-up.webp': 'image/webp',
  '/fonts/bitter-latin-800.woff2': 'font/woff2', '/fonts/figtree-latin-wght-normal.woff2': 'font/woff2',
  '/fonts/figtree-OFL.txt': 'text/plain', '/fonts/bitter-OFL.txt': 'text/plain',
  '/share-help.jpg': 'image/jpeg', '/pear-help.webp': 'image/webp', '/pear-letter.webp': 'image/webp',
};
for (const {assetsSHA256} of manifest.captures) {
  for (const file of Object.keys(assetsSHA256)) helpAssets['/examples/' + file] = 'image/webp';
}
