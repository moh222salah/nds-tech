<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\TrialNotice;
use App\Models\ContactLead;
use App\Models\Trial;
use App\Support\Payments\StripeCheckout;
use App\Support\TrialLifecycle;
use App\Support\TrialMessages;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use RuntimeException;

class PublicTrialController extends Controller
{
    /** Step 1: the visitor registers. Nothing is created on the Frappe server until the email is confirmed. */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40'],
            'company' => ['required', 'string', 'max:160'],
            'market' => ['required', 'string', 'in:sa,eg'],
            'locale' => ['required', 'string', 'in:ar,en'],
            'consent' => ['accepted'],
            'website' => ['nullable', 'string', 'max:255'],
        ]);

        if (! empty($validated['website'])) {
            return response()->json(['accepted' => true], 202);
        }

        $email = mb_strtolower(trim($validated['email']));
        $company = trim($validated['company']);

        // A duplicate email or company is reported with an explicit code (422) so the form can tell the visitor.
        // Note: this lets someone check whether an email already has a trial; the route is throttled (see the 'trial' rate limiter).
        $answer = response()->json(['message' => 'If this email is eligible, a confirmation message has been sent.'], 202);

        $existing = Trial::query()
            ->where(fn ($query) => $query->where('email', $email)->orWhereRaw('LOWER(company) = ?', [mb_strtolower($company)]))
            ->where('status', '!=', Trial::CANCELLED)
            ->first();

        if ($existing) {
            if ($existing->status === Trial::PENDING && $existing->email === $email && $existing->updated_at->lt(now()->subMinutes(2))) {
                $this->sendVerification($existing);
            }

            $code = $existing->email === $email ? 'email_exists' : 'company_exists';

            return response()->json([
                'message' => $code,
                'errors' => [($code === 'email_exists' ? 'email' : 'company') => [$code]],
            ], 422);
        }

        $lead = ContactLead::query()->create([
            'name' => $validated['name'],
            'email' => $email,
            'phone' => $validated['phone'] ?? null,
            'company' => $company,
            'market' => $validated['market'],
            'locale' => $validated['locale'],
            'service_interest' => 'Free trial',
            'message' => 'Free trial registration from the website.',
            'status' => 'new',
            'consent_at' => now(),
            'source' => 'trial',
        ]);

        $payToken = Str::random(48);
        $trial = Trial::query()->create([
            'contact_lead_id' => $lead->id,
            'name' => $validated['name'],
            'email' => $email,
            'phone' => $validated['phone'] ?? null,
            'company' => $company,
            'market' => $validated['market'],
            'locale' => $validated['locale'],
            'status' => Trial::PENDING,
            'pay_token' => $payToken,
            'pay_token_hash' => Trial::hashToken($payToken),
            'consent_at' => now(),
        ]);

        $this->sendVerification($trial);

        return $answer;
    }

    /** Step 2: the visitor opened the link in the confirmation email. The scheduler then creates the site. */
    public function verify(Request $request): JsonResponse
    {
        $token = $request->validate(['token' => ['required', 'string', 'size:48']])['token'];

        $trial = Trial::query()->where('verify_token_hash', Trial::hashToken($token))->first();
        $invalid = response()->json(['message' => 'This confirmation link is invalid or has expired.'], 404);

        if (! $trial) {
            return $invalid;
        }

        if ($trial->status === Trial::PENDING) {
            if ($trial->created_at->lt(now()->subDays(3))) {
                return $invalid;
            }
            $trial->update(['status' => Trial::VERIFIED, 'verified_at' => now()]);
        } elseif (! in_array($trial->status, [Trial::VERIFIED, Trial::PROVISIONING, Trial::ACTIVE, Trial::EXPIRED, Trial::SUSPENDED, Trial::CONVERTED], true)) {
            return $invalid;
        }

        return response()->json(['status' => 'verified', 'market' => $trial->market, 'locale' => $trial->locale]);
    }

    /** Returns the hosted payment page for the trial that owns the (emailed) payment token. */
    public function checkout(Request $request, StripeCheckout $stripe): JsonResponse
    {
        $token = $request->validate(['token' => ['required', 'string', 'size:48']])['token'];

        $trial = Trial::query()->where('pay_token_hash', Trial::hashToken($token))->first();
        if (! $trial) {
            return response()->json(['message' => 'This payment link is invalid.'], 404);
        }
        if ($trial->status === Trial::CONVERTED) {
            return response()->json(['message' => 'This subscription is already paid.'], 409);
        }
        if (! $trial->canPay()) {
            return response()->json(['message' => 'This trial is not available for payment.'], 404);
        }
        if (! $stripe->configured($trial)) {
            return response()->json(['message' => 'Online payment is not available yet. Please contact us.'], 503);
        }

        try {
            return response()->json(['url' => $stripe->createSession($trial)]);
        } catch (RuntimeException $e) {
            report($e);

            return response()->json(['message' => 'The payment page could not be created. Please try again.'], 502);
        }
    }

    /** Called by the payment gateway (Stripe) after a payment. The signature proves the call is genuine. */
    public function webhook(Request $request, StripeCheckout $stripe, TrialLifecycle $lifecycle): JsonResponse
    {
        try {
            $event = $stripe->verifyWebhook($request->getContent(), $request->header('Stripe-Signature'));
        } catch (RuntimeException) {
            return response()->json(['message' => 'Invalid signature.'], 400);
        }

        $paidEvents = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'];
        if (in_array($event['type'] ?? '', $paidEvents, true)) {
            $session = $event['data']['object'] ?? [];
            if (($session['payment_status'] ?? '') === 'paid') {
                $trial = Trial::query()->find((int) ($session['metadata']['trial_id'] ?? 0));
                if ($trial) {
                    $lifecycle->markPaid($trial, (string) ($session['id'] ?? 'stripe'));
                }
            }
        }

        return response()->json(['received' => true]);
    }

    private function sendVerification(Trial $trial): void
    {
        $token = Str::random(48);
        $trial->update(['verify_token_hash' => Trial::hashToken($token)]);

        $origin = rtrim((string) config('services.billing.web_origin'), '/');
        $link = $origin.'/'.$trial->market.'/'.$trial->locale.'/free-trial/confirm?token='.$token;
        [$subject, $lines] = TrialMessages::verify($trial, $link);

        rescue(fn () => Mail::to($trial->email)->send(new TrialNotice($subject, $lines)));
    }
}
