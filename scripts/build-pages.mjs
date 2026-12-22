// Build the static project site separately from the self-contained offline demo.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildSync } from 'esbuild';

const dir = 'site';
mkdirSync(dir, { recursive: true });
cpSync('demo/public', dir, { recursive: true });
for (const name of ['PretendardVariable.woff2', 'OFL.txt', 'enoden.jpg', 'style.css']) {
  cpSync('demo/' + name, dir + '/' + name);
}
// Continue serving standalone assets for older cached HTML and existing links.
cpSync('dist/filmlook.global.js', dir + '/filmlook.js');
buildSync({
  entryPoints: ['demo/app.js'], outfile: dir + '/app.js', bundle: true,
  format: 'iife', target: 'es2020', minify: true,
});
const template = readFileSync('demo/template.html', 'utf8');
// Keep the UI, its translations, styles and worker library in one cache entry.
// A cached app.js from an earlier release may not recognize new data-t keys.
const inline = name => readFileSync(dir + '/' + name, 'utf8').replace(/<\/script/gi, '<\\/script');
const html = template
  .replace('<!-- @@LICENSE@@ -->', '<link rel="license" href="./OFL.txt">')
  .replace('@@STYLE@@', () => inline('style.css'))
  .replace('data:image/jpeg;base64,@@SAMPLE@@', './enoden.jpg')
  .replace('@@LIBRARY@@', () => inline('filmlook.js'))
  .replace('@@APP@@', () => inline('app.js'))
  .replace('<link rel="icon" href="data:,">', readFileSync('demo/pages-head.html', 'utf8'))
  .replace('<!-- PAGES_NAV -->','<button id="watch" data-icon="play"><span data-t="watch"></span></button>')
  .replace('<!-- PAGES_REPO -->','<a class="repo" href="https://github.com/Noninggg/filmlook" target="_blank" rel="noopener" data-tip="repo"><span aria-hidden="true">☆</span> GitHub</a>')
  .replace('<!-- PAGES_INFO -->', readFileSync('demo/pages-info.html', 'utf8'));
if (html.includes('@@') || !html.includes('id="tour"')) throw Error('Incomplete Pages build');
if (/<script\b[^>]*\bsrc=/.test(html) || !/<script id="lib">[^<]+/.test(html))
  throw Error('Pages must include its matching editor and worker library');
writeFileSync(dir + '/index.html', html);
writeFileSync(dir + '/.nojekyll', '');

// Keep the offline snapshot in sync with the generated editor.
const revision = createHash('sha256').update(html).digest('hex').slice(0,16);
writeFileSync(dir + '/sw.js', readFileSync('demo/sw.js','utf8').replace('BUILD_REVISION',revision));
