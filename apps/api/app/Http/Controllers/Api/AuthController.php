<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use App\Support\Mfa;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => app()->environment('local') ? ['required', 'string', 'max:255'] : ['required', 'email'],
            'password' => ['required', 'string', 'max:255'],
            'device_name' => ['nullable', 'string', 'max:100'],
            'otp' => ['nullable', 'string', 'max:32'],
        ]);

        $user = User::query()->where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password) || $user->disabled_at) {
            $this->logAuthentication($request, 'LOGIN_FAILED', $user, $credentials['email']);

            throw ValidationException::withMessages([
                'email' => ['The supplied credentials are invalid.'],
            ]);
        }

        if ($user->hasMfa()) {
            $otp = trim((string) ($credentials['otp'] ?? ''));
            if ($otp === '') {
                return response()->json([
                    'message' => 'Enter the verification code from your authenticator app.',
                    'mfa_required' => true,
                ], 422);
            }

            // Attempts are counted only after a correct password, so outsiders cannot lock an account.
            if (! Mfa::attempt($user, $otp)) {
                $this->logAuthentication($request, 'LOGIN_FAILED', $user, $credentials['email']);

                return response()->json([
                    'message' => 'The verification code is invalid.',
                    'mfa_required' => true,
                    'errors' => ['otp' => ['The verification code is invalid.']],
                ], 422);
            }
        }

        $this->logAuthentication($request, 'LOGIN', $user, $credentials['email']);

        $token = $user->createToken($this->tokenName($request, $credentials['device_name'] ?? 'nds-admin'))->plainTextToken;

        return response()->json([
            'token_type' => 'Bearer',
            'access_token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        $user->load('roles.permissions');
        $permissions = $user->effectivePermissions();

        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'roles' => $user->roles->pluck('slug')->values(),
                'permissions' => $permissions
                    ->filter(fn (string $permission) => $user->marketRestriction() === null
                        || ! in_array($permission, User::GLOBAL_PERMISSIONS, true))
                    ->values(),
                'markets' => $user->marketRestriction(),
                'mfa_enabled' => $user->hasMfa(),
                'is_owner' => $user->isOwner(),
                'hidden_sections' => $user->isOwner() ? [] : $user->overrideList('hidden_sections'),
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Signed out successfully.']);
    }

    /** Session label shown in Account security: browser, OS, IP and place as JSON (no schema change). */
    private function tokenName(Request $request, string $fallback): string
    {
        $c = \App\Support\ClientContext::capture($request);
        $meta = array_filter([
            'browser' => $c['browser'] ?? null, 'os' => $c['os'] ?? null, 'device' => $c['device'] ?? null,
            'ip' => $c['ip'] ?? null, 'city' => $c['city'] ?? null, 'country' => $c['country'] ?? null,
            'lat' => $c['lat'] ?? null, 'lng' => $c['lng'] ?? null,
        ]);
        if (! isset($meta['browser']) && ! isset($meta['os'])) return mb_substr($fallback, 0, 100);
        $json = json_encode($meta, JSON_UNESCAPED_UNICODE);

        return $json !== false && mb_strlen($json) <= 250 ? $json : mb_substr($fallback, 0, 100);
    }

    private function logAuthentication(Request $request, string $action, ?User $user, string $email): void
    {
        ActivityLog::query()->create([
            'actor_id' => $action === 'LOGIN' ? $user?->id : null,
            'action' => $action,
            'subject_type' => 'users',
            'subject_id' => $user ? (string) $user->id : null,
            'description' => mb_substr($action.' '.$email, 0, 500),
            'metadata' => ['ip' => $request->ip(), 'client' => \App\Support\ClientContext::capture($request)],
            'created_at' => now(),
        ]);
    }
}
