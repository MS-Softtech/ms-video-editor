# Create an original video template with JSON
This guide is for an original, reusable advertisement design, not just changing the wording of a built-in template. No coding or AI integration is required.

## Download the authoring kit
Open **JSON Studio** in the dashboard sidebar. Download core-components.json, template-rules.md, this creation guide, and original-starter.json. The starter is valid full project JSON with a background, animated atmosphere, glass panel, photo slot, headline and CTA. Choose a canvas size and duration first; the starter is generated for that size. The component library contains actual available preset names and their JSON usage. Keep your original files safe.

## Build a design
1. Open the starter in a plain text editor or use Load original starter on the JSON Studio page. Rename the project.
2. Decide canvas and length. For a 10-second reel use 1080 × 1920 and 300 frames. Build a simple story: hook (0–2 s), product benefit (2–7 s), CTA (7–10 s). Keep copy short and margins generous. If changing dimensions significantly, generate a fresh starter and adjust your own layers.
3. Edit the background shape or add an atmosphere. Copy supported style examples from core-components.json. Use a full-canvas layer at x=width/2, y=height/2, with width/height equal to the canvas.
4. Create independent tracks for brand, headline, product image, supporting copy and CTA. Duplicate a track/clip fragment using new unique UUIDs; retain the required properties. Tracks ordered later render on top. Add shapes and text design styles without covering the headline.
5. For your own media, change or add an image/video/audio clip with assetSlot. Pick readable names such as hero-photo or demo-video. Do not include assetId when the slot is pending.
6. Add motion objects or effects using actual preset IDs. Use separate clips or keyframes to change position over time. If linking two scenes, use the transition overlap formula in template-rules.md.
7. Paste the result into the on-page editor, or Open JSON file. Select Validate & preview. Use Play/Pause and scrub to check the timing. Fix validation errors and revalidate. Create project from JSON creates a new project.
8. In the visual editor open Attach media, upload your own assets or choose existing assets, and save. Refine text, colors, timings, keyframes and transitions using all existing visual tools. Export via the configured render mode.
9. To reuse the original design, open JSON from the editor and download full portable project JSON. Reimport it for each new customer. Required media slots allow each customer to supply different files. This is a reusable project recipe; it is not automatically added to the built-in gallery.

## A clip fragment (use inside a visual track)
The following JSON is an example of an editable headline; it is not a complete import document. Generate a fresh UUID for a new clip, and adapt coordinates to your canvas.
```json
{
  "id": "a1b2c3d4-1234-4123-8123-123456789abc",
  "type": "text",
  "name": "Main headline",
  "text": "Build something remarkable",
  "startFrame": 0,
  "durationFrames": 210,
  "transform": {
    "x": 540, "y": 320, "width": 920, "height": 180,
    "anchorX": 0.5, "anchorY": 0.5,
    "rotation": 0, "opacity": 1, "scaleX": 1, "scaleY": 1
  },
  "style": {
    "fontFamily": "sans", "fontSize": 64,
    "bold": true, "align": "center",
    "fill": "#ffffff", "lineHeight": 1.1
  },
  "motions": [
    {"presetId":"text.fade-up@1","phase":"enter","durationFrames":24},
    {"presetId":"text.fade-out@1","phase":"exit","durationFrames":15}
  ],
  "effects": [],
  "keyframes": []
}
```

## Prompt for an external authoring assistant (optional)
"Read core-components.json and template-rules.md. Produce only one valid ms-studio-project version 1 JSON object using the installed engine schema 1 / 1.0.0 at 30 FPS. Create a polished [sector] advertisement in [size] for [duration] seconds. Use original copy, distinct visual tracks, valid unique UUIDs, in-bounds base layout, documented style/preset values, and required assetSlot references for my images/videos/audio. Do not embed files, URLs, fake claims or code. Follow timeline and transition rules. Make brand, headline, CTA and media separately editable."

Always validate the returned JSON in Studio. The assistant is not part of this app, and creative quality and codec compatibility need review.
