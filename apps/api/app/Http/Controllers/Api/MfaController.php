<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use App\Support\Mfa;
use App\Support\Totp;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

class MfaController extends Controller
{
    public function setup(Request $request): JsonResponse
    {
        $user = $this->confirmPassword($request);
        if ($user->hasMfa()) {
            throw new ConflictHttpException('Two-step verification is already on.');
        }

        $secret = Totp::generateSecret();
        $user->forceFill(['mfa_secret' => $secret, 'mfa_last_step' => null])->save();

        return response()->json(['data' => ['secret' => $secret, 'otpauth_url' => Totp::uri($secret, $user->email)]]);
    }

    public function confirm(Request $request): JsonResponse
    {
        $validated = $request->validate(['code' => ['required', 'digits:6']]);
        $user = $request->user();
        if ($user->hasMfa() || ! $user->mfa_secret) {
            throw new ConflictHttpException('Start the two-step verification setup first.');
        }

        $step = Totp::match($user->mfa_secret, $validated['code']);
        if ($step === null) {
            throw ValidationException::withMessages(['code' => ['The verification code is invalid.']]);
        }

        [$codes, $hashes] = Mfa::recoveryCodes();
        $user->forceFill([
            'mfa_enabled_at' => now(),
            'mfa_last_step' => $step,
            'mfa_recovery_codes' => $hashes,
        ])->save();
        // Sessions opened with the password alone end here.
        $user->tokens()->whereKeyNot($user->currentAccessToken()->getKey())->delete();
        $this->log($request, $user, 'MFA_ENABLED');

        return response()->json(['data' => ['recovery_codes' => $codes]]);
    }

    public function disable(Request $request): JsonResponse
    {
        $validated = $request->validate(['code' => ['required', 'string', 'max:32']]);
        $user = $this->confirmPassword($request);

        if (! Mfa::attempt($user, trim($validated['code']))) {
            throw ValidationException::withMessages(['code' => ['The verification code is invalid.']]);
        }

        $user->clearMfa();
        $this->log($request, $user, 'MFA_DISABLED');

        return response()->json(['message' => 'Two-step verification is off.']);
    }

    public function recovery(Request $request): JsonResponse
    {
        $validated = $request->validate(['code' => ['required', 'string', 'max:32']]);
        $user = $this->confirmPassword($request);
        abort_unless($user->hasMfa(), 409, 'Two-step verification is off.');

        if (! Mfa::attempt($user, trim($validated['code']))) {
            throw ValidationException::withMessages(['code' => ['The verification code is invalid.']]);
        }

        [$codes, $hashes] = Mfa::recoveryCodes();
        $user->forceFill(['mfa_recovery_codes' => $hashes])->save();
        $this->log($request, $user, 'RECOVERY_CODES_RENEWED');

        return response()->json(['data' => ['recovery_codes' => $codes]]);
    }

    private function confirmPassword(Request $request): User
    {
        $validated = $request->validate(['password' => ['required', 'string', 'max:255']]);
        $user = $request->user();
        if (! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages(['password' => ['The password is incorrect.']]);
        }

        return $user;
    }

    private function log(Request $request, User $user, string $action): void
    {
        ActivityLog::query()->create([
            'actor_id' => $user->id,
            'action' => $action,
            'subject_type' => 'users',
            'subject_id' => (string) $user->id,
            'description' => $action.' '.$user->email,
            'metadata' => ['ip' => $request->ip(), 'client' => \App\Support\ClientContext::capture($request)],
            'created_at' => now(),
        ]);
    }
}
