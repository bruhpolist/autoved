import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Eye,
  MessageSquare,
  TrendingUp,
} from 'lucide-react';
import {
  CarListing,
  formatKm,
  formatMoney,
  ListingStatus,
  STATUS_META,
} from '../data/mockData';

interface AnalyticsViewProps {
  cars: CarListing[];
  onEditCar: (car: CarListing) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ cars, onEditCar }) => {
  const [period, setPeriod] = useState<'7d' | '30d'>('30d');

  // Сводные показатели рассчитаны строго по данным автомобилей в таблицах
  const metrics = useMemo(() => {
    const totalViews = cars.reduce(
      (acc, c) => acc + (period === '30d' ? c.views30d : c.views7d),
      0
    );
    const totalLeads = cars.reduce(
      (acc, c) => acc + (period === '30d' ? c.leads30d : c.leads7d),
      0
    );
    const conversionPct =
      totalViews > 0 ? ((totalLeads / totalViews) * 100).toFixed(1) : '0.0';

    const inStockCars = cars.filter((c) => c.offerType === 'in_stock');
    const onOrderCars = cars.filter((c) => c.offerType === 'on_order');

    const inStockViews = inStockCars.reduce(
      (acc, c) => acc + (period === '30d' ? c.views30d : c.views7d),
      0
    );
    const inStockLeads = inStockCars.reduce(
      (acc, c) => acc + (period === '30d' ? c.leads30d : c.leads7d),
      0
    );

    const onOrderViews = onOrderCars.reduce(
      (acc, c) => acc + (period === '30d' ? c.views30d : c.views7d),
      0
    );
    const onOrderLeads = onOrderCars.reduce(
      (acc, c) => acc + (period === '30d' ? c.leads30d : c.leads7d),
      0
    );

    const sortedByViews = [...cars].sort((a, b) =>
      period === '30d' ? b.views30d - a.views30d : b.views7d - a.views7d
    );

    const carsWithoutLeads = cars.filter((c) =>
      period === '30d' ? c.leads30d === 0 : c.leads7d === 0
    );

    return {
      totalViews,
      totalLeads,
      conversionPct,
      inStockCount: inStockCars.length,
      inStockViews,
      inStockLeads,
      onOrderCount: onOrderCars.length,
      onOrderViews,
      onOrderLeads,
      sortedByViews,
      carsWithoutLeads,
    };
  }, [cars, period]);

  const periodLabel = period === '30d' ? 'за 30 дней' : 'за 7 дней';

  return (
    <div className="space-y-6">
      {/* Заголовок и переключатель периода */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate pb-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
            Эффективность витрины AutoVed · Демонстрационные данные
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-ink tracking-tight mt-1">
            Аналитика объявлений ({periodLabel})
          </h1>
        </div>

        <div className="inline-flex border border-slate bg-snow p-0.5">
          <button
            type="button"
            onClick={() => setPeriod('7d')}
            className={`px-3.5 py-2 text-xs font-semibold transition-colors ${
              period === '7d' ? 'bg-navy text-sand' : 'text-stone hover:text-ink'
            }`}
          >
            Последние 7 дней
          </button>
          <button
            type="button"
            onClick={() => setPeriod('30d')}
            className={`px-3.5 py-2 text-xs font-semibold transition-colors ${
              period === '30d' ? 'bg-navy text-sand' : 'text-stone hover:text-ink'
            }`}
          >
            Последние 30 дней
          </button>
        </div>
      </div>

      {/* 3 главные карточки с чёткой расшифровкой единиц измерения и конверсии */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-snow border border-slate p-5">
          <div className="flex items-center justify-between text-xs text-stone">
            <span>Просмотры карточек автомобилей ({periodLabel})</span>
            <Eye className="w-4 h-4 text-navy" />
          </div>
          <div className="text-3xl font-extrabold text-ink font-mono mt-2">
            {metrics.totalViews}{' '}
            <span className="text-xs font-sans font-semibold text-stone">просм.</span>
          </div>
          <p className="text-xs text-stone mt-1.5">
            Сумма просмотров всех опубликованных и зарезервированных карточек в таблице.
          </p>
        </div>

        <div className="bg-snow border border-slate p-5">
          <div className="flex items-center justify-between text-xs text-stone">
            <span>Заявки и обращения по авто ({periodLabel})</span>
            <MessageSquare className="w-4 h-4 text-navy" />
          </div>
          <div className="text-3xl font-extrabold text-navy font-mono mt-2">
            {metrics.totalLeads}{' '}
            <span className="text-xs font-sans font-semibold text-stone">обращ.</span>
          </div>
          <p className="text-xs text-stone mt-1.5">
            Записи на живой осмотр в Минске и запросы расчёта из карточек авто.
          </p>
        </div>

        <div className="bg-snow border border-slate p-5">
          <div className="flex items-center justify-between text-xs text-stone">
            <span>Конверсия просмотра в обращение</span>
            <TrendingUp className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-3xl font-extrabold text-ink font-mono mt-2">
            {metrics.conversionPct}%
          </div>
          <p className="text-xs text-navy font-semibold mt-1.5">
            {metrics.totalLeads} обращений из {metrics.totalViews} просмотров {periodLabel}
          </p>
        </div>
      </div>

      {/* Сравнение результатов «В наличии» и «Под заказ» + распределение по статусам */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-snow border border-slate p-5 space-y-4">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
              Сравнение форматов предложений
            </span>
            <h2 className="text-base font-extrabold text-ink mt-0.5">
              Результаты по типу «В наличии» и «Под заказ» ({periodLabel})
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="border border-slate bg-sand/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-ink">Авто в наличии</span>
                <span className="text-xs font-mono text-stone">
                  {metrics.inStockCount} объ.
                </span>
              </div>
              <div className="text-xl font-extrabold text-ink font-mono">
                {metrics.inStockViews} просм. → {metrics.inStockLeads} обращ.
              </div>
              <div className="text-xs text-stone">
                Конверсия:{' '}
                <strong className="text-ink">
                  {metrics.inStockViews > 0
                    ? ((metrics.inStockLeads / metrics.inStockViews) * 100).toFixed(1)
                    : '0.0'}
                  %
                </strong>{' '}
                (площадка Минск)
              </div>
            </div>

            <div className="border border-slate bg-sand/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-ink">Авто под заказ</span>
                <span className="text-xs font-mono text-stone">
                  {metrics.onOrderCount} объ.
                </span>
              </div>
              <div className="text-xl font-extrabold text-ink font-mono">
                {metrics.onOrderViews} просм. → {metrics.onOrderLeads} обращ.
              </div>
              <div className="text-xs text-stone">
                Предложения находятся в подготовке и на проверке перед публикацией в раздел «Пригон».
              </div>
            </div>
          </div>
        </div>

        {/* Динамика и структура объявлений по статусам */}
        <div className="lg:col-span-6 bg-snow border border-slate p-5 space-y-4">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
              Воронка жизненного цикла карточек
            </span>
            <h2 className="text-base font-extrabold text-ink mt-0.5">
              Распределение базы по статусам ({cars.length} авто)
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(Object.keys(STATUS_META) as ListingStatus[]).map((st) => {
              const count = cars.filter((c) => c.status === st).length;
              const meta = STATUS_META[st];
              return (
                <div
                  key={st}
                  className={`p-3 border ${meta.bg} ${meta.border} flex flex-col justify-between`}
                >
                  <span className={`text-[11px] font-semibold ${meta.text}`}>
                    {meta.label}
                  </span>
                  <span className="text-xl font-extrabold text-ink font-mono mt-1">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Нижний ряд: Наиболее просматриваемые автомобили и Объявления без обращений */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Наиболее просматриваемые */}
        <div className="lg:col-span-7 bg-snow border border-slate">
          <div className="px-5 py-4 border-b border-slate flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
                Рейтинг популярности ({periodLabel})
              </span>
              <h2 className="text-base font-extrabold text-ink mt-0.5">
                Наиболее просматриваемые автомобили
              </h2>
            </div>
            <span className="text-xs text-stone">Ед. изм.: просм. / запр.</span>
          </div>

          <div className="divide-y divide-slate">
            {metrics.sortedByViews.slice(0, 5).map((car, index) => {
              const v = period === '30d' ? car.views30d : car.views7d;
              const l = period === '30d' ? car.leads30d : car.leads7d;
              const conv = v > 0 ? ((l / v) * 100).toFixed(1) : '0.0';
              return (
                <div
                  key={car.id}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-sand/40"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 bg-mist border border-slate font-mono text-xs font-bold text-ink flex items-center justify-center">
                      {index + 1}
                    </span>
                    <div>
                      <div className="text-sm font-extrabold text-ink">
                        {car.make} {car.model} {car.year} ·{' '}
                        {formatMoney(car.price, car.currency)}
                      </div>
                      <div className="text-xs text-stone">
                        {car.id} · {STATUS_META[car.status].label} · {car.engineVolume}
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs">
                    <div className="font-bold text-ink">
                      {v} просм. / <span className="text-navy">{l} обращ.</span>
                    </div>
                    <div className="text-[11px] text-stone">Конверсия: {conv}%</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Объявления без обращений */}
        <div className="lg:col-span-5 bg-snow border border-slate">
          <div className="px-5 py-4 border-b border-slate">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-800">
              Зона внимания менеджера
            </span>
            <h2 className="text-base font-extrabold text-ink mt-0.5">
              Объявления без обращений ({metrics.carsWithoutLeads.length})
            </h2>
          </div>

          <div className="divide-y divide-slate">
            {metrics.carsWithoutLeads.map((car) => (
              <div
                key={car.id}
                className="p-4 flex items-center justify-between gap-3 hover:bg-sand/40"
              >
                <div>
                  <div className="text-sm font-extrabold text-ink">
                    {car.make} {car.model} {car.year}
                  </div>
                  <div className="text-xs text-stone mt-0.5">
                    Статус: <strong>{STATUS_META[car.status].label}</strong> ·{' '}
                    {period === '30d' ? car.views30d : car.views7d} просм. · 0 обращ.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onEditCar(car)}
                  className="px-3 py-1.5 border border-slate bg-snow hover:bg-mist text-xs font-semibold text-navy shrink-0 flex items-center gap-1"
                >
                  Проверить
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
