<?php

namespace App\Policies;

use App\Models\Trial;
use App\Models\User;

class TrialPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('trials.view');
    }

    public function view(User $user, Trial $trial): bool
    {
        return $user->hasPermission('trials.view') && $user->coversMarkets([$trial->market]);
    }

    public function update(User $user, Trial $trial): bool
    {
        return $user->hasPermission('trials.manage') && $user->coversMarkets([$trial->market]);
    }
}
