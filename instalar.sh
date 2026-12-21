#!/usr/bin/env bash
# Wulu Software: instalação completa numa VPS Ubuntu/Debian.
#   sudo bash instalar.sh
# Pode ser executado de novo para actualizar: mantém o .env e os dados.
set -Eeuo pipefail
trap 'echo; echo "ERRO na linha $LINENO. Corrija e execute o script de novo."' ERR

APP_USER=wulu
APP_DIR=/var/www/wulu-comercial
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NGINX_FILE=/etc/nginx/sites-available/wulu

say()  { echo; echo "==> $*"; }
die()  { echo "ERRO: $*" >&2; exit 1; }
ask()  { local r=""; read -rp "$1" r || true; echo "$r"; }
yes_() { [[ "$(ask "$1 [s/N] ")" =~ ^[sS] ]]; }
as_app() { runuser -u "$APP_USER" -- env HOME="/home/$APP_USER" PM2_HOME="/home/$APP_USER/.pm2" "$@"; }
envget() { grep -E "^$1=" "$APP_DIR/.env" 2>/dev/null | head -1 | cut -d= -f2- || true; }

[[ $EUID -eq 0 ]] || die "execute com sudo: sudo bash instalar.sh"
command -v apt-get >/dev/null || die "este script é para Ubuntu ou Debian."
[[ -f "$SRC_DIR/backend/server.js" ]] || die "execute o script dentro da pasta do projecto."

# ---------- Perguntas ----------
NEW_ENV=1; [[ -f "$APP_DIR/.env" ]] && NEW_ENV=0
DOMAIN="" EMAIL="" DB_URL="" GEMINI="" PORT=""
DOMAIN="$(ask 'Domínio (ex.: wulu.ao). Vazio = aceder só pelo IP: ')"
DOMAIN="${DOMAIN#http://}"; DOMAIN="${DOMAIN#https://}"; DOMAIN="${DOMAIN%%/*}"; DOMAIN="${DOMAIN#www.}"
[[ -z "$DOMAIN" || "$DOMAIN" =~ ^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]] || die "domínio inválido: $DOMAIN"
if [[ -n "$DOMAIN" ]]; then EMAIL="$(ask 'O seu e-mail (para o certificado HTTPS; vazio = sem HTTPS): ')"; fi
if [[ $NEW_ENV -eq 1 ]]; then
  echo "Base de dados: para manter os dados actuais cole o endereço do Neon."
  DB_URL="$(ask 'DATABASE_URL (vazio = criar uma base nova nesta VPS): ')"
  GEMINI="$(ask 'Chave do Gemini (opcional, Enter para saltar): ')"
fi

# ---------- Programas ----------
say "A instalar programas"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq ca-certificates curl openssl nginx >/dev/null
node_ok() { command -v node >/dev/null && (( $(node -p 'process.versions.node.split(".")[0]') >= 20 )); }
if ! node_ok; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -qq nodejs >/dev/null
fi
node_ok || die "não foi possível instalar o Node.js 20 ou superior."
command -v npm >/dev/null || die "npm não encontrado."
command -v pm2 >/dev/null || npm install -g pm2

# ---------- Ficheiros ----------
say "A copiar o projecto para $APP_DIR"
id "$APP_USER" >/dev/null 2>&1 || useradd --create-home --shell /bin/bash "$APP_USER"
mkdir -p "$APP_DIR"
if [[ "$SRC_DIR" != "$APP_DIR" ]]; then
  tar -C "$SRC_DIR" --exclude=./node_modules --exclude=./.env --exclude=./.git -cf - . | tar -C "$APP_DIR" --no-same-owner -xf -
fi
chown -R "$APP_USER:$APP_USER" "$APP_DIR"
chmod 755 "$APP_DIR"

# ---------- Porta ----------
PORT="$(envget PORT)"
if [[ -z "$PORT" ]]; then
  PORT=3000
  while (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; do PORT=$((PORT+1)); done
fi

# ---------- Base de dados e .env ----------
ADMIN_PASS=""
if [[ $NEW_ENV -eq 1 ]]; then
  if [[ -z "$DB_URL" ]]; then
    say "A instalar e configurar o PostgreSQL"
    apt-get install -y -qq postgresql >/dev/null
    systemctl enable --now postgresql
    DB_PASS="$(openssl rand -hex 24)"
    pg() { runuser -u postgres -- psql -v ON_ERROR_STOP=1 -qtA "$@"; }
    if [[ "$(pg -c "SELECT 1 FROM pg_roles WHERE rolname='wulu'")" == 1 ]]; then ACTION=ALTER; else ACTION=CREATE; fi
    echo "$ACTION ROLE wulu LOGIN PASSWORD '$DB_PASS';" | pg
    [[ "$(pg -c "SELECT 1 FROM pg_database WHERE datname='wulu'")" == 1 ]] || runuser -u postgres -- createdb -O wulu wulu
    PG_PORT="$(pg -c 'SHOW port')"
    DB_URL="postgresql://wulu:$DB_PASS@localhost:$PG_PORT/wulu"
  fi
  ADMIN_PASS="$(openssl rand -hex 8)"
  ( umask 077; cat > "$APP_DIR/.env" <<ENV
PORT=$PORT
HOST=127.0.0.1
SITE_URL=
DATABASE_URL=$DB_URL
SESSION_SECRET=$(openssl rand -hex 32)
ADMIN_USER=admin
ADMIN_PASS=$ADMIN_PASS
GEMINI_API_KEY=$GEMINI
ENV
  )
else
  say "Já existe um .env: a manter a base de dados e as palavras-passe"
fi
if [[ -n "$DOMAIN" ]]; then
  SCHEME=http; [[ -n "$EMAIL" || -d "/etc/letsencrypt/live/$DOMAIN" ]] && SCHEME=https
  sed -i '/^SITE_URL=/d' "$APP_DIR/.env"
  echo "SITE_URL=$SCHEME://$DOMAIN" >> "$APP_DIR/.env"
fi
chown "$APP_USER:$APP_USER" "$APP_DIR/.env"; chmod 600 "$APP_DIR/.env"

# ---------- Aplicação ----------
say "A instalar dependências e a arrancar com o PM2"
cd "$APP_DIR"
as_app npm ci --omit=dev --no-audit --no-fund
as_app pm2 startOrReload ecosystem.config.js --update-env
OK=0
for _ in $(seq 1 30); do
  curl -fs "http://127.0.0.1:$PORT/health" >/dev/null 2>&1 && { OK=1; break; }
  sleep 2
done
if [[ $OK -ne 1 ]]; then
  as_app pm2 logs wulu --nostream --lines 30
  die "a aplicação não arrancou (veja os registos acima). Para corrigir: nano $APP_DIR/.env"
fi
as_app pm2 save
pm2 startup systemd -u "$APP_USER" --hp "/home/$APP_USER" >/dev/null

# ---------- Nginx ----------
say "A configurar o Nginx"
if [[ -n "$DOMAIN" ]]; then NAMES="$DOMAIN www.$DOMAIN"; DEF=""; else NAMES="_"; DEF=" default_server"; fi
if [[ -f $NGINX_FILE ]] && grep -q ssl_certificate "$NGINX_FILE"; then
  echo "Configuração com HTTPS já existe: não foi alterada."
else
  sed -e "s/listen 80;/listen 80$DEF;/" -e "s/listen \[::\]:80;/listen [::]:80$DEF;/" \
      -e "s/server_name .*;/server_name $NAMES;/" -e "s/127\.0\.0\.1:3000/127.0.0.1:$PORT/" \
      "$APP_DIR/deploy/nginx.conf" > "$NGINX_FILE"
  [[ -e /proc/net/if_inet6 ]] || sed -i "/listen \[::\]/d" "$NGINX_FILE"   # VPS sem IPv6
  ln -sf "$NGINX_FILE" /etc/nginx/sites-enabled/wulu
  [[ -n "$DOMAIN" ]] || rm -f /etc/nginx/sites-enabled/default
fi
nginx -t
systemctl enable --now nginx
systemctl reload nginx

# ---------- Firewall ----------
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then
  ufw allow 'Nginx Full'
elif yes_ "Activar a firewall (permite só SSH e o site)? Se a VPS tem outros serviços, responda N."; then
  apt-get install -y -qq ufw >/dev/null
  SSH_PORTS="$(sshd -T 2>/dev/null | awk '$1=="port"{print $2}')"
  for p in ${SSH_PORTS:-22}; do ufw allow "$p/tcp"; done
  ufw allow 'Nginx Full'
  ufw --force enable
fi

# ---------- HTTPS ----------
HTTPS_FAIL=0
if [[ -n "$EMAIL" ]]; then
  say "A obter o certificado HTTPS"
  apt-get install -y -qq certbot python3-certbot-nginx >/dev/null
  CERT=(--nginx -d "$DOMAIN" -m "$EMAIL" --agree-tos --redirect --non-interactive --keep-until-expiring --expand)
  # tenta com www; se o DNS do www não existir, só o domínio principal
  certbot "${CERT[@]}" -d "www.$DOMAIN" || certbot "${CERT[@]}" || HTTPS_FAIL=1
fi

IP="$(curl -4 -fs --max-time 8 https://api.ipify.org || hostname -I | awk '{print $1}')"
URL="http://$IP"; [[ -n "$DOMAIN" ]] && URL="$(envget SITE_URL)"
[[ $HTTPS_FAIL -eq 1 ]] && URL="http://$DOMAIN"
say "Instalação concluída"
echo "Site:    $URL"
echo "Painel:  $URL/admin/"
if [[ -n "$ADMIN_PASS" ]]; then
  echo "Utilizador: admin    Palavra-passe: $ADMIN_PASS"
  echo "(se a base de dados já tinha um administrador, continua a valer a palavra-passe antiga)"
fi
[[ $HTTPS_FAIL -eq 1 ]] && echo "ATENÇÃO: o HTTPS falhou. Confirme que o DNS de $DOMAIN aponta para $IP e execute o script de novo."
[[ $URL == http://* ]] && echo "ATENÇÃO: sem HTTPS a palavra-passe viaja sem protecção. Configure um domínio antes de usar o painel."
echo "Registos:  sudo -u $APP_USER -H pm2 logs wulu"
echo "Reiniciar: sudo -u $APP_USER -H pm2 restart wulu"
