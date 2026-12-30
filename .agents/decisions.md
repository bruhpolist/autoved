# Журнал решений

Обновление 2026-11-04: владелец подтвердил реализацию. Защищённая Next CRM с PostgreSQL-каталогом, общим preview, редактором, leads/clients/content/settings реализована. Актуальные детали — crm-implementation.md.

- D09 принято с уточнением: персональный локальный вход, DB sessions, все сотрудники с полными правами; тестовый admin/admin создан.
- D18 отклонено: принятия до Telegram нет. Реализовано Telegram success → receipt → accepted lead → success клиенту.
- D10 уточнено: INITIAL_* CRM не импортируются; текущие машины/материалы сайта импортированы по прямому указанию владельца (10/7).
- D05: draft/published snapshots одной строки + audit, без отдельной vehicle_revisions таблицы.
- D06: состояния разделены; review не выдумывается; sold/reserved сохраняют страницы до явного hide.
- D13: реальные fee/logistics/FX settings подключены к import calculator; regulatory/offer approval и ownership-константы через UI не меняются.
- D14/D15: reference CRM исключён из tooling, публичные input labels исправлены; исходный red baseline устранён.

Ниже — исторический журнал первоначального аудита, его «предложено» не означает текущую незавершённость.

| ID | Решение / статус | Основание |
| --- | --- | --- |
| D01 | Выполнить только аудит/документы/план, **действует по заданию** | Вложенный промпт явно требует остановиться до реализации и дождаться подтверждения |
| D02 | Сохранить Next/React/Tailwind/pg; CRM как protected routes, **предложено** | Нет необходимости во втором runtime/backend/auth; прототип не знает реальных данных |
| D03 | Route groups с одним root layout и публичным Header/Footer только в public group, **предложено** | Сейчас root chrome оборачивает все страницы; route groups сохраняют URL по локальной Next документации |
| D04 | Единый inventory storage, async server loaders + public DTO, **предложено** | Сейчас Home stockCars отдельно от demoVehicles; client imports pg недопустимы |
| D05 | Immutable published revision + separate draft pointer, **предложено** | Незавершённая правка не должна портить действующую публикацию; это версии одного авто, не две базы |
| D06 | Availability/readiness/publication/review разделены; review не придумывать, **предложено** | CRM ListingStatus смешивает независимые измерения; существующий Vehicle содержит только availability |
| D07 | Общие CarCard и VehicleDetailView для preview, **предложено** | CRM рисует отдельную копию сайта; draft не должен создавать публичный URL |
| D08 | Durable leads + outbox + pg idempotency, **предложено** | Telegram-only pipeline не даёт истории CRM, process-local Maps ненадёжны при рестарте/нескольких инстансах |
| D09 | Personal local auth с opaque pg sessions как минимальный вариант; SSO если уже существует, **нужен ответ** | Текущего auth нет; ingestion token не заменяет сотрудников. Способ входа/права должен подтвердить владелец |
| D10 | Не импортировать demo/INITIAL_* в production, **действует по заданию** | Публичные данные тоже именуются demo, содержат образцы; не доказаны реальные машины/проверки/истории |
| D11 | Сначала поддержать реальные Home content blocks, **предложено** | Нет routes/body полной статьи; новый CMS-продукт не следует из дизайна прототипа |
| D12 | USD и действующие Vehicle enum сохраняются; on_order/electric/multi-currency не включать молча, **предложено** | Consumers/calculators/fit не поддерживают произвольное расширение; /import — услуга, не on_order inventory |
| D13 | Реальный settings adapter к существующим calculators, **предложено** | Демонстрационные fee/logistics не соответствуют полной текущей формуле; approved offer policy отсутствует |
| D14 | Изолировать crm reference из build/type/lint/scanning при реализации, **предложено** | Baseline 36 TS diagnostics/4 ESLint errors происходят из прототипа, хотя routing его не использует |
| D15 | Fix accessible field association в import в baseline-этапе, **предложено** | 8/72 E2E упали на getByLabel; открытый screenshot показывает поле, исходник label не связывает его с input |
| D16 | UI taste применяется по app-screen workflow, **применено в аудите** | CRM — рабочий инструмент; marketing imagery/motion floor не относятся к нему; брендовые sand/navy/Onest сохраняются |
| D17 | Не использовать нерелевантные части pro-max результата, **применено в аудите** | Automotive search выдал marketing motion; retry dashboard дал enterprise style, но marketing pattern/чужие fonts. Рекомендации не выше реального brief/бренда |
| D18 | Принятие лида после durable commit, Telegram как notification, **нужен ответ** | Сейчас 200 зависит от Telegram. Планируемое изменение response semantics нужно согласовать до кода |

При реализации добавлять дату/проверки/ссылку на согласование. Не переписывать «предложено» на «реализовано» без кода и теста. Конкретные production migrations, импорт старых контактов и расширение public routes требуют самостоятельного явно обозначенного решения.
