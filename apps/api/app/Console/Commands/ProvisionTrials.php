<?php

namespace App\Console\Commands;

use App\Models\Trial;
use App\Support\TrialLifecycle;
use Illuminate\Console\Command;

class ProvisionTrials extends Command
{
    protected $signature = 'nds:provision-trials {--limit=3}';

    protected $description = 'Create the Frappe site of every trial whose email was confirmed';

    public function handle(TrialLifecycle $lifecycle): int
    {
        // A run that died half way leaves a trial in "provisioning"; give it another chance.
        Trial::query()->where('status', Trial::PROVISIONING)->where('updated_at', '<', now()->subMinutes(30))
            ->update(['status' => Trial::VERIFIED]);

        $trials = Trial::query()->where('status', Trial::VERIFIED)->orderBy('verified_at')->limit((int) $this->option('limit'))->get();

        foreach ($trials as $trial) {
            $ok = $lifecycle->activate($trial);
            $this->line(($ok ? 'ready  ' : 'failed ').'#'.$trial->id.' '.$trial->company);
        }

        return self::SUCCESS;
    }
}
