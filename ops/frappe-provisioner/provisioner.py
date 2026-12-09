#!/usr/bin/env python3
"""NDS trial provisioner: a tiny HTTP service that runs on the Frappe server.

The Laravel API calls it to create, close, reopen and delete the trial sites of customers.
It uses only the Python standard library.

Safety rules built in:
  * every request needs the bearer token (PROVISIONER_TOKEN);
  * it only touches sites named  <name>.<PROVISIONER_SITE_DOMAIN>  (a domain used ONLY for trials);
  * it only suspends / reopens / deletes sites that it created itself (kept in a registry file),
    so a mistake can never reach your real customer sites;
  * bench commands run one at a time, without a shell.

Endpoints
  GET    /health
  POST   /sites                    {"site","email","name","admin_password"}  create the site
  POST   /sites/<site>/suspend     maintenance mode on, scheduler off
  POST   /sites/<site>/reactivate  maintenance mode off, scheduler on
  DELETE /sites/<site>             drop the site (bench keeps a backup in archived_sites)
"""
import hmac
import json
import os
import re
import subprocess
import sys
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


def env(name, default=None, required=False):
    value = os.environ.get(name, default)
    if required and not value:
        sys.exit(f"Missing environment variable {name}")
    return value


BENCH_PATH = env("BENCH_PATH", "/home/frappe/frappe-bench")
BENCH_BIN = env("BENCH_BIN", "bench")
TOKEN = env("PROVISIONER_TOKEN", required=True)
DOMAIN = env("PROVISIONER_SITE_DOMAIN", required=True).lower().strip(".")
TEMPLATE_SQL = env("TEMPLATE_SQL")  # optional: database backup (.sql.gz) of a ready-made template site
# Without a template backup, new sites get these apps installed (comma separated), e.g. "erpnext,hrms".
INSTALL_APPS = [a.strip() for a in env("INSTALL_APPS", "").split(",") if a.strip()]
ROOT_USER = env("MARIADB_ROOT_USER", "root")
ROOT_PASSWORD = env("MARIADB_ROOT_PASSWORD", required=True)
REGISTRY_FILE = env("REGISTRY_FILE", "/var/lib/nds-provisioner/sites.json")
BIND = env("PROVISIONER_BIND", "127.0.0.1")
PORT = int(env("PROVISIONER_PORT", "8099"))
COMMAND_TIMEOUT = int(env("COMMAND_TIMEOUT", "900"))

SITE_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,40}\." + re.escape(DOMAIN) + r"$")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
LOCK = threading.Lock()  # bench is not safe to run concurrently on one bench folder


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status
        self.message = message


# ---------------------------------------------------------------- registry
def load_registry():
    try:
        with open(REGISTRY_FILE, encoding="utf-8") as handle:
            return json.load(handle)
    except FileNotFoundError:
        return {}


def save_registry(data):
    os.makedirs(os.path.dirname(REGISTRY_FILE), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(REGISTRY_FILE))
    with os.fdopen(fd, "w", encoding="utf-8") as handle:
        json.dump(data, handle, indent=2)
    os.replace(tmp, REGISTRY_FILE)


# ---------------------------------------------------------------- bench
def bench(*args, timeout=None):
    """Runs one bench command. Only the first words are logged: arguments can hold passwords."""
    label = " ".join(a for a in args[:3] if not a.startswith("-"))
    print(f"bench {label}", flush=True)
    result = subprocess.run(
        [BENCH_BIN, *args],
        cwd=BENCH_PATH,
        stdin=subprocess.DEVNULL,  # bench must never wait for someone to type an answer
        capture_output=True,
        text=True,
        timeout=timeout or COMMAND_TIMEOUT,
    )
    if result.returncode != 0:
        tail = (result.stderr or result.stdout or "").strip()[-600:]
        raise ApiError(500, f"bench {label} failed: {tail}")
    return result.stdout


def site_exists(site):
    return os.path.isdir(os.path.join(BENCH_PATH, "sites", site))


def check_site(site):
    if not SITE_RE.match(site or ""):
        raise ApiError(422, f"Site name must look like <name>.{DOMAIN}")


def require_own_site(site):
    check_site(site)
    entry = load_registry().get(site)
    if not entry or entry.get("status") == "deleted":
        raise ApiError(404, "Unknown site: this service only manages the trial sites it created.")
    return entry


# ---------------------------------------------------------------- actions
def create_site(body):
    site = str(body.get("site", "")).strip().lower()
    email = str(body.get("email", "")).strip().lower()
    name = " ".join(str(body.get("name", "")).split())[:60] or "Trial User"
    password = str(body.get("admin_password", ""))
    check_site(site)
    if not EMAIL_RE.match(email):
        raise ApiError(422, "Invalid email.")
    if len(password) < 10 or any(ord(c) < 32 for c in password):
        raise ApiError(422, "admin_password must be at least 10 characters.")

    with LOCK:
        registry = load_registry()
        entry = registry.get(site)

        # The same request again (Laravel retried after a timeout): the site is there, just set the new password.
        if entry and entry.get("status") == "ready" and entry.get("email") == email and site_exists(site):
            bench("--site", site, "set-admin-password", password)
            bench("--site", site, "set-password", email, password)
            return {"site": site, "created": False}

        if entry and entry.get("status") != "deleted" or site_exists(site):
            raise ApiError(409, "This site already exists.")

        registry[site] = {"status": "creating", "email": email}
        save_registry(registry)
        try:
            args = ["new-site", site, "--mariadb-root-username", ROOT_USER, "--mariadb-root-password", ROOT_PASSWORD, "--admin-password", password]
            if TEMPLATE_SQL:
                args += ["--source_sql", TEMPLATE_SQL]
            else:
                for app in INSTALL_APPS:
                    args += ["--install-app", app]
            bench(*args)
            bench("--site", site, "set-admin-password", password)
            bench("--site", site, "add-system-manager", email, "--first-name", name, "--password", password)
            bench("--site", site, "enable-scheduler")
        except Exception:
            # Leave nothing half-built behind, so the next attempt can start clean.
            try:
                if site_exists(site):
                    bench("drop-site", site, "--force", "--no-backup", "--root-login", ROOT_USER, "--root-password", ROOT_PASSWORD)
            except ApiError as cleanup:
                print(f"cleanup failed: {cleanup.message}", flush=True)
            registry = load_registry()
            registry.pop(site, None)
            save_registry(registry)
            raise
        registry = load_registry()
        registry[site] = {"status": "ready", "email": email}
        save_registry(registry)
    return {"site": site, "created": True}


def set_state(site, closed):
    with LOCK:
        require_own_site(site)
        if closed:
            bench("--site", site, "set-maintenance-mode", "on")
            bench("--site", site, "disable-scheduler")
        else:
            bench("--site", site, "set-maintenance-mode", "off")
            bench("--site", site, "enable-scheduler")
    return {"site": site, "closed": closed}


def delete_site(site):
    with LOCK:
        require_own_site(site)
        if site_exists(site):
            bench("drop-site", site, "--force", "--root-login", ROOT_USER, "--root-password", ROOT_PASSWORD)
        registry = load_registry()
        registry[site] = {"status": "deleted"}
        save_registry(registry)
    return {"site": site, "deleted": True}


# ---------------------------------------------------------------- http
class Handler(BaseHTTPRequestHandler):
    server_version = "nds-provisioner"

    def log_message(self, fmt, *args):  # one short line per request, never the body
        print(f"{self.command} {self.path.split('?')[0]} -> {args[1] if len(args) > 1 else ''}", flush=True)

    def reply(self, status, payload):
        data = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def authorized(self):
        header = self.headers.get("Authorization", "")
        supplied = header[7:] if header.startswith("Bearer ") else ""
        return hmac.compare_digest(supplied.encode(), TOKEN.encode())

    def read_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length > 4096:
            raise ApiError(413, "Body too large.")
        raw = self.rfile.read(length) if length else b"{}"
        try:
            body = json.loads(raw or b"{}")
        except ValueError:
            raise ApiError(400, "Body must be JSON.")
        if not isinstance(body, dict):
            raise ApiError(400, "Body must be a JSON object.")
        return body

    def handle_request(self):
        path = self.path.split("?")[0].rstrip("/")
        if self.command == "GET" and path == "/health":
            return self.reply(200, {"status": "ok"})
        if not self.authorized():
            return self.reply(401, {"message": "Unauthorized."})
        try:
            if self.command == "POST" and path == "/sites":
                return self.reply(201, create_site(self.read_json()))
            match = re.fullmatch(r"/sites/([^/]+)(?:/(suspend|reactivate))?", path)
            if match and self.command == "POST" and match.group(2):
                return self.reply(200, set_state(match.group(1), match.group(2) == "suspend"))
            if match and self.command == "DELETE" and not match.group(2):
                return self.reply(200, delete_site(match.group(1)))
            raise ApiError(404, "Not found.")
        except ApiError as error:
            return self.reply(error.status, {"message": error.message})
        except subprocess.TimeoutExpired:
            return self.reply(504, {"message": "bench command timed out."})
        except Exception as error:  # never leak a traceback to the caller
            print(f"unexpected error: {error!r}", flush=True)
            return self.reply(500, {"message": "Unexpected error."})

    do_GET = do_POST = do_DELETE = handle_request


if __name__ == "__main__":
    print(f"nds provisioner on {BIND}:{PORT}, trial domain *.{DOMAIN}", flush=True)
    ThreadingHTTPServer((BIND, PORT), Handler).serve_forever()
