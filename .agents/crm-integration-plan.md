# Архитектурный план интеграции

**Статус: реализован с изменениями владельца, 2026-11-04.** Пользователь подтвердил реализацию и разрешил импорт текущей вёрстки в PostgreSQL. Все сотрудники имеют полные права; Telegram должен подтвердить отправку ДО accepted lead. Создан локальный тестовый admin/admin. Sold/reserved сохраняют страницы, visible управляется отдельно. Нового on_order каталога нет.

Текущее реализованное состояние — [crm-implementation.md](crm-implementation.md). Ниже сохранён первоначальный согласовываемый план как история: предложенные outbox, role matrix, vehicle_revisions/lead_vehicles не следует трактовать как действующую архитектуру. Ни удалённый deploy, ни разрушительные миграции не выполнялись.

## Первоначальный план (архив)

## Выбор архитектуры

| Вариант | Оценка |
| --- | --- |
| Копировать Vite CRM как второе приложение/backend | Отклонить: раздельная авторизация/деплой/типы/данные, самостоятельный preview уже расходится с сайтом |
| Добавить Next protected routes и адаптировать CRM-компоненты к общему domain/server слою | **Рекомендуется**: существующий Next/React/Tailwind/pg сохраняется, один каталог/lead pipeline и общие публичные представления |
| Оставить только отдельные views в текущем публичном layout | Недостаточно: Header/Footer в корне, нет auth/persistence; можно использовать как технику переноса компонентов внутри выбранного варианта |

Встроить `/crm` в текущее приложение. Один root html/body/globals; Header/Footer переместить в `(public)/layout.tsx`, публичные страницы — в эту группу без изменения URL. CRM — `(backoffice)/crm`, login вне защищённого layout, внутренние страницы под общей auth-проверкой. Ошибки redirect не должны образовывать login loop. API остаются в app/api; новые административные — `/api/crm/*`, с собственной auth/capability/validation в каждой операции. Proxy может ускорять redirect, но не заменяет server authorization.

Предлагаемые реальные CRM routes: `/crm`, `/crm/listings`, `/crm/listings/new`, `/crm/listings/[id]`, `/crm/leads`, `/crm/leads/[id]`, `/crm/clients`, `/crm/clients/[id]`, `/crm/content`, `/crm/analytics`, `/crm/settings`, `/crm/login`. Пагинация/поиск/фильтры — URL searchParams. У каждого экрана работающие back/deep links. До готовности функциональности раздел не выдаётся за работающий CRUD.

## Источник истины и границы

1. Сохранить доменную Vehicle как основу, расширять только обоснованные поля. Draft DTO допускает отсутствие данных, published projection соответствует полному контракту. Vehicle readiness validator общий для publish и отображения issue; server повторяет проверку внутри publish-транзакции.
2. PostgreSQL repository в `lib/server`, import server-only; клиент получает только публичную проекцию через Server Components. `/cars` разделить на server loader и client фильтры. Подбор/сравнение/alternatives получают inventory явно; убрать repository import из чистого comparison helper. Главную stockCars перевести на тот же источник, затем исключить дублирование literals.
3. В одной vehicle identity хранить draft/published revision pointers. Опубликованная цена не меняется при save draft. Concurrent save/publish с expectedVersion, optimistic locking и 409. Publication audit + ревизия + смена указателя атомарны.
4. Для первого этапа использовать request-time public reads, без долгоживущего кеша; если понадобится cache, явные tags/revalidation только после commit. Не оставить статическую генерацию единственным источником detail страниц; новый автомобиль должен быть виден без rebuild. No-store для private data; metadata, lookup по ID/slug и sitemap используют ту же visibility policy.
5. Catalog preview — реальный CarCard с безопасным preview-context; detail — извлечённый из текущей страницы `VehicleDetailView`, принимающий данные и shared display model. Server loader/metadata отделены от отображения. Несохранённые данные живут в защищённом редакторе, без public draft URL, upload в public JSON или обхода защиты по query preview=true. Пустые данные не подставляют mock photo/нулевую цену. Preview actions не отправляют лиды и не переходят на отсутствующую public page. Не использовать iframe-обход глобального X-Frame-Options DENY.
6. Полный lead snapshot хранить неизменно, комментарии/обработку отдельно. Legacy endpoint тоже использует общее durable сохранение и дедупликацию. Telegram notification — side effect, не реестр заявок.

## Предложение по минимальной авторизации

В проекте сейчас нет ни одного подходящего механизма, поэтому CRM нельзя открывать до его реализации. Предлагаемый минимальный вариант для небольшой команды: персональные локальные учётные записи, без публичной регистрации; password hashing через native `node:crypto` scrypt с солью и параметрами; opaque random session, в БД только token hash; HttpOnly/Secure/SameSite cookie, срок/отзыв/выход, проверка active account. Bootstrap владельца — отдельная серверная команда, без default credentials и секретов в репозитории. Password reset/invite — управляемый владельцем процесс, не имитация email-доставки. Если бизнес уже использует SSO, предпочесть его и зрелый auth adapter вместо второго логина; конкретная библиотека/провайдер выбираются после ответа.

Предлагаемые capability roles (пока не существующая модель): admin — staff/settings/все операции; manager — каталог, публикация, leads/clients; editor — content/catalog drafts, без контактов клиентов/публикации/настроек. Матрицу согласовать. Скрытие кнопок не security boundary. Для mutations — session+capability+Origin/CSRF, body limits, validation, автор actor только из сессии. Для login — лимитирование/neutral errors, session rotation/revocation. Durable session/idempotency в pg, rate limit согласовать с числом инстансов. Обязательны отрицательные API/Server Action тесты.

Это предложение, а не уже существующий auth и не утверждение о внешнем security audit. При выборе auth-библиотеки её внедрение должно сохранить один users/session слой; не добавлять отдельную auth только для Vite-прототипа.

## Предлагаемые миграции

Имена/номер условные до проверки базы окружения; ни одна миграция ещё не создана или применена.

| Порядок | Назначение | Условия |
| --- | --- | --- |
| 0 | General migration runner + schema_migrations ledger и locking | Текущий runner запускает только 001; market:migrate оставить совместимым. Dry-run, staging backup/restore; не считать existing table names доказательством применённых версий |
| 1 | staff_users/staff_sessions | Auth before access, bootstrap реального owner без demo users |
| 2 | vehicles/vehicle_revisions/vehicle_media/audit_events | FK/unique slug/version checks; staging import только подтверждённых данных. Никакого копирования market observations в inventory |
| 3 | leads/lead_vehicles/comments/outbox/idempotency + clients/contacts | Сохранить исходные snapshots; связи с staff/vehicle nullable по правилам архивации, без cascade потери обращений |
| 4 | content entries/revisions/media links | Сначала существующие Home blocks, не полная новая CMS публичных страниц |
| 5 | versioned site_settings | Типизированная конфигурация используется текущими calculators; source/effectiveAt/version сохранены |
| 6, опционально | analytics_events + indexes/retention | Только после определения метрик/основания сбора; не требуется для честного empty analytics |

Использовать текущий SQL + pg, без обязательного ORM. JSONB draft/revision проходят общую schema validation и имеют schema_version; identity/slug/status/version/FK ограничены в БД. Схема добавочная. Для производства — отдельное согласование запуска/импорта, никакого DROP/TRUNCATE/автоматического demo seed. Не отключать существующий market store и API.

## Последовательность реализации и критерии

| Этап | Зависит от | Работы и критерий готовности |
| --- | --- | --- |
| A. Baseline/tooling | Утверждение плана | Изолировать `crm/` reference source в root TS/ESLint/Tailwind scanning, не отключая проверки реального кода; исправить доступность NumberField/TextField. Green type/lint/build + все E2E, сохранить отчёт baseline |
| B. Auth + shell | Решение о входе/ролях | Auth schema/сессии/права, route groups, noindex/robots, login/logout. Anonymous CRM/API не читают контакты/черновики, editor не публикует; публичные URL/внешний вид сохраняются |
| C. Inventory storage + public boundary | B, доступный PostgreSQL | SQL repository, DTO/public projection, async loaders всех потребителей включая Home/compare. Никаких секретов server imports в client bundle. Подтверждённые машины либо честный empty, без production fixtures |
| D. Listings/editor/media | C, выбор media storage | Поиск/фильтры/пагинация, create/patch draft/version, полная preservation Vehicle, настоящие upload/order/main/delete. Сохранение переживает refresh; stale edit даёт 409 без потери локального ввода |
| E. Readiness/preview/publish | D | Общий server validator, missing-field links, dirty navigation guard. Preview unsaved совпадает с public components; publish/unpublish транзакционны. Invalid publish через прямой HTTP отклоняется; изменения видны на Home/catalog/detail/select/compare/SEO без rebuild |
| F. Leads/clients | B/C, решение notification semantics | Durable оба публичных API, status/assignee/comments/history, M:N vehicle links, identity candidate review. Telegram failure не теряет обращение/не создаёт дубли; контакты доступны по правам. Старый импорт только с реальным экспортом |
| G. Content | C/media | Реальные Home story/article teaser CRUD/revisions/publish/unpublish; существующие поля не теряются. Не добавлять новые публичные routes автоматически |
| H. Dashboard/analytics | E/F/G | DB counts по явно названным периодам/фильтрам; рабочие task links, нули и unavailable различимы. Views/conversion честно unavailable до event collection |
| I. Settings | B и утверждённые параметры | Общая versioned config; изменение реально влияет на текущие расчёты/contacts, old lead сохраняет snapshot. Нет формы для секретов или автоодобрения экспериментальной policy |
| J. Приёмка | A–I | Regression public+CRM/API/DB; production build inspector, screenshots и keyboard/reduced-motion/320px/200%/RTL; документация только о факте. Никаких необозначенных mock/no-op actions |

Каждый этап — небольшое изменение с relevant unit/integration/E2E и актуализацией checklist. После red baseline не объявлять последующий этап проверенным. Public regression не заменяет тесты PostgreSQL transactions/auth/media.

## Риски и меры

| Риск | Мера |
| --- | --- |
| Утечка draft/PII через client repository/metadata/cache | Server-only DAL и whitelist DTO, visibility на любом ID/slug read; отрицательные тесты HTML/RSC/API |
| Незавершённая правка меняет live car | Immutable published revision, отдельный draft, transaction/version |
| Потеря вложенных inspection/history/labels при narrow form save | Explicit patch, merge на свежей ревизии, round-trip tests |
| Расхождение Home/каталога/сравнения после перехода на БД | Общие loaders и чистые helpers, regression всех маршрутов и metadata |
| Telegram failure/retry дублирует клиента или lead | Durable request id/hash, persisted snapshots, outbox, explicit ambiguous delivery status |
| Неверная legal/commercial калькуляция через settings | Общие calculators, versioned config, ручное business approval regulatory/policy; никаких независимых CRM formulas |
| Upload становится arbitrary remote fetch или XSS | Проверка файла decoder/signature, тип/лимиты/pixels, opaque key, ownership, запрет executable/SVG/HTML, без доверия MIME/extension; не изменять старые публикации cleanup-ом |
| Демо/справочные данные становятся «проверенными» business facts | Нет production seed; флаг подтверждённого источника/ручной ввод, никакого автозаполнения trust/документов |
| Route groups ломают SEO/URL и site chrome | URL map snapshot, link tests, metadata comparison, один root layout |
| Фоновый worker невозможен на выбранном хостинге | Выбрать outbox runner после уточнения хостинга: scheduled job/worker или ограниченный server-side retry; не считать setTimeout durable queue |

## Решения, требующие ответа владельца

1. **Вход и сотрудники:** локальные персональные учётные записи подходят или уже есть SSO? Кто первый admin и кто вправе публиковать/видеть все заявки? Имена/пароли не присылать в открытый репозиторий; на этом этапе достаточно способа входа и ролей.
2. **Данные и инфраструктура:** какие текущие автомобили/истории настоящие, а какие демонстрационные? Есть ли PostgreSQL/staging и где будет храниться фото? Для исторических заявок нужен реальный экспорт; Telegram Bot API не является произвольным архивом чата. Secrets не нужны в ответе на план.
3. **Под заказ:** это объявления конкретных машин с условиями и preliminary price или только заявки на услугу через нынешний `/import`? До ответа не создавать новый публичный каталог/обязательные order fields. Нейтральная работа над stock/persistence не зависит от этого решения после утверждения плана.
4. **Статусы:** reserved/sold остаются доступными по прямой ссылке как история или полностью скрываются? Текущий каталог показывает только available, а detail умеет находить любой ID/slug. Нужен ли ручной review отдельным сотрудником? По умолчанию предлагается direct publish уполномоченным manager без фиктивного review.
5. **Принятие заявки:** согласовать success после сохранения в БД независимо от уведомления Telegram (рекомендуется). Сейчас success зависит от Telegram. Какая политика хранения контактов и доступа менеджеров нужна, и нужен ли импорт старых заявок в первый релиз?

Архитектурного подтверждения достаточно, чтобы начать независимые подготовительные шаги A; зависимые решения нельзя подменять молчаливым согласием. Изменения production/разрушительные миграции отдельно не авторизованы.

## Условие остановки

В прикреплённом задании: «После этого остановись и дождись моего подтверждения архитектурного плана. Не переходи к полноценной интеграции CRM без подтверждения». Поэтому после представления этого плана работа останавливается на документации и результатах baseline. Это требование пользователя, не дополнительное ограничение skill.
