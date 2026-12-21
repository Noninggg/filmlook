import {it,expect} from 'vitest';
import {archive} from '../demo/studio.js';

it('exports stored JPEGs with ZIP local, directory and end records',async()=>{
  const file=Object.assign(new Blob(['123456789']),{name:'one.jpg'});
  const data=new DataView(await (await archive([file])).arrayBuffer());
  expect(data.getUint32(0,true)).toBe(0x04034b50);
  expect(data.getUint32(14,true)).toBe(0xcbf43926);
  expect(data.getUint32(46,true)).toBe(0x02014b50);
  expect(data.getUint32(data.byteLength-22,true)).toBe(0x06054b50);
});

import { settings, defaults } from '../demo/darkroom.js';
it('ignores unsupported frames, invalid dates and out-of-range recipe values',()=>{
  expect(settings(new URLSearchParams('day=2026-02-30&edge=oops&exp=-300&warm=NaN&noise=101'))).toEqual(defaults);
  expect(settings(new URLSearchParams('day=2024-02-29&edge=print&exp=-130'))).toMatchObject({day:'2024-02-29',edge:'print',exp:-130});
});
