#!/usr/bin/env bash
# Publica o site com um endereço https do ngrok. Execute depois do instalar.sh:
#   sudo bash ngrok.sh            (ou: sudo bash ngrok.sh parar)
set -Eeuo pipefail
trap 'echo "ERRO na linha $LINENO."' ERR

APP_USER=wulu
ENV_FILE=/var/www/wulu-comercial/.env
die() { echo "ERRO: $*" >&2; exit 1; }
as_app() { runuser -u "$APP_USER" -- env HOME="/home/$APP_USER" PM2_HOME="/home/$APP_USER/.pm2" "$@"; }

[[ $EUID -eq 0 ]] || die "execute com sudo: sudo bash ngrok.sh"
[[ -f $ENV_FILE ]] || die "execute primeiro: sudo bash instalar.sh"
PM2="$(command -v pm2)" || die "PM2 não encontrado. Execute o instalar.sh."
cd "/home/$APP_USER"

if [[ "${1:-}" == parar ]]; then
  as_app "$PM2" delete wulu-ngrok || true
  as_app "$PM2" save --force
  echo "Túnel parado."; exit 0
fi

if ! command -v ngrok >/dev/null; then
  echo "==> A instalar o ngrok"
  curl -fsSL https://ngrok-agent.s3.amazonaws.com/ngrok.asc -o /etc/apt/trusted.gpg.d/ngrok.asc
  echo "deb https://ngrok-agent.s3.amazonaws.com bookworm main" > /etc/apt/sources.list.d/ngrok.list
  apt-get update -qq
  apt-get install -y -qq ngrok >/dev/null
fi
NGROK="$(command -v ngrok)"

if ! grep -qs authtoken "/home/$APP_USER/.config/ngrok/ngrok.yml"; then
  echo "Copie o seu token em https://dashboard.ngrok.com/get-started/your-authtoken"
  read -rsp "Token do ngrok (não aparece no ecrã): " TOKEN; echo
  [[ -n $TOKEN ]] || die "token vazio."
  as_app "$NGROK" config add-authtoken "$TOKEN"
fi

PORT="$(grep -E '^PORT=' "$ENV_FILE" | cut -d= -f2)"; PORT="${PORT:-3000}"
curl -fs "http://127.0.0.1:$PORT/health" >/dev/null || die "a aplicação não responde na porta $PORT."

echo "==> A abrir o túnel"
as_app "$PM2" delete wulu-ngrok >/dev/null 2>&1 || true
as_app "$PM2" start "$NGROK" --name wulu-ngrok --interpreter none -- http "127.0.0.1:$PORT" --log stdout

URL=""
for _ in $(seq 1 20); do
  sleep 2
  URL="$(as_app "$PM2" logs wulu-ngrok --nostream --raw --lines 40 2>/dev/null | grep 'started tunnel' | grep -oE 'url=https://[^ ]+' | tail -1 | cut -d= -f2)" || true
  [[ -n $URL ]] && break
done
if [[ -z $URL ]]; then
  as_app "$PM2" logs wulu-ngrok --nostream --lines 20
  as_app "$PM2" delete wulu-ngrok >/dev/null 2>&1 || true
  die "o ngrok não abriu o túnel (veja os registos acima)."
fi
as_app "$PM2" save

sed -i '/^SITE_URL=/d' "$ENV_FILE"; echo "SITE_URL=$URL" >> "$ENV_FILE"
as_app "$PM2" restart wulu >/dev/null

echo
echo "Site:    $URL"
echo "Painel:  $URL/admin/"
