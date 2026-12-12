// Embed the same navigation behavior on the separately hosted Help pages.
// Only replace this block and the digest for that one inline script.
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';

const source = await readFile(new URL('../src/assets/site.js',import.meta.url),'utf8');
const shared = source.match(/function placeReturnPear\(\) \{[\s\S]*?\n\}\nplaceReturnPear\(\);/)[0];
if (/<\/script/i.test(shared)) throw Error('Unexpected script markup');
for (const page of ['privacy','support']) {
  const url = new URL('../help-site/public/'+page+'/index.html',import.meta.url);
  const old = await readFile(url,'utf8');
  const region = /\/\/ Shared return control \(generated\)[\s\S]*?\/\/ End return control/g;
  if (old.match(region)?.length !== 1) throw Error('Missing return control in ' + page);
  const doc = old.replace(region, () => '// Shared return control (generated)\n' + shared + '\n// End return control');
  const scripts = [...doc.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (scripts.length !== 1 || !scripts[0][1].includes(shared)) throw Error('Unexpected script in ' + page);
  const hash = createHash('sha256').update(scripts[0][1]).digest('base64');
  const result = doc.replace(/script-src 'sha256-[^']+'/,"script-src 'sha256-" + hash + "'");
  if (result !== old) await writeFile(url,result);
}
