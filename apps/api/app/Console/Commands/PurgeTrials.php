<?php

namespace App\Console\Commands;

use App\Models\Trial;
use App\Support\FrappeProvisioner;
use Illuminate\Console\Command;
use Throwable;

class PurgeTrials extends Command
{
    protected $signature = 'nds:purge-trials {--days= : Days after closing (default: TRIAL_RETENTION_DAYS)} {--force : Really delete the sites}';

    protected $description = 'Delete the Frappe sites of unpaid trials that were closed long ago. Dry run unless --force is given';

    public function handle(FrappeProvisioner $frappe): int
    {
        $days = (int) ($this->option('days') ?: config('services.trials.retention_days', 30));

        $trials = Trial::query()
            ->whereIn('status', [Trial::EXPIRED, Trial::SUSPENDED])
            ->whereNull('paid_at')
            ->where('suspended_at', '<', now()->subDays($days))
            ->get();

        foreach ($trials as $trial) {
            if (! $this->option('force')) {
                $this->line('would delete #'.$trial->id.' '.$trial->site_name);

                continue;
            }

            try {
                $frappe->delete((string) $trial->site_name);
                $trial->update(['status' => Trial::DELETED]);
                $this->line('deleted #'.$trial->id.' '.$trial->site_name);
            } catch (Throwable $e) {
                report($e);
                $this->error('failed  #'.$trial->id.': '.$e->getMessage());
            }
        }

        if (! $this->option('force') && $trials->isNotEmpty()) {
            $this->warn('Dry run. Add --force to delete these sites.');
        }

        return self::SUCCESS;
    }
}
