<?php

namespace App\Support;

use Illuminate\Validation\ValidationException;
use Symfony\Component\Process\Process;

final class MediaProbe
{
    public static function inspect(string $path, string $mime): array
    {
        if (str_starts_with($mime, 'image/')) {
            $size = @getimagesize($path);
            if (!$size || $size[0] < 1 || $size[1] < 1 || $size[0] > 8192 || $size[1] > 8192 || $size[0] * $size[1] > 24000000) self::invalid('Image is invalid or exceeds 24 megapixels / 8192 pixels per side.');
            return ['width'=>$size[0],'height'=>$size[1],'duration_frames'=>null,'has_audio'=>false];
        }
        try {
            $process = new Process(['ffprobe','-v','error','-show_entries','format=duration:stream=codec_type,width,height,duration','-of','json',$path], null, null, null, 20);
            $process->mustRun();
            $info = json_decode($process->getOutput(), true, 32, JSON_THROW_ON_ERROR);
        } catch (\Throwable) {
            self::invalid('Unable to inspect media. Check its format and that FFprobe is installed.');
        }
        $wanted = str_starts_with($mime, 'video/') ? 'video' : 'audio';
        $stream = collect($info['streams'] ?? [])->firstWhere('codec_type', $wanted);
        if (!$stream) self::invalid('Media does not contain the required '.$wanted.' stream.');
        $seconds = $stream['duration'] ?? null;
        if (!is_numeric($seconds)) $seconds = $info['format']['duration'] ?? null;
        if (!is_numeric($seconds) || !is_finite((float)$seconds) || $seconds < 1/30 || $seconds > 86400) self::invalid('Media duration is invalid or unsupported.');
        $width = $stream['width'] ?? null; $height = $stream['height'] ?? null;
        if ($wanted === 'video' && (!$width || !$height || $width > 4096 || $height > 4096 || $width * $height > 9000000)) self::invalid('Video exceeds supported 4K source dimensions.');
        return ['width'=>$width,'height'=>$height,'duration_frames'=>(int)floor((float)$seconds*30+0.000001),'has_audio'=>collect($info['streams'] ?? [])->contains('codec_type','audio')];
    }

    private static function invalid(string $message): never
    {
        throw ValidationException::withMessages(['file'=>$message]);
    }
}
