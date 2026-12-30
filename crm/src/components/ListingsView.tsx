import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  Filter,
  ImageOff,
  MoreHorizontal,
  Plus,
  PowerOff,
  RotateCcw,
  Search,
  UploadCloud,
} from 'lucide-react';
import {
  CarListing,
  formatKm,
  formatMoney,
  ListingStatus,
  MANAGERS,
  OfferType,
  STATUS_META,
  validateCarListing,
} from '../data/mockData';

interface ListingsViewProps {
  cars: CarListing[];
  initialStatusFilter?: string;
  globalSearchQuery: string;
  onCreateNew: () => void;
  onEdit: (car: CarListing) => void;
  onPreview: (car: CarListing) => void;
  onDuplicate: (car: CarListing) => void;
  onChangeStatus: (carId: string, newStatus: ListingStatus) => void;
}

export const ListingsView: React.FC<ListingsViewProps> = ({
  cars,
  initialStatusFilter = 'all',
  globalSearchQuery,
  onCreateNew,
  onEdit,
  onPreview,
  onDuplicate,
  onChangeStatus,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter);
  const [typeFilter, setTypeFilter] = useState<'all' | OfferType>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [makeModelFilter, setMakeModelFilter] = useState<string>('');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week'>('all');

  // Модальное окно подтверждения публикации или снятия с публикации
  const [confirmDialog, setConfirmDialog] = useState<{
    car: CarListing;
    action: 'publish' | 'unpublish';
  } | null>(null);

  const [openMenuCarId, setOpenMenuCarId] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
    }
  }, [initialStatusFilter]);

  const uniqueCountries = useMemo(() => {
    const set = new Set<string>();
    cars.forEach((c) => {
      if (c.originCountry) set.add(c.originCountry);
    });
    return Array.from(set);
  }, [cars]);

  const filteredCars = useMemo(() => {
    return cars.filter((car) => {
      if (statusFilter !== 'all' && car.status !== statusFilter) return false;
      if (typeFilter !== 'all' && car.offerType !== typeFilter) return false;
      if (countryFilter !== 'all' && car.originCountry !== countryFilter) return false;
      if (assigneeFilter !== 'all' && car.assignee !== assigneeFilter) return false;

      if (dateFilter === 'today' && !car.updatedAt.toLowerCase().includes('сегодня') && !car.updatedAt.toLowerCase().includes('только')) {
        return false;
      }

      const priceNum = Number(car.price || 0);
      if (minPrice && priceNum < Number(minPrice)) return false;
      if (maxPrice && priceNum > Number(maxPrice)) return false;

      const localQuery = makeModelFilter.trim().toLowerCase();
      if (localQuery) {
        const haystack = `${car.make} ${car.model} ${car.id} ${car.vin}`.toLowerCase();
        if (!haystack.includes(localQuery)) return false;
      }

      const globalQ = globalSearchQuery.trim().toLowerCase();
      if (globalQ) {
        const haystack = `${car.make} ${car.model} ${car.id} ${car.vin} ${car.assignee} ${car.year}`.toLowerCase();
        if (!haystack.includes(globalQ)) return false;
      }

      return true;
    });
  }, [
    cars,
    statusFilter,
    typeFilter,
    countryFilter,
    assigneeFilter,
    dateFilter,
    minPrice,
    maxPrice,
    makeModelFilter,
    globalSearchQuery,
  ]);

  const resetFilters = () => {
    setStatusFilter('all');
    setTypeFilter('all');
    setCountryFilter('all');
    setMakeModelFilter('');
    setMinPrice('');
    setMaxPrice('');
    setAssigneeFilter('all');
    setDateFilter('all');
  };

  const handleRequestPublishToggle = (car: CarListing) => {
    if (car.status === 'published') {
      setConfirmDialog({ car, action: 'unpublish' });
    } else {
      setConfirmDialog({ car, action: 'publish' });
    }
    setOpenMenuCarId(null);
  };

  return (
    <div className="space-y-5">
      {/* Заголовок страницы объявлений */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate pb-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
            Каталог и база предложений
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-ink tracking-tight mt-1">
            Объявления AutoVed ({filteredCars.length} из {cars.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="px-4 py-2.5 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold flex items-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Добавить автомобиль
        </button>
      </div>

      {/* Быстрые вкладки по статусам */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`px-3 py-1.5 text-xs font-semibold border shrink-0 transition-colors ${
            statusFilter === 'all'
              ? 'bg-navy text-sand border-navy'
              : 'bg-snow text-stone border-slate hover:text-ink'
          }`}
        >
          Все ({cars.length})
        </button>
        {(Object.keys(STATUS_META) as ListingStatus[]).map((stKey) => {
          const count = cars.filter((c) => c.status === stKey).length;
          const meta = STATUS_META[stKey];
          return (
            <button
              key={stKey}
              type="button"
              onClick={() => setStatusFilter(stKey)}
              className={`px-3 py-1.5 text-xs font-semibold border shrink-0 flex items-center gap-1.5 transition-colors ${
                statusFilter === stKey
                  ? 'bg-navy text-sand border-navy'
                  : 'bg-snow text-ink border-slate hover:bg-mist'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  statusFilter === stKey ? 'bg-sand' : meta.dot
                }`}
              />
              <span>{meta.label}</span>
              <span className="font-mono text-[11px] opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Панель фильтров: тип, марка/модель, страна, диапазон цены, ответственный, дата обновления */}
      <div className="bg-snow border border-slate p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-navy" />
            Фильтры рабочего списка
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-stone hover:text-navy flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            Сбросить фильтры
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Марка и модель */}
          <div className="relative">
            <label className="block text-[11px] text-stone mb-1">Марка, модель или VIN</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={makeModelFilter}
                onChange={(e) => setMakeModelFilter(e.target.value)}
                placeholder="RAV4, Tiguan, XC60..."
                className="w-full border border-slate bg-sand/40 pl-8 pr-2.5 py-1.5 text-xs text-ink focus:border-navy focus:bg-snow focus:outline-none"
              />
            </div>
          </div>

          {/* Тип предложения */}
          <div>
            <label className="block text-[11px] text-stone mb-1">Тип предложения</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | OfferType)}
              className="w-full border border-slate bg-sand/40 px-2.5 py-1.5 text-xs text-ink focus:border-navy focus:bg-snow focus:outline-none"
            >
              <option value="all">Все типы</option>
              <option value="in_stock">В наличии (Минск)</option>
              <option value="on_order">Под заказ (Пригон)</option>
            </select>
          </div>

          {/* Страна происхождения */}
          <div>
            <label className="block text-[11px] text-stone mb-1">Страна происхождения</label>
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="w-full border border-slate bg-sand/40 px-2.5 py-1.5 text-xs text-ink focus:border-navy focus:bg-snow focus:outline-none"
            >
              <option value="all">Все страны</option>
              {uniqueCountries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </div>

          {/* Диапазон цены */}
          <div>
            <label className="block text-[11px] text-stone mb-1">Диапазон цены ($)</label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="От 20000"
                className="w-full border border-slate bg-sand/40 px-2 py-1.5 text-xs font-mono text-ink focus:border-navy focus:outline-none"
              />
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="До 40000"
                className="w-full border border-slate bg-sand/40 px-2 py-1.5 text-xs font-mono text-ink focus:border-navy focus:outline-none"
              />
            </div>
          </div>

          {/* Ответственный */}
          <div>
            <label className="block text-[11px] text-stone mb-1">Ответственный</label>
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="w-full border border-slate bg-sand/40 px-2.5 py-1.5 text-xs text-ink focus:border-navy focus:bg-snow focus:outline-none"
            >
              <option value="all">Все сотрудники</option>
              {MANAGERS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Дата последнего обновления */}
          <div>
            <label className="block text-[11px] text-stone mb-1">Дата обновления</label>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as 'all' | 'today' | 'week')}
              className="w-full border border-slate bg-sand/40 px-2.5 py-1.5 text-xs text-ink focus:border-navy focus:bg-snow focus:outline-none"
            >
              <option value="all">За всё время</option>
              <option value="today">Обновлено сегодня</option>
              <option value="week">За последние 7 дней</option>
            </select>
          </div>
        </div>
      </div>

      {/* ДЕСКТОПНАЯ ТАБЛИЦА ОБЪЯВЛЕНИЙ */}
      <div className="hidden lg:block bg-snow border border-slate overflow-visible">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate bg-sand/70 text-[11px] font-bold uppercase tracking-wider text-stone">
              <th className="py-3 px-4">Автомобиль</th>
              <th className="py-3 px-3">Цена</th>
              <th className="py-3 px-3">Год и пробег</th>
              <th className="py-3 px-3">Двигатель и привод</th>
              <th className="py-3 px-3">Тип</th>
              <th className="py-3 px-3">Статус</th>
              <th className="py-3 px-3">Просм. / Обращ.</th>
              <th className="py-3 px-3">Обновлено</th>
              <th className="py-3 px-4 text-right">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate text-xs">
            {filteredCars.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-stone">
                  По выбранным фильтрам автомобили не найдены. Попробуйте сбросить условия фильтрации.
                </td>
              </tr>
            ) : (
              filteredCars.map((car) => {
                const mainPhoto = car.photos.find((p) => p.isMain) || car.photos[0];
                const st = STATUS_META[car.status];
                return (
                  <tr
                    key={car.id}
                    className="hover:bg-sand/40 transition-colors group"
                  >
                    {/* Фото + Марка, модель и год */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-20 aspect-[16/10] bg-mist border border-slate shrink-0 overflow-hidden flex items-center justify-center">
                          {mainPhoto && mainPhoto.status === 'ready' ? (
                            <img
                              src={mainPhoto.url}
                              alt={`${car.make} ${car.model}`}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageOff className="w-4 h-4 text-stone/60" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onEdit(car)}
                              className="text-sm font-extrabold text-ink hover:text-navy text-left"
                            >
                              {car.make} {car.model} {car.year}
                            </button>
                          </div>
                          <div className="text-[11px] text-stone flex items-center gap-2 mt-0.5">
                            <span className="font-mono">{car.id}</span>
                            <span>·</span>
                            <span>{car.originCountry || 'Европа'}</span>
                            {car.vin && (
                              <>
                                <span>·</span>
                                <span className="font-mono text-[10px]">{car.vin.slice(0, 8)}…</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Цена */}
                    <td className="py-3 px-3 font-mono">
                      <div className="text-sm font-extrabold text-ink">
                        {car.offerType === 'on_order' && car.isPreliminaryPrice ? '~ ' : ''}
                        {formatMoney(car.price, car.currency)}
                      </div>
                      {car.offerType === 'on_order' && (
                        <span className="text-[10px] text-amber-800 font-sans">Ориентир под ключ</span>
                      )}
                    </td>

                    {/* Год и пробег */}
                    <td className="py-3 px-3">
                      <div className="font-semibold text-ink">{car.year} г.</div>
                      <div className="text-stone font-mono text-[11px]">
                        {formatKm(car.mileageKm)}
                      </div>
                    </td>

                    {/* Двигатель и привод */}
                    <td className="py-3 px-3">
                      <div className="font-semibold text-ink">
                        {car.engineVolume || car.fuelType}
                        {car.powerHp ? ` · ${car.powerHp} л.с.` : ''}
                      </div>
                      <div className="text-stone text-[11px]">
                        {car.drivetrain} · {car.transmission}
                      </div>
                    </td>

                    {/* Тип предложения */}
                    <td className="py-3 px-3">
                      {car.offerType === 'in_stock' ? (
                        <span className="inline-block px-2 py-0.5 bg-navy/10 text-navy font-semibold text-[11px]">
                          В наличии
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 bg-mist text-ink border border-slate font-semibold text-[11px]">
                          Под заказ
                        </span>
                      )}
                    </td>

                    {/* Статус объявления */}
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 border text-[11px] font-semibold ${st.bg} ${st.text} ${st.border}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                      {car.publishErrorReason && (
                        <div className="text-[10px] text-red-700 mt-1 max-w-[180px] leading-tight">
                          {car.publishErrorReason}
                        </div>
                      )}
                    </td>

                    {/* Просмотры и обращения */}
                    <td className="py-3 px-3 font-mono">
                      <div className="text-ink font-semibold">{car.views30d} просм.</div>
                      <div className="text-navy font-bold text-[11px]">
                        {car.leads30d} обращ.
                      </div>
                    </td>

                    {/* Дата обновления и ответственный */}
                    <td className="py-3 px-3">
                      <div className="text-ink font-medium">{car.updatedAt}</div>
                      <div className="text-[11px] text-stone">{car.assignee}</div>
                    </td>

                    {/* Меню действий */}
                    <td className="py-3 px-4 text-right relative">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(car)}
                          className="px-2.5 py-1.5 border border-slate bg-snow hover:bg-mist text-ink font-semibold text-[11px] transition-colors"
                          title="Редактировать"
                        >
                          Редактировать
                        </button>
                        <button
                          type="button"
                          onClick={() => onPreview(car)}
                          className="p-1.5 border border-slate bg-snow hover:bg-mist text-stone hover:text-navy transition-colors"
                          title="Предпросмотр на сайте"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuCarId(openMenuCarId === car.id ? null : car.id)
                            }
                            className="p-1.5 border border-slate bg-snow hover:bg-mist text-stone hover:text-ink transition-colors"
                            title="Ещё действия"
                          >
                            <MoreHorizontal className="w-3.5 h-3.5" />
                          </button>

                          {openMenuCarId === car.id && (
                            <div className="absolute right-0 mt-1 w-48 bg-snow border border-slate shadow-xl z-30 py-1 text-left">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuCarId(null);
                                  onEdit(car);
                                }}
                                className="w-full px-3 py-2 text-xs text-ink hover:bg-mist flex items-center gap-2"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-stone" />
                                Редактировать
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuCarId(null);
                                  onPreview(car);
                                }}
                                className="w-full px-3 py-2 text-xs text-ink hover:bg-mist flex items-center gap-2"
                              >
                                <Eye className="w-3.5 h-3.5 text-stone" />
                                Предпросмотр
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuCarId(null);
                                  onDuplicate(car);
                                }}
                                className="w-full px-3 py-2 text-xs text-ink hover:bg-mist flex items-center gap-2"
                              >
                                <Copy className="w-3.5 h-3.5 text-stone" />
                                Дублировать
                              </button>
                              <div className="border-t border-slate my-1" />
                              <button
                                type="button"
                                onClick={() => handleRequestPublishToggle(car)}
                                className={`w-full px-3 py-2 text-xs font-semibold flex items-center gap-2 ${
                                  car.status === 'published'
                                    ? 'text-red-800 hover:bg-red-50'
                                    : 'text-navy hover:bg-mist'
                                }`}
                              >
                                {car.status === 'published' ? (
                                  <>
                                    <PowerOff className="w-3.5 h-3.5" />
                                    Снять с публикации
                                  </>
                                ) : (
                                  <>
                                    <UploadCloud className="w-3.5 h-3.5" />
                                    Опубликовать на сайте
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* МОБИЛЬНЫЕ КАРТОЧКИ ОБЪЯВЛЕНИЙ (для телефонов и планшетов) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
        {filteredCars.map((car) => {
          const mainPhoto = car.photos.find((p) => p.isMain) || car.photos[0];
          const st = STATUS_META[car.status];
          return (
            <div key={car.id} className="bg-snow border border-slate p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-24 aspect-[16/10] bg-mist border border-slate shrink-0 overflow-hidden flex items-center justify-center">
                  {mainPhoto && mainPhoto.status === 'ready' ? (
                    <img
                      src={mainPhoto.url}
                      alt={`${car.make} ${car.model}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageOff className="w-5 h-5 text-stone/60" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 border text-[10px] font-semibold ${st.bg} ${st.text} ${st.border}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                      {st.label}
                    </span>
                    <span className="font-mono text-[11px] text-stone">{car.id}</span>
                  </div>
                  <h3 className="text-base font-extrabold text-ink mt-1 truncate">
                    {car.make} {car.model} {car.year}
                  </h3>
                  <div className="text-sm font-extrabold text-navy font-mono">
                    {car.offerType === 'on_order' && '~ '}
                    {formatMoney(car.price, car.currency)}
                  </div>
                </div>
              </div>

              <div className="text-xs text-stone border-t border-b border-slate py-2 flex flex-wrap justify-between gap-2">
                <span>
                  {formatKm(car.mileageKm)} · {car.engineVolume} · {car.drivetrain}
                </span>
                <span className="font-mono text-ink">
                  {car.views30d} просм. / {car.leads30d} запр.
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onEdit(car)}
                    className="px-3 py-1.5 bg-navy text-sand text-xs font-semibold"
                  >
                    Редактировать
                  </button>
                  <button
                    type="button"
                    onClick={() => onPreview(car)}
                    className="px-3 py-1.5 border border-slate bg-sand text-ink text-xs font-semibold"
                  >
                    Предпросмотр
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onDuplicate(car)}
                    className="px-2.5 py-1.5 border border-slate text-xs text-stone hover:text-ink"
                  >
                    Дублировать
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRequestPublishToggle(car)}
                    className="px-2.5 py-1.5 border border-slate text-xs font-semibold text-ink"
                  >
                    {car.status === 'published' ? 'Снять' : 'На сайт'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Модальное подтверждение публикации или снятия с публикации */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4">
          <div className="bg-snow border border-slate max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              {confirmDialog.action === 'unpublish' ? (
                <PowerOff className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-navy shrink-0 mt-0.5" />
              )}
              <div>
                <h3 className="text-base font-extrabold text-ink">
                  {confirmDialog.action === 'unpublish'
                    ? 'Снять объявление с публикации на сайте?'
                    : 'Опубликовать объявление на сайте AutoVed?'}
                </h3>
                <p className="text-xs text-stone mt-1 leading-relaxed">
                  Автомобиль:{' '}
                  <strong className="text-ink">
                    {confirmDialog.car.make} {confirmDialog.car.model} {confirmDialog.car.year} (
                    {formatMoney(confirmDialog.car.price, confirmDialog.car.currency)})
                  </strong>
                </p>
                {confirmDialog.action === 'unpublish' ? (
                  <p className="text-xs text-stone mt-2">
                    Карточка исчезнет из публичного раздела «Авто в наличии / Пригон», но останется в базе CRM со всей историей просмотров и заявок.
                  </p>
                ) : (
                  (() => {
                    const errs = validateCarListing(confirmDialog.car).filter(
                      (i) => i.severity === 'error'
                    );
                    return errs.length > 0 ? (
                      <div className="mt-3 p-3 bg-red-50 border border-red-300 text-xs text-red-900 space-y-1">
                        <div className="font-bold">
                          Нельзя опубликовать: не заполнены обязательные поля ({errs.length})
                        </div>
                        <ul className="list-disc pl-4">
                          {errs.map((e) => (
                            <li key={e.id}>{e.label}</li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <p className="text-xs text-stone mt-2">
                        Все обязательные поля проверены. Объявление станет доступно в каталоге AutoVed.
                      </p>
                    );
                  })()
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 border border-slate bg-sand hover:bg-mist text-xs font-semibold text-ink"
              >
                Отмена
              </button>
              {confirmDialog.action === 'unpublish' ? (
                <button
                  type="button"
                  onClick={() => {
                    onChangeStatus(confirmDialog.car.id, 'unpublished');
                    setConfirmDialog(null);
                  }}
                  className="px-4 py-2 bg-ink hover:bg-navy-dark text-sand text-xs font-semibold"
                >
                  Подтвердить снятие
                </button>
              ) : validateCarListing(confirmDialog.car).some((i) => i.severity === 'error') ? (
                <button
                  type="button"
                  onClick={() => {
                    const target = confirmDialog.car;
                    setConfirmDialog(null);
                    onEdit(target);
                  }}
                  className="px-4 py-2 bg-navy text-sand text-xs font-semibold"
                >
                  Перейти к заполнению полей →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onChangeStatus(confirmDialog.car.id, 'published');
                    setConfirmDialog(null);
                  }}
                  className="px-4 py-2 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold"
                >
                  Подтвердить публикацию
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
