<?php

use App\Http\Controllers\Api\AdminContentController;
use App\Http\Controllers\Api\AdminActivityController;
use App\Http\Controllers\Api\AdminDashboardController;
use App\Http\Controllers\Api\AdminLeadController;
use App\Http\Controllers\Api\AdminMediaController;
use App\Http\Controllers\Api\AdminPageController;
use App\Http\Controllers\Api\AdminRedirectController;
use App\Http\Controllers\Api\AdminSettingsController;
use App\Http\Controllers\Api\AdminTrialController;
use App\Http\Controllers\Api\PublicRedirectController;
use App\Http\Controllers\Api\PublicPageController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\MfaController;
use App\Http\Controllers\Api\PublicContactController;
use App\Http\Controllers\Api\PublicContentController;
use App\Http\Controllers\Api\PublicSiteController;
use App\Http\Controllers\Api\PublicSitemapController;
use App\Http\Controllers\Api\PublicSiteSettingsController;
use App\Http\Controllers\Api\PublicTrialController;
use Illuminate\Support\Facades\Route;
use App\Http\Middleware\LogAdminActivity;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', fn () => response()->json([
        'status' => 'ok',
        'service' => 'nds-technology-api',
        'version' => 'v1',
    ]));

    Route::get('/public/site', [PublicSiteController::class, 'show']);
    Route::get('/public/sitemap', [PublicSitemapController::class, 'index']);
    Route::get('/public/pages/{slug}', [PublicPageController::class, 'show'])->where('slug', '[a-z0-9]+(?:-[a-z0-9]+)*');
    Route::get('/public/site-settings', [PublicSiteSettingsController::class, 'show']);
    Route::get('/public/brand', [\App\Http\Controllers\Api\BrandController::class, 'show']);
    Route::get('/public/brand/file/{name}', [\App\Http\Controllers\Api\BrandController::class, 'file'])->where('name', '[A-Za-z0-9._-]+');
    Route::get('/public/redirect', [PublicRedirectController::class, 'show']);
    Route::get('/public/{collection}/{slug}', [PublicContentController::class, 'show'])
        ->whereIn('collection', ['services', 'industries', 'projects', 'articles']);
    Route::get('/public/{collection}', [PublicContentController::class, 'index'])
        ->whereIn('collection', ['services', 'industries', 'projects', 'articles']);
    Route::middleware('throttle:contact')->post('/public/contact', [PublicContactController::class, 'store']);

    Route::middleware('throttle:trial')->group(function (): void {
        Route::post('/public/trials', [PublicTrialController::class, 'store']);
        Route::post('/public/trials/verify', [PublicTrialController::class, 'verify']);
        Route::post('/public/trials/checkout', [PublicTrialController::class, 'checkout']);
    });
    // Called by the payment gateway, not by browsers: the signature is checked inside the controller.
    Route::post('/public/payments/webhook', [PublicTrialController::class, 'webhook']);

    Route::middleware('throttle:login')->post('/auth/login', [AuthController::class, 'login']);
    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/security', [\App\Http\Controllers\Api\SecurityController::class, 'overview']);
        Route::post('/auth/location', [\App\Http\Controllers\Api\SecurityController::class, 'location'])->middleware('throttle:20,1');
        Route::delete('/auth/sessions', [\App\Http\Controllers\Api\SecurityController::class, 'revokeOthers']);
        Route::delete('/auth/sessions/{token}', [\App\Http\Controllers\Api\SecurityController::class, 'revoke'])->whereNumber('token');
        Route::middleware('throttle:mfa')->group(function (): void {
            Route::post('/auth/mfa/setup', [MfaController::class, 'setup']);
            Route::post('/auth/mfa/confirm', [MfaController::class, 'confirm']);
            Route::post('/auth/mfa/disable', [MfaController::class, 'disable']);
            Route::post('/auth/mfa/recovery', [MfaController::class, 'recovery']);
            Route::post('/auth/password', [\App\Http\Controllers\Api\SecurityController::class, 'password']);
        });

        Route::prefix('admin')->middleware(LogAdminActivity::class)->group(function (): void {
            Route::get('/dashboard/overview', [AdminDashboardController::class, 'overview']);
            Route::get('/activity', [AdminActivityController::class, 'index']);

            Route::get('/settings', [AdminSettingsController::class, 'show']);
            Route::put('/settings', [AdminSettingsController::class, 'update']);
            Route::post('/brand', [\App\Http\Controllers\Api\BrandController::class, 'store']);
            Route::delete('/brand', [\App\Http\Controllers\Api\BrandController::class, 'destroy']);

            Route::get('/redirects', [AdminRedirectController::class, 'index']);
            Route::post('/redirects', [AdminRedirectController::class, 'store']);
            Route::patch('/redirects/{redirect}', [AdminRedirectController::class, 'update']);
            Route::delete('/redirects/{redirect}', [AdminRedirectController::class, 'destroy']);
            Route::get('/seo/overview', [\App\Http\Controllers\Api\SeoController::class, 'overview']);
            Route::put('/seo/items/{source}/{id}', [\App\Http\Controllers\Api\SeoController::class, 'update'])->whereIn('source', ['page', 'content'])->whereNumber('id');

            Route::get('/pages', [AdminPageController::class, 'index']);
            Route::post('/pages', [AdminPageController::class, 'store']);
            Route::get('/pages/{page}', [AdminPageController::class, 'show']);
            Route::post('/pages/{page}/create-draft', [AdminPageController::class, 'createDraft']);
            Route::patch('/pages/{page}', [AdminPageController::class, 'update']);
            Route::post('/pages/{page}/submit-review', [AdminPageController::class, 'submitForReview']);
            Route::post('/pages/{page}/approve', [AdminPageController::class, 'approve']);
            Route::post('/pages/{page}/publish', [AdminPageController::class, 'publish']);
            Route::post('/pages/{page}/schedule', [AdminPageController::class, 'schedule']);
            Route::post('/pages/{page}/archive', [AdminPageController::class, 'archive']);
            Route::post('/pages/{page}/unarchive', [AdminPageController::class, 'unarchive']);
            Route::post('/pages/{page}/return-to-draft', [AdminPageController::class, 'returnToDraft']);
            Route::post('/pages/{page}/unschedule', [AdminPageController::class, 'unschedule']);
            Route::get('/pages/{page}/revisions', [AdminPageController::class, 'revisions']);
            Route::post('/pages/{page}/revisions/{revision}/restore', [AdminPageController::class, 'restoreRevision']);

            Route::get('/content', [AdminContentController::class, 'index']);
            Route::post('/content', [AdminContentController::class, 'store']);
            Route::get('/content/{entry}', [AdminContentController::class, 'show']);
            Route::get('/content/{entry}/revisions', [AdminContentController::class, 'revisions']);
            Route::post('/content/{entry}/revisions/{revision}/restore', [AdminContentController::class, 'restoreRevision']);
            Route::post('/content/{entry}/create-draft', [AdminContentController::class, 'createDraft']);
            Route::patch('/content/{entry}', [AdminContentController::class, 'update']);
            Route::post('/content/{entry}/submit-review', [AdminContentController::class, 'submitForReview']);
            Route::post('/content/{entry}/approve', [AdminContentController::class, 'approve']);
            Route::post('/content/{entry}/publish', [AdminContentController::class, 'publish']);
            Route::post('/content/{entry}/schedule', [AdminContentController::class, 'schedule']);
            Route::post('/content/{entry}/archive', [AdminContentController::class, 'archive']);
            Route::post('/content/{entry}/unarchive', [AdminContentController::class, 'unarchive']);
            Route::post('/content/{entry}/return-to-draft', [AdminContentController::class, 'returnToDraft']);
            Route::post('/content/{entry}/unschedule', [AdminContentController::class, 'unschedule']);

            Route::get('/media', [AdminMediaController::class, 'index']);
            Route::post('/media', [AdminMediaController::class, 'store']);
            Route::delete('/media/{asset}', [AdminMediaController::class, 'destroy']);

            Route::get('/users', [AdminUserController::class, 'index']);
            Route::post('/users', [AdminUserController::class, 'store']);
            Route::patch('/users/{user}', [AdminUserController::class, 'update']);
            Route::get('/roles', [AdminUserController::class, 'roles']);
            Route::get('/users/{user}/access', [AdminUserController::class, 'access'])->whereNumber('user');
            Route::put('/users/{user}/access', [AdminUserController::class, 'updateAccess'])->whereNumber('user');

            Route::get('/trials', [AdminTrialController::class, 'index']);
            Route::get('/trials/{trial}', [AdminTrialController::class, 'show']);
            Route::post('/trials/{trial}/extend', [AdminTrialController::class, 'extend']);
            Route::post('/trials/{trial}/suspend', [AdminTrialController::class, 'suspend']);
            Route::post('/trials/{trial}/reactivate', [AdminTrialController::class, 'reactivate']);
            Route::post('/trials/{trial}/mark-paid', [AdminTrialController::class, 'markPaid']);

            Route::get('/trials', [AdminTrialController::class, 'index']);
            Route::get('/trials/{trial}', [AdminTrialController::class, 'show']);
            Route::post('/trials/{trial}/extend', [AdminTrialController::class, 'extend']);
            Route::post('/trials/{trial}/suspend', [AdminTrialController::class, 'suspend']);
            Route::post('/trials/{trial}/reactivate', [AdminTrialController::class, 'reactivate']);
            Route::post('/trials/{trial}/mark-paid', [AdminTrialController::class, 'markPaid']);

            Route::get('/leads', [AdminLeadController::class, 'index']);
            Route::get('/leads/{lead}', [AdminLeadController::class, 'show']);
            Route::patch('/leads/{lead}', [AdminLeadController::class, 'update']);
        });
    });
});
