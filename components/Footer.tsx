import Link from 'next/link'

import type {SiteSettings} from "@/lib/domain/crm/settings"
export default function Footer({settings}:{settings:SiteSettings}) {
  return (
    <footer className="bg-pitch text-sand/70">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-14">
          <div className="md:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-7 h-7 bg-navy flex items-center justify-center flex-shrink-0">
                <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
                  <path d="M1 8.5L3.5 3h7L13 8.5H1z" stroke="#F4F1EB" strokeWidth="1" fill="none" strokeLinejoin="round"/>
                  <circle cx="4" cy="8.5" r="1" fill="#F4F1EB"/>
                  <circle cx="10" cy="8.5" r="1" fill="#F4F1EB"/>
                </svg>
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-extrabold text-sand text-[15px] tracking-tight">AutoVed</span>
                <span className="text-[9px] font-semibold text-sand/40 uppercase tracking-[0.2em]">Минск</span>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-sand/60">
              Помогаем выбрать, привезти и купить автомобиль в Беларуси. Без скрытых наценок.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <a href={`tel:${settings.phone}`} className="text-sm font-medium text-sand/80 hover:text-sand transition-colors">
                {settings.phone}
              </a>
              <a href={settings.telegramUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-sand/80 hover:text-sand transition-colors flex items-center gap-1.5">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="flex-shrink-0">
                  <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                </svg>
                {settings.telegramUrl.replace("https://t.me/", "@")}
              </a>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sand/40 mb-4">Услуги</p>
            <ul className="flex flex-col gap-2.5">
              {[
                { to: '/cars', label: 'Авто в наличии' },
                { to: '/import', label: 'Пригон из Европы' },
                { to: '/import', label: 'Пригон из России' },
                { to: '/select', label: 'Подбор автомобиля' },
                { to: '/sell', label: 'Продать автомобиль' },
              ].map(({ to, label }) => (
                <li key={label}>
                  <Link href={to} className="text-sm text-sand/60 hover:text-sand transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sand/40 mb-4">Инструменты</p>
            <ul className="flex flex-col gap-2.5">
              {[
                { label: 'Калькулятор пригона' },
                { label: 'Стоимость владения' },
                { label: 'Сравнение автомобилей' },
                { label: 'Что за бюджет?' },
              ].map(({ label }) => (
                <li key={label}>
                  <Link href="/" className="text-sm text-sand/60 hover:text-sand transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sand/40 mb-4">Полезное</p>
            <ul className="flex flex-col gap-2.5">
              {[
                { label: 'О нас' },
                { label: 'Как мы работаем' },
                { label: 'Статьи и советы' },
                { label: 'Отзывы' },
              ].map(({ label }) => (
                <li key={label}>
                  <span className="text-sm text-sand/60 cursor-pointer hover:text-sand transition-colors">
                    {label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-sand/10 pt-8 flex flex-col md:flex-row justify-between gap-4">
          <p className="text-xs text-sand/40">
            © 2024 AutoVed. Все права защищены. ООО «АвтоВед», УНП 123456789.
          </p>
          <div className="flex gap-6">
            <span className="text-xs text-sand/40 cursor-pointer hover:text-sand/60 transition-colors">
              Политика конфиденциальности
            </span>
            <span className="text-xs text-sand/40 cursor-pointer hover:text-sand/60 transition-colors">
              Условия использования
            </span>
          </div>
        </div>

        <p className="mt-4 text-xs text-sand/30 leading-relaxed">
          Все расчёты на сайте являются ориентировочными и предоставляются в информационных целях.
          Точные суммы таможенных платежей и стоимость доставки уточняйте у нашего специалиста.
        </p>
      </div>
    </footer>
  )
}
