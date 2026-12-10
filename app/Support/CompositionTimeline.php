<?php

namespace App\Support;

/** Semantic timeline validation shared conceptually with engine.mjs. */
final class CompositionTimeline
{
    public const PRESETS = ['cross-dissolve','dip-black','dip-white','slide-left','slide-right','slide-up','slide-down','push-zoom','zoom-out','wipe-horizontal','wipe-vertical','wipe-diagonal','circle-reveal','iris-close-open','split-vertical','split-horizontal','blur-dissolve','whip-pan','light-sweep','shutter-bars'];

    public static function error(array $composition): ?string
    {
        $ids = [];
        $tracks = [];
        $pairs = [];
        foreach ($composition['tracks'] as $track) {
            if (isset($ids[$track['id']])) return 'Duplicate track ID.';
            $ids[$track['id']] = true;
            $tracks[$track['id']] = $track;
            foreach ($track['clips'] as $clip) {
                if (isset($ids[$clip['id']])) return 'Duplicate clip ID.';
                $ids[$clip['id']] = true;
            }
        }
        foreach ($composition['transitions'] ?? [] as $transition) {
            if (isset($ids[$transition['id']])) return 'Duplicate transition ID.';
            $ids[$transition['id']] = true;
            $track = $tracks[$transition['trackId']] ?? null;
            if (!$track || $track['kind'] !== 'visual') return 'Transition requires a visual track.';
            $clips = array_column($track['clips'], null, 'id');
            $a = $clips[$transition['fromClipId']] ?? null;
            $b = $clips[$transition['toClipId']] ?? null;
            $preset = $transition['presetId'];
            if (!$a || !$b || $a['id'] === $b['id'] || !in_array($preset, array_map(fn ($id) => "transition.$id@1", self::PRESETS), true)) return 'Invalid transition endpoints or preset.';
            $n = $transition['durationFrames'];
            if ($n < 2 || $n > 60 || $n >= $a['durationFrames'] || $n >= $b['durationFrames'] || $b['startFrame'] != $a['startFrame'] + $a['durationFrames'] - $n) return 'Invalid transition overlap.';
            $key = $a['id'].'>'.$b['id'];
            if (isset($pairs[$key])) return 'Duplicate transition.';
            $pairs[$key] = true;
        }
        foreach ($composition['tracks'] as $track) {
            $clips = $track['clips'];
            usort($clips, fn ($a, $b) => $a['startFrame'] <=> $b['startFrame']);
            for ($i = 0; $i < count($clips); $i++) {
                $a = $clips[$i];
                for ($j = $i + 1; $j < count($clips); $j++) {
                    $b = $clips[$j];
                    if ($b['startFrame'] >= $a['startFrame'] + $a['durationFrames']) break;
                    $key = $a['id'].'>'.$b['id'];
                    if ($j !== $i + 1 || !isset($pairs[$key])) return 'Unlinked or three-way clip overlap.';
                    unset($pairs[$key]);
                }
            }
        }
        return $pairs ? 'Transition endpoints are not adjacent.' : null;
    }
}
