<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BrandAsset;
use App\Services\BrandLogoProcessor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class BrandController extends Controller
{
    private const NAME = '/^(?:logo-[0-9a-f]{10}-\d{3,4}\.(?:webp|png)|icon-[0-9a-f]{10}-\d{2,3}\.png|apple-[0-9a-f]{10}\.png|maskable-[0-9a-f]{10}-512\.png|favicon-[0-9a-f]{10}\.ico|og-[0-9a-f]{10}\.png)$/';

    public function show(): JsonResponse
    {
        $asset = BrandAsset::query()->latest('id')->first();

        return response()->json(['data' => $asset ? $this->payload($asset) : null])->header('Cache-Control', 'public, max-age=30');
    }

    public function file(string $name): Response
    {
        abort_unless(preg_match(self::NAME, $name) === 1, 404);
        $path = BrandLogoProcessor::DIR.'/'.$name;
        $disk = Storage::disk('local');
        abort_unless($disk->exists($path), 404);
        $mime = str_ends_with($name, '.webp') ? 'image/webp' : (str_ends_with($name, '.ico') ? 'image/x-icon' : 'image/png');

        return response($disk->get($path), 200, [
            'Content-Type' => $mime,
            'Cache-Control' => 'public, max-age=31536000, immutable',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function store(Request $request, BrandLogoProcessor $processor): JsonResponse
    {
        abort_unless($request->user()->hasPermission('settings.manage'), 403);
        $request->validate([
            'logo' => ['required', 'file', 'max:4096', 'mimes:png,jpg,jpeg,webp'],
            'icon' => ['nullable', 'file', 'max:2048', 'mimes:png,jpg,jpeg,webp'],
        ]);

        try {
            $report = $processor->process(
                (string) file_get_contents($request->file('logo')->getRealPath()),
                $request->hasFile('icon') ? (string) file_get_contents($request->file('icon')->getRealPath()) : null
            );
        } catch (RuntimeException $e) {
            throw ValidationException::withMessages(['logo' => [$e->getMessage()]]);
        }

        return response()->json(['data' => $this->payload(BrandAsset::record($report, $request->user()->id))]);
    }

    public function destroy(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasPermission('settings.manage'), 403);
        BrandAsset::query()->delete();
        Storage::disk('local')->deleteDirectory(BrandLogoProcessor::DIR);

        return response()->json(['data' => null]);
    }

    private function payload(BrandAsset $asset): array
    {
        return [
            'version' => $asset->version,
            'width' => $asset->width,
            'height' => $asset->height,
            'ratio' => round($asset->ratio, 4),
            'widths' => $asset->widths,
            'icon_custom' => $asset->icon_custom,
            'background_removed' => $asset->background_removed,
            'tagline_cropped' => $asset->tagline_cropped,
            'updated_at' => $asset->updated_at?->toIso8601String(),
        ];
    }
}
