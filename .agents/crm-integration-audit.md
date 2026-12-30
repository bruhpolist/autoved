# Аудит интеграции CRM

> Архив аудита до реализации. Рабочая CRM теперь в app/crm, components/crm и lib/server/crm. Findings ниже относятся к неизменённому справочному Vite-прототипу, который исключён из runtime/build. Они не являются результатом финальной проверки рабочего UI. Текущее состояние — [crm-implementation.md](crm-implementation.md), финальные проверки — crm-testing-checklist.md.

Дата: 2026-11-04. Этапы 1–3. Прототип не перенесён, бизнес-данные не создавались.

## Охват и метод

Прочитаны root/CRM AGENTS.md и CLAUDE.md, package/config, все маршруты и API, модели/repository автомобилей и рынка, lead pipeline/validators/security, публичные компоненты и калькуляторы, исходники всех девяти CRM views, mockData, глобальные стили, существующая техническая/продуктовая документация. Интеграции оценены по коду; наличие production-инфраструктуры не предполагалось.

Загружены все пять запрошенных SKILL.md: better-ui, better-layout, frontend-design, design-taste-frontend, ui-ux-pro-max. Для taste прочитан app-screen workflow; маркетинговые hero/imagery/motion-floor требования к CRM не применяются. Для pro-max выполнены design-system поиски и nextjs stack search. Первый automotive-запрос выдал marketing/motion-направление, повторный internal operations dashboard — подходящий enterprise style, но по-прежнему marketing pattern/чужую палитру и моноширинную типографику. Эти нерелевантные части **не приняты и не сохранены**; для цвета/шрифта используем бренд проекта, для UX — app-screen правила и общие defaults. Проверки библиотечных рекомендаций по вебу не проводились; новые библиотеки не выбирались и не устанавливались.

## Прототип по файлам

| Файл | Что реализовано в прототипе | Что интегрировать |
| --- | --- | --- |
| `crm/src/App.tsx` | activeNav вместо URL; глобальный поиск, desktop/mobile shell; useState INITIAL_CAR_LISTINGS/INITIAL_LEADS; save/status/duplicate меняют память | Навигационный каркас и расположение поиска; заменить на Next Link/маршруты/query, серверные данные и команды. Удалить псевдоверсию v2.4 и демонстрационный профиль |
| `OverviewView.tsx` | Счётчики по mock-массивам; константа CHART_SERIES; быстрые действия и price update | Реальные aggregate queries/readiness; убрать CHART_SERIES, hardcoded quickPrice и fallback-задачи, которые выбирают случайную/первую машину |
| `ListingsView.tsx` | Поиск/статусы/тип/страна/цена/assignee/date; таблица и mobile cards; confirm dialogs | Паттерн списка, действий и подтверждений; filters в URL, серверные paging/search; даты из ISO, статусы разнести |
| `CarEditorView.tsx` | Выбор stock/on_order, секции/мобильные шаги, local validator, diff, isDirty, photo order/main, preview | Компоновка и jump-to-field; новый VehicleDraft adapter, реальная taxonomy, save/version/server validation. SAMPLE_GALLERY_POOL и таймеры upload удалить. isDirty сейчас лишь индикатор, уход/refresh не защищён |
| `PublicPreviewModal.tsx` | Самостоятельно нарисованные карточка и full page, local checklist, success state, hardcoded Railway URL | Только двухрежимный UX; содержимое заменить общими публичными компонентами. Публикационный успех только после ответа сервера; private draft не получает публичную ссылку |
| `LeadsView.tsx` | Источник/статус/поиск, details/manager/comments на mock-state | Подключить ServerLead и все 6 источников; хранить полный snapshot, историю действий, несколько vehicle links |
| `ClientsView.tsx` | INITIAL_CLIENTS и local add form, интересующие авто строками | Создать persistence только для отсутствующей модели; FK/история/нормализация/неоднозначность контактов; убрать заранее заданный budget клиента |
| `ContentView.tsx` | Local delivered/articles CRUD и toggle публикации | Подключить реальные блоки главной, сохранить source/make/model; не обещать полную статью без body и маршрута |
| `AnalyticsView.tsx` | views7d/30d, leads7d/30d из mock полей, derived conversion | Counts по БД и известному определению; view/conversion пока unavailable, а не выдуманные графики |
| `SettingsView.tsx` | Локальные fee/logistics/location; Save лишь setSaved(true) | Редактор реальной типизированной конфигурации и версий; фактический read-back из server settings |
| `mockData.ts` | Несовместимые типы и enum, INITIAL_* fixtures, MANAGERS, CAR_CATALOG_PRESETS, валидатор/форматтеры | Production импорт запрещён. Паттерн issues можно повторить с общей доменной схемой; данные, enum-строки, формулы и справочник не переносить |
| `index.css`, `main.tsx`, `index.html` | Глобальный Tailwind/theme/scrollbars, Google Fonts, createRoot; Figma HTML placeholders | Не переносить entrypoint/reset/body styles. Семантические CRM styles scoped; общие бренд-токены от Next |
| `vite.config.ts`, tsconfig/package/lock | Vite/Figma плагины, другой @ alias и toolchain | Не интегрировать build/backend/alias. Отсутствует .figma/make/site.json; самостоятельный запуск не готов |

В исходниках CRM нет fetch, durable storage, серверных API, сессий или upload endpoint. UI «Сохранено» означает только изменение памяти.

## Главные расхождения и последствия

1. Два действующих источника авто: stockCars главной и Vehicle demoVehicles остальных страниц. Нельзя подключить CRM только к одному и считать сайт синхронизированным.
2. PostgreSQL уже предусмотрен, но таблиц собственного каталога/заявок нет. Нужно расширение того же persistence-контура, а не копирование market_observations или отдельный backend.
3. CRM смешивает draft/review/publish-error и reserved/sold в ListingStatus. В Vehicle есть только коммерческая availability.
4. CRM предлагает EUR/BYN, electric/liftback/coupe, но публичный Vehicle — USD и более узкие enum. Некорректно молча конвертировать валюту или электричество в gasoline.
5. VIN и order metadata отсутствуют, а history/inspection categories/considerations/modelGuide/labels существующего сайта отсутствуют в CRM. Полная замена объекта из формы теряет данные.
6. Публичный on_order инвентарь отсутствует; /import — калькулятор и лид. incoming не достаточное основание для превращения машины в пример под заказ.
7. Старые Telegram-заявки отсутствуют в локальном хранилище; источники CRM не покрывают compare/general. Связь заявки с единственным carId недостаточна для compare/selection.
8. Контент, пользователи, настройки и analytics события не имеют persistence-моделей. Демо-менеджеры/адрес/услуги/проверки не становятся реальными после переноса UI.
9. Предпросмотр не использует публичный CarCard/decision-page; публичный URL указывает на жёстко заданный Railway-домен. Root metadata использует NEXT_PUBLIC_SITE_URL с autoved.by fallback.
10. Синхронный vehicle repository импортируется client `/cars` и comparison domain. Прямая замена на pg вытянет server-only код в неверный слой; нужны Server Components/DTO и чистая логика сравнения.
11. Root layout включает публичный Header/Footer для любого будущего CRM URL; конфликты layout/global styles необходимо решить до переноса views.
12. Уже сейчас `tsconfig` включает `**/*.tsx` и `**/*.ts` из crm; ESLint тоже не исключает источник дизайна. Baseline build/type/lint красные именно на входящем прототипе; не отключать проверки всего проекта и не устанавливать весь Vite toolchain ради устранения ошибок.

## Визуальное направление для плана

Сохраняем бренд: sand #f4f1eb, snow #ffffff, navy #1d3a5f, ink #1a1918, mist #eae6de, slate #ddd9cf. Один Onest с проверенной загрузкой, tabular-nums для денежных/числовых колонок. Никаких marketing hero, новых палитр или графиков без событий. Серверное качество важнее визуального переноса.

Идея: **готовность конкретного автомобиля к публикации становится рабочим списком действий менеджера**. Главный вопрос обзора: «Какие объявления и обращения требуют действия сейчас?» Наиболее характерная часть — реальная фотография машины рядом с недостающим полем и действием, без декоративных KPI-иконок. Primary action — создание объявления, статусная информация — текст плюс цвет.

```text
Ноутбук: [AutoVed / навигация] [Заголовок, поиск, одно действие]
                              [Очередь заявок | Готовность объявлений]
                              [Таблица реальных автомобилей]
Редактор:                     [Основные поля | Ошибки / предпросмотр]
Телефон: [AutoVed, меню]       [Заголовок / действия в потоке]
                              [Фильтры] [Краткие строки -> детали]
```

Sidebar с подписями; плотность 8/16/24, сгруппированные формы, читабельные статусы, тихие разделители таблиц. Широкая таблица имеет локальный overflow с видимой подсказкой и keyboard доступом; на телефоне краткий список и detail. Полный VIN доступен в редакторе, а не только обрезанные первые 8 символов. Длительные entrance/row animations не нужны. Hover только hover-capable; press .96/150ms при no-preference; reduced motion и focus обязательны. Overlay scroll содержит overscroll; mobile height dvh, логические inline properties. Рекомендации не являются уже исправленным UI.

Проверка уникальности плана: стандартные «KPI + growth chart» заменены рабочей очередью readiness реального AutoVed, добавлен preview именно его decision-page. Полная отрисовка нового направления/draw отложена до утверждения архитектуры: на этом этапе — review существующего прототипа.

## Findings better-layout: hint at hidden content

| Severity | Location | Before | After (план) | Why |
| --- | --- | --- | --- | --- |
| MEDIUM | `crm/src/components/ListingsView.tsx:384` | VIN в таблице slice(0,8), без раскрытия непосредственно в ячейке; редактирование доступно отдельным действием | Явная ссылка в детали/доступное раскрытие полного VIN | Сохранить путь к полному значению; не считать усечение блокером само по себе, пока редактор доступен |
| MEDIUM | `crm/src/components/PublicPreviewModal.tsx:134` | max-height 94vh, вложенные scroll containers | dvh, одна основная зона scroll, controls в стабильном потоке | Адаптивность overlay; фактическое перекрытие клавиатурой Not verified |

Переполнение 320px/200%/RTL у CRM: **Not verified**; статическая проверка не доказывает clip. Approve только этих двух статически проверенных наблюдений; адаптивная приёмка CRM не выполнена.

## Findings better-ui: motion и scroll

| Severity | Location | Before | After (план) | Why |
| --- | --- | --- | --- | --- |
| HIGH | `crm/src/components/CarEditorView.tsx:277` | scrollIntoView({behavior:'smooth'}) без reduced-motion guard | Выбирать auto при prefers-reduced-motion | Принудительное движение игнорирует preference |
| MEDIUM | `crm/src/components/CarEditorView.tsx:473`, `:517`, `:665`, `:686`, `:713`, `:1668` | transition-all | Только изменяющиеся свойства; progress без layout animation | Не анимировать неявно layout/все состояния |
| MEDIUM | `crm/src/components/PublicPreviewModal.tsx:133`, `:227`, `:374` | overflow-y-auto без overscroll contain | Единая scroll-зона и overscroll-behavior:contain | Скролл не должен уходить в фон overlay |

Block: HIGH в прототипе остаётся. Изменения пока не разрешены этапом задачи. Реальные focus/pressed/touch и Animations slow replay: **Not verified**.

## Функциональные blockers прототипа

Preview modal не имеет полноценного dialog semantics/keyboard focus management; isDirty не защищает переход и refresh; статусы меняются локально без авторизации/валидации сервера; createEmptyCarListing автоматически утверждает проверки/документы/услуги, которых никто не подтверждал. Исправить до любой production-интеграции.

Taste lint по `crm/src`: 13 файлов, **5 FAIL / 92 WARN** (в том числе indigo, mono, blur). Это счётчик статического сканера, не итоговый UI score; brand sand допустим по требованию проекта. CRM browser inspector/оценка screenshots **Not verified**: не установлен toolchain, отсутствует .figma config. Не подменять исходники заглушками ради скриншота. Публичные страницы проверены существующим Playwright suite, но это не визуальная приёмка CRM и не доказательство production build.

## Три наиболее полезных изменения

1. Сделать реальными авторизацию, хранение и общую published projection, сохранив публичные маршруты.
2. Превратить редактор/preview в общий слой с сайтом, разделив revision/publication/availability и защитив сохранение.
3. Убрать вымышленные данные/успехи/аналитику, настроить доступные формы, overlay и mobile рабочие списки.
