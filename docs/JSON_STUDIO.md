# JSON Studio

Every template has a JSON button. Select the canvas size and duration in the gallery first. Quick template JSON keeps the original template, layout, effects, transitions and artwork, with readable layer references and editable text and motion settings. Full project JSON preserves the complete composition (tracks, clip transforms, keyframes, transitions, style, timing, audio settings).

## Quick workflow
1. Templates → choose a template → JSON.
2. Copy JSON or Download JSON. Edit in any text editor. Paste it back, or use Import JSON / Open JSON file.
3. Validate & preview. Server validation checks the composition without creating a project. Scrub the preview.
4. Create project from JSON creates a separate project. It does not overwrite the original.
5. Open Attach media in the editor. Replace illustrated artwork optionally, or attach required slots using existing assets or upload new files. Save and export using the existing browser/server mode.

## Minimal recipe example
```json
{
  "format": "ms-studio-template",
  "version": 1,
  "name": "My software services campaign",
  "templateId": "it-software-awareness-glass-campaign",
  "size": "9:16",
  "durationSeconds": 10,
  "background": "#102139",
  "layers": [
    {
      "layer": "3.1",
      "text": "YOUR COMPANY",
      "color": "#ffffff",
      "fontSize": 42,
      "animations": [
        {"preset": "fade-up", "seconds": 0.8}
      ]
    }
  ]
}
```
Use layer references from the actual template's generated recipe, not guessed positions. The example targets the company-name layer of this template. Omit layers and properties you do not need to change. Generated recipes include current values; changing size/duration may require regenerating a recipe to keep the adapted default typography/timing.

- size: any existing preset (e.g. 9:16, linkedin) or custom:1000x1000; same bounds as editor.
- text, color (#RRGGBB), fontSize (8–400), design (existing text preset ID), animations (preset, seconds, optional phase and params), effects (effect names), style and transform (partial engine properties).
- animations: [] removes the layer's motions. Motion phase defaults to the engine's preset classification. Each animation is converted from seconds to frames at 30 fps.
- Explicit color changes replace text gradient fills; use style.gradient to set custom gradients. Changing design applies the selected preset; explicit color/font size/style values are subsequent overrides. Remove those fields if you want the selected design defaults.
- See the preset reference in the dialog for supported motion, design and effect IDs.

## Full project JSON and media
Use JSON from the editor for a full portable project. For gallery templates, choose Full project JSON. All clip and track identifiers are preserved inside the new composition. Existing user asset IDs are removed by default and replaced with readable assetSlot IDs; multiple uses of one source share a slot. Original files are not embedded. Art illustrations remain optional replaceable shapes. Required slots can be saved but cannot be exported in either rendering mode until attached. Source files must satisfy the full existing trim duration; attachment does not silently shorten clips. Locked tracks must be unlocked first. Original project stays unchanged. In browser mode assets stay on the device; in server/both modes the existing upload behavior applies. An imported raw manifest can retain valid owner-scoped asset IDs by unchecking the portability option, but external account IDs are rejected by the API.

No executable code, remote image URLs, embedded files or AI integration are used. JSON size limit 600 KB, composition limit 500 KB; existing timeline/canvas limits apply. Full project editing uses 30 fps frame units. Preview before attachment uses placeholder visuals and does not play source audio/video. The JSON import does not create an independent animation engine or new rendering format.
