import React, { useState } from 'react';
import { CheckCircle2, Globe, MapPin, ShieldCheck } from 'lucide-react';
import { MANAGERS } from '../data/mockData';

export const SettingsView: React.FC = () => {
  const [saved, setSaved] = useState(false);
  const [defaultFee, setDefaultFee] = useState(1500);
  const [defaultEuDelivery, setDefaultEuDelivery] = useState(1600);
  const [defaultRuDelivery, setDefaultRuDelivery] = useState(1100);
  const [defaultStockLocation, setDefaultStockLocation] = useState(
    'Минск, ул. Тимирязева 74 (крытый паркинг)'
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="border-b border-slate pb-4">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
          Параметры витрины и шаблонов AutoVed
        </span>
        <h1 className="text-2xl md:text-3xl font-extrabold text-ink tracking-tight mt-1">
          Настройки CRM и параметров сайта
        </h1>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-snow border border-slate p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
            <MapPin className="w-4 h-4 text-navy" />
            Шаблоны для раздела «Авто в наличии»
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-ink mb-1">
                Площадка осмотра по умолчанию (чтобы не вводить вручную)
              </label>
              <input
                type="text"
                value={defaultStockLocation}
                onChange={(e) => setDefaultStockLocation(e.target.value)}
                className="w-full border border-slate bg-sand/40 px-3 py-2 text-ink"
              />
            </div>
            <div>
              <label className="block font-bold text-ink mb-1">
                Партнёрский техцентр диагностики в Минске
              </label>
              <input
                type="text"
                defaultValue="АвтоТехЦентр Минск (комплексный осмотр 110 точек)"
                className="w-full border border-slate bg-sand/40 px-3 py-2 text-ink"
              />
            </div>
          </div>
        </div>

        <div className="bg-snow border border-slate p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
            <Globe className="w-4 h-4 text-navy" />
            Базовые коэффициенты для предложений «Под заказ»
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-ink mb-1">
                Услуги подбора и сопровождения AutoVed ($)
              </label>
              <input
                type="number"
                value={defaultFee}
                onChange={(e) => setDefaultFee(Number(e.target.value))}
                className="w-full border border-slate bg-sand/40 px-3 py-2 font-mono text-ink"
              />
            </div>
            <div>
              <label className="block font-bold text-ink mb-1">
                Базовая логистика из Европы ($)
              </label>
              <input
                type="number"
                value={defaultEuDelivery}
                onChange={(e) => setDefaultEuDelivery(Number(e.target.value))}
                className="w-full border border-slate bg-sand/40 px-3 py-2 font-mono text-ink"
              />
            </div>
            <div>
              <label className="block font-bold text-ink mb-1">
                Базовая доставка из России ($)
              </label>
              <input
                type="number"
                value={defaultRuDelivery}
                onChange={(e) => setDefaultRuDelivery(Number(e.target.value))}
                className="w-full border border-slate bg-sand/40 px-3 py-2 font-mono text-ink"
              />
            </div>
          </div>
        </div>

        <div className="bg-snow border border-slate p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
            <ShieldCheck className="w-4 h-4 text-navy" />
            Сотрудники отдела продаж и пригона AutoVed
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {MANAGERS.map((m, idx) => (
              <div
                key={m}
                className="p-3 bg-sand/50 border border-slate flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-ink">{m}</div>
                  <div className="text-[11px] text-stone">
                    {idx === 0
                      ? 'Старший менеджер · Авто в наличии и выкуп'
                      : idx === 1
                      ? 'Специалист по пригону из Европы'
                      : 'Менеджер по работе с клиентами и публикациям'}
                  </div>
                </div>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-900 border border-emerald-300 text-[10px] font-semibold">
                  Активен
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-5 py-2.5 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold"
          >
            Сохранить настройки по умолчанию
          </button>
          {saved && (
            <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Шаблоны сохранены
            </span>
          )}
        </div>
      </form>
    </div>
  );
};
