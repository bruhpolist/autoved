# Карта существующего сайта

## Текущее состояние после интеграции

Все публичные URL сохранены; исходники страниц теперь в `app/(public)`. Главная, `/cars`, `/cars/[id]`, `/select`, `/compare` и sitemap читают опубликованные Vehicle из PostgreSQL через server-only loaders. Каталог/главная/подбор показывают available, прямые страницы и sitemap сохраняют видимые sold/reserved. Lookup поддерживает ID/slug; detail metadata имеет canonical на slug. Скрытый автомобиль недоступен по обоим вариантам URL.

| Новые маршруты | Назначение |
| --- | --- |
| `/crm/login` | Вход; действующая сессия переводит в CRM |
| `/crm` | DB-счётчики, реальные задачи и последние автомобили |
| `/crm/listings`, `/crm/listings/new`, `/crm/listings/[id]` | Поиск/фильтры/пагинация, draft editor, upload, preview, publish, hide/show, audit |
| `/crm/leads`, `/crm/leads/[id]` | Все принятые заявки; фильтры, статус, ответственный, comments/history, несколько авто из snapshot, client link |
| `/crm/clients`, `/crm/clients/[id]` | Явно созданные/связанные клиенты, контакты/заметки и обращения |
| `/crm/content`, `/crm/content/new`, `/crm/content/[id]` | Материалы главной: draft/published/visible, обложки |
| `/crm/analytics` | Реальные accepted leads за 7/30 дней и статусы inventory; views/conversion unavailable |
| `/crm/settings` | Реальные contacts/location/import service/logistics/FX, создание сотрудников и смена своего пароля |
| POST `/api/crm/login`, `/api/crm/logout` | Session lifecycle; Origin/rate limit; HttpOnly cookie |
| GET/POST `/api/crm/vehicles[/id]` и POST `/api/crm/leads/id`, `/clients[/id]`, `/content[/id]`, `/settings`, `/users[/id]` | Защищённые операции, validation, version/transactions/audit |
| POST `/api/crm/media`, GET `/api/media/[id]` | Реальная обработка изображений; private drafts и public visible assets |

Публичные POST `/api/leads` и legacy `/api/leads/import` сохранены. Оба принимают заявку только после Telegram success и сохранения в PostgreSQL, используют durable receipt/idempotency. `/import` получает реальные operation settings через public provider. `/robots.txt` исключает CRM/API/media, private pages также noindex; это дополнение к auth, а не замена защиты.

Полный код/ограничения — crm-implementation.md. Ниже — первоначальный аудит до переноса страниц и подключения БД.

## Исторический аудит до интеграции

Дата: 2026-11-04. Перечень получен из всех `app/**/page.tsx`, `route.ts`, metadata routes и связанных компонентов. Предлагаемые `/crm/*` пока отсутствуют.

| URL / источник | Данные и компоненты | Действия / параметры / формы | Фактическое состояние и SEO |
| --- | --- | --- | --- |
| `/`, `app/page.tsx` | stockCars, deliveredCars, blogPosts, budgetCarsData из `lib/cars.ts`; локальные секции, CustomSelect, next/image | Поиск/переход в подбор, переключатели бюджета, import/ownership-калькуляторы, ссылки cars/import/sell/Telegram; anchors stock, budget, compare-cars, about | Client page; главная использует отдельную разметку автомобилей. Истории и статьи только блоками; общего backend контента нет. Наследует root metadata |
| `/cars`, `app/cars/page.tsx` | getAvailableVehicles → demoVehicles; CarCard, VehicleImage, filters, inline comparison | Поиск, марка, бюджет, топливо, кузов, год, сортировка, quick filters, 2–3 автомобиля для сравнения; состояние фильтров локальное useState, query не инициализирует поиск | Только available; нет БД и публикации; client page, root metadata |
| `/cars/[id]`, `app/cars/[id]/page.tsx` | getVehicleByIdOrSlug; VehicleHero, DecisionSummary, History, Inspection, Specs, OwnershipCost, Fit, Alternatives, ContactCTA | Обязателен известный ID либо slug; 404 при отсутствии; gallery, ownership controls, VehicleLeadButton → LeadModal → `/api/leads`, source vehicle_detail | Static params для ID и slug available; detail lookup сам не проверяет publication (её нет). Dynamic metadata title/description. Явного canonical/redirect с ID на slug нет |
| `/select`, `app/select/page.tsx` | Server inventory → SelectionExperience; questionnaire/recommend, VehicleFit, ownership | Бюджет/сценарий/приоритеты/требования, рекомендации, сравнение, пригон fallback; LeadModal → `/api/leads`, vehicle_selection | Рекомендации по demoVehicles; отдельные title/description |
| `/compare`, `app/compare/page.tsx` | parseCompareIds/getVehiclesForComparison; CompareExperience, domain comparison/ownership | `ids` через запятую, дедупликация, максимум 3; минимум 2 для сравнения, иначе CTA в каталог; LeadModal → `/api/leads`, vehicle_compare | IDs/slugs; отдельные title/description; загрузку из repository внутри domain нужно отделить перед PostgreSQL |
| `/import`, `app/import/page.tsx` | taxonomy repository + `/vehicle-taxonomy/{makeId}.json`, active scenario, calculateConsumerImportPlan, FX/config | totalBudget/vehiclePrice, Europe/Russia/any, known model/discovery, параметры двигателя и происхождения; initial query; LeadModal → `/api/leads`, import_calculator | Реальная расчётная логика с planning/partial/clarification, не база on_order объявлений. Root metadata; расчёт не обещает финальную цену |
| `/sell`, `app/sell/page.tsx` | taxonomy, seller state, `/api/market/valuation`, readiness/offer engine | Данные авто/состояния/документов, sell или trade_in, рыночная оценка; LeadModal → `/api/leads`, sell_vehicle | Внешние аналоги не являются инвентарём. Утверждённой автоматической цены выкупа нет. Root metadata |
| `/dev/market` | MarketDebugClient, `/api/dev/market` | Диагностика retrieval/ingestion/калибровки | 404 в production; не админка |
| `/dev/offers` | OfferSimulationClient, `/api/dev/offers` | Экспериментальные симуляции offer policy | 404 в production; не коммерческое одобрение |
| `/robots.txt` | `app/robots.ts`, NEXT_PUBLIC_SITE_URL | allow /; disallow /api/ и /dev/ | `/crm` пока не существует и не исключён; noindex и deny access нужны независимо от robots |
| `/sitemap.xml` | `app/sitemap.ts` | Статический список /, /cars, /select, /compare, /import, /sell; lastModified = now | Detail URLs отсутствуют; будущий sitemap должен включать только опубликованные записи |
| `/favicon.ico` | `app/favicon.ico` | Иконка | Статический asset |

## API

| Метод / URL | Источник данных, доступ и контракт |
| --- | --- |
| POST `/api/leads` | Публичный. contact + discriminated snapshot + comment; body/rate/honeypot/idempotency; `validateLeadRequest` → `submitLead` → Telegram. 200 ok+leadId после успешной доставки, 503 при её сбое; БД нет |
| POST `/api/leads/import` | Legacy import-only adapter, та же runtime-валидация и доставка. 200 ok+provider+messageId; отсутствует idempotency основного endpoint. Нынешняя LeadModal сюда не отправляет |
| POST `/api/market/valuation` | Публичный rate-limited запрос оценки; нормализованный input → market orchestrator → customer-safe response; не CRUD автомобиля |
| POST `/api/market/observations` | Bearer MARKET_INGESTION_TOKEN, rate/body/validation, dry-run либо upsert market observations/history/batch; не источник собственных объявлений |
| GET `/api/market/health` | Публичная сводка доступности market storage, freshness/counts; не CRM-метрики продаж |
| GET/POST `/api/dev/market` | Dev-only диагностика; production 404 |
| GET/POST `/api/dev/offers` | Dev-only симуляции; production 404 |

## Формы и ссылки, которых нет как отдельных функций

Общий `components/leads/LeadModal.tsx` принимает name/phone/telegram/comment, snapshot, honeypot; идемпотентный JSON POST. Набор LeadSource шире CRM: также vehicle_compare и general. General поддержан контрактом, но отдельная активная контактная форма не найдена. Осмотр и вопрос по авто сейчас не два разных LeadSource: оба требуют сохранения текущего vehicle_detail и, при необходимости, дополнительного purpose.

Нет `/contacts`, `/blog`, `/articles/[slug]`, `/stories/[slug]`, отдельного каталога под заказ, login или client cabinet. Ссылки на Telegram/tel не создают запись заявки. Телефон в Footer жёстко задан; актуальность бизнес-контактов требует подтверждения. `/#about` — секция главной, не отдельная страница.

## Инварианты будущей интеграции

Сохранить все URL, ID/slug lookup, query-сценарии и snapshots; вынести Header/Footer в публичный route-group. Публичная загрузка — только published projection. Снять публикацию одновременно для каталога, прямого detail, select/compare, главной и sitemap. Не передавать draft, VIN/заметки сотрудников или lead contacts в клиентские props публичных страниц. Добавление новых публичных разделов требует отдельного продуктового решения.
