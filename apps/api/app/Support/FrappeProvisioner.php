<?php

namespace App\Support;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

/**
 * Talks to the small provisioning service that runs on the Frappe server (ops/frappe-provisioner).
 * Laravel never runs bench commands itself and never holds server credentials.
 *
 * In the "local" environment, with no provisioner configured, every call succeeds and is only logged,
 * so the whole trial flow can be tried on a development machine.
 */
class FrappeProvisioner
{
    public function create(string $site, string $email, string $name, string $password): void
    {
        if ($this->simulated()) {
            Log::info('Frappe provisioner (simulated): create '.$site);

            return;
        }

        $this->send('POST', '/sites', [
            'site' => $site,
            'email' => $email,
            'name' => $name,
            'admin_password' => $password,
        ], 900);
    }

    public function suspend(string $site): void
    {
        $this->action('suspend', $site);
    }

    public function reactivate(string $site): void
    {
        $this->action('reactivate', $site);
    }

    public function delete(string $site): void
    {
        if ($this->simulated()) {
            Log::info('Frappe provisioner (simulated): delete '.$site);

            return;
        }

        $this->send('DELETE', '/sites/'.rawurlencode($site), null, 900);
    }

    public function siteUrl(string $site): string
    {
        $port = config('services.frappe.site_port');

        return config('services.frappe.site_scheme', 'https').'://'.$site.($port ? ':'.$port : '');
    }

    private function action(string $action, string $site): void
    {
        if ($this->simulated()) {
            Log::info('Frappe provisioner (simulated): '.$action.' '.$site);

            return;
        }

        $this->send('POST', '/sites/'.rawurlencode($site).'/'.$action, [], 120);
    }

    private function simulated(): bool
    {
        return ! config('services.frappe.provisioner_url') && app()->environment('local', 'testing');
    }

    private function client(int $timeout): PendingRequest
    {
        $url = config('services.frappe.provisioner_url');
        $token = config('services.frappe.provisioner_token');
        if (! $url || ! $token) {
            throw new RuntimeException('The Frappe provisioner is not configured.');
        }

        return Http::baseUrl(rtrim($url, '/'))->withToken($token)->acceptJson()->timeout($timeout);
    }

    private function send(string $method, string $path, ?array $body, int $timeout): void
    {
        $response = $this->client($timeout)->send($method, $path, $body === null ? [] : ['json' => $body]);

        if ($response->failed()) {
            throw new RuntimeException('Provisioner '.$method.' '.$path.' failed ('.$response->status().'): '.mb_substr($response->body(), 0, 400));
        }
    }
}
