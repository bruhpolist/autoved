import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FileCheck,
  ImageOff,
  LayoutGrid,
  Maximize2,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CarListing,
  formatKm,
  formatMoney,
  validateCarListing,
} from '../data/mockData';

interface PublicPreviewModalProps {
  car: CarListing;
  onClose: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onJumpToField?: (fieldKey: string, section: 'main' | 'specs' | 'offer' | 'photos' | 'description') => void;
}

export const PublicPreviewModal: React.FC<PublicPreviewModalProps> = ({
  car,
  onClose,
  onSaveDraft,
  onPublish,
  onJumpToField,
}) => {
  const [previewMode, setPreviewMode] = useState<'card' | 'full'>('card');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [publishedSuccess, setPublishedSuccess] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const issues = validateCarListing(car);
  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');

  const readyPhotos = car.photos.filter((p) => p.status === 'ready');
  const mainPhoto = readyPhotos.find((p) => p.isMain) || readyPhotos[0];

  const checklist = [
    {
      id: 'chk-req',
      label: 'Обязательные поля заполнены (марка, модель, год)',
      ok: Boolean(car.make.trim() && car.model.trim() && car.year),
      fieldKey: 'field-make',
      section: 'main' as const,
    },
    {
      id: 'chk-price',
      label: 'Цена и валюта указаны',
      ok: Boolean(car.price && Number(car.price) > 0),
      fieldKey: 'field-price',
      section: 'main' as const,
    },
    {
      id: 'chk-specs',
      label: 'Характеристики согласованы (двигатель, КПП, привод, кузов, пробег)',
      ok: Boolean(
        car.mileageKm !== '' &&
          car.fuelType &&
          car.engineVolume.trim() &&
          car.transmission &&
          car.drivetrain &&
          car.bodyType
      ),
      fieldKey: 'field-engine',
      section: 'specs' as const,
    },
    {
      id: 'chk-photo',
      label: 'Есть главная фотография карточки',
      ok: Boolean(readyPhotos.length > 0 && readyPhotos.some((p) => p.isMain)),
      fieldKey: 'field-photos',
      section: 'photos' as const,
    },
    {
      id: 'chk-desc',
      label: 'Описание не пустое',
      ok: Boolean(car.shortDescription.trim().length >= 20),
      fieldKey: 'field-description',
      section: 'description' as const,
    },
    {
      id: 'chk-offer',
      label:
        car.offerType === 'in_stock'
          ? 'Указан тип «В наличии» и площадка осмотра'
          : 'Указан тип «Под заказ», направление и дисклеймер расчёта',
      ok:
        car.offerType === 'in_stock'
          ? Boolean(car.stockLocation.trim())
          : Boolean(car.orderDirection && car.clientNote.trim()),
      fieldKey: car.offerType === 'in_stock' ? 'field-stock-location' : 'field-client-note',
      section: 'offer' as const,
    },
  ];

  const canPublish = errors.length === 0;
  const publicUrl = `https://autoved-production.up.railway.app/cars/${car.slug || `${car.make.toLowerCase()}-${car.model.toLowerCase()}-${car.year || 'new'}`}`;

  // Расчёт примерной стоимости владения в BYN/мес как на сайте AutoVed
  const monthlyFuel = car.fuelType === 'Гибрид' ? 111 : car.fuelType === 'Дизель' ? 165 : 208;
  const monthlyService = 92;
  const monthlyInsurance = 63;
  const monthlyReserve = 172;
  const totalMonthlyByn = monthlyFuel + monthlyService + monthlyInsurance + monthlyReserve;

  const handleTriggerPublish = () => {
    if (!canPublish) return;
    onPublish();
    setPublishedSuccess(true);
  };

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(publicUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 backdrop-blur-[2px] p-3 md:p-6 overflow-y-auto">
      <div className="bg-sand border border-slate w-full max-w-[1260px] max-h-[94vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Верхняя панель проверочного экрана */}
        <div className="bg-snow border-b border-slate px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 bg-navy flex items-center justify-center flex-shrink-0">
              <Eye className="w-4 h-4 text-sand" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-ink">
                  Проверка публикации и предпросмотр на сайте AutoVed
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 bg-mist text-stone border border-slate">
                  {car.id}
                </span>
              </div>
              <p className="text-xs text-stone">
                Проверьте полноту карточки и убедитесь, как предложение увидят покупатели в каталоге и на полной странице
              </p>
            </div>
          </div>

          {/* Переключатель режима предпросмотра */}
          <div className="flex items-center gap-2">
            <div className="inline-flex border border-slate bg-sand p-0.5">
              <button
                type="button"
                onClick={() => setPreviewMode('card')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors ${
                  previewMode === 'card'
                    ? 'bg-navy text-sand'
                    : 'text-stone hover:text-ink'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Карточка в списке
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('full')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors ${
                  previewMode === 'full'
                    ? 'bg-navy text-sand'
                    : 'text-stone hover:text-ink'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Полная страница объявления
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-stone hover:text-ink border border-slate bg-snow hover:bg-mist transition-colors"
              title="Закрыть предпросмотр"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Уведомление об успешной публикации */}
        {publishedSuccess && (
          <div className="bg-emerald-900 text-sand px-6 py-4 border-b border-emerald-700 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-300 flex-shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold">
                  Объявление «{car.make} {car.model} {car.year}» переведено в статус «Опубликовано» (демо-режим CRM)
                </div>
                <div className="text-xs text-emerald-100/90 mt-0.5">
                  Карточка обновлена во внутреннем состоянии макета AutoVed. Настоящая отправка во внешнюю боевую БД в прототипе не выполняется.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono bg-emerald-950/70 px-3 py-1.5 border border-emerald-700 text-emerald-100">
                {publicUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="px-3 py-1.5 bg-sand text-ink text-xs font-semibold hover:bg-mist transition-colors flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedLink ? 'Скопировано' : 'Копировать ссылку'}
              </button>
            </div>
          </div>
        )}

        {/* Основное содержимое: слева проверка, справа витрина сайта AutoVed */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Левая колонка: проверочный чеклист перед публикацией */}
          <div className="lg:col-span-4 bg-snow border-b lg:border-b-0 lg:border-r border-slate p-5 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
                  Контроль качества AutoVed
                </span>
                <h3 className="text-base font-extrabold text-ink mt-1">
                  Готовность к публикации
                </h3>
                <p className="text-xs text-stone mt-1">
                  {canPublish
                    ? 'Все обязательные требования выполнены. Карточку можно публиковать на витрине.'
                    : `Обнаружено обязательных ошибок: ${errors.length}. Нажмите на пункт, чтобы перейти к полю.`}
                </p>
              </div>

              {/* Чеклист из 6 ключевых критериев */}
              <div className="space-y-2">
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 border text-xs flex items-start justify-between gap-3 ${
                      item.ok
                        ? 'bg-sand/50 border-slate text-ink'
                        : 'bg-red-50/70 border-red-300 text-red-950'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {item.ok ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                      )}
                      <span className="font-medium leading-snug">{item.label}</span>
                    </div>
                    {!item.ok && onJumpToField && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onJumpToField(item.fieldKey, item.section);
                        }}
                        className="text-[11px] font-semibold text-navy underline hover:text-navy-dark shrink-0"
                      >
                        К полю →
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Блокирующие ошибки */}
              {errors.length > 0 && (
                <div className="border border-red-300 bg-red-50 p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-red-900">
                    <AlertCircle className="w-4 h-4 text-red-700" />
                    Блокируют публикацию ({errors.length})
                  </div>
                  <ul className="space-y-1.5">
                    {errors.map((err) => (
                      <li key={err.id} className="flex items-center justify-between gap-2 text-xs text-red-800">
                        <span>• {err.label}</span>
                        {onJumpToField && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onJumpToField(err.fieldKey, err.section);
                            }}
                            className="text-[11px] font-semibold text-red-900 underline shrink-0"
                          >
                            Исправить
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Неблокирующие рекомендации */}
              {warnings.length > 0 && (
                <div className="border border-amber-300 bg-amber-50/70 p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                    Рекомендации (не блокируют публикацию)
                  </div>
                  <ul className="space-y-1.5">
                    {warnings.map((warn) => (
                      <li key={warn.id} className="flex items-center justify-between gap-2 text-xs text-amber-900">
                        <span>• {warn.label}</span>
                        {onJumpToField && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onJumpToField(warn.fieldKey, warn.section);
                            }}
                            className="text-[11px] font-semibold text-amber-950 underline shrink-0"
                          >
                            Заполнить
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Кнопки этапа внизу чеклиста */}
            <div className="pt-4 border-t border-slate space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onSaveDraft}
                  className="px-3 py-2.5 border border-slate bg-sand hover:bg-mist text-ink text-xs font-semibold transition-colors"
                >
                  Сохранить черновик
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode(previewMode === 'card' ? 'full' : 'card')}
                  className="px-3 py-2.5 border border-slate bg-snow hover:bg-mist text-ink text-xs font-semibold transition-colors"
                >
                  {previewMode === 'card' ? 'Полная страница' : 'Карточка в списке'}
                </button>
              </div>
              <button
                type="button"
                disabled={!canPublish}
                onClick={handleTriggerPublish}
                className={`w-full py-3 px-4 text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
                  canPublish
                    ? 'bg-navy text-sand hover:bg-navy-dark cursor-pointer'
                    : 'bg-mist text-stone cursor-not-allowed border border-slate'
                }`}
              >
                <FileCheck className="w-4 h-4" />
                Опубликовать на сайте
              </button>
            </div>
          </div>

          {/* Правая колонка: витрина публичного сайта AutoVed */}
          <div className="lg:col-span-8 bg-sand p-5 md:p-8 overflow-y-auto">
            {/* Имитация адресной строки публичного сайта */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border border-slate bg-snow px-3.5 py-2 text-xs text-stone">
              <div className="flex items-center gap-2 truncate">
                <span className="inline-block w-2 h-2 bg-emerald-600"></span>
                <span className="font-semibold text-ink">Витрина сайта AutoVed:</span>
                <span className="font-mono text-[11px] text-stone truncate">{publicUrl}</span>
              </div>
              <span className="text-[11px] uppercase tracking-wider font-semibold text-navy">
                {car.offerType === 'in_stock' ? 'Раздел: Авто в наличии' : 'Раздел: Пригон авто / Под заказ'}
              </span>
            </div>

            {previewMode === 'card' ? (
              /* РЕЖИМ 1: КАРТОЧКА В КАТАЛОГЕ AUTOVED */
              <div className="max-w-[820px] mx-auto">
                <div className="mb-4">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
                    {car.offerType === 'in_stock' ? 'Авто в наличии' : 'Пригон под заказ'}
                  </span>
                  <h2 className="text-2xl font-extrabold text-ink tracking-tight mt-1">
                    Как карточка выглядит в общем списке на сайте
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  {/* Реальная карточка сайта AutoVed */}
                  <div className="bg-sand border border-slate p-3 shadow-sm">
                    <div className="group block">
                      <div className="relative aspect-[16/10] overflow-hidden bg-mist border border-slate/60">
                        {mainPhoto ? (
                          <img
                            src={mainPhoto.url}
                            alt={`${car.make} ${car.model}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-stone p-4 text-center">
                            <ImageOff className="w-8 h-8 mb-2 text-stone/70" />
                            <span className="text-xs font-semibold text-ink">
                              Фотография ещё не загружена
                            </span>
                            <span className="text-[11px] text-stone mt-0.5">
                              На сайте не подставляется случайная заглушка — загрузите реальное фото автомобиля
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="border-b border-slate px-1 pb-5 pt-4">
                        <div className="mb-2 flex flex-wrap gap-1.5">
                          {car.offerType === 'on_order' && (
                            <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-900 bg-amber-100/90 px-2 py-0.5">
                              Под заказ · {car.orderDirection === 'Другая страна' ? car.customCountryName || 'Под заказ' : car.orderDirection}
                            </span>
                          )}
                          {car.siteBadges.length > 0 ? (
                            car.siteBadges.slice(0, 2).map((badge) => (
                              <span
                                key={badge}
                                className="text-[10px] font-semibold uppercase tracking-wide text-navy/80 bg-navy/10 px-2 py-0.5"
                              >
                                {badge}
                              </span>
                            ))
                          ) : (
                            <span className="text-[10px] font-semibold uppercase tracking-wide text-stone bg-mist px-2 py-0.5">
                              {car.offerType === 'in_stock' ? 'В наличии · Минск' : 'Расчёт под ключ'}
                            </span>
                          )}
                        </div>

                        <div className="mb-1 flex items-baseline justify-between gap-2">
                          <h3 className="text-lg font-extrabold text-ink tracking-tight">
                            {car.make || 'Марка'} {car.model || 'Модель'}
                          </h3>
                          <div className="text-right">
                            <span className="text-lg font-extrabold text-ink">
                              {car.offerType === 'on_order' && car.isPreliminaryPrice ? '~ ' : ''}
                              {formatMoney(car.price, car.currency)}
                            </span>
                          </div>
                        </div>

                        {car.offerType === 'on_order' && (
                          <div className="text-[11px] text-amber-900 font-medium mb-1.5">
                            Ориентировочная цена под ключ · не является фиксированной офертой
                          </div>
                        )}

                        <p className="text-xs text-stone leading-relaxed">
                          {[
                            car.year ? `${car.year}` : 'Год не указан',
                            formatKm(car.mileageKm),
                            car.engineVolume || car.fuelType || 'Двигатель не указан',
                            car.drivetrain || 'Привод не указан',
                          ].join(' · ')}
                        </p>

                        <div className="mt-3 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => setPreviewMode('full')}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:text-navy-dark"
                          >
                            Подробнее →
                          </button>
                          <span className="text-[11px] text-stone">
                            {readyPhotos.length} фото
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Пояснение карточки для менеджера */}
                  <div className="bg-snow border border-slate p-5 space-y-4">
                    <h4 className="text-sm font-extrabold text-ink">
                      Сводка отображаемых данных
                    </h4>
                    <dl className="space-y-2.5 text-xs">
                      <div className="flex justify-between py-1 border-b border-slate/60">
                        <dt className="text-stone">Заголовок карточки:</dt>
                        <dd className="font-semibold text-ink">
                          {car.make} {car.model}
                        </dd>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate/60">
                        <dt className="text-stone">Цена на витрине:</dt>
                        <dd className="font-semibold text-ink">
                          {formatMoney(car.price, car.currency)}
                          {car.offerType === 'on_order' && ' (ориентир)'}
                        </dd>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate/60">
                        <dt className="text-stone">Строка характеристик:</dt>
                        <dd className="font-medium text-ink text-right">
                          {car.year} · {formatKm(car.mileageKm)} · {car.engineVolume} · {car.drivetrain}
                        </dd>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate/60">
                        <dt className="text-stone">Метки доверия:</dt>
                        <dd className="font-medium text-navy text-right">
                          {car.siteBadges.join(', ') || 'Не выбраны'}
                        </dd>
                      </div>
                    </dl>

                    <button
                      type="button"
                      onClick={() => setPreviewMode('full')}
                      className="w-full py-2.5 px-4 border border-slate text-xs font-semibold text-ink hover:border-ink hover:bg-mist transition-colors flex items-center justify-center gap-1.5"
                    >
                      Открыть полную страницу автомобиля
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* РЕЖИМ 2: ПОЛНАЯ СТРАНИЦА ОБЪЯВЛЕНИЯ AUTOVED */
              <div className="bg-sand border border-slate p-5 md:p-7 space-y-8">
                {/* Шапка сайта AutoVed внутри превью */}
                <div className="flex items-center justify-between pb-4 border-b border-slate">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-navy flex items-center justify-center">
                      <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
                        <path
                          d="M1 8.5L3.5 3h7L13 8.5H1z"
                          stroke="#F4F1EB"
                          strokeWidth="1"
                          fill="none"
                          strokeLinejoin="round"
                        />
                        <circle cx="4" cy="8.5" r="1" fill="#F4F1EB" />
                        <circle cx="10" cy="8.5" r="1" fill="#F4F1EB" />
                      </svg>
                    </div>
                    <div className="leading-none">
                      <span className="font-extrabold text-ink text-sm tracking-tight block">
                        AutoVed
                      </span>
                      <span className="text-[8px] font-semibold text-stone uppercase tracking-[0.2em]">
                        Минск
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-stone">
                    {car.offerType === 'in_stock' ? 'Авто в наличии' : 'Пригон авто'} /{' '}
                    <span className="text-ink font-semibold">
                      {car.make} {car.model} {car.year}
                    </span>
                  </div>
                </div>

                {/* Главный блок: фото слева + описание и цена справа */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                  <div className="lg:col-span-7 space-y-3">
                    <div className="aspect-[16/10] bg-mist border border-slate overflow-hidden relative">
                      {readyPhotos[activePhotoIndex] ? (
                        <img
                          src={readyPhotos[activePhotoIndex].url}
                          alt={readyPhotos[activePhotoIndex].caption}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-stone">
                          <ImageOff className="w-10 h-10 mb-2 text-stone/60" />
                          <p className="text-sm font-semibold text-ink">
                            Фотографии ещё не добавлены
                          </p>
                          <p className="text-xs text-stone mt-1">
                            Загрузите реальные горизонтальные снимки автомобиля в разделе «Фотографии и медиатека»
                          </p>
                        </div>
                      )}
                    </div>

                    {readyPhotos.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {readyPhotos.map((ph, idx) => (
                          <button
                            key={ph.id}
                            type="button"
                            onClick={() => setActivePhotoIndex(idx)}
                            className={`w-20 aspect-[16/10] border overflow-hidden shrink-0 ${
                              activePhotoIndex === idx ? 'border-navy ring-1 ring-navy' : 'border-slate opacity-75'
                            }`}
                          >
                            <img src={ph.url} alt={ph.caption} className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="text-xs text-stone">
                      {readyPhotos.length} фото · Полный фотоотчёт по запросу
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-4">
                    <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
                      {car.offerType === 'in_stock' ? 'Автомобиль в наличии' : 'Автомобиль под заказ'}
                    </span>
                    <h1 className="text-3xl font-extrabold text-ink tracking-tight leading-none">
                      {car.make || 'Марка'} {car.model || 'Модель'}
                    </h1>
                    <p className="text-xs text-stone">
                      {[
                        car.year,
                        formatKm(car.mileageKm),
                        car.fuelType,
                        car.transmission,
                        car.drivetrain,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>

                    <div className="pt-1">
                      <div className="text-3xl font-extrabold text-ink">
                        {car.offerType === 'on_order' && car.isPreliminaryPrice ? '~ ' : ''}
                        {formatMoney(car.price, car.currency)}
                      </div>
                      {car.offerType === 'on_order' && (
                        <div className="mt-2 p-3 bg-amber-50 border border-amber-300 text-xs text-amber-950 leading-relaxed">
                          <strong>Ориентировочный расчёт:</strong> итоговая стоимость зависит от конкретного экземпляра автомобиля, курса валют и ставок таможенных платежей на дату покупки.
                        </div>
                      )}
                    </div>

                    <div className="border-t border-b border-slate py-3 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-stone">Происхождение</span>
                        <span className="font-semibold text-ink">
                          {car.originCountry ? `Привезён из: ${car.originCountry}` : car.orderDirection}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone">Статус</span>
                        <span className="font-semibold text-ink">
                          {car.offerType === 'in_stock'
                            ? `В наличии · ${car.stockLocation || 'Минск'}`
                            : `Под заказ · ${car.deliveryStage}`}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <span className="bg-navy text-sand py-3 px-4 text-center text-xs font-semibold">
                        {car.offerType === 'in_stock' ? 'Записаться на просмотр' : 'Получить точный расчёт'}
                      </span>
                      <span className="border border-slate bg-snow text-ink py-3 px-4 text-center text-xs font-semibold">
                        Задать вопрос
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {car.siteBadges.map((b) => (
                        <span
                          key={b}
                          className="text-[10px] font-semibold uppercase tracking-wide text-navy bg-navy/10 px-2.5 py-1"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Секция «Главное об этом автомобиле» */}
                <div className="border-t border-slate pt-6">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
                    Решение
                  </span>
                  <h2 className="text-xl font-extrabold text-ink mt-1 mb-4">
                    Главное об этом автомобиле
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    <div className="bg-snow border border-slate p-3.5">
                      <div className="text-[11px] text-stone">Источник</div>
                      <div className="text-sm font-bold text-ink mt-0.5">
                        {car.originCountry || car.orderDirection}
                      </div>
                    </div>
                    <div className="bg-snow border border-slate p-3.5">
                      <div className="text-[11px] text-stone">Пробег</div>
                      <div className="text-sm font-bold text-ink mt-0.5">
                        {formatKm(car.mileageKm)}
                      </div>
                    </div>
                    <div className="bg-snow border border-slate p-3.5">
                      <div className="text-[11px] text-stone">
                        {car.offerType === 'in_stock' ? 'Осмотр и готовность' : 'Этап доставки'}
                      </div>
                      <div className="text-sm font-bold text-ink mt-0.5">
                        {car.offerType === 'in_stock' ? car.inspectionReady : car.deliveryStage}
                      </div>
                    </div>
                    <div className="bg-snow border border-slate p-3.5">
                      <div className="text-[11px] text-stone">Двигатель</div>
                      <div className="text-sm font-bold text-ink mt-0.5">
                        {car.engineVolume} {car.powerHp ? `(${car.powerHp} л.с.)` : ''}
                      </div>
                    </div>
                    <div className="bg-snow border border-slate p-3.5">
                      <div className="text-[11px] text-stone">Привод и КПП</div>
                      <div className="text-sm font-bold text-ink mt-0.5">
                        {car.drivetrain} · {car.transmission}
                      </div>
                    </div>
                    <div className="bg-snow border border-slate p-3.5">
                      <div className="text-[11px] text-stone">Кузов и цвет</div>
                      <div className="text-sm font-bold text-ink mt-0.5">
                        {car.bodyType} · {car.color || 'Не указан'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Описание и проверка */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate pt-6">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
                      Осмотр и описание
                    </span>
                    <h3 className="text-lg font-extrabold text-ink mt-1 mb-2">
                      Комментарий AutoVed
                    </h3>
                    <p className="text-xs text-ink leading-relaxed">
                      {car.shortDescription || 'Описание ещё не заполнено менеджером.'}
                    </p>
                    {car.offerType === 'in_stock' && car.inspectionCenterNote && (
                      <div className="mt-3 p-3 bg-snow border border-slate text-xs text-ink flex items-start gap-2">
                        <ShieldCheck className="w-4 h-4 text-navy shrink-0 mt-0.5" />
                        <span>{car.inspectionCenterNote}</span>
                      </div>
                    )}
                    {car.offerType === 'on_order' && car.clientNote && (
                      <div className="mt-3 p-3 bg-snow border border-slate text-xs text-ink">
                        <div className="font-bold text-ink mb-1">Пояснение для клиента по заказу:</div>
                        {car.clientNote}
                      </div>
                    )}
                  </div>

                  {/* Оценка стоимости владения как на сайте */}
                  <div className="bg-snow border border-slate p-4">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
                      Владение
                    </span>
                    <div className="flex items-baseline justify-between mt-1 mb-2">
                      <h3 className="text-base font-extrabold text-ink">
                        Сколько стоит владеть
                      </h3>
                      <span className="text-lg font-extrabold text-navy">
                        {totalMonthlyByn} BYN/мес
                      </span>
                    </div>
                    <p className="text-[11px] text-stone mb-3">
                      Ориентировочный расчёт по формуле AutoVed (пробег 15 000 км/год, город 60%).
                    </p>
                    <div className="space-y-1.5 text-xs border-t border-slate pt-2.5">
                      <div className="flex justify-between">
                        <span className="text-stone">Топливо ({car.fuelType || 'Бензин'})</span>
                        <span className="font-semibold text-ink">{monthlyFuel} BYN/мес</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone">ТО и обслуживание</span>
                        <span className="font-semibold text-ink">{monthlyService} BYN/мес</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone">Страхование / обязательные расходы</span>
                        <span className="font-semibold text-ink">{monthlyInsurance} BYN/мес</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone">Резерв на ремонт</span>
                        <span className="font-semibold text-ink">{monthlyReserve} BYN/мес</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
