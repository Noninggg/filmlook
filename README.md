# filmlook

**[Open the photo editor](https://noninggg.github.io/filmlook/)** · [Explore 20 presets](#presets) · [npm](https://www.npmjs.com/package/filmlook) · [Source recipes](src/presets.ts)

Turn a phone photo into a grainy disposable-camera shot or a crisp monochrome print. filmlook is a zero-dependency TypeScript library for the browser and Node.js.

[![One coastal train scene in three looks, from warm film to monochrome](demo/public/share.jpg)](https://noninggg.github.io/filmlook/)

Try [Kodak Gold 200](https://noninggg.github.io/filmlook/?look=golden-hour), [Fujifilm X100V](https://noninggg.github.io/filmlook/?look=fujifilm-x100v) or [Leica M11 Monochrom](https://noninggg.github.io/filmlook/?look=leica-m11-monochrom). Open your own photo and drag the **Compare** slider. The editor processes photos on your device and shares only the settings.

[한국어](https://noninggg.github.io/filmlook/?lang=ko) · [English](https://noninggg.github.io/filmlook/?lang=en) · [简体中文](https://noninggg.github.io/filmlook/?lang=zh-Hans) · [日本語](https://noninggg.github.io/filmlook/?lang=ja)

## Install

```sh
npm install filmlook
```

## Quick start

### Browser, with a canvas

```ts
import { filterImage } from 'filmlook/canvas';

const img = document.querySelector('img')!;
const canvas = filterImage(img, 'digicam-2003', { intensity: 0.9, maxSize: 2048 });
document.body.append(canvas);
```

### Any pixels

```ts
import { applyLook } from 'filmlook';

const pixels = ctx.getImageData(0, 0, w, h);
const out = applyLook(pixels, 'golden-hour', { seed: 42 });
ctx.putImageData(new ImageData(out.data, out.width, out.height), 0, 0);
```

### Node (with sharp, or any decoder)

```ts
import sharp from 'sharp';
import { applyLook } from 'filmlook';

const { data, info } = await sharp('in.jpg').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const out = applyLook({ width: info.width, height: info.height, data }, 'classic-bw');
await sharp(out.data, { raw: { width: out.width, height: out.height, channels: 4 } }).jpeg({ quality: 92 }).toFile('out.jpg');
```

### Script tag

```html
<script src="https://cdn.jsdelivr.net/npm/filmlook/dist/filmlook.global.js"></script>
<script>
  const out = Filmlook.applyLook(imageData, 'instant');
</script>
```

## Presets

Select a camera or film name to open its preset in the editor. Use the ID in `applyLook`, or customize the [individual steps](#make-your-own-look). Each preset accepts RGBA pixels and returns a new image with the same dimensions. Set a seed for repeatable grain.

<details>
<summary>Compare all 20 looks on the same test image</summary>

![Preset previews in table order](docs/examples/contact-sheet.png)

[View the original image](docs/examples/original.png)

</details>

| Preset ID | Inspiration | Look |
| --- | --- | --- |
| `early-phone` | [iPhone (1st generation)](https://noninggg.github.io/filmlook/?look=early-phone) | 2007 · 2 MP, soft, warm-green cast, noisy shadows, oversharpened edges. |
| `phone-2010` | [iPhone 4](https://noninggg.github.io/filmlook/?look=phone-2010) | 2010 · 5 MP, crisp and cool, punchy contrast, slightly blue shadows. |
| `iphone-6` | [iPhone 6](https://noninggg.github.io/filmlook/?look=iphone-6) | 2014 · 8 MP. Soft detail, honey highlights and muted greens. |
| `iphone-6-plus` | [iPhone 6 Plus](https://noninggg.github.io/filmlook/?look=iphone-6-plus) | 2014 · 8 MP. Cool open shadows and a soft glow around bright lights. |
| `iphone-6s` | [iPhone 6s](https://noninggg.github.io/filmlook/?look=iphone-6s) | 2015 · 12 MP. Crisp edges, rosy highlights and vivid reds. |
| `iphone-6s-plus` | [iPhone 6s Plus](https://noninggg.github.io/filmlook/?look=iphone-6s-plus) | 2015 · 12 MP. Deep teal shadows, rich blues and clean whites. |
| `digicam-2003` | [Canon PowerShot A10](https://noninggg.github.io/filmlook/?look=digicam-2003) | 2001 · 1.3 MP CCD, blurry, bright, blown highlights, cyan shadows, colour fringes and an orange date stamp. |
| `nokia-7650` | [Nokia 7650](https://noninggg.github.io/filmlook/?look=nokia-7650) | 2002 · VGA softness, muted colours and speckled blue shadows. |
| `sony-dsc-t1` | [Sony Cyber-shot DSC-T1](https://noninggg.github.io/filmlook/?look=sony-dsc-t1) | 2003 · Bright party snapshots with cool whites and a glowing date stamp. |
| `sony-mavica-fd7` | [Sony Mavica MVC-FD7](https://noninggg.github.io/filmlook/?look=sony-mavica-fd7) | 1997 · Floppy-disk snapshots with VGA pixels, amber highlights and olive shadows. |
| `canon-g7-x-ii` | [Canon PowerShot G7 X Mark II](https://noninggg.github.io/filmlook/?look=canon-g7-x-ii) | 2016 · Warm portraits with luminous skin and crisp detail. |
| `fujifilm-x100v` | [Fujifilm X100V](https://noninggg.github.io/filmlook/?look=fujifilm-x100v) | 2020 · Muted greens, amber sun and gentle contrast for street scenes. |
| `leica-m11-monochrom` | [Leica M11 Monochrom](https://noninggg.github.io/filmlook/?look=leica-m11-monochrom) | 2023 · Clean black and white with deep shadows and finely etched detail. |
| `warm-portrait` | [Kodak Portra 400](https://noninggg.github.io/filmlook/?look=warm-portrait) | Portrait colour negative: soft contrast, gentle warm skin, pastel highlights, fine grain. |
| `golden-hour` | [Kodak Gold 200](https://noninggg.github.io/filmlook/?look=golden-hour) | Warm, saturated consumer colour film: golden highlights, rich reds, visible grain. |
| `slide-film` | [Fujifilm Velvia 50](https://noninggg.github.io/filmlook/?look=slide-film) | Colour reversal film: deep blacks, high contrast, saturated blues and greens, fine grain. |
| `classic-bw` | [Kodak Tri-X 400](https://noninggg.github.io/filmlook/?look=classic-bw) | Black-and-white film with a red-leaning channel mix, punchy midtones and heavy grain. |
| `disposable` | [Kodak FunSaver](https://noninggg.github.io/filmlook/?look=disposable) | Single-use camera with flash: bright, plastic-lens softness, green tint, light leak, heavy grain. |
| `instant` | [Polaroid SX-70](https://noninggg.github.io/filmlook/?look=instant) | Instant print: faded blacks, low contrast, cool shadows, creamy yellow highlights. |
| `cinema` | [ARRI ALEXA Mini](https://noninggg.github.io/filmlook/?look=cinema) | Digital cinema grade: soft log-to-film curve, teal shadows, warm skin, red halation, 2.39:1 frame. |

Model and film names identify creative references. These are independent interpretations without manufacturer calibration or endorsement. The iPhone 6 family uses 8 MP and 12 MP detail limits on larger inputs. Existing preset IDs remain compatible. Full-size examples are in [`docs/examples`](docs/examples).

## Time Machine

**[Open the editor](https://noninggg.github.io/filmlook/)**, load a photo and choose **Time Machine** underneath the editor. Browse all 20 looks from 1954 to 2023. Select a year and model from the list, use the arrows or drag the slider. The selected look loads first. When all looks are ready, play or record a 20-second tour with one second per look. You can also save a still or apply the selected preset in the editor.

```ts
import { applyYear, cameraTimeline, timelineAt, applyTimelineIndex, timelineAtIndex } from 'filmlook';

const phone = applyYear(imageData, 2007);
const transition = applyYear(imageData, 2005, { seed: 7 });
const { left, right, mix } = timelineAt(2005);
console.log(left.year, right.year, mix); // 2003, 2007, 0.5
// Pick a specific model even when several models share a year.
const plus = cameraTimeline.findIndex(stop => stop.look === 'iphone-6-plus');
const still = applyTimelineIndex(imageData, plus);
const fade = timelineAtIndex(plus - 0.5); // iPhone 6 → iPhone 6 Plus
```

Version 0.3 expands the range of `applyYear` and `timelineAt`. For years with multiple models (2014 and 2015), calendar-based calls use the first listed model, preserving iPhone 6 and 6s at those years. For the complete sequence, use `applyTimelineIndex` or `timelineAtIndex` with a zero-based index. Fractional indices crossfade adjacent entries even when both share a year.

The library uses existing presets with date stamps off by default. Fractional years are supported. Between stops the API blends rendered pixels with smoothstep interpolation. Years outside the timeline clamp to its endpoints. Use the timeline for an approximation of the era, not camera identification.

### Studio tools

- **Before & after** exports a five-second wipe between the original and your current edit. Both movie tools use browser-native recording with optional synthesized sound. Keep the tab active while recording. Output is 720 × 900 MP4 or WebM depending on support. JPEG export is available without video support.
- **Photo Booth** arranges four selected images or timed camera shots on one 1440 × 1660 print. Select a preset first and choose an ivory, black or rose border. Camera permission is only requested for live capture.
- **Blind test** hides two preset names until you pick a result. **Contact sheet** renders all 20 labeled looks in a single JPEG.
- **Offline use** is available after an online visit in browsers with service workers and available storage. Install from the browser menu or use Add to Home Screen. The editor caches app files and the sample photo. The introduction video needs a connection. User photos stay on the device.

## Darkroom

Use `developLook` to build a new recipe with exposure (−2 to +2 stops), temperature (−1 to +1), absolute grain and light leak amounts (0 to 1), or a calendar stamp. Omit a setting to keep the preset default. Pass `stamp: false` to remove the date.

```ts
import { applyLook, developLook, readCameraInfo } from 'filmlook';

const look = developLook('iphone-6', {
  exposure: -0.25, temperature: 0.1, grain: 0.35, leak: 0.12, stamp: '2003-07-18'
});
const result = applyLook(imageData, look, { seed: 7 });
const caption = readCameraInfo(jpegBytes); // Uint8Array of encoded JPEG data
```

`readCameraInfo` returns a caption with the available model, focal length, aperture, shutter speed and ISO, or an empty string. Frame layout is handled by the web editor.

## Options

```ts
applyLook(image, look, {
  intensity: 0.8,         // 0..1, fades the look; date stamps and letterbox stay solid
  seed: 7,                // grain, noise and light leaks
  date: new Date(2003, 6, 14),  // for the date stamp (default: now)
  dateStamp: false,       // remove date stamps, or pass a string to print instead
});
```

`look` is a preset name, a preset object, or your own array of steps.

## Make your own look

A look is a list of steps. Each step names an effect and its settings:

```ts
import { applyLook, type Recipe } from 'filmlook';

const myLook: Recipe = [
  { effect: 'adjust', temperature: 0.3, contrast: 0.1, fade: 0.15 },
  { effect: 'splitTone', shadows: '#2b5d6e', highlights: '#ffc98a', amount: 0.4 },
  { effect: 'halation', amount: 0.25 },
  { effect: 'grain', amount: 0.35, size: 1.4 },
  { effect: 'vignette', amount: 0.3 },
];
applyLook(pixels, myLook);
```

Or start from a preset:

```ts
import { extendPreset } from 'filmlook';

const look = extendPreset('digicam-2003', {
  grain: { amount: 0.6 },              // change a setting
  chromaticAberration: false,          // remove a step
  lightLeak: { amount: 0.3 },          // add a step the preset doesn't have
  dateStamp: { color: '#ffd23f' },
});
```

## Effects

Sizes are in units of 1/1000 of the image's short side, so they scale with the image.

| Effect | Settings |
| --- | --- |
| `adjust` | `exposure` (stops), `contrast`, `saturation`, `temperature`, `tint`, `fade` |
| `curve` | `rgb`, `r`, `g`, `b`: control points `[[x, y], ...]` in 0..1, smooth and never overshooting |
| `splitTone` | `shadows`, `highlights` (colours), `balance`, `amount` |
| `monochrome` | `mix` (channel weights), `amount` |
| `lut` | `lut` (from `parseCubeLut`), `amount` |
| `resample` | `megapixels` or `scale`, `filter: 'smooth' \| 'nearest'`: a small early sensor |
| `blur` | `radius` |
| `sharpen` | `amount`, `radius`: unsharp mask, halos at high amounts |
| `grain` | `amount`, `size`, `chroma` (0 film, 1 colour sensor noise), `shadows` (0 film, 1 digital) |
| `vignette` | `amount`, `radius`, `softness`, `color` |
| `halation` | `amount`, `threshold`, `radius`, `color`: red glow around highlights |
| `bloom` | `amount`, `threshold`, `radius`: soft white glow |
| `chromaticAberration` | `amount`: colour fringes toward the corners |
| `lightLeak` | `amount`, `color`, `size`, `position` |
| `dateStamp` | `text` or `format` (`'YY MM DD`), `color`, `size`, `position`, `glow`: seven-segment LED digits |
| `letterbox` | `aspect`, `color` |

Colours are `'#rrggbb'`, `'#rgb'` or `[r, g, b]` in 0..1.

## LUTs

```ts
import { applyLook, parseCubeLut } from 'filmlook';

const lut = parseCubeLut(await (await fetch('/looks/teal.cube')).text());
applyLook(pixels, [{ effect: 'lut', lut, amount: 0.8 }, { effect: 'grain', amount: 0.2 }]);
```

## Performance

Everything runs on the CPU with typed arrays, and blur cost does not grow with radius. A 1000 × 700 image takes roughly 50 to 150 ms per preset on a laptop. For big photos in the browser, preview with `maxSize` and render the full size once, or call `applyLook` from a Web Worker.

## Demo

`npm run demo` builds `demo/index.html`, a standalone editor in Korean, English, Simplified Chinese and Japanese. Drop in a photo and use the arrow keys to switch looks. In Compare mode, drag the divider or move it with the arrow keys. The heart saves a preset in local storage. The hosted demo can copy a link containing just the settings. The offline file offers a code snippet instead. Single-image exports process up to 4096 px on the long edge (3200 px before adding a frame).

Open **Darkroom** to fine-tune a preset, roll a random variation, add a date, or choose an instant, film or EXIF frame. An EXIF frame needs a JPEG with supported camera metadata. Check the caption before posting. Use **Reset to defaults** at the top of Darkroom to restore the current preset, including its strength, grain, light leak and stamp defaults, without changing the photo or deleting saved recipes. Saved recipes stay in this browser. Shared links carry settings including any custom date, without your image, recipe name or EXIF data.

**Live camera** requires permission on HTTPS or localhost. Capture a still and use Save JPEG to export it. **Film strip** combines 2–6 photos in selection order. **Batch edit** processes up to 12 photos sequentially (2400 px long edge) for individual JPEGs or a ZIP. File sharing is available on supporting devices.

The sample scene is AI-generated. The demo embeds Pretendard Variable under the [SIL Open Font License](demo/OFL.txt). Add each new preset to `demo/gear.js` with its illustration, palette and translated description.

## Roadmap

- WebGL2 renderer for real-time video and camera previews
- Web Worker helper with transferable buffers
- A small CLI on top of an optional image decoder
- Swift package with the same recipes, for iOS camera apps

[Suggest a camera or film](https://github.com/Noninggg/filmlook/issues/new?title=Preset%20request%3A%20) and describe the colors or textures you miss. See [CONTRIBUTING.md](CONTRIBUTING.md) for good first issues.

## License

MIT

### GitHub Pages

Run `npm ci` and `npm run pages` to build the static site in `site/`. The editor uses relative asset paths under `/filmlook/`. The video loads when the visitor opens the preview. The standalone demo still builds with `npm run demo`.

Select **Settings → Pages → Build and deployment → GitHub Actions** in the repository. Push to `main` or run **Deploy demo to GitHub Pages** manually. The workflow publishes only `site/`. If you fork the project, update the canonical and social image URLs in `demo/pages-head.html`.
