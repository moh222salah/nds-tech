<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Console\Scheduling\Schedule;
use App\Console\Commands\PublishScheduledContent;
use App\Console\Commands\CreateSuperAdmin;
use App\Console\Commands\ResetMfa;
use App\Console\Commands\ProvisionTrials;
use App\Console\Commands\ProcessTrials;
use App\Console\Commands\PurgeTrials;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withCommands([PublishScheduledContent::class, CreateSuperAdmin::class, ResetMfa::class, ProvisionTrials::class, ProcessTrials::class, PurgeTrials::class])
    ->withSchedule(function (Schedule $schedule): void {
        $schedule->command('nds:publish-scheduled')->everyMinute()->withoutOverlapping();
        // Provisioning can take minutes, so it runs apart from the reminders and expiry.
        $schedule->command('nds:provision-trials')->everyMinute()->withoutOverlapping(30);
        $schedule->command('nds:process-trials')->everyFiveMinutes()->withoutOverlapping();
    })
    ->withMiddleware(function (Middleware $middleware): void {
        // Only proxies on private networks (the web container and the host reverse proxy) may report the client IP.
        $middleware->trustProxies(
            at: ['127.0.0.1', '::1', '10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'],
            headers: Request::HEADER_X_FORWARDED_FOR,
        );
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
