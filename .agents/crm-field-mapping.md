# Соответствие полей CRM и AutoVed

> Таблица исходного аудита: значения «добавить/адаптировать» ниже — первоначальные решения, не текущий статус выполнения. Реализованное соответствие и схема — [crm-implementation.md](crm-implementation.md) и [data-model.md](data-model.md).

Текущее дополнение: CarListing не стал второй моделью. Редактор работает с Vehicle напрямую; price→pricing.amount (USD), mileage→specification.mileage, engineCC отдельно от label, source/availability/content/inspection/history сохраняются по вложенным путям. VIN→identity.vin приватно, owners→specification.owners. Lifecycle→crm_vehicles.visible + draft/published/version; readiness вычисляется общим validator. Photos→VehicleMedia + crm_media. SiteLead→ServerLead JSONB с шестью источниками, статусы/ответственный/клиент/комментарии хранятся отдельно. ClientRecord заменён реальной crm_clients без автодедупликации. Delivered/Article адаптированы к текущим Home blocks. Fee/logistics/FX→versioned crm_settings и существующий calculator. Currency EUR/BYN, electric/liftback/coupe, отдельный review/on_order inventory и mock views удалены из работающего UI. Таблицы миграций применены к локальной БД.

Все пути относительно Vehicle из `lib/domain/vehicles/types.ts`, если не указано иное. Типы здесь фактические; новые пути помечены **план**. «Обяз.» — обязательность существующего TS-контракта, **не** существующее серверное правило публикации (его нет). Неполные draft требуют отдельного DTO. «Мигр.»: V — новое единое persistence каталога; L — leads; C — clients; M — media; S — staff/session; T — content; K — settings. Все эти миграции пока только предложены. «—» — не добавлять такое поле в production.

Потребители: Catalog = `/cars` + общий CarCard; Detail = `/cars/[id]` + decision sections; Home = `/`; Select/Compare = `/select`, `/compare`. Старую Home-модель необходимо заменить адаптером к Vehicle, а не записывать оба объекта.

## Автомобили и lifecycle

| Поле макета | Реальное поле / решение | Тип | Обяз. | Источник | Валидация / преобразование | Публичное отображение | Мигр. | Статус |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id AV-* | id | string | Да | Vehicle | Сохранить реальные IDs; новые генерирует сервер, без Math.random collision | Links, snapshots | V | адаптировать |
| slug | slug | string | Да | Vehicle | Unique, безопасный slug; сохранить текущие ID/slug URL; изменение с alias/redirect | Detail links | V | переиспользовать |
| offerType | Нет; план offerType | in_stock/on_order | Нет сейчас | Продуктовое решение | Не выводить из source.market или incoming; новый смысл on_order согласовать | Сейчас отдельного order каталога нет | V | добавить после согласования |
| status draft/published/unpublished | Нет; план publication | enum | Нет сейчас | Сервер публикации | Состояние отдельно от коммерческого | Фильтр published всех public reads | V | добавить |
| status reserved/sold | availability.status | available/reserved/sold/incoming | Да | Vehicle | Не переименовывать draft в sold; сохранение статуса сервером | Catalog сейчас только available; Detail availability | V | адаптировать |
| needs_info | Нет, вычислять readiness | issues[] | Нет | Общий validator | Каждый issue с field path/severity; не хранить второй lifecycle | CRM only | — | адаптировать |
| in_review | Нет workflow проверки | — | Нет | Отсутствует | Не выводить статистику проверки до процесса/ролей | Нет | — | удалить из первой версии |
| publish_error/reason | Нет; план result операции/audit | error code + message | Нет | Publish API | Ошибка не меняет availability и не уничтожает старую публикацию | CRM only | V | адаптировать |
| make/model/year | identity.make/model/year | string/string/number | Да | Vehicle, taxonomy | Непустые, конечный integer year; границы от server current year, не fixed 2027 | Все авто views | V | переиспользовать |
| отсутствуют generation/trim | identity.generation/trim | string? | Нет | Vehicle | Сохранять при patch; выбор taxonomy где применимо | Detail/title при поддержке | V | добавить в форму |
| price | pricing.amount | number | Да | Vehicle | Finite >0 при publish, USD; draft может быть незаполнен | Catalog/Detail/Select/Compare, Home через адаптер | V | переиспользовать |
| currency | pricing.currency | USD | Да | Vehicle | EUR/BYN UI убрать до общей multi-currency модели; не молча пересчитывать | formatVehiclePrice | V | адаптировать |
| нет previous price | pricing.previousAmount | number? | Нет | Vehicle | Положительное конечное; не затирать при правке price | Общая pricing модель | V | добавить в форму/сохранить |
| mileageKm | specification.mileage | number | Да | Vehicle | Целое >=0, 0 валиден; empty не превращать в 0 | Catalog/Detail/Select/Compare | V | адаптировать |
| engineVolume | specification.engine + engineCC | string + number | Да | Vehicle/taxonomy | Label отдельно; объём cc точный. «2.0 TSI» не parseFloat ×1000 как единственный источник | Specs/calculators | V | адаптировать |
| powerHp | specification.power | number? | Нет | Vehicle/taxonomy | Finite положительное, не default чужой комплектации | Detail specs | V | адаптировать |
| fuelType на русском | specification.fuelType | gasoline/diesel/hybrid | Да | Vehicle | Явный label map. electric пока не поддержан Vehicle/ownership/fit | Catalog/Detail/Select/Compare | V | адаптировать |
| transmission | specification.transmission | automatic/manual/robot/cvt? | Нет | Vehicle | Явный enum map, не терять точный label | Все specs | V | адаптировать |
| нет transmissionLabel | specification.transmissionLabel | string? | Нет | Vehicle | Сохранить DSG-7/8-ступ. и т.п., enum не заменяет label | formatTransmission | V | добавить в форму |
| drivetrain | specification.drivetrain | front/rear/all? | Нет | Vehicle | Явный label map, unknown не default all | Fit/specs/filter | V | адаптировать |
| bodyType | specification.bodyType | crossover/sedan/wagon/hatchback? | Нет | Vehicle | Liftback/coupe прототипа не принимать до расширения всех consumers | Catalog/filter/specs | V | адаптировать |
| нет bodyTypeLabel | specification.bodyTypeLabel | string? | Нет | Vehicle | Сохранить label отдельно от enum | formatBodyType | V | добавить/сохранить |
| color | specification.color | string? | Нет | Vehicle | Нормализовать длину, plain text | Detail | V | переиспользовать |
| vin | Нет; план private VIN | string? | Нет | Только подтверждённый ввод | Uppercase/trim; нормальный VIN 17 символов без I/O/Q, исключения отдельно; запрет ложной VIN-проверки | Сейчас нигде; не делать публичным автоматически | V | добавить приватно |
| originCountry | source.country и market | string? + enum | country нет, market да | Vehicle | Страна не заменяет market; сохранить belarus/eu/russia/korea/unknown | Specs/origin | V | адаптировать |
| нет auction/acquiredAt/importedAt | source.auction/acquiredAt/importedAt | string? / date? | Нет | Vehicle | ISO даты и сохранение неизвестных форме полей | Источник/история по компонентам | V | добавить/сохранить |
| stockLocation | availability.location | string? | Нет | Vehicle | Реальное местоположение; никакого default Тимирязева 74 | Detail/осмотр | V | адаптировать |
| inspectionReady | Нет отдельного enum | — / план terms | Нет | Бизнес | Не смешивать готовность к осмотру и verification; не добавлять выдуманный статус | В Detail сейчас только существующие inspection/CTA | V при подтверждении | адаптировать |
| historyCheckStatus | inspection.status/summary | InspectionStatus + string? | inspection нет | Vehicle/подтверждение осмотра | Enum шире CRM; none/pending не превращать в verified | VehicleInspection | V | адаптировать |
| inspectionCenterNote | inspection.summary | string? | Нет | Vehicle | Только подтверждённый результат, без предзаполненного «110 точек» | Inspection section | V | адаптировать |
| нет inspectedAt/categories | inspection.inspectedAt/categories[] | date? / {name,status,notes}[]? | Нет | Vehicle | Сохранить все категории/статусы при обычном save | VehicleInspection | V | добавить в форму |
| documentsInfo | Нет; может быть отдельная inspection note | string? (план) | Нет | Проверенные документы | Не выдавать тексты шаблона за факт. Утвердить публичность | Нет отдельного поля сейчас | V при подтверждении | адаптировать |
| siteBadges[] | content.trustBadge | string? | Нет | Vehicle | Сейчас одно значение, не массив; проверка фактических оснований | CarCard/Detail | V | адаптировать |
| shortDescription | content.summary | string? | Нет | Vehicle | Plain text, length limits; правило min20 CRM не является текущим правилом сайта | Detail/summary | V | переиспользовать |
| features[] | content.highlights[] | string[]? | Нет | Vehicle | Список подтверждённых особенностей; не молчаливое preset оснащение | Detail summary | V | адаптировать |
| нет considerations/modelGuide | content.considerations/modelGuide | string[]? / string? | Нет | Vehicle | Preserve patch, ограничения длины; не удалять отсутствующим ключом | DecisionSummary/Fit | V | добавить в форму |
| historyLogs | Не history! План audit_events | actor/time/diff | Нет | Сервер операций | Vehicle.history описывает жизнь авто; audit — действия сотрудника | CRM only | V/S | адаптировать |
| нет vehicle history | history[] | VehicleHistoryItem[]? | Нет | Vehicle | Сохранить id/date/type/title/description/evidence | VehicleHistory | V | добавить в форму |
| orderDirection/customCountryName | source.market/country + план order terms | enum/string | Нет | Vehicle + согласование | Не дублировать origin без необходимости | /import не получает эти поля сейчас | V | адаптировать после решения on_order |
| deliveryStage/clientNote/isPreliminaryPrice | Нет; план order metadata | enum/string/bool | Нет | Согласованные условия | Нельзя отобразить как verified итог; stock incoming — иной смысл | Новая публичная проекция потребует согласования | V | добавить после решения on_order |
| priceBreakdown carNetto/delivery/customsAndDuties/autovedFee | Нет в Vehicle; import result — другая сущность | money/result snapshot | Нет | `calculateConsumerImportPlan` | Не независимая сумма 4 чисел; сохранять inputs/config version/допущения и regulatory status | /import расчёт, не Catalog price | V/K при on_order | адаптировать |
| assignee | Нет; план assigneeId | staff FK? | Нет | Авторизованные сотрудники | Никаких строк из MANAGERS; проверить active/capability | CRM only | V/S | добавить |
| updatedAt/updatedDateISO/publishedAt | availability.updatedAt? + план record/revision times | ISO timestamp | Нет сейчас | Сервер | Убрать «Только что» и 2025-05-14 как данные, relative format только UI | CRM; lastModified/public metadata при поддержке | V | адаптировать |
| needsPriceUpdate | Нет правила | computed bool | Нет | Политика давности | Нужен business threshold/date; не persist произвольную задачу | CRM only | — | удалить до определения |
| views/leads 7d/30d | Нет persisted analytics; план aggregate | number / unavailable | Нет | Реальные события/leads | Period Europe/Minsk, filter тестовых событий, определить знаменатель | CRM only | L/events | удалить mock, адаптировать |

## Фото

| Поле макета | Реальное поле / решение | Тип | Обяз. | Источник | Валидация | Публичное отображение | Мигр. | Статус |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| photos[].id/url | media[].id/url | string | Да в media item | VehicleMedia | Серверная принадлежность asset, разрешённый URL/storage key; remote arbitrary fetch запретить | VehicleImage/Gallery | V/M | адаптировать |
| caption | media[].alt | string | Да в media item | VehicleMedia | Alt описывает реальное фото; не label из SAMPLE_GALLERY_POOL | Изображения/доступность | V/M | адаптировать |
| isMain | media[].isPrimary | boolean? | Нет | VehicleMedia | Не более одной primary; publish policy требует готовую primary | CarCard/Hero | V/M | адаптировать |
| orientation | Нет; план derived image dimensions | width/height metadata | Нет | Image decoder | Вычислять, не доверять переданному landscape; не запрещать portrait без необходимости | Crop, preview | M | адаптировать |
| status/errorMessage | Нет; план upload state | pending/ready/error | Нет | Upload service | MIME/signature/размер/pixels; статус сервера, не timeout 650ms | CRM; public только ready | M | добавить |
| порядок drag/buttons | media[].sortOrder | number | Да | VehicleMedia | Стабильный целочисленный порядок и keyboard alternatives | Gallery | V/M | переиспользовать |

## Заявки, клиенты, контент, настройки

| Поле макета | Реальное поле / решение | Тип | Обяз. | Источник | Валидация / правила | Публичное отображение | Мигр. | Статус |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SiteLead.id/createdAt | ServerLead.leadId/receivedAt | string / timestamp | Да | normalizeServerLead | Серверные UUID/time; capturedAt не receivedAt | Нет | L | переиспользовать |
| clientName/Phone/Telegram | contact.name/phone/telegram | string/string/string? | name/phone да | LeadModal → validator | Сейчас name 2–80, phone 5–40, telegram <=80; нормализация контакта отдельно, сохранить исходное | Только отправитель/сотрудник | L | переиспользовать |
| clientMessage | comment | string? | Нет | Публичная форма | <=1000 по validator, text escaping | CRM only | L | переиспользовать |
| source | snapshot.source / ServerLead.source | 6-value LeadSource | Да | Публичный snapshot | car_card→vehicle_detail, selection_form→vehicle_selection, import_calc→import_calculator, sell_car→sell_vehicle; добавить compare/general | CRM filter | L | адаптировать |
| нет leadIntent | leadIntent | import/buy/selection/sell/consultation | Да | Snapshot union | Проверять сочетание source/intent | CRM summary | L | добавить |
| carId/carTitle | snapshot.vehicle либо arrays vehicles/recommendations | ID + immutable snapshot; связь M:N | Зависит source | snapshot | Привязка к существующим IDs, не названиям; не терять историческую цену | Нет | L | адаптировать |
| requestSummary/budgetText | buildLeadSummary(snapshot) | derived string/rows | Нет | Полный LeadSnapshot | Не хранить строку вместо расчёта/profile/condition/sellerIntent | CRM | L | адаптировать |
| нет полного snapshot | snapshot | discriminated union | Да | validation.ts | Сохранить import trace/сценарий, sell conditions/valuation, compare список, selection профиль | Только безопасная сводка в modal | L | добавить отображение |
| status | Нет; план processing status | new/in_progress/waiting_client/processed | Нет сейчас | Сотрудник | Allowed transitions + server permission, не delivery status | CRM only | L | добавить |
| assignee/actionHistory | Нет; staff FK/comments/audit | FK/rows | Нет | Сервер операций | actor из сессии, immutable server time, scoped права | CRM only | L/S | добавить |
| ClientRecord все поля | Нет clients модели | новая entity (план) | Нет | Подтверждённая связь lead/contact | Не импортировать INITIAL_CLIENTS; budget/интересы структурированы и допускают unknown | CRM only | C/L | добавить |
| interestedCars[] | Нет; план client/lead vehicle links | FK set | Нет | Связанные обращения | Несколько авто, не free text titles, не каскадное уничтожение истории | CRM only | C/V | адаптировать |
| client preferredType/status | Нет эквивалента | продуктовая классификация | Нет | Уточнение процесса | Не смешивать intent заявки, статус сделки и preferred source | Нет | C при необходимости | адаптировать |
| DeliveredStory.title/year/priceUsd/originCountry/deliveryDays/summary/coverUrl | deliveredCars make+model/year/price/country/deliveryDays/story/image | strings/numbers | По текущим literals | lib/cars.ts | Сохранить раздельные make/model и существующий source; подтверждение фактов | Блок Home | T | адаптировать |
| нет delivery source | deliveredCars[].source | string | В текущих данных да | lib/cars.ts | Не потерять при смене title/summary | Home delivery | T | добавить |
| EditorialArticle title/category/readTimeMin/excerpt/coverUrl | blogPosts title/category/readTime/excerpt/image | string/readTime label | В текущих данных да | lib/cars.ts | Преобразовать numeric minutes в формат label, не обещать body | Home статьи/советы | T | адаптировать |
| content status/publishedDate | Нет; план publication/revisions | enum/date | Нет | CMS operation | Server validation/time, draft не виден | Home blocks | T | добавить |
| SEO/slug/body статьи | Нет ни в prototype entity, ни в public route | — | Нет | Отсутствует | Не создавать новые страницы по умолчанию | Нет | — | отложить |
| defaultFee/EuDelivery/RuDelivery | import serviceEconomics/logistics config | versioned typed config | В коде | calculators/import.ts | Не переносить local demo amounts; диапазоны, min margin/risk/FX должны согласовываться | /import и Home import | K | адаптировать |
| defaultStockLocation/контакты | availability.location + Header/Footer literals | strings (план settings) | Нет | Проверенный бизнес-ввод | Убрать выдуманный адрес; tel/HTTPS validation | Home/Footer/осмотр | K | адаптировать |
| сотрудники/роли | Нет; план staff_users | persisted identities/capabilities | Нет | Владелец | Уникальный login, disabled sessions revoked; MANAGERS не seed | CRM only | S | добавить |
| доверие/partner center по умолчанию | Нет подтверждённого справочника | — | Нет | Бизнес-подтверждение | Не утверждать осмотр/документы автоматически | Нельзя показывать как факт | — | удалить defaults |
| нет ownership config | constants ownership.ts | versioned numeric config (план) | В коде | Общий calculator | Диапазоны/единицы/валюта, regression расчётов | Detail/Select/Compare/Home | K | добавить в настройки после общего config adapter |

Правило для всех строк: при обычном редактировании применять только явно переданные разрешённые изменения к последней версии; не пересобирать весь Vehicle из узкой CRM-формы и не обнулять необозначенные поля. Pending миграции не означают уже созданную схему или утверждённое обязательное поле публикации.
