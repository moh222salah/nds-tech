<?php

namespace App\Providers;

use App\Models\ContactLead;
use App\Models\ContentEntry;
use App\Models\MediaAsset;
use App\Models\Page;
use App\Models\Trial;
use App\Policies\ContactLeadPolicy;
use App\Policies\ContentEntryPolicy;
use App\Policies\MediaAssetPolicy;
use App\Policies\PagePolicy;
use App\Policies\TrialPolicy;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Gate::policy(Page::class, PagePolicy::class);
        Gate::policy(ContactLead::class, ContactLeadPolicy::class);
        Gate::policy(ContentEntry::class, ContentEntryPolicy::class);
        Gate::policy(MediaAsset::class, MediaAssetPolicy::class);
        Gate::policy(Trial::class, TrialPolicy::class);

        RateLimiter::for('login', function (Request $request): array {
            $email = $request->input('email');
            $email = is_string($email) ? mb_strtolower(trim($email)) : '';

            return [
                Limit::perMinute(5)->by('login-account:'.sha1($email).'|'.$this->clientKey($request)),
                Limit::perMinute(20)->by('login-ip:'.$this->clientKey($request)),
            ];
        });
        RateLimiter::for('contact', fn (Request $request) => Limit::perMinute(5)->by('contact:'.$this->clientKey($request)));
        RateLimiter::for('trial', fn (Request $request) => Limit::perMinute(5)->by('trial:'.$this->clientKey($request)));
        RateLimiter::for('mfa', fn (Request $request) => Limit::perMinute(5)->by('mfa:'.$request->user()?->getKey()));
    }

    /** An IPv6 client controls a whole /64, so the limit applies to that prefix. */
    private function clientKey(Request $request): string
    {
        $ip = (string) $request->ip();

        return filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6)
            ? substr(bin2hex(inet_pton($ip)), 0, 16)
            : $ip;
    }
}
