import { applyLook } from './pipeline';
import type { ApplyOptions, FilmImage, ImageLike } from './types';
import { clamp } from './util';

/** All studio looks in chronological order, including film stocks and ties. */
export const cameraTimeline = [
  { year: 1954, look: 'classic-bw' },
  { year: 1972, look: 'instant' },
  { year: 1987, look: 'disposable' },
  { year: 1988, look: 'golden-hour' },
  { year: 1990, look: 'slide-film' },
  { year: 1997, look: 'sony-mavica-fd7' },
  { year: 1998, look: 'warm-portrait' },
  { year: 2001, look: 'digicam-2003' },
  { year: 2002, look: 'nokia-7650' },
  { year: 2003, look: 'sony-dsc-t1' },
  { year: 2007, look: 'early-phone' },
  { year: 2010, look: 'phone-2010' },
  { year: 2014, look: 'iphone-6' },
  { year: 2014, look: 'iphone-6-plus' },
  { year: 2015, look: 'iphone-6s' },
  { year: 2015, look: 'iphone-6s-plus' },
  { year: 2015, look: 'cinema' },
  { year: 2016, look: 'canon-g7-x-ii' },
  { year: 2020, look: 'fujifilm-x100v' },
  { year: 2023, look: 'leica-m11-monochrom' },
] as const;

type Stop = typeof cameraTimeline[number];
const calendar = cameraTimeline.filter((s,i) => !i || s.year !== cameraTimeline[i-1].year);

function transition(left: Stop, right: Stop, fraction: number) {
  return { left, right, mix: fraction*fraction*(3-2*fraction) };
}

/** Calendar interpolation uses the first listed look for each distinct year. */
export function timelineAt(year: number) {
  if (!Number.isFinite(year)) throw new RangeError('filmlook: expected a finite year');
  const next = calendar.findIndex(stop => year <= stop.year);
  const i = next < 0 ? calendar.length - 1 : next;
  const right = calendar[i];
  if (!i || year >= right.year) return transition(right, right, 0);
  const left = calendar[i-1];
  return transition(left, right, (year-left.year)/(right.year-left.year));
}

/** Zero-based stop position. Fractional positions blend even within one year. */
export function timelineAtIndex(position: number) {
  if (!Number.isFinite(position)) throw new RangeError('filmlook: expected a finite position');
  const x = clamp(position, 0, cameraTimeline.length-1);
  return transition(cameraTimeline[Math.floor(x)], cameraTimeline[Math.ceil(x)], x-Math.floor(x));
}

function render(image: ImageLike, {left,right,mix}: ReturnType<typeof transition>, options: ApplyOptions) {
  const opts = {dateStamp:false, ...options};
  const a = applyLook(image,left.look,opts);
  if (!mix) return a;
  const b = applyLook(image,right.look,opts);
  for (let i=0;i<a.data.length;i++) a.data[i] += (b.data[i]-a.data[i])*mix;
  return a;
}

/** Render a calendar year. Date stamps default to off. */
export function applyYear(image: ImageLike, year: number, options: ApplyOptions = {}): FilmImage {
  return render(image,timelineAt(year),options);
}

/** Render any cameraTimeline stop or an intermediate position. */
export function applyTimelineIndex(image: ImageLike, position: number, options: ApplyOptions = {}): FilmImage {
  return render(image,timelineAtIndex(position),options);
}
