<?php

namespace App\Console\Commands;

use App\Models\Trial;
use App\Support\TrialLifecycle;
use App\Support\TrialMessages;
use Illuminate\Console\Command;

class ProcessTrials extends Command
{
    protected $signature = 'nds:process-trials';

    protected $description = 'Send trial reminders and close the trials that have run out';

    public function handle(TrialLifecycle $lifecycle): int
    {
        // Registrations that never confirmed their email.
        Trial::query()->where('status', Trial::PENDING)->where('created_at', '<', now()->subDays(3))
            ->update(['status' => Trial::CANCELLED]);

        $active = Trial::query()->where('status', Trial::ACTIVE)->whereNotNull('trial_ends_at')->get();

        foreach ($active as $trial) {
            if ($trial->trial_ends_at->lte(now())) {
                $closed = $lifecycle->expire($trial);
                $this->line(($closed ? 'closed ' : 'retry  ').'#'.$trial->id.' '.$trial->site_name);

                continue;
            }

            $hoursLeft = now()->diffInHours($trial->trial_ends_at, false);
            $stage = $hoursLeft <= 24 ? 2 : ($hoursLeft <= 72 ? 1 : 0);
            if ($stage > $trial->reminder_stage) {
                $lifecycle->notify($trial, TrialMessages::reminder($trial, max(1, (int) ceil($hoursLeft / 24))));
                $trial->update(['reminder_stage' => $stage]);
                $this->line('remind #'.$trial->id);
            }
        }

        return self::SUCCESS;
    }
}
