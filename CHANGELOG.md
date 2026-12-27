# Changelog

## 0.3.0

- Expanded Time Machine from seven looks to all 20 camera, phone, cinema and film presets spanning 1954–2023.
- Added a model picker, previous/next controls, prioritized previews and a 20-second video export.
- Added `timelineAtIndex` and `applyTimelineIndex` to address every stop and blend models from the same year. Year-based APIs use the first model of each year and clamp to the expanded range.

## 0.2.0

- Travel through seven camera eras from 1997 to 2015 with the new `cameraTimeline`, `timelineAt` and `applyYear` APIs.
- Export Time Machine and before/after videos with optional synthesized sound, or save a JPEG.
- Arrange four pictures in Photo Booth, compare unlabeled looks and export a 20-preset contact sheet.
- Install the four-language editor for offline editing after the first visit. No new runtime dependencies.

## 0.1.7

- Added `developLook` and `readCameraInfo` for reusable settings and JPEG camera captions.
- Added Darkroom controls, custom dates, random rolls, local recipe storage, sharing and three frame styles in four languages.
- Added live camera preview and capture, multi-photo film strips and batch JPEG/ZIP export. All processing stays on device.

## 0.1.5

- Added iPhone 6, 6 Plus, 6s and 6s Plus presets with individual color palettes and four-language studio descriptions.
- Serialized thumbnail rendering during rapid changes and simplified copied examples to use published preset IDs.

## 0.1.3

- Added `sony-mavica-fd7`, inspired by the 1997 Sony Mavica MVC-FD7.
- Includes the five presets previously available in the studio preview and preserves all ten existing npm preset IDs.

## 0.1.0

- First release: `applyLook`, `extendPreset`, `parseCubeLut`, browser helpers in `filmlook/canvas`.
- 16 effects and 10 presets.
