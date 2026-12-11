<?php
// Server is the backward-compatible default. Browser mode never accepts new media uploads
// or starts rendering jobs. Both exposes server and browser export, using server media storage.
$mode = env('STUDIO_RENDER_MODE', 'server');
if (!in_array($mode, ['server', 'browser', 'both'], true)) {
    throw new InvalidArgumentException('STUDIO_RENDER_MODE must be server, browser, or both.');
}
return ['render_mode' => $mode];
