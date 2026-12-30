import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  ImagePlus,
  Inbox,
  Layers,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  CarListing,
  formatKm,
  formatMoney,
  SiteLead,
  STATUS_META,
} from '../data/mockData';

interface OverviewViewProps {
  cars: CarListing[];
  leads: SiteLead[];
  onCreateNewCar: () => void;
  onEditCar: (car: CarListing) => void;
  onPreviewCar: (car: CarListing) => void;
  onUnpublishCarWithConfirm: (car: CarListing) => void;
  onQuickUpdatePrice: (carId: string, newPrice: number) => void;
  onOpenLead: (lead: SiteLead) => void;
  onNavigateTab: (tab: string, presetStatusFilter?: string) => void;
}

const CHART_SERIES = {
  '7d': {
    label: 'За последние 7 дней',
    totalViews: 139,
    totalLeads: 7,
    points: [
      { day: 'Пн', views: 18, leads: 1 },
      { day: 'Вт', views: 22, leads: 1 },
      { day: 'Ср', views: 19, leads: 0 },
      { day: 'Чт', views: 25, leads: 2 },
      { day: 'Пт', views: 21, leads: 1 },
      { day: 'Сб', views: 20, leads: 1 },
      { day: 'Вс', views: 14, leads: 1 },
    ],
  },
  '30d': {
    label: 'За последние 30 дней',
    totalViews: 484,
    totalLeads: 18,
    points: [
      { day: '1–5 мая', views: 74, leads: 3 },
      { day: '6–10 мая', views: 86, leads: 3 },
      { day: '11–15 мая', views: 92, leads: 4 },
      { day: '16–20 мая', views: 68, leads: 2 },
      { day: '21–25 мая', views: 81, leads: 3 },
      { day: '26–30 мая', views: 83, leads: 3 },
    ],
  },
  month: {
    label: 'За этот месяц (май)',
    totalViews: 420,
    totalLeads: 18,
    points: [
      { day: 'Нед. 1', views: 98, leads: 4 },
      { day: 'Нед. 2', views: 114, leads: 5 },
      { day: 'Нед. 3', views: 102, leads: 4 },
      { day: 'Нед. 4', views: 106, leads: 5 },
    ],
  },
};

export const OverviewView: React.FC<OverviewViewProps> = ({
  cars,
  leads,
  onCreateNewCar,
  onEditCar,
  onPreviewCar,
  onUnpublishCarWithConfirm,
  onQuickUpdatePrice,
  onOpenLead,
  onNavigateTab,
}) => {
  const [period, setPeriod] = useState<'7d' | '30d' | 'month'>('30d');
  const [quickPriceOpenId, setQuickPriceOpenId] = useState<string | null>(null);
  const [quickPriceVal, setQuickPriceVal] = useState<number>(26400);

  const publishedCount = cars.filter((c) => c.status === 'published').length;
  const draftsCount = cars.filter((c) => c.status === 'draft').length;
  const inReviewCount = cars.filter((c) => c.status === 'in_review').length;
  const needsUpdateCount = cars.filter((c) => c.needsPriceUpdate || c.status === 'reserved').length;
  const unansweredLeadsCount = leads.filter((l) => l.status === 'new').length;
  const errorOrIncompleteCount = cars.filter(
    (c) => c.status === 'publish_error' || c.status === 'needs_info'
  ).length;

  const activeChart = CHART_SERIES[period];
  const maxViews = Math.max(...activeChart.points.map((p) => p.views), 1);

  // Конкретные карточки для блока «Требуют внимания»
  const carNeedsPrice = cars.find((c) => c.needsPriceUpdate) || cars[1];
  const carNeedsPhotos = cars.find((c) => c.photos.length === 0) || cars.find((c) => c.status === 'needs_info');
  const carNeedsCheck =
    cars.find((c) => c.status === 'publish_error') || cars.find((c) => c.status === 'in_review');
  const unansweredLead = leads.find((l) => l.status === 'new') || leads[0];
  const reservedCarToUnpublish =
    cars.find((c) => c.status === 'reserved') || cars.find((c) => c.status === 'published');

  return (
    <div className="space-y-6">
      {/* Заголовок и главное действие */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate pb-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
            Рабочий стол AutoVed · Минск
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-ink tracking-tight mt-1">
            Обзор витрины и текущих задач
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateTab('listings')}
            className="px-4 py-2.5 border border-slate bg-snow hover:bg-mist text-xs font-semibold text-ink transition-colors"
          >
            Все объявления ({cars.length})
          </button>
          <button
            type="button"
            onClick={onCreateNewCar}
            className="px-4 py-2.5 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Добавить автомобиль
          </button>
        </div>
      </div>

      {/* 6 оперативных карточек состояния CRM */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateTab('listings', 'published')}
          className="text-left bg-snow border border-slate hover:border-navy p-4 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-xs text-stone">
            <span>На сайте</span>
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-ink font-mono mt-2">{publishedCount}</div>
          <div className="text-[11px] text-stone mt-1">Активные карточки в каталоге</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('listings', 'draft')}
          className="text-left bg-snow border border-slate hover:border-navy p-4 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-xs text-stone">
            <span>Черновики</span>
            <FileEdit className="w-3.5 h-3.5 text-stone" />
          </div>
          <div className="text-2xl font-extrabold text-ink font-mono mt-2">{draftsCount}</div>
          <div className="text-[11px] text-stone mt-1">В работе у менеджеров</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('listings', 'in_review')}
          className="text-left bg-snow border border-slate hover:border-navy p-4 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-xs text-stone">
            <span>Ожидают проверки</span>
            <Clock className="w-3.5 h-3.5 text-navy" />
          </div>
          <div className="text-2xl font-extrabold text-navy font-mono mt-2">{inReviewCount}</div>
          <div className="text-[11px] text-stone mt-1">Готовы к предпросмотру</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('listings', 'all')}
          className="text-left bg-snow border border-slate hover:border-navy p-4 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-xs text-stone">
            <span>Нужно обновить</span>
            <RefreshCw className="w-3.5 h-3.5 text-amber-700" />
          </div>
          <div className="text-2xl font-extrabold text-ink font-mono mt-2">{needsUpdateCount}</div>
          <div className="text-[11px] text-stone mt-1">Актуализация цены / резерва</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('leads')}
          className="text-left bg-snow border border-slate hover:border-navy p-4 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-xs text-stone">
            <span>Заявки без ответа</span>
            <Inbox className="w-3.5 h-3.5 text-navy" />
          </div>
          <div className="text-2xl font-extrabold text-navy font-mono mt-2">
            {unansweredLeadsCount}
          </div>
          <div className="text-[11px] text-navy font-semibold mt-1">Новые обращения с сайта →</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('listings', 'publish_error')}
          className="text-left bg-red-50/60 border border-red-300 hover:border-red-600 p-4 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-xs text-red-900 font-semibold">
            <span>Ошибки / неполные</span>
            <AlertCircle className="w-3.5 h-3.5 text-red-600" />
          </div>
          <div className="text-2xl font-extrabold text-red-900 font-mono mt-2">
            {errorOrIncompleteCount}
          </div>
          <div className="text-[11px] text-red-800 mt-1">Блокируют публикацию</div>
        </button>
      </div>

      {/* Основная сетка: слева «Требуют внимания» (7 колонок), справа раздельный график просмотров и обращений (5 колонок) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Блок «Требуют внимания» с 5 конкретными действиями */}
        <div className="lg:col-span-7 bg-snow border border-slate">
          <div className="px-5 py-4 border-b border-slate flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-navy">
                Приоритетные задачи смены
              </span>
              <h2 className="text-base font-extrabold text-ink mt-0.5">
                Требуют внимания ({5})
              </h2>
            </div>
            <span className="text-xs text-stone">Прямой переход к действию</span>
          </div>

          <div className="divide-y divide-slate">
            {/* 1. Обновить цену */}
            {carNeedsPrice && (
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-sand/40 transition-colors">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 bg-amber-100 text-amber-900">
                      Актуализация прайса
                    </span>
                    <span className="text-xs font-mono text-stone">{carNeedsPrice.id}</span>
                  </div>
                  <div className="text-sm font-extrabold text-ink">
                    {carNeedsPrice.make} {carNeedsPrice.model} {carNeedsPrice.year} ·{' '}
                    {formatMoney(carNeedsPrice.price, carNeedsPrice.currency)}
                  </div>
                  <p className="text-xs text-stone">
                    На сайте более 14 дней без корректировки цены ({carNeedsPrice.views30d} просм.,{' '}
                    {carNeedsPrice.leads30d} обращ.).
                  </p>
                  {quickPriceOpenId === carNeedsPrice.id && (
                    <div className="pt-2 flex items-center gap-2">
                      <input
                        type="number"
                        value={quickPriceVal}
                        onChange={(e) => setQuickPriceVal(Number(e.target.value))}
                        className="w-32 border border-slate bg-snow px-2.5 py-1 text-xs font-mono font-bold text-ink"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onQuickUpdatePrice(carNeedsPrice.id, quickPriceVal);
                          setQuickPriceOpenId(null);
                        }}
                        className="px-3 py-1 bg-navy text-sand text-xs font-semibold"
                      >
                        Сохранить ${quickPriceVal}
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickPriceVal(Number(carNeedsPrice.price || 26900) - 400);
                      setQuickPriceOpenId(
                        quickPriceOpenId === carNeedsPrice.id ? null : carNeedsPrice.id
                      );
                    }}
                    className="px-3 py-2 border border-slate bg-snow hover:bg-mist text-ink text-xs font-semibold transition-colors"
                  >
                    Обновить цену
                  </button>
                </div>
              </div>
            )}

            {/* 2. Добавить фотографии */}
            {carNeedsPhotos && (
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-sand/40 transition-colors">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 bg-amber-100 text-amber-900">
                      Требует заполнения
                    </span>
                    <span className="text-xs font-mono text-stone">{carNeedsPhotos.id}</span>
                  </div>
                  <div className="text-sm font-extrabold text-ink">
                    {carNeedsPhotos.make} {carNeedsPhotos.model} {carNeedsPhotos.year} ·{' '}
                    {formatMoney(carNeedsPhotos.price, carNeedsPhotos.currency)}
                  </div>
                  <p className="text-xs text-stone">
                    Карточка не может быть опубликована: не загружены фотографии с площадки и краткое описание.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEditCar(carNeedsPhotos)}
                  className="px-3 py-2 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold shrink-0 transition-colors flex items-center gap-1.5"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Добавить фотографии
                </button>
              </div>
            )}

            {/* 3. Проверить данные */}
            {carNeedsCheck && (
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-sand/40 transition-colors">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 bg-red-100 text-red-900">
                      Ошибка публикации
                    </span>
                    <span className="text-xs font-mono text-stone">{carNeedsCheck.id}</span>
                  </div>
                  <div className="text-sm font-extrabold text-ink">
                    {carNeedsCheck.make} {carNeedsCheck.model} {carNeedsCheck.year} (Под заказ)
                  </div>
                  <p className="text-xs text-red-800">
                    {carNeedsCheck.publishErrorReason ||
                      'Не отмечена главная фотография карточки для витрины каталога.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEditCar(carNeedsCheck)}
                  className="px-3 py-2 border border-red-300 bg-red-50 hover:bg-red-100 text-red-950 text-xs font-semibold shrink-0 transition-colors"
                >
                  Проверить данные
                </button>
              </div>
            )}

            {/* 4. Ответить на заявку */}
            {unansweredLead && (
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-sand/40 transition-colors">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 bg-navy/10 text-navy">
                      Новое обращение · {unansweredLead.createdAt}
                    </span>
                    <span className="text-xs font-semibold text-ink">
                      {unansweredLead.clientName}
                    </span>
                  </div>
                  <div className="text-sm font-extrabold text-ink">
                    {unansweredLead.carTitle || unansweredLead.requestSummary}
                  </div>
                  <p className="text-xs text-stone line-clamp-1">
                    «{unansweredLead.clientMessage}»
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLead(unansweredLead)}
                  className="px-3 py-2 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold shrink-0 transition-colors"
                >
                  Ответить на заявку
                </button>
              </div>
            )}

            {/* 5. Снять с публикации */}
            {reservedCarToUnpublish && (
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-sand/40 transition-colors">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 bg-indigo-100 text-indigo-900">
                      Внесён задаток
                    </span>
                    <span className="text-xs font-mono text-stone">
                      {reservedCarToUnpublish.id}
                    </span>
                  </div>
                  <div className="text-sm font-extrabold text-ink">
                    {reservedCarToUnpublish.make} {reservedCarToUnpublish.model}{' '}
                    {reservedCarToUnpublish.year} ·{' '}
                    {formatMoney(reservedCarToUnpublish.price, reservedCarToUnpublish.currency)}
                  </div>
                  <p className="text-xs text-stone">
                    Автомобиль зарезервирован клиентом до 18 мая — снимите с активной выдачи, чтобы не принимать лишние звонки.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUnpublishCarWithConfirm(reservedCarToUnpublish)}
                  className="px-3 py-2 border border-slate bg-snow hover:bg-mist text-ink text-xs font-semibold shrink-0 transition-colors"
                >
                  Снять с публикации
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Правая колонка: Компактный график просмотров и обращений за период */}
        <div className="lg:col-span-5 bg-snow border border-slate p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate pb-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
                Активность витрины · Демо-данные
              </span>
              <h2 className="text-base font-extrabold text-ink mt-0.5">
                Просмотры и обращения
              </h2>
              <p className="text-xs text-stone mt-0.5">{activeChart.label}</p>
            </div>

            {/* Переключатели периода: «7 дней», «30 дней», «Этот месяц» */}
            <div className="inline-flex border border-slate bg-sand p-0.5">
              {(
                [
                  { id: '7d', label: '7 дней' },
                  { id: '30d', label: '30 дней' },
                  { id: 'month', label: 'Этот месяц' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPeriod(tab.id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    period === tab.id ? 'bg-navy text-sand' : 'text-stone hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Раздельные сводные плашки: Просмотры карточек (ед.) и Целевые обращения (заявки) */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-sand/60 border border-slate p-3.5">
              <div className="flex items-center justify-between text-xs text-stone">
                <span>Просмотры карточек</span>
                <Eye className="w-3.5 h-3.5 text-stone" />
              </div>
              <div className="text-2xl font-extrabold text-ink font-mono mt-1">
                {activeChart.totalViews}
              </div>
              <div className="text-[11px] text-stone mt-0.5">
                Уникальные открытия страниц авто
              </div>
            </div>

            <div className="bg-navy/5 border border-navy/30 p-3.5">
              <div className="flex items-center justify-between text-xs text-navy font-semibold">
                <span>Целевые обращения</span>
                <MessageSquare className="w-3.5 h-3.5 text-navy" />
              </div>
              <div className="text-2xl font-extrabold text-navy font-mono mt-1">
                {activeChart.totalLeads}
              </div>
              <div className="text-[11px] text-stone mt-0.5">
                Конверсия:{' '}
                <strong className="text-ink">
                  {((activeChart.totalLeads / activeChart.totalViews) * 100).toFixed(1)}%
                </strong>
              </div>
            </div>
          </div>

          {/* Двухуровневая визуализация без смешивания единиц измерения */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between text-[11px] text-stone">
              <span className="font-semibold text-ink">
                Динамика по интервалам (отдельно просмотры и заявки)
              </span>
              <span>Ед. изм.: просм. / шт.</span>
            </div>

            <div className="space-y-2.5">
              {activeChart.points.map((pt) => {
                const widthPct = Math.round((pt.views / maxViews) * 100);
                return (
                  <div key={pt.day} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink w-20">{pt.day}</span>
                      <div className="flex items-center gap-3 font-mono text-xs">
                        <span className="text-stone">{pt.views} просм.</span>
                        <span className="px-1.5 py-0.5 bg-navy text-sand font-bold text-[11px]">
                          {pt.leads} обращ.
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2.5 bg-mist flex items-center overflow-hidden">
                      <div
                        className="h-full bg-navy/75 transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate flex items-center justify-between text-xs">
            <span className="text-stone">
              Лидер по обращениям: <strong className="text-ink">Toyota RAV4 2021</strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('analytics')}
              className="font-semibold text-navy hover:text-navy-dark"
            >
              Подробная аналитика →
            </button>
          </div>
        </div>
      </div>

      {/* Нижний блок: Опубликованные автомобили на витрине AutoVed (быстрый контроль) */}
      <div className="bg-snow border border-slate">
        <div className="px-5 py-4 border-b border-slate flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
              Актуальная витрина https://autoved-production.up.railway.app
            </span>
            <h2 className="text-base font-extrabold text-ink mt-0.5">
              Опубликованные автомобили на сайте ({publishedCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('listings')}
            className="text-xs font-semibold text-navy hover:text-navy-dark"
          >
            Перейти к полному списку и фильтрам →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate">
          {cars
            .filter((c) => c.status === 'published')
            .slice(0, 4)
            .map((car) => {
              const mainPhoto = car.photos.find((p) => p.isMain) || car.photos[0];
              return (
                <div key={car.id} className="p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="aspect-[16/10] bg-mist border border-slate overflow-hidden mb-3">
                      {mainPhoto && (
                        <img
                          src={mainPhoto.url}
                          alt={`${car.make} ${car.model}`}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1 mb-1.5">
                      {car.siteBadges.slice(0, 2).map((b) => (
                        <span
                          key={b}
                          className="text-[10px] font-semibold uppercase tracking-wide text-navy/80 bg-navy/10 px-1.5 py-0.5"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-ink">
                        {car.make} {car.model}
                      </h3>
                      <span className="text-sm font-extrabold text-ink font-mono">
                        {formatMoney(car.price, car.currency)}
                      </span>
                    </div>
                    <p className="text-xs text-stone mt-0.5">
                      {car.year} · {formatKm(car.mileageKm)} · {car.engineVolume} · {car.drivetrain}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-slate/70 flex items-center justify-between text-xs">
                    <span className="text-stone font-mono text-[11px]">
                      {car.views30d} просм. · {car.leads30d} запр.
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onPreviewCar(car)}
                        className="text-stone hover:text-navy font-semibold"
                      >
                        Превью
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditCar(car)}
                        className="text-navy hover:text-navy-dark font-bold"
                      >
                        Изменить
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
