# Wulu Software

Site público + painel de administração para publicar **artigos, notícias e actualizações** e gerir **serviços com preço** (em Kz). Recebe os **pedidos de orçamento** feitos no site e inclui um **gerador de artigos com IA (Gemini)** no painel.

Um só servidor Node.js + Express serve o site, o painel (`/admin/`) e a API. Base de dados Postgres. Corre numa VPS com PM2 e Nginx.
As imagens de capa são links (não há upload).

## Estrutura

```
wulu-comercial/
├── backend/
│   ├── server.js             ponto de entrada
│   └── src/
│       ├── config.js         variáveis de ambiente
│       ├── db.js             ligação ao Neon e criação das tabelas
│       ├── auth.js           palavras-passe, sessões e protecção de rotas
│       ├── bootstrap.js      1.ª execução: cria o administrador e os artigos iniciais
│       ├── app.js            monta o Express
│       └── routes/           public · session · posts · services · quotes · ai
├── frontend/
│   ├── site/                 site público (servido pelo backend em /)
│   └── admin/                painel (servido pelo backend em /admin/)
├── deploy/nginx.conf
├── ecosystem.config.js · .env.example
```

## Instalação automática (Ubuntu/Debian)
```bash
unzip wulu-software-vps.zip && cd wulu-comercial
sudo bash instalar.sh
```
Para actualizar, envie o zip novo e repita. O `.env` e os dados mantêm-se. A aplicação corre com o utilizador `wulu`, por isso use `sudo -u wulu -H pm2 ...`.

## Instalação manual (alternativa)

### 1. Programas
Node.js 20 ou superior (confirme com `node -v`), depois:
```bash
sudo apt update && sudo apt install -y nginx
sudo npm install -g pm2
```

### 2. Base de dados
**Neon:** use a mesma *connection string* de antes; os dados mantêm-se.
**Ou Postgres na VPS** (base nova e vazia):
```bash
sudo apt install -y postgresql
sudo -u postgres psql -c "CREATE USER wulu WITH PASSWORD 'PALAVRA-PASSE';"
sudo -u postgres createdb -O wulu wulu
```
Use só letras e números na palavra-passe. As tabelas criam-se sozinhas.

### 3. Projecto
Copie a pasta para `/var/www/wulu-comercial` e:
```bash
cd /var/www/wulu-comercial
npm ci --omit=dev
cp .env.example .env
nano .env              # DATABASE_URL, SESSION_SECRET, ADMIN_PASS, SITE_URL
chmod 600 .env
npm run pm2:start
pm2 logs wulu --lines 30
curl http://127.0.0.1:3000/health     # deve responder {"ok":true}
pm2 save
pm2 startup            # execute o comando que ele mostrar (arranca após reiniciar a VPS)
```

### 4. Nginx e HTTPS
Aponte o registo DNS (A) do domínio para o IP da VPS. Troque `seudominio.ao` no ficheiro e:
```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/wulu
sudo nano /etc/nginx/sites-available/wulu
sudo ln -s /etc/nginx/sites-available/wulu /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d seudominio.ao -d www.seudominio.ao
```
Se usar firewall: `sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable`.

### Actualizar
Substitua os ficheiros (sem apagar o `.env`) e execute `npm ci --omit=dev && npm run pm2:start`.

## Orçamentos no painel
O formulário do site envia o pedido para a base de dados. No painel, o separador **Orçamentos** mostra os pedidos (os novos aparecem com um contador), com botões para responder por **WhatsApp** ou e-mail, mudar o estado (Novo / Contactado / Concluído) e apagar. Há protecção contra robôs (campo escondido) e um limite de 5 pedidos por hora por visitante.

## Gerar artigos com IA (Gemini)
No painel: **Nova publicação** → caixa *Gerar texto com IA* → escreva o tema (e notas, se quiser) → **Gerar com IA**. Preenche título, tema, resumo e texto; fica como rascunho. **Leia e corrija sempre antes de publicar**: a IA pode errar. Limite de 15 gerações por hora. A chave fica só no servidor.
- Modelo: `GEMINI_MODEL` (por omissão `gemini-4-hydrogen`). Se esse modelo não existir ou estiver indisponível, tenta `GEMINI_FALLBACK` (`gemini-3.6-flash`). Os nomes dos modelos mudam: confirme em aistudio.google.com e ajuste a variável se precisar.
- No plano gratuito do Gemini, a Google pode usar o que envia para melhorar os produtos dela: envie só temas, nunca dados de clientes.

## Correr no computador
1. Node.js 20 ou superior; copie `.env.example` para `.env` e preencha `DATABASE_URL` (deixe `SITE_URL` vazio).
2. `npm install` e `npm start`. Painel: `http://localhost:3000/admin/` · Site: `http://localhost:3000/`

## Segurança
Palavras-passe com scrypt, sessão em cookie HttpOnly + SameSite=Strict, limite de tentativas de login, texto das publicações inserido sempre como texto (sem HTML), links de imagem só `http(s)`. A API pública é só de leitura. A chave da IA nunca vai para o navegador. Os pedidos de orçamento só são visíveis no painel (com sessão).
