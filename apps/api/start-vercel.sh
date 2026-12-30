#!/bin/sh
# Vercel container start: apply pending migrations and the role catalogue, then serve.
set -e
php artisan migrate --force
php artisan db:seed --force
exec apache2-foreground
