# AutoVed Telegram Lead Delivery

## Переменные окружения

Нужны только серверные переменные:

- `TELEGRAM_BOT_TOKEN` — токен бота из BotFather.
- `TELEGRAM_CHAT_ID` — строковый ID чата, группы или канала. Для групп ID часто отрицательный, например `-1001234567890`.
- `TELEGRAM_REQUEST_TIMEOUT_MS` — таймаут отправки, по умолчанию `15000`.

Не добавляйте эти переменные с префиксом `NEXT_PUBLIC_`.

## Настройка бота

1. Создайте бота в BotFather и сохраните токен.
2. Добавьте бота в нужный чат или группу.
3. Получите `chat_id` удобным безопасным способом: через временный диагностический endpoint Telegram, отдельный локальный скрипт или админский инструмент хостинга.
4. Задайте `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID` в Railway/production окружении.
5. Перезапустите или redeploy сервис.
6. Отправьте тестовую заявку со staging/production формы и проверьте сообщение в Telegram.

## Что отправляется

Все заявки сайта идут через единый `/api/leads` pipeline:

- заявки по автомобилю;
- подбор автомобиля;
- сравнение автомобилей;
- калькулятор пригона;
- продажа автомобиля;
- trade-in.

Сообщение формируется на сервере plain text, на русском языке, без raw JSON и внутренних технических ключей. Клиентские формы не знают токен Telegram и не вызывают Telegram API напрямую.

## Проверка формата без отправки

Локально можно посмотреть пример сообщений:

```bash
npm run telegram:preview
```

Скрипт не использует `TELEGRAM_BOT_TOKEN`, не вызывает Telegram API и печатает только synthetic/demo данные.

## Ошибки доставки

Основные коды в серверных логах:

- `provider_not_configured` — не задан `TELEGRAM_BOT_TOKEN` или `TELEGRAM_CHAT_ID`.
- `provider_rejected` — Telegram отклонил запрос.
- `provider_rate_limited` — Telegram вернул 429.
- `provider_unavailable` — Telegram вернул 5xx.
- `invalid_provider_response` — ответ Telegram не распознан.
- `provider_timeout` — истёк таймаут.
- `provider_request_failed` — сеть или runtime ошибка.
- `message_too_long` — сообщение превысило безопасный лимит.

В production `E2E_LEAD_DELIVERY` должен быть пустым.
