# Выпуск на сервер: образы собираются у себя, на сервер уходят готовыми

```
 ваш ПК                                                    сервер (~/app)
 ┌──────────────────────────────┐  docker save | ssh     ┌──────────────────────────────────────┐
 │ scripts/ship.sh 1.0.0         │ ─────────────────────▶ │ docker load                          │
 │  build backend + frontend     │  + deploy/ (конфиги)   │ ./deploy.sh 1.0.0                    │
 └──────────────────────────────┘                         │  nginx :80 → 301 https               │
                                                          │  nginx :443 (Let's Encrypt) → next   │
                                                          │  next → quarkus → postgres           │
                                                          └──────────────────────────────────────┘
```

Registry не нужен; исходников, JDK и Node на сервере нет. В `~/app` лежат `docker-compose.yml`, `deploy.sh`,
`init-letsencrypt.sh`, `nginx/` и `.env` с секретами.

## Что нужно

* VPS: 2 vCPU, 2–4 ГБ RAM, Ubuntu 22.04/24.04, порты 22, 80, 443 открыты.
* Docker на сервере: `curl -fsSL https://get.docker.com | sh && sudo usermod -aG docker $USER` (перелогиниться).
* Домен, A-запись которого указывает на IP сервера (бесплатно: duckdns.org).
* На ПК: Docker Desktop, bash (на Windows — Git Bash), ssh-ключ к серверу.

## Один раз

```bash
# на ПК
python scripts/admin_password.py you@example.com     # пароль -> secrets/admin-credentials.txt, строка ADMIN_ACCOUNTS
# на сервере
mkdir -p ~/app && cd ~/app && nano .env && chmod 600 .env   # по образцу deploy/.env.example
```

В `.env` сервера: `DOMAIN`, `DB_PASSWORD` (длинный случайный), `ADMIN_ACCOUNTS` (только хэши), `MEDIA_BASE_URL`.

## Каждый выпуск сайта

```bash
SERVER=user@1.2.3.4 SSH_KEY=~/.ssh/server-key ./scripts/ship.sh 1.0.0
./scripts/smoke.sh https://games.example.com
```

* Первый запуск сам получает сертификат (временный самоподписанный → nginx → certbot `--webroot` → reload),
  дальше certbot продлевает его сам.
* `deploy.sh` проверяет здоровье (`/api/v1/health`); не прошло — возвращает предыдущий тег.
  Образы последних трёх выпусков остаются на сервере.
* Новые версии **игры** выпуск сайта не требуют: это релизы GitHub (README, раздел 3).

## Откат и статус

```bash
ssh user@host 'cd ~/app && ./deploy.sh status'
ssh user@host 'cd ~/app && ./deploy.sh rollback'
```

Схема БД меняется только аддитивно (`IF NOT EXISTS`), поэтому откат образа безопасен.

## Админы

`python scripts/admin_password.py new@example.com` (добавить), `--reset <e-mail>` (новый пароль), `--remove <e-mail>` →
заменить строку `ADMIN_ACCOUNTS` в `~/app/.env` → `cd ~/app && ./deploy.sh <текущий тег>`.
Удалённый из списка теряет доступ сразу.

## Бэкап базы

```bash
ssh user@host 'cd ~/app && docker compose exec -T postgres pg_dump -U gamesite gamesite' | gzip > backup-$(date +%F).sql.gz
```
