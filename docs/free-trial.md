# Free trial (10 days) with a separate Frappe site per customer

## Flow

1. The visitor opens `/{market}/{locale}/free-trial` and registers (name, email, phone, company).
   The API stores a `trials` row (`pending_verification`) and a lead with source `trial`, and emails a confirmation link.
2. The visitor opens the link (`/free-trial/confirm?token=...`). Status becomes `verified`.
3. The scheduler command `nds:provision-trials` (every minute) asks the provisioner on the Frappe server to create
   `<company>-<random>.<FRAPPE_TRIAL_DOMAIN>`. The trial becomes `active`, the 10-day clock starts, and the customer
   gets an email with the URL, login and a payment link.
4. `nds:process-trials` (every 5 minutes) sends reminders (3 days and 1 day before the end) and, when the time is up,
   closes the system (maintenance mode) and sets the trial to `expired`.
5. The customer pays through the link in any email (`/free-trial/pay?token=...`, Stripe Checkout). The signed webhook
   `POST /api/v1/public/payments/webhook` marks the trial `converted` and reopens the system. Admins can do the same
   by hand: **Admin > Free trials > Mark paid**.
6. Unpaid trials closed for `TRIAL_RETENTION_DAYS` (30) can be deleted with `php artisan nds:purge-trials` (dry run)
   and `php artisan nds:purge-trials --force`. This is not scheduled: you run it yourself.

Statuses: `pending_verification`, `verified`, `provisioning`, `active`, `expired`, `suspended`, `converted`, `failed`,
`cancelled`, `deleted`. A trial whose site could not be created is retried 3 times, then marked `failed` (see
`last_error` in the admin list).

## Settings (apps/api/.env, and the root .env for Docker Compose)

See the "Free trial" block of `.env.example`. The important ones:

| Variable | Meaning |
| --- | --- |
| `FRAPPE_PROVISIONER_URL`, `FRAPPE_PROVISIONER_TOKEN` | the service in `ops/frappe-provisioner`. Empty in local development = simulated, nothing is created anywhere |
| `FRAPPE_TRIAL_DOMAIN` | domain used only for trial sites, e.g. `trial.nds-sa.com` |
| `BILLING_SA_AMOUNT`, `BILLING_EG_AMOUNT` | price in minor units (50000 = 500.00). `0` disables online payment for that market |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe **test** keys while testing |

After changing `.env` in Docker: `docker compose -f infra/docker-compose.yml up -d`.

## Try everything locally (no Frappe server needed)

1. `cd apps/api && php artisan migrate && php artisan db:seed` (the seeder adds the `trials.view` / `trials.manage`
   permissions and the `trials-manager` role; `super-admin` gets them automatically).
2. Keep `FRAPPE_PROVISIONER_URL` empty and `MAIL_MAILER=log`. In another terminal run `php artisan schedule:work`.
3. Open `http://localhost:3000/sa/en/free-trial` and register. The confirmation link is in
   `apps/api/storage/logs/laravel.log`. Open it, wait a minute, and the welcome mail (also in the log) shows the
   simulated site. Admin list: `http://localhost:3000/admin/trials`.
4. Test payment with Stripe test mode: set `STRIPE_SECRET_KEY` (sk_test_...) and `BILLING_SA_AMOUNT=50000`, run
   `stripe listen --forward-to localhost:8000/api/v1/public/payments/webhook`, copy the `whsec_...` it prints into
   `STRIPE_WEBHOOK_SECRET`, then open the payment link from the welcome mail and pay with card `4242 4242 4242 4242`.
5. To see a closing without waiting 10 days: `php artisan tinker`, then
   `App\Models\Trial::query()->latest()->first()->update(['trial_ends_at' => now()->subMinute()]);`
   and run `php artisan nds:process-trials`.

## Using another payment gateway

`App\Support\Payments\StripeCheckout` has two jobs: return a hosted payment URL and verify the gateway's callback.
For Paymob, Moyasar, Tap or another gateway, write the same two methods for that gateway and call
`TrialLifecycle::markPaid($trial, $reference)` when the callback says "paid". Nothing else changes.

## Not part of this change

* The admin page `/admin/trials` is standalone. Add a link to it in the admin sidebar (`admin-dashboard.tsx`).
* A link to `/{market}/{locale}/free-trial` from the home page header or hero.
* Tax / invoice generation for the subscription.
