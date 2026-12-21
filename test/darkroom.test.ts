import { it, expect } from 'vitest';
import { applyLook, developLook, presets, readCameraInfo } from '../src';
it('builds reproducible adjustments without changing the original recipe', () => {
  const original = JSON.stringify(presets['iphone-6']);
  const steps = developLook('iphone-6', {grain:0, exposure:1, temperature:0.2, leak:0.3, stamp:'2000-02-29'});
  expect(steps).toContainEqual(expect.objectContaining({effect:'dateStamp',text:"'00 02 29"}));
  expect(steps).toContainEqual(expect.objectContaining({effect:'lightLeak',amount:0.3}));
  expect(steps).toContainEqual(expect.objectContaining({effect:'grain',amount:0}));
  const image = {width:64,height:64,data:new Uint8ClampedArray(64*64*4).fill(127)};
  expect(applyLook(image,steps)).toEqual(applyLook(image,JSON.parse(JSON.stringify(steps))));
  expect(JSON.stringify(presets['iphone-6'])).toEqual(original);
  expect(developLook(steps,{stamp:false}).some(s=>s.effect==='dateStamp')).toBe(false);
  expect(()=>developLook('iphone-6',{stamp:'2025-02-29'})).toThrow();
});
it('reads just model and exposure fields from bounded JPEG segments',()=>{
  const jpeg=Uint8Array.from([255,216,255,225,0,70,69,120,105,102,0,0,
    73,73,42,0,8,0,0,0,2,0,
    16,1,2,0,6,0,0,0,38,0,0,0,
    105,135,4,0,1,0,0,0,44,0,0,0,
    0,0,0,0,67,97,109,45,49,0,
    1,0,39,136,3,0,1,0,0,0,100,0,0,0,0,0,0,0,255,217]);
  expect(readCameraInfo(jpeg)).toBe('Cam-1  ·  ISO 100');
  for(let i=0;i<74;i++)expect(readCameraInfo(jpeg.subarray(0,i))).toBe('');
  jpeg[30]=255;
  expect(readCameraInfo(jpeg)).toBe('ISO 100');
});
