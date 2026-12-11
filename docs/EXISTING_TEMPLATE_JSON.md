# Modify existing templates using JSON
The existing library is the fastest path to a polished layout. JSON Studio has a searchable template picker; the separate catalog Markdown download contains every installed template ID. Search by title, sector, style or exact ID. Choose size and duration, then select Load quick JSON, Load full JSON or download the files directly. Download the selected template's Markdown layer guide to see every actual clip, start time, duration and reference, plus its generated quick recipe.

## Quick recipe
Use the exact layer references from the selected template, for example "3.1" means first clip on third track. Do not guess the layer reference. Omitted properties inherit the chosen template. For structural/timing changes use full JSON. This example uses a built-in IT template's company-name layer:
```json
{
  "format": "ms-studio-template",
  "version": 1,
  "name": "My IT campaign",
  "templateId": "it-software-awareness-glass-campaign",
  "size": "9:16",
  "durationSeconds": 10,
  "layers": [
    {
      "layer": "3.1",
      "text": "MY COMPANY",
      "fontSize": 42,
      "color": "#ffffff",
      "animations": [
        {"preset": "fade-up", "seconds": 0.8}
      ]
    }
  ]
}
```
Set animations to [] to remove motion. To apply a design's defaults, omit explicit color/fontSize/style overrides that conflict with the preset. If you change a text color, the quick recipe replaces the gradient unless style.gradient is explicitly set. A full recipe may include all original values; regenerate for a different size/duration so adapted defaults are retained.

## Full JSON
Download full project JSON to edit tracks, exact frame durations, keyframes, transitions, shapes, media slots and styles. Keep clip/track IDs and transition endpoints consistent. The rules document contains required fields and limits. Use portable media references when sharing; actual uploaded media is not included.

## Create and preview
Use JSON Studio on the dashboard, or the JSON button on any template card. Paste edited JSON, Validate & preview, play or scrub the animation, then Create project from JSON. The new project opens in the full editor. Optional illustrated artwork can be replaced using Attach media; required slots must be filled before video export. The original template and other projects remain unchanged. 
