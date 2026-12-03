<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ContentEntry;
use App\Models\Page;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SeoController extends Controller
{
    /** Statuses of a draft copy that still has to be kept in step with its live original. */
    private const OPEN = ['draft', 'in_review', 'approved', 'scheduled'];

    /** Every page and content entry (without draft copies) with its SEO fields and a text excerpt, for the SEO screen. */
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

    /**
     * Saves seo_title / seo_description in place, so the change is live at once.
     * Only these two fields change; the body, slug and status are untouched, and open draft copies are kept in step.
     */
    public function update(Request $request, string $source, int $id): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->hasPermission('seo.manage'), 403);
        abort_unless(in_array($source, ['page', 'content'], true), 404);

        $data = $request->validate([
            'translations' => ['required', 'array', 'min:1'],
            'translations.*' => ['array'],
            'translations.*.seo_title' => ['sometimes', 'nullable', 'string', 'max:180'],
            'translations.*.seo_description' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);
        foreach (array_keys($data['translations']) as $locale) {
            if (! in_array($locale, ['ar', 'en'], true)) {
                throw ValidationException::withMessages(['translations' => ['Only ar and en translations are supported.']]);
            }
        }

        $isPage = $source === 'page';
        $record = $isPage ? Page::query()->findOrFail($id) : ContentEntry::query()->findOrFail($id);
        $copyColumn = $isPage ? 'source_page_id' : 'source_entry_id';
        abort_unless($user->coversMarkets($record->market_scope ?? []), 403, 'Your account is not allowed to manage one of these markets.');
        abort_if($record->{$copyColumn} !== null, 422, 'Edit the original item, not its draft copy.');
        abort_if($record->status === 'archived', 422, 'Archived items cannot be edited.');

        $copies = ($isPage ? Page::query() : ContentEntry::query())
            ->where($copyColumn, $record->id)
            ->whereIn('status', self::OPEN)
            ->get();
        $targets = array_merge([$record], $copies->all());

        DB::transaction(function () use ($targets, $record, $data, $user): void {
            foreach ($targets as $item) {
                foreach ($data['translations'] as $locale => $values) {
                    $translation = $item->translations()->where('locale', $locale)->first();
                    if (! $translation) {
                        if ($item->is($record)) {
                            throw ValidationException::withMessages(['translations' => ["No {$locale} translation exists for this item."]]);
                        }
                        continue;
                    }

                    $changes = [];
                    foreach (['seo_title', 'seo_description'] as $field) {
                        if (array_key_exists($field, $values)) {
                            $value = is_string($values[$field]) ? trim($values[$field]) : null;
                            $changes[$field] = $value === '' ? null : $value;
                        }
                    }
                    if ($changes !== []) {
                        $translation->fill($changes)->save();
                    }
                }

                $item->forceFill(['updated_by' => $user->id])->save();
                $this->revision($item, $user->id);
            }
        });

        return response()->json(['data' => [
            'id' => $record->id,
            'source' => $source,
            'applied' => array_keys($data['translations']),
            'drafts_synced' => $copies->count(),
            'updated_at' => now()->toAtomString(),
        ]]);
    }

    private function revision($item, int $userId): void
    {
        $item->load('translations');
        $version = ((int) $item->revisions()->max('version')) + 1;
        $item->revisions()->create([
            'version' => $version,
            'status' => $item->status,
            'snapshot' => $item->toArray(),
            'created_by' => $userId,
            'created_at' => now(),
        ]);
    }

    private function collect(User $user, string $table, string $translations, string $foreign, string $source, string $kindColumn, string $copyColumn): array
    {
        $rows = DB::table($table)
            ->whereNull($copyColumn)
            ->where('status', '!=', 'archived')
            ->orderByDesc('updated_at')
            ->limit(500)
            ->get(['id', 'slug', $kindColumn.' as kind', 'status', 'market_scope', 'publish_slug', 'updated_at', 'published_at']);
        if ($rows->isEmpty()) {
            return [];
        }

        $byOwner = DB::table($translations)
            ->whereIn($foreign, $rows->pluck('id')->all())
            ->get([$foreign.' as owner', 'locale', 'title', 'summary', 'body', 'seo_title', 'seo_description'])
            ->groupBy('owner');

        $withDraft = DB::table($table)
            ->whereNotNull($copyColumn)
            ->whereIn('status', self::OPEN)
            ->pluck($copyColumn)
            ->flip();

        $out = [];
        foreach ($rows as $row) {
            $markets = is_string($row->market_scope) ? json_decode($row->market_scope, true) : $row->market_scope;
            $markets = is_array($markets) ? array_values($markets) : [];
            if (! $user->sharesMarket($markets)) {
                continue;
            }

            $map = [];
            foreach ($byOwner->get($row->id, collect()) as $translation) {
                $text = $this->textOf($translation->body);
                $map[$translation->locale] = [
                    'title' => $translation->title,
                    'summary' => $translation->summary,
                    'seo_title' => $translation->seo_title,
                    'seo_description' => $translation->seo_description,
                    'body_excerpt' => $text === '' ? null : mb_substr($text, 0, 600),
                    'words' => $text === '' ? 0 : count(preg_split('/\s+/u', $text, -1, PREG_SPLIT_NO_EMPTY)),
                ];
            }

            $out[] = [
                'key' => $source.'-'.$row->id,
                'id' => (int) $row->id,
                'source' => $source,
                'kind' => (string) $row->kind,
                'slug' => (string) ($row->publish_slug ?: $row->slug),
                'status' => (string) $row->status,
                'markets' => $markets,
                'updated_at' => $row->updated_at,
                'published_at' => $row->published_at,
                'has_draft' => $withDraft->has($row->id),
                'translations' => (object) $map,
            ];
        }

        return $out;
    }

    /** All readable text of a body JSON (links, images and ids are skipped). */
    private function textOf(mixed $body): string
    {
        if (is_string($body)) {
            $body = json_decode($body, true);
        }
        if (! is_array($body)) {
            return '';
        }

        $parts = [];
        $this->flatten($body, $parts);

        return trim((string) preg_replace('/\s+/u', ' ', implode(' ', $parts)));
    }

    private function flatten(mixed $value, array &$parts, string $key = ''): void
    {
        if (is_array($value)) {
            foreach ($value as $k => $v) {
                $this->flatten($v, $parts, is_string($k) ? $k : $key);
            }

            return;
        }
        if (! is_string($value) || trim($value) === '') {
            return;
        }
        if (preg_match('/(^|_)(url|href|src|image|icon|slug|id|color|class)$/i', $key) || preg_match('#^(https?://|/)#', $value)) {
            return;
        }

        $parts[] = trim(strip_tags($value));
    }
}
