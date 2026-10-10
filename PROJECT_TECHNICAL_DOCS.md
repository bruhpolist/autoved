# AutoVed: техническая документация проекта

Документация для разработчиков по текущему Next.js проекту AutoVed.

## 1. Назначение проекта

AutoVed — это веб-приложение для автомобильного сервиса в Беларуси. Проект объединяет несколько продуктовых направлений:

- каталог автомобилей в наличии;
- детальные страницы автомобилей;
- планирование бюджета на пригон автомобиля;
- персональный подбор автомобиля;
- сравнение нескольких автомобилей под сценарий использования;
- поток продажи / trade-in автомобиля;
- единый сбор заявок и доставка заявок в Telegram;
- диагностические инструменты для рынка и предварительных предложений.

Приложение построено на Next.js App Router. Клиентские интерактивные сценарии реализованы React-компонентами, бизнес-логика вынесена в доменные TypeScript-модули, серверные интеграции находятся в `lib/server`, стилизация построена на Tailwind CSS v4.

## 2. Технологический стек

Основной стек:

- Next.js `16.3.8`
- React `19.2.8`
- TypeScript
- Tailwind CSS v4
- PostgreSQL через пакет `pg`

Тестирование и качество:

- unit/domain тесты: `npm test`
- E2E-тесты в браузере: `npm run test:e2e`
- линтер: `npm run lint`
- production build: `npm run build`

Важное замечание по Next.js: в проекте есть `AGENTS.md` с предупреждением, что текущая версия Next.js может отличаться от привычных API и соглашений. Перед изменением Next.js API, роутинга, metadata или серверных механизмов нужно сверяться с установленной документацией в `node_modules/next/dist/docs/`.

## 3. Структура проекта

```text
app/
  page.tsx                      Главная страница
  cars/page.tsx                 Каталог автомобилей
  cars/[id]/page.tsx            Детальная страница автомобиля
  import/page.tsx               Калькулятор пригона и заявка на импорт
  select/page.tsx               Персональный подбор автомобиля
  compare/page.tsx              Сравнение автомобилей
  sell/page.tsx                 Продажа автомобиля / trade-in
  dev/market/page.tsx           Dev-интерфейс диагностики рынка
  dev/offers/page.tsx           Dev-интерфейс расчёта предложений
  api/...                       Серверные API route handlers

components/
  leads/                        Модалка заявки и vehicle lead CTA
  vehicles/                     Карточки, галерея и секции детальной страницы
  selection/                    UI персонального подбора
  compare/                      UI сравнения автомобилей
  ui/                           Общие UI-компоненты, например SearchCombobox

lib/
  data/                         Локальные данные инвентаря и таксономии
  domain/                       Доменные модели и бизнес-логика
  server/                       Серверные адаптеры, API-валидация, провайдеры

scripts/
  Скрипты для рынка, миграций, Kufar и Telegram preview

tests/
  Unit/domain тесты и Playwright E2E

docs/
  Дополнительная документация по фазам, рынку, безопасности и настройке
```

## 4. Карта маршрутов

Публичные клиентские страницы:

| Маршрут | Назначение |
| --- | --- |
| `/` | Главная страница с основными услугами, калькуляторами и входами в сценарии. |
| `/cars` | Каталог автомобилей в наличии, фильтры, карточки, вход в сравнение. |
| `/cars/[id]` | Детальная decision-page конкретного автомобиля. |
| `/import` | Калькулятор пригона, планирование бюджета и заявка на импорт. |
| `/select` | Анкета персонального подбора и рекомендации. |
| `/compare` | Сравнение выбранных автомобилей по сценарию использования. |
| `/sell` | Структурированный сценарий продажи автомобиля / trade-in. |

Dev-страницы:

| Маршрут | Назначение |
| --- | --- |
| `/dev/market` | Диагностика рыночных наблюдений, provider retrieval и calibration. |
| `/dev/offers` | Диагностика предварительных buyout/trade-in предложений. |

Служебные маршруты:

| Маршрут | Источник |
| --- | --- |
| `/robots.txt` | `app/robots.ts` |
| `/sitemap.xml` | `app/sitemap.ts` |

## 5. API endpoints

### `POST /api/leads`

Основной единый endpoint отправки заявок из текущей `LeadModal`.

Что делает:

- ограничивает размер тела запроса до `64_000` байт;
- применяет rate limit: 60 запросов за 10 минут в development, 6 запросов за 10 минут в production;
- валидирует единый `LeadRequest`;
- поддерживает заголовок `Idempotency-Key`;
- нормализует заявку на сервере;
- отправляет заявку через Telegram provider;
- возвращает `200` и `{ ok: true, leadId }` при успешной доставке;
- возвращает `503`, если доставка в provider не удалась.

Ключевые файлы:

- `app/api/leads/route.ts`
- `lib/server/leads/validation.ts`
- `lib/server/leads/submit.ts`
- `lib/server/leads/formatters/telegram.ts`

### `POST /api/leads/import`

Импорт-специфичный endpoint. Сейчас основной поток модалки использует `/api/leads`, но этот route handler ещё существует для import payload.

Что делает:

- ограничивает размер тела до `64_000` байт;
- использует такой же профиль rate limit, как основной lead endpoint;
- валидирует импортную заявку через `validateImportLeadRequest`;
- отправляет заявку через `submitImportLead`.

Ключевые файлы:

- `app/api/leads/import/route.ts`
- `lib/server/leads/validateImportLead.ts`
- `lib/server/leads/importLead.ts`

### `POST /api/market/valuation`

Endpoint клиентобезопасной рыночной оценки, используется сценарием `/sell`.

Что делает:

- ограничивает тело запроса до `8_192` байт;
- применяет rate limit: 30 запросов в минуту;
- валидирует market query;
- запускает оценку через valuation orchestrator;
- возвращает только customer-safe результат, без внутренних provider DTO.

Ключевые файлы:

- `app/api/market/valuation/route.ts`
- `lib/server/market/valuation-orchestrator.ts`
- `lib/server/market/validation.ts`
- `lib/domain/market/*`

### `POST /api/market/observations`

Авторизованный endpoint загрузки рыночных наблюдений.

Что делает:

- ограничивает тело запроса до `2_000_000` байт;
- применяет rate limit: 20 запросов в минуту;
- требует Bearer token, совпадающий с `MARKET_INGESTION_TOKEN`;
- поддерживает `?dryRun=1`;
- парсит, нормализует и валидирует наблюдения;
- сохраняет наблюдения в настроенный repository;
- записывает ingestion batch, если repository это поддерживает.

Ключевые файлы:

- `app/api/market/observations/route.ts`
- `lib/domain/market/ingestion.ts`
- `lib/server/market/repository.ts`

### `GET /api/market/health`

Возвращает состояние хранилища рыночных наблюдений:

- доступно ли хранилище;
- есть ли наблюдения;
- дата последнего наблюдения;
- дата последней загрузки.

Если хранилище недоступно, endpoint не падает критически, а возвращает `storage: "unavailable"`.

### Dev API

| Endpoint | Назначение |
| --- | --- |
| `GET/POST /api/dev/market` | Market calibration presets, single target run, convergence run. В production возвращает 404. |
| `GET/POST /api/dev/offers` | Offer simulation presets и сценарии расчёта. В production возвращает 404. |

## 6. Переменные окружения

Публичные:

- `NEXT_PUBLIC_SITE_URL` — публичный canonical URL для metadata, sitemap и ссылок.

Безопасность и proxy:

- `TRUST_PROXY_HEADERS` — разрешает использовать trusted proxy headers для rate limiting. Включать только в понятном hosting/proxy окружении.

Доставка заявок:

- `TELEGRAM_BOT_TOKEN` — server-only токен Telegram bot.
- `TELEGRAM_CHAT_ID` — server-only ID чата для заявок.
- `TELEGRAM_REQUEST_TIMEOUT_MS` — timeout Telegram запроса. В коде ограничивается диапазоном от 5 до 30 секунд.
- `E2E_LEAD_DELIVERY` — только для локальных автоматических тестов. Нельзя включать в production.

Рыночные данные:

- `DATABASE_URL` — PostgreSQL URL для долговременного хранения рыночных наблюдений.
- `MARKET_INGESTION_TOKEN` — bearer token для загрузки рыночных наблюдений.
- `MARKET_INGESTION_ENDPOINT` — endpoint, куда скрипты отправляют рыночные наблюдения.

Kufar / live provider:

- `MARKET_KUFAR_ENABLED`
- `KUFAR_REQUEST_TIMEOUT_MS`
- `KUFAR_MAX_PAGES`
- `KUFAR_PAGE_SIZE`
- `KUFAR_MAX_OBSERVATIONS`
- `KUFAR_CACHE_TTL_MS`

## 7. Доменная архитектура

Проект разделён не только по UI-компонентам, но и по доменным областям.

### Автомобили

Файлы:

- `lib/domain/vehicles/types.ts`
- `lib/domain/vehicles/repository.ts`
- `lib/data/vehicles.ts`

Основная модель `Vehicle` содержит:

- identity: марка, модель, поколение, комплектация, год;
- pricing: цена, валюта, предыдущая цена;
- specification: пробег, двигатель, тип топлива, КПП, привод, кузов, цвет;
- source: рынок/страна/данные импорта;
- availability: статус и локация;
- media: изображения;
- inspection/history/content: факты для decision-page.

### Таксономия автомобилей

Файлы:

- `lib/data/vehicle-taxonomy.json`
- `public/vehicle-taxonomy/*.json`
- `lib/domain/vehicles/taxonomy/*`

Таксономия используется в формах импорта и продажи:

- поиск марки;
- поиск модели;
- доступные годы;
- поколения;
- версии двигателя;
- нормализация характеристик.

UI лениво загружает make-specific JSON chunks из `public/vehicle-taxonomy`.

### Калькулятор пригона

Файлы:

- `lib/domain/calculators/import.ts`
- `lib/domain/calculators/import-scenario.ts`
- `lib/domain/calculators/import-lead.ts`
- `app/import/page.tsx`

Основные режимы:

- `totalBudget` — клиент знает общий бюджет под ключ, система рассчитывает безопасный диапазон поиска;
- `vehiclePrice` — клиент знает цену автомобиля, система считает известную часть расходов и показывает, что нужно уточнить.

Основные intent:

- `budget_discovery`;
- `budget_specific_vehicle`;
- `known_price_specific_vehicle`;
- `known_price_discovery`.

Важный контракт: `leadConfiguration` хранит customer-facing параметры для заявки, даже если расчётная модель не использует их напрямую. Например, `drivetrainPreference: "any"` не должен попадать в расчёт как технический привод, но должен сохраняться в заявке как "без предпочтений".

### Стоимость владения

Файл:

- `lib/domain/calculators/ownership.ts`

Доменный калькулятор считает:

- топливо;
- обслуживание;
- страховку / обязательные расходы;
- резерв на ремонт;
- амортизацию.

На детальной странице автомобиля customer-facing блок сейчас показывает только регулярные расходы: топливо, обслуживание, страховка/обязательные расходы и резерв на ремонт. Амортизация остаётся в домене для сравнения/подбора, но не показывается как прямой ежемесячный платёж на карточке автомобиля.

### Персональный подбор

Файлы:

- `components/selection/SelectionExperience.tsx`
- `lib/domain/selection/*`

Анкета формирует `SelectionProfile`, после чего система оценивает инвентарь, подбирает рекомендации и near matches.

### Сравнение автомобилей

Файлы:

- `components/compare/CompareExperience.tsx`
- `lib/domain/comparison/*`

Сравнение работает не только по сухим характеристикам, а по сценарию:

- годовой пробег;
- город/трасса;
- тип использования;
- приоритет.

Сравнение может создавать unified lead snapshot.

### Продажа автомобиля и рыночная оценка

Файлы:

- `app/sell/page.tsx`
- `lib/domain/sell/*`
- `lib/domain/valuation/*`
- `lib/domain/market/*`
- `lib/server/market/*`

Поток продажи собирает:

- автомобиль;
- двигатель;
- пробег;
- состояние;
- документы;
- intent продавца.

Рыночная система разделяет:

- customer-safe valuation;
- внутренние market observations;
- provider retrieval;
- нормализацию;
- comparables;
- confidence diagnostics.

### Offer engine

Файлы:

- `lib/domain/offers/*`
- `app/dev/offers/*`
- `docs/autoved-offer-engine-v1.md`

Offer engine поддерживает simulation и readiness evaluation. Он намеренно не показывает клиенту автоматическое финальное предложение выкупа, если бизнес-политика и данные не позволяют это делать.

### Заявки

Файлы:

- `components/leads/LeadModal.tsx`
- `components/leads/VehicleLeadButton.tsx`
- `lib/domain/leads/*`
- `lib/server/leads/*`

Основные источники заявок:

- `import_calculator`;
- `vehicle_detail`;
- `vehicle_selection`;
- `vehicle_compare`;
- `sell_vehicle`;
- `general`.

Сервер при отправке заявки:

- генерирует `leadId`;
- ставит `receivedAt`;
- нормализует `source` и `leadIntent`;
- форматирует Telegram HTML;
- отправляет сообщение через Telegram API.

## 8. Доставка заявок и надёжность

Поведение lead pipeline:

- успешной считается только заявка, по которой provider подтвердил доставку;
- ошибки provider возвращают controlled error codes;
- `/api/leads` поддерживает `Idempotency-Key`, чтобы не дублировать успешные отправки;
- API routes используют rate limiting;
- honeypot поле `website` отсекает часть bot submissions.

Telegram formatter:

- использует HTML parse mode;
- экранирует пользовательский текст;
- не раскрывает внутренние DTO;
- контролирует максимальную длину сообщения.

## 9. Данные

Текущие источники данных:

- инвентарь автомобилей: `lib/data/vehicles.ts`;
- таксономия автомобилей: локальный JSON и public chunks;
- market observations: PostgreSQL при наличии `DATABASE_URL`;
- Kufar provider: код существует за явным feature flag и provider boundary.

## 10. UI и стили

- Tailwind CSS подключён через `app/globals.css`.
- Основные shared select-компоненты:
  - `components/CustomSelect.tsx`;
  - `components/ui/SearchCombobox.tsx`.
- Header фиксированный, высота 64px.
- Lead modal позиционируется ниже фиксированной шапки и скроллится внутри.
- Изображения автомобилей обслуживаются через `VehicleImage`, `VehicleGallery` и настройки Next image.

## 11. Скрипты

| Скрипт | Назначение |
| --- | --- |
| `npm run dev` | Запуск Next development server. |
| `npm run build` | Production build. |
| `npm run start` | Запуск production server. |
| `npm run lint` | ESLint. |
| `npm test` | Unit/domain тесты. |
| `npm run test:e2e` | Playwright E2E тесты. |
| `npm run market:migrate` | Миграция market store. |
| `npm run market:import` | Импорт market observations. |
| `npm run telegram:preview` | Локальный preview Telegram сообщений. Не отправляет сообщения. |
| `npm run market:kufar:*` | Smoke/calibration/debug утилиты Kufar provider. |

## 12. Тестирование

Unit/domain тесты покрывают:

- правила и сценарии импорта;
- lead snapshots;
- lead pipeline и Telegram formatting;
- market ingestion/retrieval/valuation;
- offer readiness/economics;
- vehicle taxonomy;
- security hardening.

E2E тесты покрывают:

- навигацию;
- vehicle lead modal;
- import lead flow;
- selection flow;
- comparison lead flow;
- sell flow с mocked market valuation;
- responsive route checks.

Важно для Playwright: локальный Playwright config поднимает отдельный dev server на порту `3100` с безопасной доставкой заявок. Если в этой же папке уже запущен `next dev`, он может блокировать запуск Playwright server.

## 13. Технические ограничения и зоны внимания

- `lib/data/vehicles.ts` пока является статическим инвентарём. Для реального production-инвентаря нужен repository/API boundary.
- `/api/leads/import` является legacy endpoint относительно unified `/api/leads`; в будущем его нужно либо удалить, либо явно оставить под отдельный контракт.
- Рыночная оценка зависит от качества и свежести market observations.
- Telegram delivery зависит от внешнего Telegram API и корректной настройки bot token/chat ID.
- Амортизация считается в домене, но на детальной странице больше не показывается как прямой ежемесячный расход.

