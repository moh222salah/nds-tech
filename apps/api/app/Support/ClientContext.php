<?php

namespace App\Support;

use Illuminate\Http\Request;

/**
 * Describes where a request came from (device, browser, IP and approximate location) for the audit log.
 * The web app forwards the visitor's user agent and the hosting platform's geo headers; nothing is looked up externally.
 */
class ClientContext
{
    /** @return array<string, string|null> */
    public static function capture(Request $request): array
    {
        $agent = mb_substr((string) ($request->header('X-Client-User-Agent') ?: $request->userAgent() ?: ''), 0, 300);

        return [
            'ip' => self::clientIp($request),
            'chain' => mb_substr((string) $request->header('X-Forwarded-For'), 0, 120) ?: null,
            'device' => self::device($agent),
            'os' => self::os($agent),
            'browser' => self::browser($agent),
            'country' => self::country($request->header('X-Client-Country')),
            'region' => self::text($request->header('X-Client-Region')),
            'city' => self::text($request->header('X-Client-City')),
            'lat' => self::coord($request->header('X-Client-Lat'), 90),
            'lng' => self::coord($request->header('X-Client-Lng'), 180),
        ];
    }

    /**
     * The visitor's address. Behind our own funnel the last X-Forwarded-For entry is the hosting platform's server
     * (appended by the proxy); the entry before it is the one our web app forwarded, i.e. the real visitor.
     */
    private static function clientIp(Request $request): ?string
    {
        $remote = (string) $request->server('REMOTE_ADDR');
        $viaOurProxy = $remote !== '' && filter_var($remote, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false;
        if ($viaOurProxy) {
            $chain = array_values(array_filter(
                array_map('trim', explode(',', (string) $request->header('X-Forwarded-For'))),
                fn (string $value) => filter_var($value, FILTER_VALIDATE_IP) !== false
            ));
            if (count($chain) >= 2) return $chain[count($chain) - 2];
        }

        return $request->ip();
    }

    private static function device(string $agent): ?string
    {
        if ($agent === '') return null;
        if (preg_match('/bot|crawl|spider|curl|wget|python|node|axios|postman/i', $agent)) return 'bot';
        if (preg_match('/iPad|Tablet|Android(?!.*Mobile)/i', $agent)) return 'tablet';
        if (preg_match('/Mobi|iPhone|iPod|Android/i', $agent)) return 'mobile';

        return 'desktop';
    }

    private static function os(string $agent): ?string
    {
        if ($agent === '') return null;
        if (preg_match('/iPhone|iPad|iPod/i', $agent)) return 'iOS';
        if (preg_match('/Android/i', $agent)) return 'Android';
        if (preg_match('/Windows/i', $agent)) return 'Windows';
        if (preg_match('/CrOS/i', $agent)) return 'ChromeOS';
        if (preg_match('/Mac OS X|Macintosh/i', $agent)) return 'macOS';
        if (preg_match('/Linux|X11/i', $agent)) return 'Linux';

        return null;
    }

    private static function browser(string $agent): ?string
    {
        $known = [
            'Edg' => 'Edge', 'OPR' => 'Opera', 'Opera' => 'Opera', 'SamsungBrowser' => 'Samsung Internet',
            'Firefox' => 'Firefox', 'FxiOS' => 'Firefox', 'CriOS' => 'Chrome', 'Chrome' => 'Chrome', 'Safari' => 'Safari',
        ];
        foreach ($known as $needle => $name) {
            if (stripos($agent, $needle) !== false) return $name;
        }

        return null;
    }

    private static function country(?string $value): ?string
    {
        $value = strtoupper(trim((string) $value));

        return preg_match('/^[A-Z]{2}$/', $value) ? $value : null;
    }

    private static function coord(?string $value, int $limit): ?float
    {
        if ($value === null || ! is_numeric($value)) return null;
        $number = round((float) $value, 4);

        return abs($number) <= $limit ? $number : null;
    }

    private static function text(?string $value): ?string
    {
        if ($value === null || $value === '') return null;
        $clean = trim((string) preg_replace('/[\x00-\x1F\x7F]/u', '', rawurldecode($value)));

        return $clean === '' ? null : mb_substr($clean, 0, 80);
    }
}
