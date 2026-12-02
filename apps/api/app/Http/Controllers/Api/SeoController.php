<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SeoController extends Controller
{
    /** SEO fields of every live page and content entry, for the SEO audit screen (read only). */
    public function overview(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->hasPermission('seo.view'), 403);

        $items = array_merge(
            $this->collect($user, 'pages', 'page_translations', 'page_id', 'page', 'type', 'source_page_id'),
            $this->collect($user, 'content_entries', 'content_entry_translations', 'content_entry_id', 'content', 'kind', 'source_entry_id'),
        );

        return response()->json(['data' => $items]);
    }

    private function collect(User $user, string $table, string $translations, string $foreign, string $source, string $kindColumn, string $copyColumn): array
    {
        $rows = DB::table($table)
            ->whereNull($copyColumn)
            ->orderByDesc('updated_at')
            ->limit(500)
            ->get(['id', 'slug', $kindColumn.' as kind', 'status', 'market_scope', 'publish_slug']);
        if ($rows->isEmpty()) {
            return [];
        }

        $byOwner = DB::table($translations)
            ->whereIn($foreign, $rows->pluck('id')->all())
            ->get([$foreign.' as owner', 'locale', 'title', 'summary', 'seo_title', 'seo_description'])
            ->groupBy('owner');

        $out = [];
        foreach ($rows as $row) {
            $markets = is_string($row->market_scope) ? json_decode($row->market_scope, true) : $row->market_scope;
            $markets = is_array($markets) ? array_values($markets) : [];
            if (! $user->sharesMarket($markets)) {
                continue;
            }

            $map = [];
            foreach ($byOwner->get($row->id, collect()) as $translation) {
                $map[$translation->locale] = [
                    'title' => $translation->title,
                    'summary' => $translation->summary,
                    'seo_title' => $translation->seo_title,
                    'seo_description' => $translation->seo_description,
                ];
            }

            $out[] = [
                'key' => $source.'-'.$row->id,
                'source' => $source,
                'kind' => (string) $row->kind,
                'slug' => (string) ($row->publish_slug ?: $row->slug),
                'status' => (string) $row->status,
                'markets' => $markets,
                'translations' => (object) $map,
            ];
        }

        return $out;
    }
}
