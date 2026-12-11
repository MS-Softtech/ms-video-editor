# MS Video Studio — Template authoring rules (v1)
Use these rules with **core-components.json**, downloaded from JSON Studio. The component library is generated from the current renderer; its names and examples are the supported authoring vocabulary. It is a reference, not itself an importable project.

## 1. Document format
- An original design uses {"format":"ms-studio-project","version":1,"name":"My campaign","composition":{...}}. Download Original starter JSON for a complete valid example.
- A variation of a built-in template uses {"format":"ms-studio-template","version":1,"name":"My campaign","templateId":"...","size":"9:16","durationSeconds":10,"layers":[...]}. Exact template IDs are in the catalog.
- Raw schema-1 compositions are also accepted. Never submit JavaScript, HTML, external media URLs, base64 files, comments or trailing commas. Use UTF-8 JSON with double quotes; no executable fields. Unknown fields are not a way to add new renderer features.
- Max input 600,000 bytes, saved composition 500,000 bytes. Project names 1–100 characters. Version is numeric 1, composition schemaVersion 1, engineVersion "1.0.0", fps 30.

## 2. Canvas and time
- Even integer width/height: 320–2560 px per axis; width × height ≤ 4,194,304. Use any preset in the component library or custom:WIDTHxHEIGHT for quick recipes.
- Duration: 1–60 seconds, or 30–1800 frames. One second = 30 frames. Full JSON uses integer frame positions; quick recipe animations use seconds.
- startFrame is zero based. durationFrames ≥ 1. startFrame + durationFrames must be ≤ composition.durationFrames. sourceStartFrame is the offset within a media file, not the timeline. Preview frame is 0 through durationFrames minus 1.
- Use six-digit hex colors (#RRGGBB) in style fields; opacity is a separate 0–1 transform value.

## 3. Tracks and clips
- At most 20 tracks, 30 clips per track, 80 clips overall. Each track, clip and transition has a distinct UUID. Preserve IDs when modifying an existing composition; generate new UUIDs for new layers. Do not use human-readable layer names as UUIDs.
- Visual tracks contain text, shape, image or video. Audio tracks contain audio only. The tracks array orders visual layers from back to front; separate tracks can overlap.
- Required clip fields: id, type, startFrame, durationFrames, transform. Use a descriptive name and style. A text layer needs text (max 1000 characters). Visual layers have a center anchor by default. x/y are pixels from the top-left; width/height are 1–5000; x/y range −10000 to 10000. Rotation −3600 to 3600 degrees; scale 0.01–10; opacity/anchor 0–1.
- Use hidden, muted and locked booleans on tracks. A locked track must be unlocked in the editor before attaching assets or adjusting it.

## 4. Motion, effects and typography
- Use exact IDs from core-components.json. Full motions: {"presetId":"text.fly-from-left@1","phase":"enter","durationFrames":24,"params":{"distance":1080}}. Quick motions: {"preset":"fly-from-left","seconds":0.8,"phase":"enter","params":{"distance":1080}}.
- Phases: enter, emphasis, exit. Usually use one of each; max five motion entries. DurationFrames ≥ 1; use values no longer than the clip for intentional timing. The renderer clamps entrance/exit windows to the clip. Loop/emphasis motion follows the preset's own period.
- Distance is in pixels (0–4000), for presets that use it. Motion defaults and applicable parameters are in the library.
- Up to five effects per clip: {"presetId":"effect.soft-glow@1"}. Effects are fixed presets, not arbitrary filter code. Quick recipe effects are short names.
- Text supports sans, serif, mono; fontSize 8–400 px, align left/center/right, bold/italic, lineHeight 0.8–3. Use 2–5 hex colors for gradient; animatedGradient, depth 0–12, glow 0–30, strokeWidth 0–20 and corresponding colors. Full JSON uses actual style properties; designId alone does not apply a preset. Quick JSON design applies a preset; explicit color, fontSize and style overrides follow.
- Keyframes: eight supported properties, max 120 points each. Points use strictly increasing clip-local integer frames, 0 through clip duration minus 1. Each property occurs once; ranges match transform properties. Easing: linear, hold, easeInCubic, easeOutCubic, easeInOutCubic.

## 5. Transitions
- Up to 60 transitions. A transition links two adjacent clips on the SAME visual track. No triple overlaps or unlinked same-track overlaps.
- Full preset ID: transition.cross-dissolve@1, durationFrames 2–60 and strictly less than both clip durations. Incoming startFrame must equal outgoing startFrame + outgoing durationFrames − transition durationFrames.
- Set transition id, trackId, fromClipId, toClipId, presetId, durationFrames, params. See parameter ranges and applicable fields in the library. Parameters only affect the transition presets that use them.
- For separate simultaneous visuals, use separate tracks and motions instead of transitions.

## 6. Media and audio
- For portable image/video/audio clips use assetSlot (1–80 ASCII letters, digits, underscores or hyphens) instead of assetId and localAsset. Same slot can be reused by clips of the same media type. Attach actual files later via Attach media. Optional artwork shapes can also be replaced. Never put a file path or URL in a slot.
- Required slots are saveable but block both export modes until attached. A video or audio source must cover its full trim (sourceStartFrame + durationFrames); don't silently shorten linked clips. File size up to 50 MiB; browser-supported formats and server validation still apply. Existing owner-scoped asset IDs can be retained only when portability is disabled.
- Image/video fit: contain, cover or stretch; crop per side 0–0.45, flipX/flipY. Gain −60 to +12 dB; fadeInFrames + fadeOutFrames must not exceed clip duration. Video sound is opt-in using includeAudio. Master/track mute and gain are supported.
- Browser mode keeps new media on the device; server/both use existing private uploads. Preview in JSON Studio uses built-in visuals and placeholders, not decoded source audio/video.

## 7. Validation and quality checklist
Validate & preview before creating the project. The application validates schema, timeline and asset ownership. The renderer may ignore unsupported properties, so use documented names. Inspect opening, middle and closing frames, font contrast, text bounds, safe margins, layering, transitions and media duration. Fit/reflow is not automatic art direction. Original JSON creates a new editable project; it does not publish a global catalog template. Existing projects are not overwritten. Browser encoding depends on device and codec support.
