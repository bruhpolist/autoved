# Фактическая архитектура

> Обновление 2026-11-04: CRM реализована. Актуальная архитектура описана в [crm-implementation.md](crm-implementation.md): защищённые Next routes, единый PostgreSQL inventory, async public loaders, draft/published snapshots, pg media, leads после Telegram, общие preview-компоненты. Текст ниже — исторический аудит **до** интеграции, включая отсутствующие тогда таблицы/auth и старые пути app/.

## Исторический аудит до интеграции

Срез исходников на 2026-11-04. Это аудит локального checkout, а не инфраструктурная проверка production.

## Стек и организация

- `package.json`: Next.js 16.3.8, React/React DOM 19.2.8, TypeScript strict, Tailwind CSS 4, `pg` 8.x, `server-only`. ORM, auth-библиотеки и готовой UI-библиотеки нет.
- `app/`: App Router, Server Components для `/select`, `/compare`, `/cars/[id]`; интерактивные страницы `/`, `/cars`, `/import`, `/sell` — client components. API — Route Handlers.
- `components/`: публичные карточки, decision-page секции, LeadModal, SearchCombobox, CustomSelect, Header/Footer. Сложного готового admin-shell нет.
- `lib/domain/`: типы и чистая логика vehicles, selection, comparison, calculators, sell, valuation, offers, market, leads. Исключение: `comparison/compare.ts` напрямую импортирует синхронный vehicle repository — важный участок будущего разделения загрузки и расчётов.
- `lib/server/`: Telegram pipeline, ручная runtime-валидация, market orchestration/providers и PostgreSQL repository, security helpers.
- `db/migrations/001_market_store.sql`: только рыночные наблюдения, история цен и ingestion batches. `scripts/migrate-market-store.mjs` читает **конкретно 001**, не всю папку миграций. Реестра применённых миграций нет.
- `crm/`: отдельный React 19 / Vite 8 / Tailwind 4 / lucide-react прототип. Он не подключён к App Router. Его зависимости не установлены в корневом package.json; `vite.config.ts` импортирует отсутствующий `.figma/make/site.json`. Подсказка crm/AGENTS.md о работающем Figma-сервере описывает исходную среду, не гарантирует локальный сервер.

## Как движутся данные сейчас

```text
lib/cars.ts stockCars --------------------> главная, самостоятельная разметка карточек
lib/data/vehicles.ts demoVehicles --------> vehicles/repository.ts
                                          -> каталог, detail, select, compare
lib/cars.ts deliveredCars/blogPosts ------> блоки главной (отдельной CMS нет)
таксономия JSON + public chunks ----------> формы import/sell
LeadModal -> POST /api/leads -> validation -> submitLead -> Telegram
legacy POST /api/leads/import ------------> тот же submitLead
sell -> POST /api/market/valuation -> provider/cache -> оценка -> offer readiness
POST /api/market/observations (bearer) ----> PostgreSQL market store
```

Каталог — статический демонстрационный инвентарь, не запись в БД. Главная использует вторую статическую модель с пересекающимися ID. Заявки получают UUID и время, но не сохраняются; логируются только технические атрибуты отправки. Telegram — канал доставки, не доступный CRM-репозиторий. Из локального кода нельзя восстановить историю старых заявок из чата.

## Сервисы и окружение

- `DATABASE_URL` выбирает PostgreSQL для market repository. Без него development использует in-memory repository, production — unavailable, а не демо-оценку.
- Kufar за `MARKET_KUFAR_ENABLED`, provider registry и лимитами; JSON feed/import scripts. Внешние объявления — аналоги для оценки, не собственный товарный каталог.
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, timeout — только серверные. `E2E_LEAD_DELIVERY=success` запрещён в production и используется тестами без Telegram.
- `NEXT_PUBLIC_SITE_URL` задаёт metadata base, robots и sitemap. Import FX snapshots, логистика и сервисная экономика находятся в `lib/domain/calculators/import.ts`; ownership-константы — в `ownership.ts`. Утверждённая автоматическая offer policy отсутствует (`getDefaultOfferPolicy()` возвращает undefined).
- Полный существующий перечень env-переменных — раздел 6 `PROJECT_TECHNICAL_DOCS.md`. Аудит не читал значения `.env.local`, не проверял внешние учётные записи и не обращался к БД.

## Безопасность и сохранение

Нет пользователей, сессий, ролей, login, auth middleware/proxy или защищённого admin DAL. Bearer-token ingestion API не является аутентификацией сотрудников. Dev pages/API возвращают 404 в production.

Публичные заявки: лимит 64 000 байт, honeypot, ручная проверка snapshot/contact, rate limit. Основной endpoint поддерживает idempotency-key; legacy import endpoint — нет. Rate limit и idempotency хранятся в process-local Map, не переживают рестарт и не координируют несколько инстансов. Telegram fetch с таймаутом и ограничением размера сообщения, без durable outbox.

Security headers в `next.config.ts`: nosniff, referrer policy, X-Frame-Options DENY, permissions policy. Файловых upload API и объектного хранилища нет. Фотографии — HTTPS URL, `next/image` разрешает images.unsplash.com. Есть общий placeholder `VehicleImage`; это не безопасный upload pipeline.

## UI, сборка, тестирование

`app/globals.css`: sand #f4f1eb, ink #1a1918, snow #ffffff, navy #1d3a5f, mist #eae6de, slate #ddd9cf. Onest указан в CSS, но в root layout нет next/font и в globals нет загрузки Onest: фактическую загрузку шрифта нельзя считать доказанной. В CRM есть внешний Google Fonts import Onest/JetBrains Mono, переносить его глобально нельзя.

Root layout всегда рисует Header и Footer — вложенный CRM layout сам по себе их не уберёт. Для единого проекта предлагаются route groups с публичным layout, без смены URL; детали в плане.

`npm run build` = `next build --webpack`; unit = tsx + node:test; E2E = Playwright с четырьмя viewport-проектами и dev server :3100. В checkout нет `.github` CI workflow и конфигурации конкретного хостинга. URL Railway в CRM не доказывает актуальный production-домен. README пока содержит create-next-app scaffold. Текущий baseline с ошибками входящего CRM — в testing checklist.

## Правила Next.js, проверенные для плана

Прочитаны локальные guides `01-app/02-guides/authentication.md`, conventions `route-groups.md`, `proxy.md`. Группы не меняют URL; layout не заменяет проверку доступа в DAL/операции; `middleware` deprecated, актуальная convention — `proxy`. Новые Next.js-механизмы пока не реализованы.
