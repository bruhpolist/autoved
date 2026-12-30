# Проверки CRM: baseline и приёмка

## Текущее состояние после реализации и визуальной доработки

2026-11-04: исходные проблемы baseline ниже исправлены. TypeScript, ESLint и production build проходят. Domain/security/lead tests: 171 passed; PostgreSQL integration: 7 passed; Playwright: 75 passed, 9 намеренных пропусков повторов CRM-сценариев. Настоящие Telegram-сообщения в тестах не отправлялись.

Связанные селекты проверены браузером: блокировка следующего шага, загрузка моделей, выбор модификации и заполнение двигателя, сброс зависимых значений, сохранение неполного черновика, запрет публикации, сохранение и повторное открытие истории доставки. Проверены ширины 1440/1280/768/390/320, long-string preview, RTL, удвоение текста, native dialog focus/Escape. Zoom проверен как эквивалентный CSS viewport/DPR, не native browser zoom. Подробности визуального контроля — [crm-ui-review.md](crm-ui-review.md).

## Архив первоначального аудита

Дата baseline: 2026-11-04. Код не менялся. Исходная рабочая копия содержит untracked `crm/`.

## Выполнено на этапе аудита

| Проверка | Результат | Пояснение |
| --- | --- | --- |
| `npm test` | Среда не дала стартовать tsx CLI | Sandbox EPERM при создании IPC socket. Проверка выполнена эквивалентным node:test запуском ниже |
| `node --import tsx --conditions=react-server --test tests/*.test.ts` | **168 passed, 0 failed** | Тот же существующий набор domain/security/lead/market tests; без отправки реальных заявок |
| `npx tsc --noEmit` | **FAIL, 36 диагностик** | Все в crm: отсутствуют lucide-react/Vite/plugins/.figma config и вытекающие implicit any. Root include захватывает входящий reference prototype |
| `npm run lint` | **FAIL: 4 errors, 32 warnings** | Все в crm: setState-in-effect CarEditorView:178 и ListingsView:68, 2 explicit-any vite.config:243–244; unused imports и img warnings |
| `npx eslint app components lib hooks scripts tests next.config.ts playwright.config.ts` | **PASS** | Действующий код без прототипа отдельно проверен. Это не отменяет красного полного lint |
| `npm run build` | **FAIL** | Webpack compile successful, Next type check падает на включённом crm. Production runtime/production inspector не проверены |
| `npm run test:e2e` | **64 passed, 8 failed** из 72 | Chromium 1440×900, 375×812, 320×700, 768×1024, dev server :3100; Telegram отключён, Kufar отключён. 36 responsive route smoke прошли. Два import journey падают на каждом viewport |
| Taste source lint `lint.mjs --app crm/src` | **5 FAIL, 92 WARN** | 13 файлов. Статические house-rule findings, не browser measurements |
| CRM browser inspect/keyboard/zoom/RTL/animation replay | **Not verified** | У прототипа нет установленного Vite/lucide toolchain, отсутствует импортируемый .figma/make/site.json. Ради аудита dependencies/config не менялись |
| PostgreSQL schema/transactions и реальный Telegram/storage | **Not verified** | Оценены исходники, внешние сервисы и production данные не трогались |

Локальные полные логи baseline: `/tmp/autoved-crm-audit-{tests,types,lint,main-lint,build,e2e,taste}.log` (временные, не гарантированы между сессиями). Браузерные trace/video/screenshot failures — `test-results/`, HTML report — `playwright-report/` (gitignored).

### Причина 8 E2E failures

`tests/e2e/customer-journeys.spec.ts:49` и `:94`: timeout 45s на `getByLabel('Стоимость автомобиля, $').fill(...)`, строки 55/100. В `app/import/page.tsx:760` NumberField рисует label без htmlFor и input без id; TextField имеет тот же дефект на :778. По открытой desktop failure screenshot поле визуально присутствует, но не имеет программной связи с label. Это существующая accessibility regression, не доказательство неработающей формулы расчёта и не повод объявить весь suite green. Исправление в этапе A; затем полный повтор suite, поскольку дальнейшие шаги этих двух сценариев ещё не проверены.

Все перечисленные проверки — baseline до интеграции. Они не подтверждают готовность несуществующей CRM и не заменяют production gate. Никаких новых тестов бизнес-логики пока не добавлялось: меняется только документация.

## После утверждения: обязательная матрица

### Авторизация и безопасность

- [ ] Anonymous `/crm/*`, direct `/api/crm/*` и Server Actions не выдают данные/не изменяют БД; login не циклически редиректит сам на себя.
- [ ] Просроченная/поддельная/отозванная сессия; disabled user; logout/replay; CSRF/Origin и rate limits.
- [ ] Matrix admin/manager/editor; публикация и settings запрещены editor, contacts недоступны без capability. Проверять server response, а не скрытые кнопки.
- [ ] HTML/RSC/JS/metadata/cache не содержат private draft, lead PII, VIN/секретов/неразрешённых notes. Robots/noindex не считаются контролем доступа.

### Автомобили и БД

- [ ] Empty repository не загружает INITIAL_* или demo fallback в production.
- [ ] Create draft → refresh/read-back → edit nested field; все history/inspection/categories/source/labels/considerations/modelGuide сохранены.
- [ ] Absent patch сохраняет значение, explicit clear удаляет только допустимое поле; unknown/forbidden fields отвергаются.
- [ ] USD, engineCC, enums, finite/positive pricing, 0 mileage, year границы; electric/EUR не обходят общий контракт.
- [ ] Реальный PostgreSQL: constraints, transaction rollback, version conflict, одновременные publish/unpublish, отсутствие частично переключённой ревизии.
- [ ] Некорректный publish прямым HTTP запрещён; валидный publish атомарен; save draft действующего объявления не меняет live revision.
- [ ] Unpublish исключает прямые ID/slug, Home, Catalog, selection/compare/alternatives, metadata/sitemap; reserved/sold по согласованной политике.
- [ ] Публикация нового автомобиля видна без rebuild; slug collision/изменение URL не ломают старые ссылки.

### Фото и предпросмотр

- [ ] Фактический upload/download/delete, проверка signature/MIME/размера/pixels, traversal/executable/SVG/HTML отказ, ownership и запрет arbitrary remote fetch.
- [ ] Pending/error upload не публикуется; reorder/main доступны keyboard/touch; удаление не ломает опубликованную revision.
- [ ] Preview unsaved text/price/photo на реальном CarCard и общей full page; после закрытия нет сохранения/публикации/лида.
- [ ] Incomplete draft показывает missing value/photo, не fake number/photo; private preview не имеет публичной URL-доступности.
- [ ] Dirty internal navigation, back, refresh и close предупреждают; failed save сохраняет локальный ввод; submit во время pending не дублируется.

### Заявки и клиенты

- [ ] Все шесть source и пять intent проходят существующий union validator; несовместимые варианты запрещены.
- [ ] Основной и legacy API сохраняют исходный snapshot/comment/contact/receivedAt без потери старого response contract или с явно утверждённой новой семантикой.
- [ ] Same idempotency key + same body → replay без дубля; другой body → conflict; concurrent request/restart/multi-instance проверены.
- [ ] Telegram timeout/429/5xx не теряют durable lead, retry не создаёт второго клиента; ambiguous delivery честно отражена.
- [ ] Compare/selection привязываются к нескольким авто; смена цены/снятие авто не изменяют исторический snapshot.
- [ ] Status/assignee/comment read-back и actor/time audit; запрет подделки автора из payload.
- [ ] Совпадение имени не merge; общий телефон — candidate review, явная связь/разделение с журналом; старый Telegram export только по утверждённому сценарию.

### Контент, метрики, настройки

- [ ] Home delivered/article teaser create/edit/draft/publish/unpublish; source/make/model/price/story/excerpt не теряются.
- [ ] Нет несуществующих public article links/body/SEO. Неподтверждённые истории и proof не засеваются автоматически.
- [ ] Dashboard aggregates соответствуют тем же фильтрам списка; задачи реальны и ведут к действию.
- [ ] Lead count ≠ unique clients; page views ≠ sessions; неизвестная конверсия unavailable, а не 0%. Нулевой измеренный count остаётся 0.
- [ ] Period/timezone Europe/Minsk и согласованная дата события; тестовые отправки не production analytics.
- [ ] Settings persisted/read-back и реально используются текущими calculators/contacts; прежние snapshots не пересчитаны; версия FX/effectiveAt/source сохранена.
- [ ] Experimental offer policy не становится approved автоматически через сохранение settings.

### UI и регрессии

- [ ] 1440, 1280/1366 ноутбук, 768, 390/375 и 320px; long model/VIN, empty/error/loading, 200% zoom, RTL и long-string pseudo-localization.
- [ ] Общие края, minmax(0,1fr)/min-width:0; нет viewport overflow/скрытой primary action; локальная широкая таблица имеет cue/keyboard scroll.
- [ ] Dialog accessible name/role, focus trap/restore, Escape; labels связаны с input; статусы читаются без цвета.
- [ ] Hover только hover pointer, disabled не press-scale; reduced-motion, transitions конкретных свойств, overlay overscroll contain, sticky scroll padding/safe areas.
- [ ] Onest действительно загружен; contrast измерен; numeric alignment; один icon style, без моноширинных декоративных labels.
- [ ] Taste app lint + production inspector; открыть screenshots всех ширин, записать app critique, исправить top three, повторить gate. Сейчас ни одного CRM screenshot score не заявлять.
- [ ] Полный type/lint/unit/build/E2E; API regression, ID/slug URLs/query/navigation, публичные lead snapshots, metadata/robots/sitemap. Только после green gates считать реализацию принятой.
