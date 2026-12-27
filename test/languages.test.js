import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { languageIndex, languages, words } from '../demo/ui.js';
import { collection } from '../demo/gear.js';
import { presetNames } from '../src/index';

it('resolves language links, saved choices, regional locales and fallback', () => {
  const pick = (...values) => languages[languageIndex(...values)].code;
  expect(pick('ja', 'en', 'ko-KR')).toBe('ja');
  expect(pick(null, 'ko', 'ja-JP')).toBe('ko');
  expect(pick(null, undefined, 'zh-CN')).toBe('zh-Hans');
  expect(pick('zh-Hans')).toBe('zh-Hans');
  expect(pick('invalid', 'ja-JP')).toBe('ja');
  expect(pick('fr-FR')).toBe('en');
});

it('translates all controls, preset descriptions and preview subtitles', () => {
  const html = ['template','pages-info'].map(name => readFileSync('demo/'+name+'.html','utf8')).join('');
  for (const [,id] of html.matchAll(/data-(?:t|tip)="([^"]+)"/g)) expect(words[id]).toBeDefined();
  expect(Object.keys(collection).sort()).toEqual([...presetNames].sort());
  const rows = [...Object.values(words), ...Object.values(collection).map(item=>item.slice(4))];
  for(const row of rows) {
    expect(row).toHaveLength(languages.length);
    expect(row.every(value=>value.trim().length>0)).toBe(true);
  }
  for(const {code} of languages) {
    expect(html).toContain('srclang="'+code+'"');
    const subs=readFileSync('demo/public/'+code+'.vtt','utf8');
    expect(subs.match(/ --> /g)).toHaveLength(18);
    expect(subs).toContain('00:00:51.000');
  }
});

it('links every documented preset to the matching live editor look', () => {
  const table = readFileSync('README.md','utf8').split('## Presets\n')[1].split('## Options')[0];
  const links = [...table.matchAll(/^\| `([\w-]+)` \| .*?\((https:\/\/noninggg\.github\.io\/filmlook\/\?look=[\w-]+)\)/gm)];
  expect(links.map(([,id])=>id)).toEqual(presetNames);
  for (const [,id,url] of links) expect(new URL(url).searchParams.get('look')).toBe(id);
});

it('keeps time machine years in sync with the studio catalogue', async()=>{
  const {cameraTimeline}=await import('../src/index');
  for(const stop of cameraTimeline)expect(collection[stop.look][1]).toBe(stop.year);
});
