<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BrandAsset extends Model
{
    protected $fillable = ['version', 'width', 'height', 'ratio', 'widths', 'icon_custom', 'background_removed', 'tagline_cropped', 'updated_by'];

    protected function casts(): array
    {
        return [
            'widths' => 'array',
            'ratio' => 'float',
            'icon_custom' => 'boolean',
            'background_removed' => 'boolean',
            'tagline_cropped' => 'boolean',
        ];
    }

    public static function record(array $report, ?int $userId = null): self
    {
        $asset = static::query()->latest('id')->first() ?? new static();
        $asset->fill([
            'version' => $report['version'],
            'width' => $report['width'],
            'height' => $report['height'],
            'ratio' => $report['ratio'],
            'widths' => $report['widths'],
            'icon_custom' => $report['icon_custom'],
            'background_removed' => $report['background_removed'],
            'tagline_cropped' => $report['tagline_cropped'],
            'updated_by' => $userId,
        ])->save();

        return $asset;
    }
}
