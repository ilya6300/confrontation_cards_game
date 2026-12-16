# Развёртывание игры на HostVDS (через GitHub)

Проект полностью подготовлен для запуска на VPS (включая минимальный тариф HostVDS с 1 ГБ RAM на Ubuntu 22.04 / 24.04).
База данных **SQLite** (`data/game.db`) и игровой сервер с **WebSocket** (`/ws`) работают внутри одного процесса Node.js на порту `3000`.

---

## Шаг 1. Загрузка кода в GitHub

1. Создайте новый **приватный или публичный** репозиторий на GitHub.
2. В корне проекта на своём компьютере выполните:
   ```bash
   git init
   git add .
   git commit -m "Initial multiplayer release"
   git branch -M main
   git remote add origin https://github.com/ВАШ_ЛОГИН/ВАШ_РЕПОЗИТОРИЙ.git
   git push -u origin main
   ```
   > Файл `.gitignore` уже исключает `node_modules/`, `dist/`, `.env` и локальную базу `data/*.db`.

---

## Шаг 2. Подключение и базовая настройка HostVDS

1. Подключитесь к серверу по SSH:
   ```bash
   ssh root@IP_ВАШЕГО_СЕРВЕРА
   ```
2. Обновите пакеты и откройте порты HTTP/HTTPS/SSH (если включён UFW):
   ```bash
   apt update && apt upgrade -y
   apt install -y git curl nginx ufw
   ufw allow OpenSSH
   ufw allow 'Nginx Full'
   ufw --force enable
   ```
3. Если на сервере 1 ГБ RAM, добавьте файл подкачки (swap 1 ГБ), чтобы сборка `vite build` гарантированно не упиралась в память:
   ```bash
   fallocate -l 1G /swapfile
   chmod 600 /swapfile
   mkswap /swapfile
   swapon /swapfile
   echo '/swapfile none swap sw 0 0' >> /etc/fstab
   ```

---

## Шаг 3. Клонирование репозитория и создание `.env`

```bash
mkdir -p /var/www
cd /var/www
git clone https://github.com/ВАШ_ЛОГИН/ВАШ_РЕПОЗИТОРИЙ.git card-battle
cd card-battle
```

Сгенерируйте случайный секрет сессий и создайте `.env`:
```bash
SECRET=$(openssl rand -hex 32)
cat <<EOF > .env
PORT=3000
DB_PATH=/var/www/card-battle/data/game.db
SESSION_SECRET=${SECRET}
EOF
```

> **Автоматическая регистрация:** игроки попадают сразу в игру без логина и пароля — сервер автоматически создаёт профиль в SQLite и хранит сессию в `HttpOnly`-cookie.

> **Важно:** храните `.env` только на сервере, не добавляйте его в Git.

---

## Шаг 4. Запуск приложения (выберите один из двух способов)

### Вариант А: Напрямую через Node.js 22 + PM2 (проще и легче всего по RAM)

1. Установите Node.js 22 и инструменты сборки для `better-sqlite3`:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
   apt install -y nodejs python3 make g++
   npm install -g pm2
   ```
2. Установите зависимости, соберите клиент + сервер и запустите через PM2:
   ```bash
   cd /var/www/card-battle
   npm ci
   npm run build
   pm2 start ecosystem.config.cjs --env production
   pm2 save
   pm2 startup
   ```
   Проверьте, что сервер ответил:
   ```bash
   curl http://127.0.0.1:3000/api/health
   ```
   Ожидается ответ `{"ok":true}`.

### Вариант Б: Через Docker Compose

1. Установите Docker и Docker Compose plugin:
   ```bash
   curl -fsSL https://get.docker.com | sh
   ```
2. Соберите и запустите контейнер (база SQLite сохраняется в папке `./data` на хосте):
   ```bash
   cd /var/www/card-battle
   docker compose up -d --build
   ```

---

## Шаг 5. Настройка Nginx (чтобы работал сайт и WebSocket `/ws`)

1. Скопируйте готовый конфиг из репозитория:
   ```bash
   cp /var/www/card-battle/deploy/nginx.conf /etc/nginx/sites-available/card-battle
   ln -sf /etc/nginx/sites-available/card-battle /etc/nginx/sites-enabled/card-battle
   rm -f /etc/nginx/sites-enabled/default
   ```
2. Отредактируйте `server_name`:
   - Если у вас есть домен — замените `YOUR_DOMAIN.COM` на ваш домен (`nano /etc/nginx/sites-available/card-battle`).
   - Если пока заходите только по IP — замените `YOUR_DOMAIN.COM` на `_`.
3. Проверьте и перезапустите Nginx:
   ```bash
   nginx -t && systemctl reload nginx
   ```

### Подключение HTTPS (рекомендуется при наличии домена)

После того как A-запись домена указывает на IP HostVDS:
```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d ВАШ_ДОМЕН
```
Certbot автоматически выпустит бесплатный SSL-сертификат Let's Encrypt и переведёт WebSocket на защищённый `wss://`.

---

## Шаг 6. Как выкатывать обновления с GitHub

Когда обновите код в репозитории:

**Для Node.js + PM2:**
```bash
cd /var/www/card-battle
git pull origin main
npm ci
npm run build
pm2 restart card-battle
```

**Для Docker Compose:**
```bash
cd /var/www/card-battle
git pull origin main
docker compose up -d --build
```

База данных `data/game.db` (аккаунты, колоды, улучшения, кампания, история матчей) при обновлениях **сохраняется**.
Для резервной копии достаточно скопировать файл `data/game.db`.
