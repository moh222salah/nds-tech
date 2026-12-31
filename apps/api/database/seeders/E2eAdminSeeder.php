<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

/**
 * Test-only data for the browser end-to-end suite.
 *
 * It never runs in production and it refuses to run unless the credentials come
 * from the environment, so no password for this seeder is ever stored in the
 * repository. It is invoked explicitly by CI, never by DatabaseSeeder.
 *
 * It also gives each market and language its own brand name, so a test can prove
 * that a page renders its own market and does not leak the other one.
 */
class E2eAdminSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->environment('production')) {
            throw new RuntimeException('The end-to-end seeder never runs in production.');
        }

        $role = Role::query()->where('slug', 'super-admin')->first();
        if (! $role) {
            throw new RuntimeException('Run "php artisan db:seed" first: the super-admin role is missing.');
        }

        $this->account($role, 'E2E_ADMIN_EMAIL', 'E2E_ADMIN_PASSWORD', null);
        $this->account($role, 'E2E_MFA_EMAIL', 'E2E_MFA_PASSWORD', (string) env('E2E_MFA_SECRET', ''));
        $this->marketSettings();
        $this->editor();
        $this->usersOnly();
        $this->setupAccount();
        $this->content();
    }

    private function account(Role $role, string $emailKey, string $passwordKey, ?string $mfaSecret): void
    {
        $email = trim((string) env($emailKey));
        $password = (string) env($passwordKey);

        if ($email === '' || $password === '') {
            return;
        }

        $attributes = ['name' => 'E2E Administrator', 'password' => Hash::make($password)];

        if ($mfaSecret !== null && $mfaSecret !== '') {
            $attributes['mfa_secret'] = $mfaSecret;
            $attributes['mfa_enabled_at'] = now();
        }

        $user = User::query()->firstOrNew(['email' => mb_strtolower($email)]);
        $user->forceFill($attributes);
        $user->save();
        $user->roles()->syncWithoutDetaching([$role->id]);
    }

    /** An administrator limited to content management, to prove the dashboard hides what a role cannot use. */
    private function editor(): void
    {
        $email = trim((string) env('E2E_EDITOR_EMAIL'));
        $password = (string) env('E2E_EDITOR_PASSWORD');

        if ($email === '' || $password === '') {
            return;
        }

        $role = Role::query()->where('slug', 'content-manager')->first();

        $user = User::query()->firstOrNew(['email' => mb_strtolower($email)]);
        $user->forceFill(['name' => 'E2E Content Manager', 'password' => Hash::make($password)]);
        $user->save();

        if ($role) {
            $user->roles()->syncWithoutDetaching([$role->id]);
        }
    }

    /**
     * A fresh account for the two-step verification test: it starts with no MFA at all,
     * so every run exercises the real setup flow instead of depending on a previous run.
     */
    private function setupAccount(): void
    {
        $email = trim((string) env('E2E_SETUP_EMAIL'));
        $password = (string) env('E2E_SETUP_PASSWORD');

        if ($email === '' || $password === '') {
            return;
        }

        $role = Role::query()->where('slug', 'super-admin')->first();

        $user = User::query()->firstOrNew(['email' => mb_strtolower($email)]);
        $user->forceFill([
            'name' => 'E2E Setup Administrator',
            'password' => Hash::make($password),
            'mfa_secret' => null,
            'mfa_recovery_codes' => null,
            'mfa_last_step' => null,
            'mfa_enabled_at' => null
        ]);
        $user->save();

        if ($role) {
            $user->roles()->syncWithoutDetaching([$role->id]);
        }
    }

    /** An administrator with only the user-management permissions. */
    private function usersOnly(): void
    {
        $email = trim((string) env('E2E_USERS_EMAIL'));
        $password = (string) env('E2E_USERS_PASSWORD');

        if ($email === '' || $password === '') {
            return;
        }

        $user = User::query()->firstOrNew(['email' => mb_strtolower($email)]);
        $user->forceFill([
            'name' => 'E2E Users Administrator',
            'password' => Hash::make($password),
            'perm_grants' => json_encode(['users.view', 'users.create', 'users.update', 'users.assign_roles'])
        ]);
        $user->save();
    }

    /** Published content the browser suite reads: one service, one industry, one custom page, two redirect rules. */
    private function content(): void
    {
        $now = now();

        $service = \Illuminate\Support\Facades\DB::table('content_entries')->updateOrInsert(
            ['kind' => 'service', 'slug' => 'erp'],
            ['status' => 'published', 'market_scope' => json_encode(['sa', 'eg']), 'published_at' => null, 'updated_at' => $now, 'created_at' => $now]
        );

        $serviceId = \Illuminate\Support\Facades\DB::table('content_entries')->where('kind', 'service')->where('slug', 'erp')->value('id');
        $this->translation('content_entry_translations', 'content_entry_id', $serviceId, [
            'ar' => ['title' => 'خدمة ERP التجريبية', 'summary' => 'ملخص عربي.', 'body' => ['content' => 'تفاصيل الخدمة العربية.', 'features' => "المخازن\nالمبيعات"]],
            'en' => ['title' => 'E2E ERP service', 'summary' => 'English summary.', 'body' => ['content' => 'English service details.', 'features' => "Inventory\nSales"]]
        ]);

        \Illuminate\Support\Facades\DB::table('content_entries')->updateOrInsert(
            ['kind' => 'industry', 'slug' => 'e2e-factories'],
            ['status' => 'published', 'market_scope' => json_encode(['sa', 'eg']), 'published_at' => null, 'updated_at' => $now, 'created_at' => $now]
        );
        $industryId = \Illuminate\Support\Facades\DB::table('content_entries')->where('kind', 'industry')->where('slug', 'e2e-factories')->value('id');
        $this->translation('content_entry_translations', 'content_entry_id', $industryId, [
            'ar' => ['title' => 'مصانع تجريبية', 'summary' => 'ملخص عربي.', 'body' => ['content' => 'نص عربي.', 'challenges' => "فجوات المخزون\nتقارير متأخرة\nاستلام أمر\nشحن أمر"]],
            'en' => ['title' => 'E2E factories', 'summary' => 'English summary.', 'body' => ['content' => 'English text.', 'challenges' => "Stock gaps\nLate reports\nReceive order\nShip order"]]
        ]);

        \Illuminate\Support\Facades\DB::table('pages')->updateOrInsert(
            ['slug' => 'about-us', 'type' => 'page'],
            ['status' => 'published', 'market_scope' => json_encode(['sa', 'eg']), 'published_at' => null, 'updated_at' => $now, 'created_at' => $now]
        );
        $pageId = \Illuminate\Support\Facades\DB::table('pages')->where('slug', 'about-us')->value('id');
        $this->translation('page_translations', 'page_id', $pageId, [
            'ar' => ['title' => 'من نحن — صفحة اختبار', 'summary' => 'ملخص الصفحة.', 'body' => ['content' => 'محتوى الصفحة المخصص من نظام إدارة المحتوى.']],
            'en' => ['title' => 'About us — test page', 'summary' => 'Page summary.', 'body' => ['content' => 'Custom page content from the content management system.']]
        ]);

        $this->coverImage($serviceId);

        foreach (['/old-company-page', '/?p=123'] as $source) {
            \Illuminate\Support\Facades\DB::table('redirect_rules')->updateOrInsert(
                ['source_path' => $source],
                ['destination' => '/sa/ar/about-us', 'status_code' => 301, 'is_active' => true, 'updated_at' => $now, 'created_at' => $now]
            );
        }
    }

    /** A real file on the public disk plus its alt text, attached to the seeded service as a featured image. */
    private function coverImage(?int $serviceId): void
    {
        if (! $serviceId) {
            return;
        }

        $path = 'e2e-cover.png';
        $target = storage_path('app/public/'.$path);

        if (! is_dir(dirname($target))) {
            mkdir(dirname($target), 0775, true);
        }

        // 1x1 transparent PNG: a real file, so the URL the page renders actually resolves.
        file_put_contents($target, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='));

        \Illuminate\Support\Facades\DB::table('media_assets')->updateOrInsert(
            ['path' => $path],
            [
                'disk' => 'public',
                'original_name' => $path,
                'mime_type' => 'image/png',
                'file_size' => filesize($target),
                'checksum' => hash_file('sha256', $target),
                'width' => 1,
                'height' => 1,
                'updated_at' => now(),
                'created_at' => now()
            ]
        );

        $mediaId = \Illuminate\Support\Facades\DB::table('media_assets')->where('path', $path)->value('id');

        if (! $mediaId) {
            return;
        }

        foreach (['ar' => 'غلاف تجريبي', 'en' => 'E2E cover'] as $locale => $alt) {
            \Illuminate\Support\Facades\DB::table('media_asset_translations')->updateOrInsert(
                ['media_asset_id' => $mediaId, 'locale' => $locale],
                ['alt_text' => $alt, 'caption' => null, 'updated_at' => now(), 'created_at' => now()]
            );
        }

        \Illuminate\Support\Facades\DB::table('content_entries')->where('id', $serviceId)->update(['featured_media_id' => $mediaId]);
    }

    private function translation(string $table, string $foreignKey, ?int $id, array $rows): void
    {
        if (! $id) {
            return;
        }

        foreach ($rows as $locale => $values) {
            \Illuminate\Support\Facades\DB::table($table)->updateOrInsert(
                [$foreignKey => $id, 'locale' => $locale],
                [
                    'title' => $values['title'],
                    'summary' => $values['summary'] ?? null,
                    'body' => json_encode($values['body'] ?? []),
                    'updated_at' => now(),
                    'created_at' => now()
                ]
            );
        }
    }

    /** Distinct brand per market and language, so market separation is observable in the page. */
    private function marketSettings(): void
    {
        $rows = [
            ['sa', 'ar', 'NDS السعودية', 'حلول تقنية للسوق السعودي'],
            ['sa', 'en', 'NDS Saudi Arabia', 'Technology solutions for the Saudi market'],
            ['eg', 'ar', 'NDS مصر', 'حلول تقنية للسوق المصري'],
            ['eg', 'en', 'NDS Egypt', 'Technology solutions for the Egyptian market']
        ];

        foreach ($rows as [$market, $locale, $brand, $tagline]) {
            SiteSetting::query()->updateOrCreate(
                ['market' => $market, 'locale' => $locale],
                ['settings' => ['brand_name' => $brand, 'tagline' => $tagline]]
            );
        }
    }
}
