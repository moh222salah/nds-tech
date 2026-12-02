<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use App\Support\ClientContext;
use App\Support\Mfa;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class SecurityController extends Controller
{
    private const EVENTS = ['LOGIN', 'LOGIN_FAILED', 'MFA_ENABLED', 'MFA_DISABLED', 'PASSWORD_CHANGED', 'SESSIONS_REVOKED', 'RECOVERY_CODES_RENEWED'];

    public function overview(Request $request): JsonResponse
    {
        $user = $request->user();
        $current = $user->currentAccessToken()?->getKey();
        $lifetime = (int) config('sanctum.expiration');

        $sessions = $this->liveTokens($user)->orderByDesc('last_used_at')->orderByDesc('id')->limit(20)->get()
            ->map(function ($token) use ($current, $lifetime) {
                $meta = json_decode((string) $token->name, true);
                $meta = is_array($meta) ? $meta : [];

                return [
                    'id' => $token->id,
                    'label' => $meta ? null : $token->name,
                    'browser' => $meta['browser'] ?? null,
                    'os' => $meta['os'] ?? null,
                    'device' => $meta['device'] ?? null,
                    'ip' => $meta['ip'] ?? null,
                    'city' => $meta['city'] ?? null,
                    'country' => $meta['country'] ?? null,
                    'lat' => $meta['lat'] ?? null,
                    'gps' => $meta['gps'] ?? null,
                    'lng' => $meta['lng'] ?? null,
                    'created_at' => $token->created_at,
                    'last_used_at' => $token->last_used_at,
                    'expires_at' => $lifetime > 0 ? $token->created_at?->copy()->addMinutes($lifetime) : null,
                    'current' => $token->getKey() === $current,
                ];
            })->values();

        $own = fn () => ActivityLog::query()->where('subject_type', 'users')->where('subject_id', (string) $user->id);
        $week = now()->subDays(7);
        $recent = $own()->whereIn('action', self::EVENTS)->where('created_at', '>=', now()->subDays(30))->latest('created_at')->limit(300)->get();
        $attempts = $recent->whereIn('action', ['LOGIN', 'LOGIN_FAILED']);
        $failed = $recent->where('action', 'LOGIN_FAILED');

        $stats = [
            'logins_30d' => $recent->where('action', 'LOGIN')->count(),
            'failed_30d' => $failed->count(),
            'failed_7d' => $failed->filter(fn (ActivityLog $log) => $log->created_at >= $week)->count(),
            'ips_30d' => $attempts->map(fn (ActivityLog $log) => $log->metadata['client']['ip'] ?? $log->metadata['ip'] ?? null)->filter()->unique()->count(),
            'last_failed_at' => $failed->first()?->created_at,
            'password_changed_at' => $own()->where('action', 'PASSWORD_CHANGED')->latest('created_at')->first()?->created_at,
        ];

        $events = $own()->whereIn('action', self::EVENTS)->latest('created_at')->limit(30)->get()
            ->map(function (ActivityLog $log) {
                $client = $log->metadata['client'] ?? [];

                return [
                    'id' => $log->id,
                    'action' => $log->action,
                    'ip' => $client['ip'] ?? ($log->metadata['ip'] ?? null),
                    'browser' => $client['browser'] ?? null,
                    'os' => $client['os'] ?? null,
                    'device' => $client['device'] ?? null,
                    'city' => $client['city'] ?? null,
                    'country' => $client['country'] ?? null,
                    'lat' => $client['lat'] ?? null,
                    'gps' => $client['gps'] ?? null,
                    'lng' => $client['lng'] ?? null,
                    'created_at' => $log->created_at,
                ];
            })->values();

        $devices = $own()->where('action', 'LOGIN')->latest('created_at')->limit(300)->get()
            ->map(function (ActivityLog $log) {
                $c = $log->metadata['client'] ?? [];

                return [
                    'browser' => $c['browser'] ?? null,
                    'os' => $c['os'] ?? null,
                    'device' => $c['device'] ?? null,
                    'ip' => $c['ip'] ?? ($log->metadata['ip'] ?? null),
                    'city' => $c['city'] ?? null,
                    'country' => $c['country'] ?? null,
                    'lat' => $c['lat'] ?? null,
                    'gps' => $c['gps'] ?? null,
                    'lng' => $c['lng'] ?? null,
                    'at' => $log->created_at,
                ];
            })
            ->filter(fn (array $row) => $row['browser'] || $row['os'])
            ->groupBy(fn (array $row) => implode('|', [$row['browser'], $row['os'], $row['ip']]))
            ->map(function ($rows) {
                $row = $rows->first();

                return [
                    'browser' => $row['browser'],
                    'os' => $row['os'],
                    'device' => $row['device'],
                    'ip' => $row['ip'],
                    'city' => $row['city'],
                    'country' => $row['country'],
                    'lat' => $row['lat'],
                    'gps' => $rows->pluck('gps')->filter()->first(),
                    'lng' => $row['lng'],
                    'last_login_at' => $row['at'],
                    'logins' => $rows->count(),
                ];
            })
            ->take(15)->values();

        return response()->json(['data' => [
            'mfa_enabled' => $user->hasMfa(),
            'recovery_remaining' => $user->hasMfa() ? count($user->mfa_recovery_codes ?? []) : 0,
            'sessions' => $sessions,
            'events' => $events,
            'stats' => $stats,
            'devices' => $devices,
        ]]);
    }

    /** Real device position (browser geolocation) for the current session and its sign-in event. */
    public function location(Request $request): JsonResponse
    {
        $data = $request->validate([
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
            'accuracy' => ['nullable', 'numeric', 'min:0', 'max:100000'],
        ]);
        $user = $request->user();
        $gps = [
            'lat' => round((float) $data['lat'], 6),
            'lng' => round((float) $data['lng'], 6),
            'acc' => (int) round((float) ($data['accuracy'] ?? 0)),
        ];

        $token = $user->currentAccessToken();
        $meta = json_decode((string) $token->name, true);
        $meta = is_array($meta) ? $meta : [];
        $meta['gps'] = $gps;
        $json = json_encode($meta, JSON_UNESCAPED_UNICODE);
        foreach (['lat', 'lng', 'city'] as $drop) {
            if ($json !== false && mb_strlen($json) <= 250) break;
            unset($meta[$drop]);
            $json = json_encode($meta, JSON_UNESCAPED_UNICODE);
        }
        if ($json !== false && mb_strlen($json) <= 250) {
            $token->forceFill(['name' => $json])->save();
        }

        $created = $token->created_at;
        if ($created) {
            $log = ActivityLog::query()
                ->where('subject_type', 'users')->where('subject_id', (string) $user->id)->where('action', 'LOGIN')
                ->where('created_at', '<=', $created->copy()->addSeconds(10))
                ->where('created_at', '>=', $created->copy()->subMinutes(2))
                ->latest('created_at')->first();
            if ($log) {
                $m = $log->metadata ?? [];
                $m['client']['gps'] = $gps;
                $log->metadata = $m;
                $log->save();
            }
        }

        return response()->json(['data' => ['gps' => $gps]]);
    }

    public function password(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'current_password' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string', 'max:255', 'confirmed', Password::min(12)->mixedCase()->numbers()->symbols()],
            'code' => ['nullable', 'string', 'max:32'],
        ]);

        if (! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages(['current_password' => ['The current password is incorrect.']]);
        }
        if (Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['password' => ['The new password must be different from the current one.']]);
        }
        if ($user->hasMfa() && ! Mfa::attempt($user, trim((string) ($data['code'] ?? '')))) {
            throw ValidationException::withMessages(['code' => ['The verification code is invalid.']]);
        }

        $user->forceFill(['password' => $data['password']])->save();
        $ended = $user->tokens()->whereKeyNot($user->currentAccessToken()->getKey())->delete();
        $this->log($request, $user, 'PASSWORD_CHANGED', 'PASSWORD_CHANGED '.$user->email);

        return response()->json(['message' => 'Password changed.', 'sessions_ended' => $ended]);
    }

    public function revoke(Request $request, int $token): JsonResponse
    {
        $user = $request->user();
        abort_if($token === $user->currentAccessToken()->getKey(), 422, 'Use sign out to end the current session.');
        abort_unless($user->tokens()->whereKey($token)->delete() > 0, 404);
        $this->log($request, $user, 'SESSIONS_REVOKED', 'SESSIONS_REVOKED 1 '.$user->email);

        return response()->json(['message' => 'Session ended.']);
    }

    public function revokeOthers(Request $request): JsonResponse
    {
        $user = $request->user();
        $count = $user->tokens()->whereKeyNot($user->currentAccessToken()->getKey())->delete();
        $this->log($request, $user, 'SESSIONS_REVOKED', 'SESSIONS_REVOKED '.$count.' '.$user->email);

        return response()->json(['message' => 'Other sessions ended.', 'ended' => $count]);
    }

    private function liveTokens(User $user)
    {
        $query = $user->tokens();
        $minutes = (int) config('sanctum.expiration');
        if ($minutes > 0) $query->where('created_at', '>', now()->subMinutes($minutes));

        return $query;
    }

    private function log(Request $request, User $user, string $action, string $description): void
    {
        ActivityLog::query()->create([
            'actor_id' => $user->id,
            'action' => $action,
            'subject_type' => 'users',
            'subject_id' => (string) $user->id,
            'description' => mb_substr($description, 0, 500),
            'metadata' => ['ip' => $request->ip(), 'client' => ClientContext::capture($request)],
            'created_at' => now(),
        ]);
    }
}
