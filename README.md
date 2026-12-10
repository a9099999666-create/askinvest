# МОССТОЛИЦА

Независимая копия AskInvest для компании МОССТОЛИЦА. Ветка `cursor/mosstolica-0aea` — рабочая копия продукта. **Не сливать в `main`:** `main` остаётся сайтом АСКИНВЕСТ.

- Компания: МОССТОЛИЦА
- Домен: [mosstolica.ru](https://mosstolica.ru)
- Слоган: будущее создается в настоящем
- Знак: золотой S-mark (`/brand/mosstolica-logo.webp`), чёрный + тёплое золото/кремовый
- Услуги и объекты — те же, что у AskInvest; визуальный язык свой (без thinker-film и cyan/red)

Исходник: [a9099999666-create/askinvest](https://github.com/a9099999666-create/askinvest). Отдельного GitHub-репозитория под МОССТОЛИЦА нет; как вынести копию в новый репозиторий — в конце этого файла.

Стек: Next.js (App Router) + TypeScript, PostgreSQL + Drizzle. Фото и документы хранятся в Postgres (или в S3, если задан). Очередь автоответов обрабатывается вместе с веб-запросом; локально можно поднять отдельный worker.

## Vercel (отдельный проект)

Не переключайте Production Branch AskInvest на эту ветку: тогда на `askinvest.vercel.app` уедет ребренд и общая база.

Чтобы МОССТОЛИЦА жила отдельно:

1. В том же аккаунте Vercel импортируйте этот репозиторий **ещё раз** как новый проект (например `mosstolica`).
2. Production Branch — `cursor/mosstolica-0aea` (или ветка нового репозитория после выноса).
3. Environment Variables: **своя** `DATABASE_URL` (отдельная база Neon, не AskInvest) и свой `SESSION_SECRET`.
4. Остальные секреты (владелец, каналы) — тоже свои, см. `.env.example`.

Пока отдельного Vercel-проекта нет, превью этой ветки в проекте AskInvest не использовать как прод: оно смотрит в ту же `DATABASE_URL`.

## Быстрый старт

```bash
# PostgreSQL должен быть доступен по DATABASE_URL (база mosstolica, не askinvest)
cp .env.example .env
# заполните DATABASE_URL, SESSION_SECRET, OWNER_EMAIL, OWNER_PASSWORD
npm install
npm run db:migrate
npm run seed:owner
# опционально демо-контент (только локально):
ALLOW_DEMO_SEED=true npm run seed:demo

# терминал 1
npm run dev
# терминал 2
npm run worker
```

Учётные данные владельца задаются только через `OWNER_EMAIL` / `OWNER_PASSWORD` в окружении (в код не вшиваются).

Приёмка: задайте те же переменные и выполните `npm run acceptance` при запущенных `dev` + `worker`.

## Маршруты

**Публичные:** `/`, `/services`, `/services/[slug]`, `/properties`, `/properties/[slug]`, `/contacts`

**Кабинет:** `/cabinet/login`, `/cabinet/properties`, `/cabinet/services`, редакторы, `/cabinet/leads`, `/cabinet/inbox`, `/cabinet/contacts`, `/cabinet/campaigns`, `/cabinet/staff`, `/cabinet/settings`

**API каналов:**  
`POST /api/channels/{telegram|max|whatsapp|test}/webhook` (подпись обязательна)  
`GET /api/channels/test/start?code=MARKER` — только при `ENABLE_TEST_CHANNEL=true` (в production ещё `TEST_CHANNEL_SECRET`)

## Каналы

Без credentials канала форма сообщит, что канал недоступен. Локально можно включить тестовый адаптер (`ENABLE_TEST_CHANNEL=true`). Статус — `/cabinet/settings`.

| Канал | Переменные | Вебхук |
|---|---|---|
| Telegram | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET` | `POST /api/channels/telegram/webhook` (+ secret header) |
| MAX | `MAX_BOT_TOKEN`, `MAX_BOT_LINK`, `MAX_WEBHOOK_SECRET` | `POST /api/channels/max/webhook` |
| WhatsApp | `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_NUMBER`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` | verify `GET` + `POST /api/channels/whatsapp/webhook` |
| Test | `ENABLE_TEST_CHANNEL`, `TEST_CHANNEL_SECRET` | только для локальной проверки |

Перед боем сверьте актуальные требования провайдера, правила исходящих и шаблоны согласий. Боевые массовые рассылки в разработке не запускаются.

## Резервное копирование

```bash
pg_dump "$DATABASE_URL" > backup.sql
# восстановление
psql "$DATABASE_URL" < backup.sql
```

## Скрипты

| Команда | Назначение |
|---|---|
| `npm run dev` | веб |
| `npm run worker` | очередь автоответов и рассылок |
| `npm run db:migrate` | миграции |
| `npm run seed:owner` | первый владелец (из env) |
| `npm run seed:demo` | демо (только с `ALLOW_DEMO_SEED=true`) |
| `npm run acceptance` | локальная приёмка API |
| `npm run build` | production-сборка + migrate |

## Вынести в отдельный репозиторий

Когда появится пустой GitHub-репозиторий (например `a9099999666-create/mosstolica`):

```bash
git clone -b cursor/mosstolica-0aea https://github.com/a9099999666-create/askinvest.git mosstolica
cd mosstolica
git remote rename origin askinvest
git remote add origin https://github.com/a9099999666-create/mosstolica.git
git push -u origin cursor/mosstolica-0aea:main
```

После этого подключите новый репозиторий к отдельному проекту Vercel с собственной `DATABASE_URL`.
