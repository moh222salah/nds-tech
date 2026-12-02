<?php

namespace App\Http\Middleware;

use App\Models\ActivityLog;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class LogAdminActivity
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        $method = strtoupper($request->method());

        if ($response->getStatusCode() < 400 && in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
            $route = $request->route();
            $routeName = $route?->uri() ?? $request->path();
            $parameters = collect($route?->parameters() ?? [])
                ->map(fn ($value) => is_object($value) && method_exists($value, 'getKey') ? $value->getKey() : $value)
                ->all();

            ActivityLog::query()->create([
                'actor_id' => $request->user()?->id,
                'action' => $method.' '.$routeName,
                'subject_type' => $this->subjectType($routeName),
                'subject_id' => isset($parameters[array_key_first($parameters)]) ? (string) $parameters[array_key_first($parameters)] : null,
                'description' => $this->description($method, $routeName),
                'metadata' => [
                    'status_code' => $response->getStatusCode(),
                    'parameters' => $parameters,
                    'client' => \App\Support\ClientContext::capture($request),
                ],
                'created_at' => now(),
            ]);
        }

        return $response;
    }

    private function subjectType(string $route): ?string
    {
        foreach (['pages', 'content', 'media', 'leads', 'users', 'redirects', 'settings'] as $type) {
            if (str_contains($route, $type)) return $type;
        }

        return null;
    }

    private function description(string $method, string $route): string
    {
        return mb_substr($method.' '.$route, 0, 500);
    }
}
