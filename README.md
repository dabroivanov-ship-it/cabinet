<p align="center">
  <img src="public/brand/logo.png" alt="VPN BRO" width="128" />
</p>

# VPN BRO Cabinet

Веб-кабинет и админка для продажи VPN-подписок в Telegram и на сайте, в паре с ботом на Remnawave 3.0+.

React + Vite + TypeScript · Telegram Login · EN/RU

| Репозиторий | Назначение |
|-------------|------------|
| [bro-bot](https://github.com/dabroivanov-ship-it/bro-bot) | Telegram-бот + Cabinet API (`:8080`) |
| **cabinet** (этот) | Фронтенд: статика в `/srv/cabinet` |

Инструкция по боту: [README bot → Установка](https://github.com/dabroivanov-ship-it/bro-bot#%D1%83%D1%81%D1%82%D0%B0%D0%BD%D0%BE%D0%B2%D0%BA%D0%B0).

---

## Возможности кабинета

- Публичный сайт и личный кабинет на одном домене
- Вход через Telegram Login / Mini App
- Покупка и продление подписок, баланс, сохранённые карты
- Гайды и база знаний (редактор в админке), FAQ на главной
- Статус серверов, тарифы с главной, рекомендуемые приложения
- Магазин роутеров и лендинги без авторизации
- Админка: пользователи, финансы, автоплатежи, контент сайта, биллинг Remnawave

Полный список возможностей бэкенда — в [README бота](https://github.com/dabroivanov-ship-it/bro-bot#%D0%B2%D0%BE%D0%B7%D0%BC%D0%BE%D0%B6%D0%BD%D0%BE%D1%81%D1%82%D0%B8).

---

## Изменения VPN BRO

Кастом поверх upstream Bedolaga Cabinet. Сайт: [vpnbro.pro](https://vpnbro.pro).

### Сайт и SEO
- Публичный маркетинг-сайт внутри кабинета (тарифы, FAQ, фичи)
- Гайды / база знаний: TipTap в админке, динамические SEO-страницы, prerender
- Переезд на **vpnbro.pro** (canonical, редиректы, placeholders в docs → `example.com`)
- `/server-status`, редактируемый FAQ, переключатели: инструкции / статус / роутеры
- Рекомендуемые приложения на главной (Incy / Happ)
- Логин: globe Three.js, логотип, анимации; Яндекс.Вебмастер

### Кабинет пользователя
- Мгновенное списание с привязанной карты при пополнении
- Иконки способов оплаты, магазин роутеров + лендинги
- Кампании: `/login?campaign=`, кликабельные ссылки
- iOS deep link «Добавить подписку»

### Админка
- Finance: балансы, автоплатежи (аналитика, списание, отвязка карт)
- Налоги (NaloGO / чеки), MulenPay VAT
- Хаб Remnawave + биллинг серверов (оплаты, просрочки, USD)
- Реферальная сеть: компании, участники
- История пополнений пользователя (в т.ч. лендинги)
- Site Content: гайды / knowledge base
- Тикеты по WebSocket

### Брендинг / chore
- `VPN BRO Cabinet`, localStorage `vpnbro_` (миграция с `bedolaga_`)
- Лого в README; без upstream CONTRIBUTING / LICENSE / SECURITY
- Rate limit статуса серверов; меньше шума клиентских ошибок в аналитике
- Безлимит трафика в карточке пользователя при лимите `0`

Подробнее — в [`CHANGELOG.md`](CHANGELOG.md).

---

## Требования

- Запущенный бот в Docker (`remnawave_bot`, порт `8080`)
- В `.env` бота: `CABINET_ENABLED=true`, `CABINET_URL`, `CABINET_JWT_SECRET`, `CABINET_ALLOWED_ORIGINS`
- Node.js 18+ (для сборки фронта)
- Обратный прокси с SSL (Caddy / Nginx)
- Ваш домен в BotFather → **Bot Settings → Domain**

---

## Архитектура

```
Браузер
   │
   ▼
Caddy / Nginx  (https://example.com)
   │
   ├─ /api/*  ──►  localhost:8080  или  remnawave_bot:8080  (Cabinet API, префикс /api снимается)
   │
   └─ /*      ──►  /srv/cabinet/   (index.html, JS, CSS — результат npm run build)
```

Фронтенд — только статические файлы. API всегда идёт через бота.

---

## Установка

### Шаг 1. Бэкенд-бот

См. [установку бота](https://github.com/dabroivanov-ship-it/bro-bot#%D1%83%D1%81%D1%82%D0%B0%D0%BD%D0%BE%D0%B2%D0%BA%D0%B0). Минимум в `.env` бота:

```env
CABINET_ENABLED=true
CABINET_URL=https://example.com
CABINET_JWT_SECRET=<openssl rand -hex 32>
CABINET_ALLOWED_ORIGINS=https://example.com
```

```bash
docker compose up -d --build
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8080/health
```

### Шаг 2. Сборка фронтенда

```bash
cd /root
git clone https://github.com/dabroivanov-ship-it/cabinet.git cabinet
cd cabinet
cp .env.example .env
```

`.env` фронта (вшивается при `npm run build`):

```env
VITE_API_URL=/api
VITE_TELEGRAM_BOT_USERNAME=your_bot_username
VITE_APP_NAME=VPN BRO
VITE_APP_LOGO=V
```

Сборка и выкладка:

```bash
npm install
npm run build

sudo mkdir -p /srv/cabinet
sudo rm -rf /srv/cabinet/*
sudo cp -r dist/* /srv/cabinet/
sudo chown -R www-data:www-data /srv/cabinet
```

### Шаг 3. Обратный прокси

#### Caddy (прокси на хосте, бот на `localhost:8080`)

```caddyfile
https://example.com {
    encode gzip zstd

    handle /api/* {
        uri strip_prefix /api
        reverse_proxy localhost:8080
    }

    handle {
        root * /srv/cabinet
        try_files {path} {path}.html /index.html
        file_server

        @static path *.js *.css *.woff *.woff2 *.ttf *.ico *.png *.jpg *.jpeg *.svg *.webp *.gif
        header @static Cache-Control "public, max-age=31536000, immutable"

        @html path *.html /
        header @html Cache-Control "no-cache, must-revalidate"
    }
}
```

#### Caddy (прокси в Docker-сети бота)

```caddyfile
handle /api/* {
    uri strip_prefix /api
    reverse_proxy remnawave_bot:8080
}
```

#### Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name example.com;

    ssl_certificate     /path/to/fullchain.pem;
    ssl_certificate_key /path/to/privkey.pem;

    root /srv/cabinet;
    index index.html;

    location /api/ {
        rewrite ^/api/(.*) /$1 break;
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location ~* \.(js|css|woff2?|ttf|ico|png|jpe?g|svg|webp|gif)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location / {
        try_files $uri /index.html;
        add_header Cache-Control "no-cache, must-revalidate";
    }
}
```

Перезагрузка прокси:

```bash
# Caddy
caddy reload --config /etc/caddy/Caddyfile
# или
docker exec <caddy> caddy reload --config /etc/caddy/Caddyfile

# Nginx
nginx -s reload
```

### Шаг 4. BotFather

В [@BotFather](https://t.me/BotFather) → ваш бот → **Bot Settings → Domain**:

```
example.com
```

(без `https://`).

### Шаг 5. Проверка

1. `https://example.com` — открывается кабинет  
2. Вход через Telegram — работает  
3. `https://example.com/api/cabinet/...` — JSON, не HTML  
4. `docker compose ps` в папке бота — контейнер бота healthy  

---

## Обновление

**Бот:**

```bash
cd /root/bro-bot
git pull origin main
docker compose up -d --build bot
```

**Фронт:**

```bash
cd /root/cabinet
git pull origin main
npm run build
sudo rm -rf /srv/cabinet/*
sudo cp -r dist/* /srv/cabinet/
sudo chown -R www-data:www-data /srv/cabinet
```

После смены `VITE_*` в `.env` обязательна пересборка (`npm run build`).

---

## Разработка локально

```bash
git clone https://github.com/dabroivanov-ship-it/cabinet.git
cd cabinet
npm install
cp .env.example .env
npm run dev
```

Dev-сервер: `http://localhost:5173`, `/api` проксируется на `localhost:8080` (бот должен быть запущен).

---

## Переменные окружения

### Фронт (build-time, `.env`)

| Переменная | Описание | Пример |
|------------|----------|--------|
| `VITE_API_URL` | Путь к API в браузере | `/api` |
| `VITE_TELEGRAM_BOT_USERNAME` | Username бота без `@` | `your_bot_username` |
| `VITE_APP_NAME` | Название в шапке | `VPN BRO` |
| `VITE_APP_LOGO` | 1–2 символа в логотипе | `V` |

### Бот (runtime, `.env` бота)

| Переменная | Описание |
|------------|----------|
| `CABINET_ENABLED` | Включить Cabinet API |
| `CABINET_URL` | `https://example.com` |
| `CABINET_JWT_SECRET` | Секрет JWT (`openssl rand -hex 32`) |
| `CABINET_ALLOWED_ORIGINS` | `https://example.com` |

---

## Устранение проблем

| Симптом | Решение |
|---------|---------|
| CORS в консоли | Добавить домен в `CABINET_ALLOWED_ORIGINS`, перезапустить бота |
| API отдаёт HTML | В прокси блок `/api/*` должен быть **выше** статики |
| 502 на `/api` | `docker compose ps`, бот на `:8080`, `curl localhost:8080/health` |
| Telegram Login не работает | Ваш домен в BotFather, `VITE_TELEGRAM_BOT_USERNAME` без `@` |
| Белый экран | SPA fallback: `try_files ... /index.html` |

---

## Структура проекта

```
cabinet/
├── src/           # React-приложение
├── public/
├── dist/          # после npm run build → копировать в /srv/cabinet
├── .env.example
├── Dockerfile
└── docker-compose.yml
```

---

## 💬 Сообщество

- Вопросы и обсуждения — [@dima_dabro](https://t.me/dima_dabro)
- Группа — [@broremnawave](https://t.me/broremnawave)
- Тестирование — [vpnbro.pro](https://vpnbro.pro)
