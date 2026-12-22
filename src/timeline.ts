import { applyLook } from './pipeline';
import type { ApplyOptions, FilmImage, ImageLike } from './types';
import { clamp } from './util';

/** The dates are camera release years. Each stop uses an existing preset. */
export const cameraTimeline = [
  { year: 1997, look: 'sony-mavica-fd7' },
  { year: 2002, look: 'nokia-7650' },
  { year: 2003, look: 'sony-dsc-t1' },
  { year: 2007, look: 'early-phone' },
  { year: 2010, look: 'phone-2010' },
  { year: 2014, look: 'iphone-6' },
  { year: 2015, look: 'iphone-6s' },
] as const;

/** Resolve a fractional calendar year to two stops and a smooth crossfade. */
export function timelineAt(year: number) {
  if (!Number.isFinite(year)) throw new RangeError('filmlook: expected a finite year');
  const last = cameraTimeline.length - 1;
  const next = cameraTimeline.findIndex(stop => year <= stop.year);
  const i = next < 0 ? last : next;
  const right = cameraTimeline[i];
  const left = cameraTimeline[year >= right.year ? i : Math.max(0,i-1)];
  const u = clamp((year-left.year) / (right.year-left.year || 1));
  return { left, right, mix: u*u*(3-2*u) };
}

/** Render a single year in the browser or Node. Date stamps default to off. */
export function applyYear(image: ImageLike, year: number, options: ApplyOptions = {}): FilmImage {
  const {left,right,mix} = timelineAt(year);
  const opts = {dateStamp:false, ...options};
  const a = applyLook(image,left.look,opts);
  if (!mix) return a;
  const b = applyLook(image,right.look,opts);
  for (let i=0;i<a.data.length;i++) a.data[i] += (b.data[i]-a.data[i])*mix;
  return a;
}
