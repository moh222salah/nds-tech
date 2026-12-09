<?php

namespace App\Console\Commands;

use App\Models\BrandAsset;
use App\Services\BrandLogoProcessor;
use Illuminate\Console\Command;
use RuntimeException;

class BrandImport extends Command
{
    protected $signature = 'nds:brand:import {file : Path to a PNG/JPG/WebP logo} {--icon= : Optional square icon}';

    protected $description = 'Process a logo into all responsive sizes, favicons and the social image.';

    public function handle(BrandLogoProcessor $processor): int
    {
        $file = (string) $this->argument('file');
        $icon = $this->option('icon');
        if (! is_file($file) || ($icon && ! is_file((string) $icon))) {
            $this->error('File not found.');

            return self::FAILURE;
        }
        try {
            $report = $processor->process((string) file_get_contents($file), $icon ? (string) file_get_contents((string) $icon) : null);
        } catch (RuntimeException $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }
        BrandAsset::record($report);
        $this->line(json_encode($report, JSON_PRETTY_PRINT));

        return self::SUCCESS;
    }
}
