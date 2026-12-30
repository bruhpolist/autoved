# Модель данных: факт и предложение

## Фактическая модель после реализации, 2026-11-04

Текущая схема — `db/migrations/002_crm.sql`; первоначальный аудит/предложение ниже сохранены как история, их «отсутствующие сущности» больше не описывают текущее приложение.

| Таблица | Назначение и ограничения |
| --- | --- |
| schema_migrations | Ledger SQL-файлов, applied_at |
| crm_users / crm_sessions | Уникальный login, scrypt password hash, active; token hash, user FK, expiry. Все сотрудники имеют полные права |
| crm_vehicles | id PK, unique slug, draft/published JSONB, visible, optimistic version, timestamps; visible требует published. Два снимка одной identity, не отдельные каталоги |
| crm_audit | actor FK, entity type/id, action, before/after details, server time |
| crm_media | UUID, staff FK, MIME, bytea ≤8 МиБ; реальная проверка/перекодирование image decoder |
| crm_delivery_receipts | Unique request key, raw payload hash, normalized lead/provider JSONB; только после Telegram success, это ещё не accepted lead |
| crm_leads | UUID, unique request key, исходный ServerLead JSONB, processing status, assignee/client FK, received/updated time |
| crm_lead_comments | lead/staff FK, текст и server time; исходный клиентский comment остаётся в lead.data |
| crm_clients | UUID, name/phone/telegram/notes; явная связь, без merge по имени |
| crm_content | delivery/article, draft/published JSONB, visible/version/updated_at; блоки главной |
| crm_settings | site singleton, versioned contacts/location/import service/logistics/FX |
| market_* | Прежние таблицы рыночных аналогов сохранены, не превращены в inventory |

Vehicle расширен identity.vin (удаляется из public projection) и specification.owners для сохранения исходной информации. Отдельные vehicle_revisions и lead_vehicles таблицы не создавались: revision history находится в audit, несколько интересующих автомобилей — в неизменяемом discriminated snapshot заявки. Нет выдуманных review states и analytics events. Approved offer policy по-прежнему отсутствует. Подробности — [crm-implementation.md](crm-implementation.md).

## Исторический аудит и первоначальное предложение

## Существующие сущности

| Сущность / источник истины | Поля, связи и ограничения | Хранение |
| --- | --- | --- |
| Vehicle, `lib/domain/vehicles/types.ts` | id, slug; identity(make/model/generation/trim/year); pricing(amount, USD, previousAmount); specification(mileage, engine, engineCC, power, fuelType, transmission/label, drivetrain, bodyType/label, color); source(market/country/auction/acquiredAt/importedAt); availability(status/location/updatedAt); media; inspection; history; content(summary/highlights/considerations/modelGuide/trustBadge) | `demoVehicles` в TS; repository синхронный. Нет VIN, offerType, publication/review/revision/assignee |
| VehicleMedia | id, URL, image, alt, optional isPrimary, sortOrder | Вложенный массив Vehicle; никакой реальной загрузки |
| VehicleHistoryItem / inspection | type/date/title/description/evidence; status/inspectedAt/summary/categories | История самого автомобиля, не история редактирования CRM |
| Legacy Car, `lib/cars.ts` | Плоские make/model/year/price/image/etc; owners и inspection строкой | stockCars главной; пересекающиеся ID с Vehicle. Не создавать третью модель |
| ServerLead, `lib/domain/leads/types.ts` | LeadRequest(contact, snapshot, comment, website) + leadId/receivedAt/source/leadIntent | Создаётся в памяти, отправляется в Telegram, не записывается в БД |
| LeadSnapshot union | import_calculator, vehicle_detail, vehicle_selection, vehicle_compare, sell_vehicle, general; отдельный leadIntent; capturedAt и контекст на момент обращения | Payload, runtime-валидация в lib/server/leads/validation.ts; не заменять кратким requestSummary |
| Таксономия | Make/model/generation/engine variant IDs, годы, fuel/transmission/drivetrain/engineCC | lib/data/vehicle-taxonomy.json + public/vehicle-taxonomy chunks; не заменять CAR_CATALOG_PRESETS CRM |
| Delivered / blog / budget samples | deliveredCars: id/make/model/year/country/source/price/deliveryDays/image/story; blogPosts: id/title/category/readTime/image/excerpt; budgetCarsData: бюджетные примеры | lib/cars.ts; нет body статьи, slug/SEO, lifecycle или CMS API |
| MarketObservation | provider identity + vehicle identity/specs + price original/normalized/fx + timestamps, mileage/seller/location/sourceUrl | PostgreSQL market_observations; external_id либо fingerprint unique внутри provider |
| PriceObservation / IngestionBatch | observation FK + price + observedAt; batch counts/status | market_price_observations FK ON DELETE CASCADE; market_ingestion_batches. Это единственные SQL-таблицы в checkout |
| Import/ownership/offer configuration | FX effectiveAt/source, logistics ranges, service/risk, regulatory rules, fuel/insurance constants, experimental policies | TS-конфигурация, не редактируемая БД. getDefaultOfferPolicy undefined |

Отсутствуют persistent clients, staff/users, sessions, comments/audit, settings, page-view/session events. Клиентская аналитика leads/analytics.ts — console.debug только в development. Внешние market-объявления запрещено трактовать как собственный продаваемый Vehicle.

## Предлагаемая модель — НЕ реализована

Один PostgreSQL-контур с существующим market store, отдельными таблицами по назначению. Market-таблицы не переделывать в инвентарь. Предлагается revision-модель с JSONB payload, который соответствует версионируемой доменной схеме Vehicle, а не произвольному содержимому CRM:

- `vehicles`: стабильный id, уникальный slug, offer_type, commercial status, draft_revision_id, published_revision_id, publication state, version, created/updated timestamps. Явные ограничения состояний и FK. Один автомобиль, один identity.
- `vehicle_revisions`: vehicle_id, schema_version, полный payload, author_id, created_at; draft может быть неполным, published обязан пройти общий validator. Published revision — immutable snapshot того же автомобиля, не второй каталог. Не публиковать приватные поля payload.
- `vehicle_media`: storage key/URL, тип, размер, alt, sort_order, processed status и владелец; revision ссылается на доступные media. Единственная primary-фотография на ревизию. Не удалять файл, используемый действующей публикацией.
- `staff_users`, `staff_sessions`: уникальная учётная запись, password hash либо внешний subject, active/role; hash opaque session token, user FK, expiry/revocation. Конкретный способ входа согласуется до реализации.
- `leads`: сохранить валидированный исходный snapshot целиком, contact и comment; UUID/receivedAt/source/intent; status/assignee/client FK, delivery_status. CapturedAt и receivedAt различны. Технический honeypot не хранить как бизнес-данные.
- `lead_vehicles`: связь обращения с несколькими реальными vehicles (compare/selection); snapshot цены/названия сохраняется даже при снятии/изменении/архивации автомобиля. Предпочтительны soft archive и nullable FK, а не cascade удаления заявки.
- `clients`, `client_contacts`: нормализованный телефон/контакт с provenance и проверкой неоднозначностей; не связывать по имени. Общий семейный/корпоративный номер не означает одного человека. Объединение — явная операция с аудитом; контакт в заявке остаётся исходным.
- `lead_comments`, `audit_events`: actor, entity/action, серверное время, изменённые поля; история автомобиля и журнал сотрудника — разные вещи. Не дублировать секреты и полный контактный payload в технических логах.
- `lead_delivery_outbox`, `request_idempotency`: durable доставка и retry, уникальный request key + hash + response. Не обещать exactly-once Telegram при сетевой неопределённости; фиксировать попытки и externalId.
- `content_entries`/revisions: тип delivered_story либо article_teaser, исходные поля публичных блоков, draft/published, media; для delivery сохранить source и отдельные make/model. Полные статьи и новые slug-маршруты не создавать без согласования.
- `site_settings`/versions: только реальные contact/location/import/ownership configuration, ограничения и actor. Секреты Telegram/DB не хранить в публичных settings. Регуляторные ставки и commercial policy требуют отдельного утверждения, не универсального числового поля.
- `analytics_events`: опциональный последующий этап с event_id, server time, type, vehicle_id, privacy-safe scope; page views отдельно от lead creation. Пока событий нет, не изображать нулевую конверсию как измеренную.

## Жизненные циклы

1. `availability.status` сохраняет available/reserved/sold/incoming; reserved не равно unpublished, incoming не равно on_order.
2. Publication: draft/published/unpublished, независимо от коммерческого состояния. Редактирование опубликованной машины создаёт draft revision, публичная остаётся прежней до успешной публикации.
3. Readiness: вычисляемый список error/warning с field path, не отдельный произвольный status. Publish error — результат операции, не состояние наличия машины.
4. Review отсутствует: не вводить фиктивные in_review/approved без согласованного процесса и прав.
5. Для stock/read-only public Vehicle — полная валидная проекция. Неполный draft не приводить к Vehicle через fake defaults/нулевую цену.

Миграции и production seed не выполнялись. Автоматического импорта demoVehicles, stockCars и INITIAL_* в production план не допускает. Требуется подтвердить реальные исходные машины и контент.
