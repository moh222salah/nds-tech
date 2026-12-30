#!/bin/sh
# Vercel container start: apply pending migrations and the role catalogue, then serve.
set -e
# The Neon integration on Vercel provides DATABASE_URL(_UNPOOLED); Laravel reads DB_URL.
export DB_URL="${DB_URL:-${DATABASE_URL_UNPOOLED:-$DATABASE_URL}}"
php artisan migrate --force
php artisan db:seed --force
exec apache2-foreground
