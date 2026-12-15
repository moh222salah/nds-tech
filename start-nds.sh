cat > ~/start-nds.sh <<'EOF'
#!/bin/bash
PROJECT_DIR="$HOME/nds-tech"
API_LOCAL="http://127.0.0.1:8000/api/v1/auth/login"
API_PUBLIC="https://nds-api.tail05acb8.ts.net/api/v1/auth/login"
code() { curl -s -o /dev/null -m 4 -w "%{http_code}" -X POST -H "Accept: application/json" "$1"; }

# 1) Docker
docker info >/dev/null 2>&1 || { sudo service docker start >/dev/null 2>&1; sleep 3; }

# 2) API + Postgres + scheduler
[ "$(code $API_LOCAL)" = "422" ] || {
  docker compose --env-file "$PROJECT_DIR/.env" -f "$PROJECT_DIR/infra/docker-compose.yml" up -d postgres api scheduler >/dev/null 2>&1
  for i in $(seq 1 20); do [ "$(code $API_LOCAL)" = "422" ] && break; sleep 2; done
}

# 3) Tailscale + Funnel
tailscale status >/dev/null 2>&1 || sudo tailscale up
tailscale funnel status 2>/dev/null | grep -q "Funnel on" || sudo tailscale funnel --bg 8000 >/dev/null 2>&1

# 4) فحص
[ "$(code $API_LOCAL)" = "422" ] && echo "✅ API محلي" || echo "❌ API محلي لا يعمل"
[ "$(code $API_PUBLIC)" = "422" ] && echo "✅ API عام (Vercel يصل له)" || echo "❌ Funnel لا يعمل"
EOF
chmod +x ~/start-nds.sh
rm -f ~/.env.vercel ~/.env.local
