// Help is a standalone, script-hashed document on a second host. Reuse
// the same local rules there without sending searches across origins.
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {shoppingQuestion} from '../src/assets/feature-library-search.js';

const url = new URL('../help-site/public/support/index.html',import.meta.url);
const html = await readFile(url,'utf8');
const block = /\/\/ Shared question rules \(generated\)[\s\S]*?\/\/ End question rules/g;
if (html.match(block)?.length !== 1) throw Error('Expected one generated question block');
const rules = shoppingQuestion.toString();
if (/<\/script/i.test(rules)) throw Error('Cannot embed this function in a script');
const updated = html.replace(block, () => '// Shared question rules (generated)\n' + rules + '\n// End question rules');
const scripts = [...updated.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 1 || !scripts[0][1].includes(rules)) throw Error('Expected one inline Help script with the shared rules');
const digest = createHash('sha256').update(scripts[0][1]).digest('base64');
const saved = updated.replace(/script-src 'sha256-[^']+'/, "script-src 'sha256-" + digest + "'");
if (!saved.includes("script-src 'sha256-" + digest + "'")) throw Error('Missing script policy');
if (saved !== html) await writeFile(url,saved);
