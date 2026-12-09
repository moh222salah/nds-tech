<?php

namespace App\Support;

use App\Mail\TrialNotice;
use App\Models\Trial;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

/** Every state change of a trial goes through here, so the website, the scheduler and the admin behave the same. */
class TrialLifecycle
{
    public function __construct(private FrappeProvisioner $frappe) {}

    /** @param array{0: string, 1: list<string>} $message */
    public function notify(Trial $trial, array $message): void
    {
        rescue(fn () => Mail::to($trial->email)->send(new TrialNotice($message[0], $message[1])));
    }

    /** Creates the customer's own Frappe site and starts the trial clock. Returns false when it failed. */
    public function activate(Trial $trial): bool
    {
        $trial->update(['status' => Trial::PROVISIONING]);
        $password = Str::password(14, symbols: false);

        try {
            $site = $trial->site_name ?: $this->newSiteName($trial);
            $trial->update(['site_name' => $site]);
            $this->frappe->create($site, $trial->email, $trial->name, $password);
        } catch (Throwable $e) {
            report($e);
            $attempts = $trial->provision_attempts + 1;
            $trial->update([
                'provision_attempts' => $attempts,
                'last_error' => mb_substr($e->getMessage(), 0, 1000),
                'status' => $attempts >= 3 ? Trial::FAILED : Trial::VERIFIED,
            ]);

            return false;
        }

        $now = now();
        $trial->update([
            'status' => Trial::ACTIVE,
            'site_url' => $this->frappe->siteUrl($trial->site_name),
            'trial_starts_at' => $now,
            'trial_ends_at' => $now->copy()->addDays((int) config('services.trials.days', 10)),
            'reminder_stage' => 0,
            'last_error' => null,
        ]);
        $trial->lead?->update(['status' => 'contacted']);
        $this->notify($trial, TrialMessages::welcome($trial, $password));

        return true;
    }

    /** Closes the system when the trial ran out without payment. Returns false when Frappe could not be reached. */
    public function expire(Trial $trial): bool
    {
        try {
            $this->frappe->suspend((string) $trial->site_name);
        } catch (Throwable $e) {
            report($e);
            $trial->update(['last_error' => mb_substr($e->getMessage(), 0, 1000)]);

            return false;
        }

        $trial->update(['status' => Trial::EXPIRED, 'suspended_at' => now(), 'last_error' => null]);
        $this->notify($trial, TrialMessages::expired($trial));

        return true;
    }

    /** Manual close from the admin. */
    public function suspend(Trial $trial): void
    {
        $this->frappe->suspend((string) $trial->site_name);
        $trial->update(['status' => Trial::SUSPENDED, 'suspended_at' => now(), 'last_error' => null]);
    }

    /** Reopens a manually suspended system (paid, or with trial days still left). */
    public function reactivate(Trial $trial): void
    {
        $stillRunning = $trial->paid_at !== null || ($trial->trial_ends_at && $trial->trial_ends_at->isFuture());
        if (! $stillRunning) {
            throw new RuntimeException('The trial has ended. Extend it or mark it as paid first.');
        }

        $this->frappe->reactivate((string) $trial->site_name);
        $trial->update([
            'status' => $trial->paid_at ? Trial::CONVERTED : Trial::ACTIVE,
            'suspended_at' => null,
            'last_error' => null,
        ]);
    }

    /** Adds days to the trial; a closed system is reopened. */
    public function extend(Trial $trial, int $days): void
    {
        if (! $trial->canPay()) {
            throw new RuntimeException('Only an active, expired or suspended trial can be extended.');
        }

        if (in_array($trial->status, [Trial::EXPIRED, Trial::SUSPENDED], true)) {
            $this->frappe->reactivate((string) $trial->site_name);
        }

        $base = $trial->trial_ends_at && $trial->trial_ends_at->isFuture() ? $trial->trial_ends_at : now();
        $trial->update([
            'status' => Trial::ACTIVE,
            'suspended_at' => null,
            'trial_ends_at' => $base->copy()->addDays($days),
            'reminder_stage' => 0,
            'last_error' => null,
        ]);
    }

    /** Payment confirmed (gateway webhook or admin). Safe to call twice. Returns false when already paid. */
    public function markPaid(Trial $trial, string $reference): bool
    {
        $wasClosed = false;

        $changed = DB::transaction(function () use ($trial, $reference, &$wasClosed): bool {
            $locked = Trial::query()->lockForUpdate()->findOrFail($trial->id);
            if ($locked->status === Trial::CONVERTED) {
                return false;
            }

            if (! $locked->canPay()) {
                $locked->update([
                    'paid_at' => now(),
                    'payment_ref' => $reference,
                    'last_error' => 'Payment received for a trial that is already closed - handle it manually.',
                ]);

                return false;
            }

            $wasClosed = in_array($locked->status, [Trial::EXPIRED, Trial::SUSPENDED], true);
            $locked->update(['status' => Trial::CONVERTED, 'paid_at' => now(), 'payment_ref' => $reference, 'reminder_stage' => 0]);

            return true;
        });

        if (! $changed) {
            return false;
        }

        $trial->refresh();

        if ($wasClosed) {
            try {
                $this->frappe->reactivate((string) $trial->site_name);
                $trial->update(['suspended_at' => null, 'last_error' => null]);
            } catch (Throwable $e) {
                report($e);
                $trial->update(['last_error' => 'Paid, but the system could not be reopened: '.mb_substr($e->getMessage(), 0, 800)]);
            }
        }

        $trial->lead?->update(['status' => 'converted']);
        $this->notify($trial, TrialMessages::paid($trial));

        return true;
    }

    private function newSiteName(Trial $trial): string
    {
        $domain = config('services.frappe.site_domain') ?: (app()->environment('local', 'testing') ? 'trial.localhost' : null);
        if (! $domain) {
            throw new RuntimeException('FRAPPE_TRIAL_DOMAIN is not configured.');
        }

        $slug = Str::slug(Str::ascii($trial->company));
        $slug = trim(Str::limit(preg_replace('/[^a-z0-9-]/', '', $slug) ?? '', 20, ''), '-');
        $slug = $slug === '' ? 'trial' : $slug;

        do {
            $name = $slug.'-'.Str::lower(Str::random(5)).'.'.$domain;
        } while (Trial::query()->where('site_name', $name)->exists());

        return $name;
    }
}
