import {it,expect} from 'vitest';
import {applyLook,applyYear,timelineAt,cameraTimeline,presetNames,timelineAtIndex,applyTimelineIndex} from '../src';
const image={width:32,height:24,data:new Uint8ClampedArray(32*24*4).fill(108)};

it('includes each look exactly once, with stable year defaults',()=>{
  expect(cameraTimeline.map(s=>s.look).sort()).toEqual([...presetNames].sort());
  expect(timelineAt(2014).left.look).toBe('iphone-6');
  expect(timelineAt(2015).left.look).toBe('iphone-6s');
  expect(timelineAt(2015.5).left.look).toBe('iphone-6s');
  for (const [i,{year,look}] of cameraTimeline.entries()) {
    if(i) expect(year).toBeGreaterThanOrEqual(cameraTimeline[i-1].year);
    const expected=applyLook(image,look,{dateStamp:false});
    expect(applyTimelineIndex(image,i)).toEqual(expected);
    if(!i || year!==cameraTimeline[i-1].year) expect(applyYear(image,year)).toEqual(expected);
  }
});

it('clamps calendar and index endpoints and rejects invalid coordinates',()=>{
  expect(timelineAt(1950).left.year).toBe(1954);
  expect(timelineAt(2026).left.year).toBe(2023);
  expect(timelineAtIndex(-2).left).toBe(cameraTimeline[0]);
  expect(timelineAtIndex(80).right).toBe(cameraTimeline[cameraTimeline.length-1]);
  expect(()=>timelineAt(NaN)).toThrow();
  expect(()=>timelineAtIndex(Infinity)).toThrow();
});

it('blends every adjacent pair including cameras released in the same year',()=>{
  for(let i=0;i<cameraTimeline.length-1;i++){
    const a=applyTimelineIndex(image,i), b=applyTimelineIndex(image,i+1);
    const mid=applyTimelineIndex(image,i+.5);
    expect(timelineAtIndex(i+.5).mix).toBe(.5);
    expect(mid.data).toEqual(a.data.map((x,j)=>(x+b.data[j])/2));
  }
  expect(applyYear(image,2005)).toEqual(applyTimelineIndex(image,9.5));
  expect(image.data.every(v=>v===108)).toBe(true);
});
