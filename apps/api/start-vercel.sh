#!/bin/sh
# Vercel container start: apply pending migrations and the role catalogue, then serve.
set -e
export APP_ENV="${APP_ENV:-production}" APP_DEBUG="${APP_DEBUG:-false}" LOG_CHANNEL="${LOG_CHANNEL:-stderr}"
export DB_CONNECTION="${DB_CONNECTION:-pgsql}" DB_SSLMODE="${DB_SSLMODE:-require}"
export CACHE_STORE="${CACHE_STORE:-database}" SESSION_DRIVER="${SESSION_DRIVER:-file}"
# The Neon integration on Vercel provides DATABASE_URL(_UNPOOLED); Laravel reads DB_URL.
export DB_URL="${DB_URL:-${DATABASE_URL_UNPOOLED:-$DATABASE_URL}}"
php artisan migrate --force
php artisan db:seed --force
exec apache2-foreground
