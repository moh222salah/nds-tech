<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Trial;
use App\Support\TrialLifecycle;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use RuntimeException;
use Throwable;

class AdminTrialController extends Controller
{
    private const STATUSES = ['pending_verification', 'verified', 'provisioning', 'active', 'expired', 'suspended', 'converted', 'failed', 'cancelled', 'deleted'];

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Trial::class);

        $filters = $request->validate([
            'market' => ['sometimes', 'string', 'in:sa,eg'],
            'status' => ['sometimes', 'string', 'in:'.implode(',', self::STATUSES)],
            'q' => ['sometimes', 'string', 'max:120'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $trials = Trial::query()
            ->when($request->user()->marketRestriction(), fn (Builder $query, array $markets) => $query->whereIn('market', $markets))
            ->when($filters['market'] ?? null, fn (Builder $query, string $market) => $query->where('market', $market))
            ->when($filters['status'] ?? null, fn (Builder $query, string $status) => $query->where('status', $status))
            ->when($filters['q'] ?? null, function (Builder $query, string $term): void {
                $needle = '%'.mb_strtolower($term).'%';
                $query->where(function (Builder $nested) use ($needle): void {
                    $nested->whereRaw('LOWER(name) LIKE ?', [$needle])
                        ->orWhereRaw('LOWER(email) LIKE ?', [$needle])
                        ->orWhereRaw('LOWER(company) LIKE ?', [$needle])
                        ->orWhereRaw('LOWER(site_name) LIKE ?', [$needle]);
                });
            })
            ->latest()
            ->paginate($filters['per_page'] ?? 20);

        return response()->json($trials);
    }

    public function show(Trial $trial): JsonResponse
    {
        Gate::authorize('view', $trial);

        return response()->json(['data' => $trial]);
    }

    public function extend(Request $request, Trial $trial, TrialLifecycle $lifecycle): JsonResponse
    {
        Gate::authorize('update', $trial);
        $days = $request->validate(['days' => ['required', 'integer', 'min:1', 'max:60']])['days'];

        return $this->run($trial, fn () => $lifecycle->extend($trial, $days));
    }

    public function suspend(Trial $trial, TrialLifecycle $lifecycle): JsonResponse
    {
        Gate::authorize('update', $trial);
        if (! in_array($trial->status, [Trial::ACTIVE, Trial::CONVERTED], true)) {
            return response()->json(['message' => 'Only a running system can be suspended.'], 422);
        }

        return $this->run($trial, fn () => $lifecycle->suspend($trial));
    }

    public function reactivate(Trial $trial, TrialLifecycle $lifecycle): JsonResponse
    {
        Gate::authorize('update', $trial);
        if (! in_array($trial->status, [Trial::EXPIRED, Trial::SUSPENDED], true)) {
            return response()->json(['message' => 'Only a closed system can be reopened.'], 422);
        }

        return $this->run($trial, fn () => $lifecycle->reactivate($trial));
    }

    public function markPaid(Request $request, Trial $trial, TrialLifecycle $lifecycle): JsonResponse
    {
        Gate::authorize('update', $trial);
        $reference = $request->validate(['reference' => ['sometimes', 'nullable', 'string', 'max:100']])['reference'] ?? null;

        if (! $trial->canPay() && $trial->status !== Trial::CONVERTED) {
            return response()->json(['message' => 'This trial cannot be marked as paid.'], 422);
        }

        return $this->run($trial, fn () => $lifecycle->markPaid($trial, $reference ?: 'manual-'.$trial->id));
    }

    private function run(Trial $trial, callable $action): JsonResponse
    {
        try {
            $action();
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (Throwable $e) {
            report($e);

            return response()->json(['message' => 'The Frappe server could not complete the request. Try again in a moment.'], 502);
        }

        return response()->json(['data' => $trial->fresh()]);
    }
}
