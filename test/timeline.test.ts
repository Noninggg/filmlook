import {it,expect} from 'vitest';
import {applyLook,applyYear,timelineAt,cameraTimeline} from '../src';
const image={width:32,height:24,data:new Uint8ClampedArray(32*24*4).fill(108)};
it('matches the selected camera at every stop and clamps the ends',()=>{
  for(const {year,look} of cameraTimeline)
    expect(applyYear(image,year)).toEqual(applyLook(image,look,{dateStamp:false}));
  expect(timelineAt(1950).left.year).toBe(1997);
  expect(timelineAt(2026).left.year).toBe(2015);
  expect(()=>timelineAt(NaN)).toThrow();
});
it('blends the two frames deterministically without mutating the original',()=>{
  const a=applyYear(image,2003), b=applyYear(image,2007);
  const mid=applyYear(image,2005);
  expect(mid.data).toEqual(a.data.map((x,i)=>(x+b.data[i])/2));
  expect(image.data.every(v=>v===108)).toBe(true);
});
