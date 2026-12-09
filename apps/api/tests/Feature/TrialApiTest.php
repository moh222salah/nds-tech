<?php

namespace Tests\Feature;

use App\Mail\TrialNotice;
use App\Models\ContactLead;
use App\Models\Permission;
use App\Models\Role;
use App\Models\Trial;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class TrialApiTest extends TestCase
{
    use RefreshDatabase;

    private array $form = [
        'name' => 'Omar Hassan',
        'email' => 'omar@example.test',
        'phone' => '+201000000000',
        'company' => 'Delta Trading',
        'market' => 'eg',
        'locale' => 'en',
        'consent' => true,
    ];

    private function verifiedTrial(array $attributes = []): Trial
    {
        $token = str_repeat('a', 48);

        return Trial::query()->create(array_merge([
            'name' => 'Omar Hassan',
            'email' => 'omar@example.test',
            'company' => 'Delta Trading',
            'market' => 'eg',
            'locale' => 'en',
            'status' => Trial::VERIFIED,
            'verified_at' => now(),
            'pay_token' => $token,
            'pay_token_hash' => Trial::hashToken($token),
        ], $attributes));
    }

    public function test_registration_creates_a_pending_trial_a_lead_and_a_confirmation_email(): void
    {
        Mail::fake();

        $this->postJson('/api/v1/public/trials', $this->form)->assertAccepted();

        $this->assertDatabaseHas('trials', ['email' => 'omar@example.test', 'status' => 'pending_verification', 'market' => 'eg']);
        $this->assertDatabaseHas('contact_leads', ['email' => 'omar@example.test', 'source' => 'trial']);
        Mail::assertSent(TrialNotice::class, fn (TrialNotice $mail) => $mail->hasTo('omar@example.test'));
    }

    public function test_registration_requires_consent_and_ignores_bots(): void
    {
        $this->postJson('/api/v1/public/trials', array_merge($this->form, ['consent' => false]))
            ->assertUnprocessable()->assertJsonValidationErrors(['consent']);

        $this->postJson('/api/v1/public/trials', array_merge($this->form, ['website' => 'https://spam.test']))->assertAccepted();

        $this->assertDatabaseCount('trials', 0);
        $this->assertDatabaseCount('contact_leads', 0);
    }

    public function test_second_registration_with_the_same_email_creates_nothing_new(): void
    {
        Mail::fake();
        $this->postJson('/api/v1/public/trials', $this->form)->assertAccepted();
        $this->postJson('/api/v1/public/trials', array_merge($this->form, ['company' => 'Another Co']))
            ->assertUnprocessable()
            ->assertJsonPath('message', 'email_exists')
            ->assertJsonValidationErrors(['email']);

        $this->assertDatabaseCount('trials', 1);
        $this->assertSame(1, ContactLead::query()->count());
    }

    public function test_confirmed_email_is_provisioned_and_the_ten_day_clock_starts(): void
    {
        Mail::fake();
        $this->postJson('/api/v1/public/trials', $this->form)->assertAccepted();

        $token = null;
        Mail::assertSent(TrialNotice::class, function (TrialNotice $mail) use (&$token): bool {
            preg_match('/token=([A-Za-z0-9]{48})/', implode("\n", $mail->lines), $match);
            $token = $match[1] ?? null;

            return $token !== null;
        });

        $this->postJson('/api/v1/public/trials/verify', ['token' => $token])->assertOk()->assertJson(['status' => 'verified']);
        $this->assertDatabaseHas('trials', ['email' => 'omar@example.test', 'status' => 'verified']);

        $this->artisan('nds:provision-trials')->assertSuccessful();

        $trial = Trial::query()->firstOrFail();
        $this->assertSame('active', $trial->status);
        $this->assertNotNull($trial->site_name);
        $this->assertTrue($trial->trial_ends_at->between(now()->addDays(9)->addHours(23), now()->addDays(10)->addMinute()));
        $this->postJson('/api/v1/public/trials/verify', ['token' => 'x'.substr($token, 1)])->assertNotFound();
    }

    public function test_trial_that_ran_out_is_closed_and_a_nearly_finished_one_gets_a_reminder(): void
    {
        Mail::fake();
        $ran_out = $this->verifiedTrial(['status' => Trial::ACTIVE, 'site_name' => 'one.trial.localhost', 'trial_ends_at' => now()->subHour()]);
        $nearly = $this->verifiedTrial([
            'email' => 'two@example.test', 'company' => 'Two Co', 'status' => Trial::ACTIVE, 'site_name' => 'two.trial.localhost',
            'trial_ends_at' => now()->addHours(30), 'pay_token' => str_repeat('b', 48), 'pay_token_hash' => Trial::hashToken(str_repeat('b', 48)),
        ]);

        $this->artisan('nds:process-trials')->assertSuccessful();

        $this->assertSame('expired', $ran_out->fresh()->status);
        $this->assertNotNull($ran_out->fresh()->suspended_at);
        $this->assertSame(1, $nearly->fresh()->reminder_stage);
        Mail::assertSent(TrialNotice::class, 2);
    }

    public function test_checkout_needs_online_payment_to_be_configured(): void
    {
        $this->verifiedTrial(['status' => Trial::ACTIVE]);

        $this->postJson('/api/v1/public/trials/checkout', ['token' => str_repeat('a', 48)])->assertStatus(503);
        $this->postJson('/api/v1/public/trials/checkout', ['token' => str_repeat('z', 48)])->assertNotFound();
    }

    public function test_signed_payment_webhook_marks_the_trial_paid_and_reopens_the_system(): void
    {
        Mail::fake();
        config(['services.billing.stripe_webhook_secret' => 'whsec_test']);
        $trial = $this->verifiedTrial(['status' => Trial::EXPIRED, 'site_name' => 'one.trial.localhost', 'suspended_at' => now()->subDay(), 'trial_ends_at' => now()->subDay()]);

        $payload = json_encode(['type' => 'checkout.session.completed', 'data' => ['object' => [
            'id' => 'cs_test_123', 'payment_status' => 'paid', 'metadata' => ['trial_id' => (string) $trial->id],
        ]]]);
        $timestamp = time();
        $server = [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_STRIPE_SIGNATURE' => 't='.$timestamp.',v1='.hash_hmac('sha256', $timestamp.'.'.$payload, 'whsec_test'),
        ];

        $this->call('POST', '/api/v1/public/payments/webhook', [], [], [], $server, $payload)->assertOk();

        $fresh = $trial->fresh();
        $this->assertSame('converted', $fresh->status);
        $this->assertSame('cs_test_123', $fresh->payment_ref);
        $this->assertNull($fresh->suspended_at);

        // Stripe may deliver the same event twice.
        $this->call('POST', '/api/v1/public/payments/webhook', [], [], [], $server, $payload)->assertOk();
        Mail::assertSent(TrialNotice::class, 1);
    }

    public function test_webhook_with_a_bad_signature_is_rejected(): void
    {
        config(['services.billing.stripe_webhook_secret' => 'whsec_test']);
        $trial = $this->verifiedTrial(['status' => Trial::EXPIRED, 'site_name' => 'one.trial.localhost']);
        $payload = json_encode(['type' => 'checkout.session.completed', 'data' => ['object' => [
            'id' => 'cs_test_evil', 'payment_status' => 'paid', 'metadata' => ['trial_id' => (string) $trial->id],
        ]]]);

        $this->call('POST', '/api/v1/public/payments/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_STRIPE_SIGNATURE' => 't='.time().',v1='.str_repeat('0', 64),
        ], $payload)->assertStatus(400);

        $this->assertSame('expired', $trial->fresh()->status);
    }

    private function adminWith(array $slugs): User
    {
        $user = User::query()->create([
            'name' => 'Trials Admin',
            'email' => 'trials-admin@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'Trials test', 'slug' => 'trials-test']);
        foreach ($slugs as $slug) {
            $role->permissions()->attach(Permission::query()->create(['name' => $slug, 'slug' => $slug, 'module' => 'trials'])->id);
        }
        $user->roles()->attach($role);

        return $user;
    }

    public function test_admin_endpoints_need_permission(): void
    {
        $trial = $this->verifiedTrial(['status' => Trial::EXPIRED, 'site_name' => 'one.trial.localhost']);

        $this->getJson('/api/v1/admin/trials')->assertUnauthorized();

        $viewer = $this->adminWith(['trials.view']);
        $token = $viewer->createToken('test')->plainTextToken;
        $this->withToken($token)->getJson('/api/v1/admin/trials')->assertOk()->assertJsonPath('data.0.company', 'Delta Trading');
        $this->withToken($token)->postJson('/api/v1/admin/trials/'.$trial->id.'/mark-paid')->assertForbidden();
    }

    public function test_manager_can_extend_and_mark_paid(): void
    {
        Mail::fake();
        $trial = $this->verifiedTrial(['status' => Trial::EXPIRED, 'site_name' => 'one.trial.localhost', 'suspended_at' => now()->subDay(), 'trial_ends_at' => now()->subDay()]);
        $token = $this->adminWith(['trials.view', 'trials.manage'])->createToken('test')->plainTextToken;

        $this->withToken($token)->postJson('/api/v1/admin/trials/'.$trial->id.'/extend', ['days' => 5])
            ->assertOk()->assertJsonPath('data.status', 'active');
        $this->assertTrue($trial->fresh()->trial_ends_at->isFuture());

        $this->withToken($token)->postJson('/api/v1/admin/trials/'.$trial->id.'/mark-paid', ['reference' => 'bank-transfer-77'])
            ->assertOk()->assertJsonPath('data.status', 'converted');
        $this->assertSame('bank-transfer-77', $trial->fresh()->payment_ref);
    }
}
