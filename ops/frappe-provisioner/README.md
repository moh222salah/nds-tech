# NDS trial provisioner (runs on the Frappe server)

A small service that creates, closes, reopens and deletes the **trial sites** of customers.
The Laravel API calls it; it runs `bench` for you. Standard library only (Python 3.9+).

It can only touch sites named `<name>.<PROVISIONER_SITE_DOMAIN>` that **it created itself**, so it can never
reach your real customer sites (`elazzab.nds-sa.com`, ...). Use a domain used for trials only.

## 1. One-time Frappe setup

1. **DNS:** a wildcard record `*.trial.nds-sa.com` pointing to the Frappe server (use your own trial domain).
2. **HTTPS:** a wildcard certificate for `*.trial.nds-sa.com`.
3. **Multi-tenant nginx:** on the bench: `bench config dns_multitenant on && bench setup nginx && sudo nginx -s reload`
   (skip if the bench already serves many sites by domain name).
4. **Template site** (this is what makes new trials ready in a minute): create a site with ERPNext and your custom apps
   installed and configured the way a new customer should start (chart of accounts, roles, print formats...), with no real
   data. Then `bench --site template.trial.nds-sa.com backup` and keep the `...-database.sql.gz` file.
   Every app inside that backup must be installed on the bench.

## 2. Install

```bash
sudo mkdir -p /opt/nds-provisioner /var/lib/nds-provisioner
sudo cp provisioner.py /opt/nds-provisioner/
sudo cp nds-provisioner.service /etc/systemd/system/
sudo cp provisioner.env.example /etc/nds-provisioner.env     # then edit it
sudo chmod 600 /etc/nds-provisioner.env
sudo systemctl daemon-reload && sudo systemctl enable --now nds-provisioner
curl http://127.0.0.1:8099/health
```

Generate the token with `openssl rand -hex 32`. The same value goes into the API's `FRAPPE_PROVISIONER_TOKEN`.

## 3. Let the API reach it

The service listens on `127.0.0.1:8099` only. Do **not** open that port to the internet. Either

* put nginx with HTTPS in front of it, restricted to the API server's IP, and set
  `FRAPPE_PROVISIONER_URL=https://provisioner.nds-sa.com`, or
* use a private network / SSH tunnel and set `FRAPPE_PROVISIONER_URL=http://127.0.0.1:8099`.

The user running the service (`frappe`) needs to run `bench` for this bench. The service must run as that user.

## 4. Try it by hand

```bash
TOKEN=...   # the value from /etc/nds-provisioner.env
curl -X POST http://127.0.0.1:8099/sites -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"site":"demo-abc12.trial.nds-sa.com","email":"you@example.com","name":"Demo","admin_password":"ChangeMe12345"}'
curl -X POST http://127.0.0.1:8099/sites/demo-abc12.trial.nds-sa.com/suspend    -H "Authorization: Bearer $TOKEN"
curl -X POST http://127.0.0.1:8099/sites/demo-abc12.trial.nds-sa.com/reactivate -H "Authorization: Bearer $TOKEN"
curl -X DELETE http://127.0.0.1:8099/sites/demo-abc12.trial.nds-sa.com          -H "Authorization: Bearer $TOKEN"
```

## Notes

* "Closed" means maintenance mode on and the site's scheduler off. Data stays untouched, and paying reopens it at once.
* `bench` gets passwords as command arguments, so run this on a server where only trusted people have shell access.
* Deleting uses `bench drop-site`, which keeps a backup in `archived_sites/`.
