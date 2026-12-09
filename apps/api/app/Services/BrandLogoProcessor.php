<?php

namespace App\Services;

use GdImage;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

/**
 * Turns one uploaded logo into every size the site needs: responsive logo widths (WebP + PNG),
 * tab icons (ICO + PNG), Apple / maskable icons and a social share image.
 */
class BrandLogoProcessor
{
    public const DIR = 'brand';
    public const REV = 'p1';

    private const MAX_PIXELS = 9000000;
    private const NAVY = [10, 35, 66];
    private const NAVY_END = [18, 64, 112];
    private const LOGO_WIDTHS = [240, 480, 960, 1440];
    private const ICON_SIZES = [16, 32, 48, 96, 192, 512];

    public function process(string $logoBytes, ?string $iconBytes = null): array
    {
        $info = $this->inspect($logoBytes);
        $removed = false;
        $logo = $this->limitWidth($this->trim($this->prepare($logoBytes, $removed)), 1440);
        $w = imagesx($logo);
        $h = imagesy($logo);
        if ($w < 200 || $h < 40) {
            throw new RuntimeException('The logo is too small once empty margins are trimmed (minimum 200x40).');
        }
        $ratio = $w / $h;

        $cropped = false;
        if ($iconBytes !== null) {
            $ignored = false;
            $mark = $this->trim($this->prepare($iconBytes, $ignored));
        } else {
            $mark = $this->withoutTagline($logo, $cropped);
        }

        $version = substr(hash('sha256', $logoBytes.'|'.($iconBytes ?? '').'|'.self::REV), 0, 10);
        $files = [];

        $widths = array_values(array_filter(self::LOGO_WIDTHS, fn (int $x): bool => $x <= $w));
        if (! in_array($w, $widths, true)) {
            $widths[] = $w;
        }
        sort($widths);
        foreach ($widths as $tw) {
            $img = $tw === $w ? $logo : $this->resize($logo, $tw, max(1, (int) round($tw / $ratio)));
            $files["logo-$version-$tw.webp"] = $this->webp($img);
            $files["logo-$version-$tw.png"] = $this->png($img);
        }
        foreach (self::ICON_SIZES as $s) {
            $files["icon-$version-$s.png"] = $this->png($this->square($mark, $s, $s <= 32 ? 0.04 : 0.07, null));
        }
        $files["apple-$version.png"] = $this->png($this->square($mark, 180, 0.16, self::NAVY));
        $files["maskable-$version-512.png"] = $this->png($this->square($mark, 512, 0.22, self::NAVY));
        $files["favicon-$version.ico"] = $this->ico([
            16 => $files["icon-$version-16.png"],
            32 => $files["icon-$version-32.png"],
            48 => $files["icon-$version-48.png"],
        ]);
        $files["og-$version.png"] = $this->png($this->social($logo));
        $files["original-$version.".$info['ext']] = $logoBytes;

        $disk = Storage::disk('local');
        $disk->makeDirectory(self::DIR);
        foreach ($files as $name => $bin) {
            $disk->put(self::DIR.'/'.$name, $bin);
        }
        foreach ($disk->files(self::DIR) as $path) {
            if (! str_contains(basename($path), $version)) {
                $disk->delete($path);
            }
        }

        return [
            'version' => $version,
            'width' => $w,
            'height' => $h,
            'ratio' => round($ratio, 4),
            'widths' => $widths,
            'icon_custom' => $iconBytes !== null,
            'background_removed' => $removed,
            'tagline_cropped' => $cropped,
        ];
    }

    private function inspect(string $bytes): array
    {
        $info = @getimagesizefromstring($bytes);
        $ext = match ($info[2] ?? 0) {
            IMAGETYPE_PNG => 'png',
            IMAGETYPE_JPEG => 'jpg',
            IMAGETYPE_WEBP => 'webp',
            default => null,
        };
        if ($info === false || $ext === null) {
            throw new RuntimeException('Only PNG, JPG or WebP images are supported.');
        }
        if ($info[0] < 300 || $info[1] < 60) {
            throw new RuntimeException('The image is smaller than 300x60 pixels.');
        }
        if ($info[0] * $info[1] > self::MAX_PIXELS) {
            throw new RuntimeException('The image is too large (maximum 9 megapixels).');
        }

        return ['w' => $info[0], 'h' => $info[1], 'ext' => $ext];
    }

    private function prepare(string $bytes, bool &$removedBackground): GdImage
    {
        $info = $this->inspect($bytes);
        $src = @imagecreatefromstring($bytes);
        if ($src === false) {
            throw new RuntimeException('The image could not be read.');
        }
        if (! imageistruecolor($src)) {
            imagepalettetotruecolor($src);
        }
        $im = imagecreatetruecolor($info['w'], $info['h']);
        imagealphablending($im, false);
        imagesavealpha($im, true);
        imagefill($im, 0, 0, imagecolorallocatealpha($im, 0, 0, 0, 127));
        imagecopy($im, $src, 0, 0, 0, 0, $info['w'], $info['h']);
        if (! $this->hasAlpha($im)) {
            $removedBackground = $this->removeBackground($im);
        }

        return $im;
    }

    private function hasAlpha(GdImage $im): bool
    {
        $w = imagesx($im);
        $h = imagesy($im);
        for ($y = 0; $y < $h; $y += 2) {
            for ($x = 0; $x < $w; $x += 2) {
                if (((imagecolorat($im, $x, $y) >> 24) & 0x7F) > 0) {
                    return true;
                }
            }
        }

        return false;
    }

    /** Opaque upload with a plain background (JPG, flat PNG): key the background out with soft edges. */
    private function removeBackground(GdImage $im): bool
    {
        $w = imagesx($im);
        $h = imagesy($im);
        $bg = null;
        foreach ([[0, 0], [$w - 1, 0], [0, $h - 1], [$w - 1, $h - 1]] as [$x, $y]) {
            $c = imagecolorat($im, $x, $y);
            if (($c >> 24) & 0x7F) {
                return false;
            }
            $rgb = [($c >> 16) & 255, ($c >> 8) & 255, $c & 255];
            if ($bg === null) {
                $bg = $rgb;
            } elseif ($this->distance($rgb[0], $rgb[1], $rgb[2], $bg) > 28) {
                return false;
            }
        }
        imagealphablending($im, false);
        imagesavealpha($im, true);
        $changed = 0;
        for ($y = 0; $y < $h; $y++) {
            for ($x = 0; $x < $w; $x++) {
                $c = imagecolorat($im, $x, $y);
                $r = ($c >> 16) & 255;
                $g = ($c >> 8) & 255;
                $b = $c & 255;
                $d = $this->distance($r, $g, $b, $bg);
                if ($d <= 22) {
                    imagesetpixel($im, $x, $y, 0x7F000000);
                    $changed++;
                } elseif ($d < 70) {
                    $a = ($d - 22) / 48;
                    $nr = (int) max(0, min(255, round(($r - $bg[0] * (1 - $a)) / $a)));
                    $ng = (int) max(0, min(255, round(($g - $bg[1] * (1 - $a)) / $a)));
                    $nb = (int) max(0, min(255, round(($b - $bg[2] * (1 - $a)) / $a)));
                    imagesetpixel($im, $x, $y, ((127 - (int) round($a * 127)) << 24) | ($nr << 16) | ($ng << 8) | $nb);
                    $changed++;
                }
            }
        }

        return $changed > $w * $h * 0.02;
    }

    private function distance(int $r, int $g, int $b, array $bg): int
    {
        return max(abs($r - $bg[0]), abs($g - $bg[1]), abs($b - $bg[2]));
    }

    private function trim(GdImage $im): GdImage
    {
        $w = imagesx($im);
        $h = imagesy($im);
        $minX = $w;
        $minY = $h;
        $maxX = -1;
        $maxY = -1;
        for ($y = 0; $y < $h; $y++) {
            for ($x = 0; $x < $w; $x++) {
                if (((imagecolorat($im, $x, $y) >> 24) & 0x7F) < 100) {
                    $minX = min($minX, $x);
                    $maxX = max($maxX, $x);
                    $minY = min($minY, $y);
                    $maxY = max($maxY, $y);
                }
            }
        }
        if ($maxX < 0) {
            throw new RuntimeException('The image is fully transparent.');
        }
        if ($minX === 0 && $minY === 0 && $maxX === $w - 1 && $maxY === $h - 1) {
            return $im;
        }
        $out = imagecrop($im, ['x' => $minX, 'y' => $minY, 'width' => $maxX - $minX + 1, 'height' => $maxY - $minY + 1]);
        if ($out === false) {
            throw new RuntimeException('The image could not be trimmed.');
        }
        imagealphablending($out, false);
        imagesavealpha($out, true);

        return $out;
    }

    private function limitWidth(GdImage $im, int $max): GdImage
    {
        $w = imagesx($im);

        return $w <= $max ? $im : $this->resize($im, $max, max(1, (int) round(imagesy($im) * $max / $w)));
    }

    /** Drops a tagline that sits below the main logo (clear gap, small height) so the favicon uses the mark only. */
    private function withoutTagline(GdImage $logo, bool &$cropped): GdImage
    {
        $cropped = false;
        $w = imagesx($logo);
        $h = imagesy($logo);
        $occupied = [];
        for ($y = 0; $y < $h; $y++) {
            $n = 0;
            for ($x = 0; $x < $w; $x++) {
                if (((imagecolorat($logo, $x, $y) >> 24) & 0x7F) < 100 && ++$n >= 2) {
                    break;
                }
            }
            $occupied[$y] = $n >= 2;
        }
        $runs = [];
        $start = null;
        for ($y = 0; $y <= $h; $y++) {
            $on = $y < $h && $occupied[$y];
            if ($on && $start === null) {
                $start = $y;
            }
            if (! $on && $start !== null) {
                $runs[] = [$start, $y - 1];
                $start = null;
            }
        }
        if (count($runs) < 2) {
            return $logo;
        }
        $main = 0;
        $best = 0;
        foreach ($runs as $i => [$a, $b]) {
            if ($b - $a + 1 > $best) {
                $best = $b - $a + 1;
                $main = $i;
            }
        }
        if ($main !== 0) {
            return $logo;
        }
        $extra = 0;
        $prevEnd = $runs[0][1];
        $minGap = max(2, (int) round($h * 0.012));
        for ($i = 1; $i < count($runs); $i++) {
            if ($runs[$i][0] - $prevEnd - 1 < $minGap) {
                return $logo;
            }
            $extra += $runs[$i][1] - $runs[$i][0] + 1;
            $prevEnd = $runs[$i][1];
        }
        if ($extra > $h * 0.3) {
            return $logo;
        }
        $crop = imagecrop($logo, ['x' => 0, 'y' => 0, 'width' => $w, 'height' => $runs[0][1] + 1]);
        if ($crop === false) {
            return $logo;
        }
        imagealphablending($crop, false);
        imagesavealpha($crop, true);
        $cropped = true;

        return $this->trim($crop);
    }

    /** High quality downscale (halving steps, then an exact resample) that keeps transparency. */
    private function resize(GdImage $im, int $tw, int $th): GdImage
    {
        $cur = $im;
        while (imagesx($cur) > $tw * 2) {
            $next = imagescale($cur, max($tw, intdiv(imagesx($cur), 2)), -1, IMG_BICUBIC);
            if ($next === false) {
                break;
            }
            $cur = $next;
        }
        $out = imagecreatetruecolor($tw, $th);
        imagealphablending($out, false);
        imagesavealpha($out, true);
        imagefill($out, 0, 0, imagecolorallocatealpha($out, 0, 0, 0, 127));
        imagecopyresampled($out, $cur, 0, 0, 0, 0, $tw, $th, imagesx($cur), imagesy($cur));

        return $out;
    }

    private function square(GdImage $mark, int $size, float $pad, ?array $bg): GdImage
    {
        $out = imagecreatetruecolor($size, $size);
        imagealphablending($out, false);
        imagesavealpha($out, true);
        imagefill($out, 0, 0, $bg === null ? imagecolorallocatealpha($out, 0, 0, 0, 127) : imagecolorallocate($out, $bg[0], $bg[1], $bg[2]));
        imagealphablending($out, true);
        $inner = $size * (1 - 2 * $pad);
        $mw = imagesx($mark);
        $mh = imagesy($mark);
        $scale = min($inner / $mw, $inner / $mh);
        $tw = max(1, (int) round($mw * $scale));
        $th = max(1, (int) round($mh * $scale));
        $piece = $this->resize($mark, $tw, $th);
        imagecopy($out, $piece, intdiv($size - $tw, 2), intdiv($size - $th, 2), 0, 0, $tw, $th);
        imagesavealpha($out, true);

        return $out;
    }

    private function social(GdImage $logo): GdImage
    {
        $W = 1200;
        $H = 630;
        $im = imagecreatetruecolor($W, $H);
        imagealphablending($im, true);
        for ($y = 0; $y < $H; $y++) {
            $t = $y / ($H - 1);
            $c = imagecolorallocate(
                $im,
                (int) round(self::NAVY[0] + $t * (self::NAVY_END[0] - self::NAVY[0])),
                (int) round(self::NAVY[1] + $t * (self::NAVY_END[1] - self::NAVY[1])),
                (int) round(self::NAVY[2] + $t * (self::NAVY_END[2] - self::NAVY[2]))
            );
            imageline($im, 0, $y, $W - 1, $y, $c);
        }
        $ratio = imagesx($logo) / imagesy($logo);
        $lw = 700;
        $lh = (int) round($lw / $ratio);
        if ($lh > 320) {
            $lh = 320;
            $lw = (int) round($lh * $ratio);
        }
        $piece = $this->resize($logo, $lw, $lh);
        imagecopy($im, $piece, intdiv($W - $lw, 2), intdiv($H - $lh, 2), 0, 0, $lw, $lh);

        return $im;
    }

    private function ico(array $pngs): string
    {
        $head = pack('vvv', 0, 1, count($pngs));
        $dir = '';
        $data = '';
        $offset = 6 + 16 * count($pngs);
        foreach ($pngs as $size => $bin) {
            $dir .= pack('CCCCvvVV', $size, $size, 0, 0, 1, 32, strlen($bin), $offset);
            $data .= $bin;
            $offset += strlen($bin);
        }

        return $head.$dir.$data;
    }

    private function png(GdImage $im): string
    {
        imagesavealpha($im, true);
        ob_start();
        imagepng($im, null, 9);

        return (string) ob_get_clean();
    }

    private function webp(GdImage $im): string
    {
        imagesavealpha($im, true);
        ob_start();
        imagewebp($im, null, 88);

        return (string) ob_get_clean();
    }
}
