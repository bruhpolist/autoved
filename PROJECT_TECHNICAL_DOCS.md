# AutoVed: техническая документация проекта

Документация для разработчиков по текущему Next.js проекту AutoVed.

Обновлено 2026-11-04: CRM реализована; актуальная архитектура — раздел 15 и `.agents/crm-implementation.md`. Раздел 14 сохранён как история первоначального аудита.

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
  layout.tsx                    Общий html/body
  (public)/layout.tsx            Публичные Header/Footer/settings provider
  (public)/page.tsx              Главная страница
  (public)/cars/page.tsx         Каталог: server loader → client experience
  (public)/cars/[id]/page.tsx     Detail loader → общий VehicleDetailView
  (public)/import/page.tsx        Калькулятор пригона и заявка
  (public)/select/page.tsx        Персональный подбор
  (public)/compare/page.tsx       Сравнение автомобилей
  (public)/sell/page.tsx          Продажа автомобиля / trade-in
  (public)/dev/...               Прежние dev-only инструменты
  crm/login/page.tsx             Вход сотрудников
  crm/(workspace)/...            Защищённые страницы CRM
  api/...                       Серверные API route handlers

components/
  leads/                        Модалка заявки и vehicle lead CTA
  vehicles/                     Карточки, галерея и секции детальной страницы
  selection/                    UI персонального подбора
  compare/                      UI сравнения автомобилей
  ui/                           Общие UI-компоненты, например SearchCombobox
  crm/                          Рабочие CRM shell, редактор, формы и списки

lib/
  data/                         Локальные данные инвентаря и таксономии
  domain/                       Доменные модели и бизнес-логика
  server/                       Серверные адаптеры, API-валидация, провайдеры
  server/crm/                   Session/DAL, каталог, контент и настройки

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
- возвращает `200` и `{ ok: true, leadId }` после подтверждения Telegram и сохранения заявки в PostgreSQL;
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

Рабочий inventory теперь PostgreSQL через `lib/server/crm/vehicles.ts`; compatibility repository server-only/async. `lib/data/vehicles.ts` — первоначальный seed/тесты, не runtime fallback. У Vehicle дополнительно сохраняется private VIN и число владельцев.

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
- резерв на ремонт.

Клиентские блоки владения показывают только регулярные расходы: топливо, обслуживание, страховка/обязательные расходы и резерв на ремонт.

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
- отправляет сообщение через Telegram API;
- после успешного ответа Telegram сохраняет delivery receipt и accepted lead в PostgreSQL; только затем возвращает успех.

## 8. Доставка заявок и надёжность

Поведение lead pipeline:

- успешной считается только заявка, по которой Telegram подтвердил доставку и затем завершилось сохранение в PostgreSQL;
- ошибки provider возвращают controlled error codes;
- оба lead API поддерживают `Idempotency-Key`; durable receipt и advisory lock защищают повторы между процессами;
- API routes используют rate limiting;
- honeypot поле `website` отсекает часть bot submissions.

Telegram formatter:

- использует HTML parse mode;
- экранирует пользовательский текст;
- не раскрывает внутренние DTO;
- контролирует максимальную длину сообщения.

## 9. Данные

Текущие источники данных:

- текущий инвентарь главной/catalog/detail/select/compare: PostgreSQL `crm_vehicles`, только published/visible projection;
- материалы главной: PostgreSQL `crm_content`; прежние статические модели используются как источник разрешённого первоначального импорта;
- заявки/сотрудники/клиенты/настройки/медиа: таблицы `crm_*`, описаны в разделе 15;
- `budgetCarsData` в `lib/cars.ts`: справочные примеры бюджета, не текущий инвентарь;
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

- Для runtime-каталога и CRM нужен доступный PostgreSQL; статический fallback намеренно не используется.
- `/api/leads/import` сохранён как совместимый legacy endpoint над тем же Telegram → PostgreSQL pipeline.
- Рыночная оценка зависит от качества и свежести market observations.
- Telegram delivery зависит от внешнего Telegram API и корректной настройки bot token/chat ID.
- Расчёт владения намеренно ограничен регулярными эксплуатационными расходами.

## 14. CRM: результат первоначального аудита (история, 2026-11-04)

**Фактический статус:** CRM не интегрирована. Папка `crm/` содержит отдельный Figma Make React/Vite-прототип с локальным состоянием и демонстрационными записями. В нём нет рабочих API, persistence, auth и загрузки файлов. «Сохранение» и «публикация» в прототипе не изменяют сайт. Архитектурный план подготовлен и ожидает подтверждения владельца; runtime-код и схема БД на этапе аудита не менялись.

Уточнения фактической архитектуры:

- Нет пользователей, сессий и ролей сотрудников. Bearer-token market ingestion защищает техническую загрузку наблюдений, а не CRM.
- Единственная SQL-миграция создаёт market observations, price history и ingestion batches. Таблиц инвентаря, заявок, клиентов, CMS и настроек нет. Скрипт `market:migrate` запускает только файл `001_market_store.sql`.
- Заявки нормализуются и доставляются в Telegram, но не сохраняются в БД. Основной endpoint использует process-local idempotency; legacy import endpoint — нет. Старые сообщения Telegram автоматически недоступны будущей CRM как таблица заявок.
- Главная и остальные автомобильные страницы используют разные статические модели; переход на БД должен охватить обе. Domain comparison helper также читает repository напрямую: его загрузку нужно отделить от чистой клиентской логики.
- Публичных article/story detail routes и каталога on_order нет. Статьи/истории — блоки главной. `/import` — калькулятор и заявка на услугу.
- Настройки расчётов — TypeScript-конфигурация; lead analytics — development console events, без persisted page views/conversion. Onest указан в CSS, но его загрузка публичным root layout не настроена.

**Предложено, ещё не реализовано:** protected `/crm/*` в том же Next-приложении; route groups для отделения публичного Header/Footer без изменения URL; единый pg server-only repository с публичными DTO; draft/published revisions одного Vehicle; независимые publication/readiness/availability; общий CarCard/VehicleDetailView для несохранённого preview; durable leads/outbox/idempotency; персональная авторизация и capability checks на каждой серверной операции. Политика on_order, reserved/sold visibility, вход/роли и семантика принятия заявки требуют согласования. Ни одна демонстрационная запись не должна автоматически попадать в production.

Baseline с входящим `crm/`: 168 unit/domain tests прошли (через `node --import tsx --conditions=react-server --test tests/*.test.ts`, поскольку sandbox блокирует IPC tsx CLI). Полный type check: 36 ошибок в CRM. Полный lint: 4 errors/32 warnings в CRM; отдельный lint действующего кода прошёл. Webpack compilation проходит, production build падает на type check CRM. Playwright: 64 passed/8 failed из 72; два import journey на четырёх viewport не находят `getByLabel('Стоимость автомобиля, $')`. В NumberField/TextField `app/import/page.tsx` label не связан с input. Это исходная проблема доступности; последующие шаги этих двух сценариев ещё не проверены. CRM browser/production visual gate не выполнялся.

Рабочая документация аудита: [.agents/README.md](.agents/README.md). Полная карта: [.agents/site-map.md](.agents/site-map.md), поля: [.agents/crm-field-mapping.md](.agents/crm-field-mapping.md), архитектурный план/миграции/вопросы: [.agents/crm-integration-plan.md](.agents/crm-integration-plan.md), результаты и приёмка: [.agents/crm-testing-checklist.md](.agents/crm-testing-checklist.md). План нельзя трактовать как уже работающую функцию.

## 15. Реализованная CRM (2026-11-04)

После подтверждения плана и уточнений владельца CRM интегрирована. Авторизация — персональный login/password (salted scrypt), pg sessions с token hash и HttpOnly/SameSite/Secure production cookie. Все сотрудники имеют полные права. Protected layout/страницы и каждый admin API проверяют сессию; mutations требуют Origin. Login имеет rate limit; logout и смена пароля отзывают сессии. `/crm` вне публичного Header/Footer, private metadata noindex.

Публичные страницы перенесены в `app/(public)` без изменения URL. Главная, каталог, detail, select, compare и sitemap используют server-only PostgreSQL loaders. `comparison` получает inventory параметром, клиентский каталог отделён от server loader. Static inventory fallback удалён из runtime; `lib/cars.ts`/demoVehicles используются для первоначального импорта и тестов, budgetCarsData остаются справочными примерами бюджета.

`002_crm.sql` добавляет users/sessions, vehicles, audit, media, delivery receipts, leads/comments, clients, content и settings. `scripts/setup-crm.ts` применяет SQL-файлы через ledger/advisory lock. По разрешению владельца в локальную autoved импортированы 10 машин и 7 материалов главной, без INITIAL_* CRM. Повторный seed не перезаписывает CRM edits. Test admin создаётся только локально; персональный bootstrap возможен через `--create-user` и серверные CRM_ADMIN_USERNAME/CRM_ADMIN_PASSWORD. Удалённые окружения не менялись.

`crm_vehicles` хранит draft/published JSONB одного Vehicle, visible, optimistic version и timestamps. Save draft не изменяет public snapshot, publish проверяется общей runtime shape/readiness в транзакции под row lock. Audit фиксирует изменения. Hide закрывает ID/slug, выдачу и sitemap; reserved/sold остаются видимыми по прямому адресу, пока не скрыты явно. VIN удаляется из public projection; поле owners сохраняет сведения legacy вёрстки. Preview использует общие CarCard/VehicleDetailView, отключает lead actions и переходы, не создаёт публичный draft URL.

Uploads реально декодируются sharp: JPG/PNG/WebP, ≤8 МиБ/24 Мп, auto-orient/resize/re-encode WebP. Bytes находятся в PostgreSQL. `/api/media/[id]` проверяет публикацию/visible либо сессию; response private/no-store. Нет demo upload timers и S3-заглушки. Автоматического garbage collection неиспользуемых assets пока нет.

Публичный pipeline изменён по решению владельца: validation → serialize idempotency key → Telegram success → durable receipt → accepted lead → ok. Telegram failure не создаёт записей. Receipt позволяет восстановить accepted lead после сбоя вставки без повторного уведомления. Разрыв после успеха Telegram до фиксации receipt остаётся границей exactly-once между двумя внешними системами; возвращается ошибка, а не ложное принятие. Обе прежние API-точки сохранены. У accepted lead исходный snapshot неизменяем; processing/assignee/client/comments/audit — отдельные поля/таблицы. Outbox/принятия до Telegram нет.

Контент — реальные Home delivery/article teaser модели с draft/publish/hide. Settings versioned, contacts/location/service margin/logistics/FX; public provider передаёт operations в **существующий** import calculator, включая budget discovery и trace FX snapshot. Ownership-константы/regulatory rules/offer approval через CRM не редактируются. Analytics читает accepted leads и inventory; page views/session events/conversion отсутствуют и не имитируются.

Vite reference `crm/` исключён из root TS/ESLint/Tailwind; установленный стек сохранён. Sharp/@next/env явно указаны как прямые зависимости используемых импортов. Onest обслуживается локальными font assets/OFL. `AUTOVED_BUILD_TARGET=e2e|verify` изолирует `.next-e2e`/`.next-verify` от обычного dev. PostgreSQL/E2E tests используют autoved_crm_test, Telegram/Kufar в них отключены; production bypass не разрешён.

Все схемы, ограничения и реализация: [.agents/crm-implementation.md](.agents/crm-implementation.md). Запуск: [docs/crm-setup.md](docs/crm-setup.md). Итоговые результаты проверок: [.agents/crm-testing-checklist.md](.agents/crm-testing-checklist.md).
