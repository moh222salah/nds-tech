<?php

namespace App\Support\Payments;

use App\Models\Trial;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Stripe Checkout over plain HTTP (no SDK). Works with Stripe test keys (sk_test_...).
 * Another gateway (Paymob, Moyasar, Tap...) can replace this class: it only has to return a hosted
 * payment URL and, when the payment succeeds, call TrialLifecycle::markPaid().
 */
class StripeCheckout
{
    public function configured(Trial $trial): bool
    {
        return (bool) config('services.billing.stripe_secret') && $this->amount($trial) > 0;
    }

    public function amount(Trial $trial): int
    {
        return (int) config('services.billing.'.$trial->market.'.amount', 0);
    }

    public function createSession(Trial $trial): string
    {
        $origin = rtrim((string) config('services.billing.web_origin'), '/');
        $base = $origin.'/'.$trial->market.'/'.$trial->locale.'/free-trial/status';

        $response = Http::asForm()
            ->withToken((string) config('services.billing.stripe_secret'))
            ->timeout(20)
            ->post('https://api.stripe.com/v1/checkout/sessions', [
                'mode' => 'payment',
                'success_url' => $base.'?state=paid',
                'cancel_url' => $base.'?state=cancelled',
                'customer_email' => $trial->email,
                'client_reference_id' => (string) $trial->id,
                'metadata' => ['trial_id' => (string) $trial->id],
                'line_items' => [[
                    'quantity' => 1,
                    'price_data' => [
                        'currency' => strtolower((string) config('services.billing.'.$trial->market.'.currency')),
                        'unit_amount' => $this->amount($trial),
                        'product_data' => ['name' => (string) config('services.billing.plan_name')],
                    ],
                ]],
            ]);

        $url = $response->json('url');
        if ($response->failed() || ! is_string($url)) {
            throw new RuntimeException('Stripe checkout session could not be created ('.$response->status().').');
        }

        return $url;
    }

    /**
     * Verifies the Stripe-Signature header and returns the decoded event.
     *
     * @return array<string, mixed>
     */
    public function verifyWebhook(string $payload, ?string $header): array
    {
        $secret = (string) config('services.billing.stripe_webhook_secret');
        if ($secret === '' || ! $header) {
            throw new RuntimeException('Webhook signature is missing.');
        }

        $timestamp = null;
        $signatures = [];
        foreach (explode(',', $header) as $part) {
            [$key, $value] = array_pad(explode('=', trim($part), 2), 2, '');
            if ($key === 't') {
                $timestamp = (int) $value;
            } elseif ($key === 'v1') {
                $signatures[] = $value;
            }
        }

        if (! $timestamp || abs(time() - $timestamp) > 300) {
            throw new RuntimeException('Webhook timestamp is outside the tolerance.');
        }

        $expected = hash_hmac('sha256', $timestamp.'.'.$payload, $secret);
        foreach ($signatures as $signature) {
            if (hash_equals($expected, $signature)) {
                $event = json_decode($payload, true);
                if (! is_array($event)) {
                    throw new RuntimeException('Webhook payload is not valid JSON.');
                }

                return $event;
            }
        }

        throw new RuntimeException('Webhook signature does not match.');
    }
}
