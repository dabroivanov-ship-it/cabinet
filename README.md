<p align="center">
  <img src="public/brand/logo.png" alt="VPN BRO" width="132" />
</p>

<h1 align="center">VPN BRO Cabinet</h1>

<p align="center">
  <b>Сайт, личный кабинет и админ-панель для VPN-сервиса в связке с ботом на Remnawave</b><br/>
  Публичный лендинг, гайды, оплата, подписки и управление сервисом — в одном интерфейсе
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=061a23" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Telegram_Login-ready-2CA5E0?style=for-the-badge&logo=telegram&logoColor=white" alt="Telegram Login" />
  <img src="https://img.shields.io/badge/EN%20%2F%20RU-i18n-34D399?style=for-the-badge" alt="EN / RU" />
</p>

<p align="center">
  <a href="https://vpnbro.pro"><b>🌐 Сайт</b></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/dabroivanov-ship-it/Remnawave-bro-bot"><b>🤖 Бот и API</b></a>
  &nbsp;·&nbsp;
  <a href="https://t.me/broremnawave"><b>💬 Сообщество</b></a>
  &nbsp;·&nbsp;
  <a href="CHANGELOG.md"><b>📜 Changelog</b></a>
</p>

---

> **VPN BRO Cabinet** — статический SPA-фронтенд, который работает в паре с **Remnawave-bro-bot**. Публичный сайт и личный кабинет живут на одном домене, а все данные получают через Cabinet API бота.

## 📦 Репозитории

| Репозиторий | Назначение |
| :--- | :--- |
| [Remnawave-bro-bot](https://github.com/dabroivanov-ship-it/Remnawave-bro-bot) | Telegram-бот + Cabinet API (`:8080`) |
| **cabinet** <sub>(этот)</sub> | Фронтенд: сайт, кабинет и админка · статика в `/srv/cabinet` |

Инструкция по боту: [README бота → Установка](https://github.com/dabroivanov-ship-it/Remnawave-bro-bot#-установка).

---

## ✨ Возможности кабинета

- 🌍 **Публичный сайт и личный кабинет** на одном домене
- 🔐 **Вход через Telegram Login / Mini App**, а также email и OAuth-провайдеры
- 💳 **Покупка и продление подписок**, баланс, сохранённые карты, автоплатежи
- 📚 **Гайды и база знаний** с редактором в админке, FAQ на главной
- 📡 **Статус серверов**, тарифы с главной, рекомендуемые приложения (Incy / Happ)
- 📦 **Магазин роутеров** и лендинги без авторизации
- 🛠 **Админка**: пользователи, финансы, автоплатежи, контент сайта, биллинг Remnawave
- 🎨 **Современный тёмный интерфейс**, адаптив под мобильные и Telegram Mini App

Полный список возможностей бэкенда — в [README бота](https://github.com/dabroivanov-ship-it/Remnawave-bro-bot#-возможности).

---

## 🧩 Изменения VPN BRO

Кастом поверх upstream **Bedolaga Cabinet**.

- **Сайт и SEO** — маркетинг-лендинг внутри кабинета (тарифы, FAQ, фичи), гайды с TipTap-редактором и динамическими SEO-страницами + prerender, переезд на `vpnbro.pro`, `/server-status`, переключатели разделов (инструкции / статус / роутеры), рекомендуемые приложения на главной, Яндекс.Вебмастер.
- **Логин** — лёгкая анимированная планета на Canvas 2D в качестве фона, центрированная форма, вкладки «Вход / Регистрация» с плавными переходами.
- **Кабинет пользователя** — мгновенное списание с привязанной карты при пополнении, иконки способов оплаты, магазин роутеров и лендинги, кампании `/login?campaign=`, iOS deep link «Добавить подписку».
- **Админка** — финансы и автоплатежи (аналитика, списание, отвязка карт), налоги NaloGO / чеки, MulenPay VAT, хаб Remnawave и биллинг серверов, реферальная сеть, история пополнений, Site Content, тикеты по WebSocket.
- **Прочее** — брендинг `VPN BRO Cabinet` (localStorage `vpnbro_` с миграцией), rate limit статуса серверов, безлимит трафика при лимите `0`.

История по датам — в [`CHANGELOG.md`](CHANGELOG.md).

---

## 🧱 Архитектура

```mermaid
flowchart LR
    A[🌐 Браузер] --> B[Caddy / Nginx<br/>https://example.com]
    B -->|/api/*| C[🤖 Remnawave Bot<br/>:8080 Cabinet API]
    B -->|/*| D[📁 /srv/cabinet<br/>index.html · JS · CSS]
```

Фронтенд — только статические файлы. API всегда идёт через бота.

---

## 🛠 Требования

- Запущенный бот в Docker (`remnawave_bot`, порт `8080`)
- В `.env` бота: `CABINET_ENABLED=true`, `CABINET_URL`, `CABINET_JWT_SECRET`, `CABINET_ALLOWED_ORIGINS`
- **Node.js 18+** для сборки фронта
- Обратный прокси с SSL (**Caddy** / **Nginx**)
- Домен в BotFather → **Bot Settings → Domain**

---

## 🚀 Установка

### Шаг 1. Бэкенд-бот

См. [установку бота](https://github.com/dabroivanov-ship-it/Remnawave-bro-bot#-установка). Минимум в `.env` бота:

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

<details>
<summary><b>Caddy — прокси на хосте, бот на <code>localhost:8080</code></b></summary>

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

</details>

<details>
<summary><b>Caddy — прокси в Docker-сети бота</b></summary>

```caddyfile
handle /api/* {
    uri strip_prefix /api
    reverse_proxy remnawave_bot:8080
}
```

</details>

<details>
<summary><b>Nginx</b></summary>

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

</details>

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

```text
example.com
```

> Без `https://`.

### Шаг 5. Проверка

| Проверка | Ожидаемый результат |
| :--- | :--- |
| `https://example.com` | Открывается кабинет |
| Вход через Telegram | Успешная авторизация |
| `https://example.com/api/cabinet/...` | JSON, не HTML |
| `docker compose ps` в папке бота | Контейнер бота healthy |

---

## 🔄 Обновление

**Бот:**

```bash
cd /root/remnawave-bro-bot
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

> После смены `VITE_*` в `.env` обязательна пересборка (`npm run build`).

---

## 💻 Разработка локально

```bash
git clone https://github.com/dabroivanov-ship-it/cabinet.git
cd cabinet
npm install
cp .env.example .env
npm run dev
```

Dev-сервер: `http://localhost:5173` · `/api` проксируется на `localhost:8080` (бот должен быть запущен).

---

## ⚙️ Переменные окружения

### Фронт (build-time, `.env`)

| Переменная | Описание | Пример |
| :--- | :--- | :--- |
| `VITE_API_URL` | Путь к API в браузере | `/api` |
| `VITE_TELEGRAM_BOT_USERNAME` | Username бота без `@` | `your_bot_username` |
| `VITE_APP_NAME` | Название в шапке | `VPN BRO` |
| `VITE_APP_LOGO` | 1–2 символа в логотипе | `V` |

### Бот (runtime, `.env` бота)

| Переменная | Описание |
| :--- | :--- |
| `CABINET_ENABLED` | Включить Cabinet API |
| `CABINET_URL` | Публичный URL кабинета |
| `CABINET_JWT_SECRET` | Секрет JWT (`openssl rand -hex 32`) |
| `CABINET_ALLOWED_ORIGINS` | CORS — домен кабинета |

---

## 🩺 Устранение проблем

| Симптом | Решение |
| :--- | :--- |
| CORS в консоли | Добавить домен в `CABINET_ALLOWED_ORIGINS`, перезапустить бота |
| API отдаёт HTML | Блок `/api/*` в прокси должен быть **выше** статики |
| 502 на `/api` | `docker compose ps`, проверить бота на `:8080`, `curl localhost:8080/health` |
| Telegram Login не работает | Указать домен в BotFather, `VITE_TELEGRAM_BOT_USERNAME` без `@` |
| Белый экран | SPA fallback: `try_files ... /index.html` |

---

## 📁 Структура проекта

```text
cabinet/
├── src/                 # React + TypeScript приложение
│   ├── pages/           # страницы сайта, кабинета и админки
│   ├── components/      # UI-компоненты
│   ├── api/             # клиенты Cabinet API
│   ├── locales/         # ru / en / zh / fa
│   └── styles/          # глобальные стили
├── public/              # статические файлы
├── scripts/             # prerender маркетинг-страниц
├── dist/                # результат npm run build → в /srv/cabinet
├── Dockerfile
└── docker-compose.yml
```

---

## 💬 Сообщество

- **Telegram-группа:** [@broremnawave](https://t.me/broremnawave)
- **Тестовый сайт:** [vpnbro.pro](https://vpnbro.pro)

<p align="center">
  <sub>VPN BRO · Интернет без границ</sub>
</p>
