<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'leads' => [
        'notification_email' => env('LEAD_NOTIFICATION_EMAIL'),
    ],

    'trials' => [
        'days' => (int) env('TRIAL_DAYS', 10),
        'retention_days' => (int) env('TRIAL_RETENTION_DAYS', 30),
    ],

    // Provisioning service on the Frappe server (ops/frappe-provisioner). Empty = simulated in local development.
    'frappe' => [
        'provisioner_url' => env('FRAPPE_PROVISIONER_URL'),
        'provisioner_token' => env('FRAPPE_PROVISIONER_TOKEN'),
        'site_domain' => env('FRAPPE_TRIAL_DOMAIN'),
        'site_scheme' => env('FRAPPE_TRIAL_SCHEME', 'https'),
        'site_port' => env('FRAPPE_TRIAL_PORT'),
    ],

    // Subscription price in minor units (100 = 1.00). 0 = online payment disabled for that market.
    'billing' => [
        'web_origin' => env('WEB_APP_ORIGIN', 'http://localhost:3000'),
        'plan_name' => env('BILLING_PLAN_NAME', 'NDS ERP subscription'),
        'stripe_secret' => env('STRIPE_SECRET_KEY'),
        'stripe_webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
        'sa' => ['currency' => env('BILLING_SA_CURRENCY', 'SAR'), 'amount' => (int) env('BILLING_SA_AMOUNT', 0)],
        'eg' => ['currency' => env('BILLING_EG_CURRENCY', 'EGP'), 'amount' => (int) env('BILLING_EG_AMOUNT', 0)],
    ],

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

];
