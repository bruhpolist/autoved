import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Eye,
  FileCheck,
  Globe,
  GripVertical,
  History,
  ImageOff,
  ImagePlus,
  Info,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CAR_CATALOG_PRESETS,
  CarListing,
  CarPhoto,
  Currency,
  formatKm,
  formatMoney,
  ListingStatus,
  MANAGERS,
  OfferType,
  SITE_BADGE_OPTIONS,
  STATUS_META,
  validateCarListing,
} from '../data/mockData';
import { PublicPreviewModal } from './PublicPreviewModal';

interface CarEditorViewProps {
  initialCar?: CarListing | null;
  onSave: (car: CarListing, publishImmediately?: boolean) => void;
  onDuplicate: (car: CarListing) => void;
  onCancel: () => void;
}

const SAMPLE_GALLERY_POOL = [
  {
    url: 'https://images.unsplash.com/photo-1748214547306-360d11024747?w=800&h=560&fit=crop&auto=format',
    caption: 'Экстерьер 3/4 спереди (горизонтальный 16:10)',
  },
  {
    url: 'https://images.unsplash.com/photo-1656199133291-8bd65cc1369f?w=800&h=560&fit=crop&auto=format',
    caption: 'Вид сбоку на дневном свету',
  },
  {
    url: 'https://images.unsplash.com/photo-1687039618665-9588be0d3fe4?w=800&h=560&fit=crop&auto=format',
    caption: 'Передняя панель и рулевое колесо',
  },
  {
    url: 'https://images.unsplash.com/photo-1656772118305-1c1937d1717a?w=800&h=560&fit=crop&auto=format',
    caption: 'Салон и сиденья первого ряда',
  },
  {
    url: 'https://images.unsplash.com/photo-1759477444231-44fe6af69b10?w=800&h=560&fit=crop&auto=format',
    caption: 'Детали оптики и решётки радиатора',
  },
];

export function createEmptyCarListing(offerType: OfferType = 'in_stock'): CarListing {
  return {
    id: `AV-${Math.floor(1050 + Math.random() * 90)}`,
    slug: '',
    offerType,
    status: 'draft',
    make: '',
    model: '',
    year: 2021,
    price: '',
    currency: 'USD',
    mileageKm: '',
    fuelType: '',
    engineVolume: '',
    powerHp: '',
    transmission: '',
    drivetrain: '',
    bodyType: '',
    color: '',
    vin: '',
    originCountry: offerType === 'in_stock' ? 'Германия' : 'Европа',
    shortDescription: '',
    features: ['Климат-контроль', 'Подогрев сидений', 'Парктроники'],
    photos: [],
    stockLocation: offerType === 'in_stock' ? 'Минск, ул. Тимирязева 74' : '',
    inspectionReady: 'Готов к осмотру в Минске',
    historyCheckStatus: 'Проверена по VIN и СТО',
    siteBadges: offerType === 'in_stock' ? ['История проверена'] : ['Из Европы'],
    documentsInfo: 'Таможенное удостоверение РБ, сервисная история, 2 ключа',
    inspectionCenterNote: 'Проверен в АвтоТехЦентре в Минске',
    orderDirection: 'Европа (Германия)',
    customCountryName: '',
    deliveryStage: 'Подбор вариантов на аукционах',
    clientNote:
      'Ориентировочный расчёт под ключ до Минска. Финальная стоимость зависит от конкретного экземпляра, курса валют и ставок таможенных платежей на дату выкупа.',
    isPreliminaryPrice: true,
    priceBreakdown: {
      carNetto: 16500,
      delivery: 1600,
      customsAndDuties: 5900,
      autovedFee: 1500,
    },
    assignee: 'Алексей Воронов',
    updatedAt: 'Только что',
    updatedDateISO: '2025-05-14',
    views30d: 0,
    leads30d: 0,
    views7d: 0,
    leads7d: 0,
    historyLogs: [],
  };
}

export const CarEditorView: React.FC<CarEditorViewProps> = ({
  initialCar,
  onSave,
  onDuplicate,
  onCancel,
}) => {
  const isEditingExisting = Boolean(initialCar);
  const [typeSelectedStepDone, setTypeSelectedStepDone] = useState<boolean>(Boolean(initialCar));
  const [car, setCar] = useState<CarListing>(() =>
    initialCar ? JSON.parse(JSON.stringify(initialCar)) : createEmptyCarListing('in_stock')
  );

  // Секции формы: обязательные открыты сразу, дополнительные раскрываются
  const [openSections, setOpenSections] = useState<{
    main: boolean;
    specs: boolean;
    offer: boolean;
    photos: boolean;
    description: boolean;
    extra: boolean;
  }>({
    main: true,
    specs: true,
    offer: true,
    photos: true,
    description: true,
    extra: false,
  });

  // Мобильный пошаговый режим
  const [mobileStep, setMobileStep] = useState<number>(0);

  // Состояния UI
  const [showMakeSuggestions, setShowMakeSuggestions] = useState(false);
  const [showModelSuggestions, setShowModelSuggestions] = useState(false);
  const [newFeatureInput, setNewFeatureInput] = useState('');
  const [draggedPhotoIdx, setDraggedPhotoIdx] = useState<number | null>(null);
  const [highlightedField, setHighlightedField] = useState<string | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const formContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialCar) {
      setCar(JSON.parse(JSON.stringify(initialCar)));
      setTypeSelectedStepDone(true);
      setIsDirty(false);
    }
  }, [initialCar]);

  const updateCar = <K extends keyof CarListing>(key: K, value: CarListing[K]) => {
    setCar((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  // Автодополнение марок и моделей
  const availableMakes = Object.keys(CAR_CATALOG_PRESETS);
  const filteredMakes = availableMakes.filter((m) =>
    m.toLowerCase().includes(car.make.toLowerCase())
  );
  const makePreset = CAR_CATALOG_PRESETS[car.make];
  const availableModels = makePreset ? makePreset.models : [];

  const applyModelPreset = (
    makeName: string,
    modelObj: (typeof CAR_CATALOG_PRESETS)[string]['models'][number]
  ) => {
    setCar((prev) => ({
      ...prev,
      make: makeName,
      model: modelObj.name,
      bodyType: prev.bodyType || modelObj.defaultBody,
      drivetrain: prev.drivetrain || modelObj.defaultDrivetrain,
      engineVolume: prev.engineVolume || modelObj.defaultEngine,
      fuelType: prev.fuelType || modelObj.defaultFuel,
      transmission: prev.transmission || modelObj.defaultTransmission,
      powerHp: prev.powerHp || modelObj.defaultPower,
      slug: `${makeName.toLowerCase()}-${modelObj.name.toLowerCase().replace(/\s+/g, '-')}-${prev.year || 2021}`,
    }));
    setIsDirty(true);
    setShowModelSuggestions(false);
  };

  // Валидация и прогресс заполнения
  const issues = useMemo(() => validateCarListing(car), [car]);
  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');

  const totalRequiredChecks = 8;
  const completedRequiredChecks = Math.max(0, totalRequiredChecks - errors.length);
  const progressPercent = Math.round((completedRequiredChecks / totalRequiredChecks) * 100);

  // Список изменённых полей относительно исходной карточки (diff при редактировании)
  const changedFieldsSummary = useMemo(() => {
    if (!initialCar) return [];
    const diffs: { label: string; before: string; after: string }[] = [];
    if (initialCar.price !== car.price || initialCar.currency !== car.currency) {
      diffs.push({
        label: 'Цена',
        before: formatMoney(initialCar.price, initialCar.currency),
        after: formatMoney(car.price, car.currency),
      });
    }
    if (initialCar.status !== car.status) {
      diffs.push({
        label: 'Статус',
        before: STATUS_META[initialCar.status].label,
        after: STATUS_META[car.status].label,
      });
    }
    if (initialCar.shortDescription !== car.shortDescription) {
      diffs.push({
        label: 'Описание',
        before: initialCar.shortDescription ? `${initialCar.shortDescription.slice(0, 36)}…` : 'Пусто',
        after: car.shortDescription ? `${car.shortDescription.slice(0, 36)}…` : 'Пусто',
      });
    }
    const initMain = initialCar.photos.find((p) => p.isMain)?.url;
    const currMain = car.photos.find((p) => p.isMain)?.url;
    if (initialCar.photos.length !== car.photos.length || initMain !== currMain) {
      diffs.push({
        label: 'Фотографии',
        before: `${initialCar.photos.length} фото`,
        after: `${car.photos.length} фото (обновлён состав/главный кадр)`,
      });
    }
    return diffs;
  }, [initialCar, car]);

  const jumpToField = (
    fieldKey: string,
    section: 'main' | 'specs' | 'offer' | 'photos' | 'description'
  ) => {
    setOpenSections((prev) => ({ ...prev, [section]: true }));
    const stepMap: Record<typeof section, number> = {
      main: 0,
      specs: 1,
      offer: 2,
      photos: 3,
      description: 4,
    };
    setMobileStep(stepMap[section]);
    setHighlightedField(fieldKey);
    setTimeout(() => {
      const el = document.getElementById(fieldKey);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const input = el.querySelector('input, select, textarea') as HTMLElement | null;
        input?.focus();
      }
    }, 100);
    setTimeout(() => setHighlightedField(null), 2600);
  };

  // Операции с фотографиями
  const handleAddBatchPhotos = () => {
    const existingUrls = new Set(car.photos.map((p) => p.url));
    const candidates = SAMPLE_GALLERY_POOL.filter((item) => !existingUrls.has(item.url));
    const toAdd = (candidates.length > 0 ? candidates.slice(0, 2) : SAMPLE_GALLERY_POOL.slice(0, 1)).map(
      (item, idx) =>
        ({
          id: `ph-${Date.now()}-${idx}`,
          url: item.url,
          caption: item.caption,
          isMain: car.photos.length === 0 && idx === 0,
          orientation: 'landscape',
          status: 'uploading',
        }) as CarPhoto
    );

    const nextPhotos = [...car.photos, ...toAdd];
    updateCar('photos', nextPhotos);

    // Имитация быстрой загрузки на сервер
    setTimeout(() => {
      setCar((prev) => ({
        ...prev,
        photos: prev.photos.map((p) =>
          p.status === 'uploading' ? { ...p, status: 'ready' } : p
        ),
      }));
    }, 650);
  };

  const handleSimulateErrorPhoto = () => {
    const errorPhoto: CarPhoto = {
      id: `ph-err-${Date.now()}`,
      url: '',
      caption: 'IMG_9921_vertical_scan.heic',
      isMain: false,
      orientation: 'portrait',
      status: 'error',
      errorMessage:
        'Неподдерживаемый формат HEIC / вертикальный кадр 9:16. Используйте горизонтальные JPG/WEBP от 1200×800 px.',
    };
    updateCar('photos', [...car.photos, errorPhoto]);
  };

  const handleSetMainPhoto = (photoId: string) => {
    updateCar(
      'photos',
      car.photos.map((p) => ({
        ...p,
        isMain: p.id === photoId && p.status === 'ready',
      }))
    );
  };

  const handleDeletePhoto = (photoId: string) => {
    const filtered = car.photos.filter((p) => p.id !== photoId);
    // Если удалили главное фото, но остались готовые — не назначаем молча или назначаем первое только по желанию
    updateCar('photos', filtered);
  };

  const handleReplacePhoto = (photoId: string) => {
    const replacement =
      SAMPLE_GALLERY_POOL[Math.floor(Math.random() * SAMPLE_GALLERY_POOL.length)];
    updateCar(
      'photos',
      car.photos.map((p) =>
        p.id === photoId
          ? {
              ...p,
              url: replacement.url,
              caption: `${replacement.caption} (заменено)`,
              status: 'ready',
              orientation: 'landscape',
              errorMessage: undefined,
            }
          : p
      )
    );
  };

  const handleMovePhoto = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= car.photos.length) return;
    const copy = [...car.photos];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    updateCar('photos', copy);
  };

  const handleSaveDraft = () => {
    const nextStatus: ListingStatus =
      errors.length > 0 && car.status === 'needs_info' ? 'needs_info' : 'draft';
    const updated: CarListing = {
      ...car,
      status: car.status === 'published' ? 'published' : nextStatus,
      updatedAt: 'Только что',
    };
    setCar(updated);
    setIsDirty(false);
    onSave(updated, false);
    setSavedToast('Черновик сохранён в CRM');
    setTimeout(() => setSavedToast(null), 2800);
  };

  const handlePublishFromEditor = () => {
    if (errors.length > 0) {
      const firstError = errors[0];
      jumpToField(firstError.fieldKey, firstError.section);
      setSavedToast('Заполните обязательные поля перед публикацией');
      setTimeout(() => setSavedToast(null), 3000);
      return;
    }
    setShowPreviewModal(true);
  };

  const handleConfirmPublish = () => {
    const newLogs = [...car.historyLogs];
    if (initialCar && initialCar.price !== car.price) {
      newLogs.unshift({
        id: `hl-${Date.now()}-p`,
        date: 'Сегодня, сейчас',
        author: car.assignee,
        field: 'Цена',
        oldValue: formatMoney(initialCar.price, initialCar.currency),
        newValue: formatMoney(car.price, car.currency),
      });
    }
    if (!initialCar || initialCar.status !== 'published') {
      newLogs.unshift({
        id: `hl-${Date.now()}-s`,
        date: 'Сегодня, сейчас',
        author: car.assignee,
        field: 'Статус',
        oldValue: initialCar ? STATUS_META[initialCar.status].label : 'Черновик',
        newValue: 'Опубликовано',
      });
    }

    const publishedCar: CarListing = {
      ...car,
      status: 'published',
      updatedAt: 'Только что',
      publishedAt: car.publishedAt || 'Сегодня',
      needsPriceUpdate: false,
      publishErrorReason: undefined,
      historyLogs: newLogs,
    };
    setCar(publishedCar);
    setIsDirty(false);
    onSave(publishedCar, true);
  };

  // ЭКРАН 1: Крупный выбор типа предложения при создании нового автомобиля
  if (!typeSelectedStepDone) {
    return (
      <div className="max-w-[980px] mx-auto py-4 md:py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
              Шаг 1 из 2 · Создание карточки AutoVed
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-ink tracking-tight mt-1">
              Какое предложение вы готовите для сайта?
            </h1>
            <p className="text-sm text-stone mt-1">
              Выберите формат: CRM автоматически включит нужные поля проверки, локации или расчёта таможни и доставки.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 border border-slate bg-snow hover:bg-mist text-xs font-semibold text-ink transition-colors"
          >
            Отмена
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Крупный вариант 1: Автомобиль в наличии */}
          <button
            type="button"
            onClick={() => {
              setCar(createEmptyCarListing('in_stock'));
              setTypeSelectedStepDone(true);
            }}
            className="text-left bg-snow border-2 border-slate hover:border-navy p-6 md:p-7 transition-all group flex flex-col justify-between min-h-[290px]"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="px-2.5 py-1 bg-navy text-sand text-[11px] font-semibold uppercase tracking-wider">
                  Раздел сайта: Авто в наличии
                </span>
                <MapPin className="w-5 h-5 text-navy" />
              </div>
              <h2 className="text-2xl font-extrabold text-ink tracking-tight group-hover:text-navy transition-colors">
                Автомобиль в наличии
              </h2>
              <p className="text-sm text-stone mt-2 leading-relaxed">
                Машина уже находится в Минске или на площадке AutoVed, прошла осмотр и готова к живому показу покупателю.
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-ink">
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-navy" />
                  Точная фиксированная цена и место осмотра в Минске
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-navy" />
                  Метки «История проверена» и «Есть данные осмотра»
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-navy" />
                  Кнопка «Записаться на просмотр» в карточке сайта
                </li>
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-slate flex items-center justify-between text-xs font-bold text-navy">
              <span>Перейти к форме «В наличии»</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Крупный вариант 2: Автомобиль под заказ */}
          <button
            type="button"
            onClick={() => {
              setCar(createEmptyCarListing('on_order'));
              setTypeSelectedStepDone(true);
            }}
            className="text-left bg-snow border-2 border-slate hover:border-navy p-6 md:p-7 transition-all group flex flex-col justify-between min-h-[290px]"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="px-2.5 py-1 bg-mist text-ink border border-slate text-[11px] font-semibold uppercase tracking-wider">
                  Раздел сайта: Пригон авто
                </span>
                <Globe className="w-5 h-5 text-navy" />
              </div>
              <h2 className="text-2xl font-extrabold text-ink tracking-tight group-hover:text-navy transition-colors">
                Автомобиль под заказ
              </h2>
              <p className="text-sm text-stone mt-2 leading-relaxed">
                Предложение для пригона из Европы, России или другой страны с прозрачной структурой расходов под ключ.
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-ink">
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-navy" />
                  Направление (Европа, Россия или своя страна) и срок доставки
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-navy" />
                  Цена как ориентир с разбивкой: покупка, логистика, таможня
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-navy" />
                  Обязательное уведомление об условиях итогового расчёта
                </li>
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-slate flex items-center justify-between text-xs font-bold text-navy">
              <span>Перейти к форме «Под заказ»</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        </div>
      </div>
    );
  }

  const readyPhotos = car.photos.filter((p) => p.status === 'ready');
  const mainPhoto = readyPhotos.find((p) => p.isMain) || readyPhotos[0];

  return (
    <div ref={formContainerRef} className="space-y-5 pb-12">
      {/* Плавающая верхняя панель редактора */}
      <div className="sticky top-0 z-30 bg-sand/95 backdrop-blur-sm border-b border-slate -mx-4 px-4 sm:-mx-6 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-2 border border-slate bg-snow hover:bg-mist text-ink transition-colors"
            title="Назад к списку"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base md:text-lg font-extrabold text-ink tracking-tight">
                {car.make || car.model
                  ? `${car.make} ${car.model} ${car.year || ''}`
                  : 'Новое объявление AutoVed'}
              </h1>
              <span className="font-mono text-[11px] px-2 py-0.5 bg-snow border border-slate text-stone">
                {car.id}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 border ${STATUS_META[car.status].bg} ${STATUS_META[car.status].text} ${STATUS_META[car.status].border}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${STATUS_META[car.status].dot}`} />
                {STATUS_META[car.status].label}
              </span>
              {isDirty && (
                <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5">
                  Есть несохранённые изменения
                </span>
              )}
            </div>
            <div className="text-xs text-stone flex items-center gap-3 mt-0.5">
              <span>Ответственный: {car.assignee}</span>
              <span>·</span>
              <span>Обновлено: {car.updatedAt}</span>
              {car.publishedAt && (
                <>
                  <span>·</span>
                  <span>Опубликовано: {car.publishedAt}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedToast && (
            <span className="text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-300 px-3 py-1.5">
              {savedToast}
            </span>
          )}
          <button
            type="button"
            onClick={() => onDuplicate(car)}
            className="px-3 py-2 border border-slate bg-snow hover:bg-mist text-ink text-xs font-semibold flex items-center gap-1.5 transition-colors"
            title="Создать копию с этими характеристиками для быстрого заполнения похожего авто"
          >
            <Copy className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Дублировать</span>
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="px-3.5 py-2 border border-slate bg-snow hover:bg-mist text-ink text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            Сохранить черновик
          </button>
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="px-3.5 py-2 border border-navy text-navy bg-snow hover:bg-mist text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            Предпросмотр
          </button>
          <button
            type="button"
            onClick={handlePublishFromEditor}
            className="px-4 py-2 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <FileCheck className="w-3.5 h-3.5" />
            Опубликовать на сайте
          </button>
        </div>
      </div>

      {/* Переключатель типа предложения («В наличии» / «Под заказ») + шкала прогресса */}
      <div className="bg-snow border border-slate p-4 md:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-6">
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone block mb-2">
            Тип предложения на сайте AutoVed
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                updateCar('offerType', 'in_stock');
                if (!car.stockLocation) updateCar('stockLocation', 'Минск, ул. Тимирязева 74');
              }}
              className={`p-3 border text-left transition-all ${
                car.offerType === 'in_stock'
                  ? 'border-navy bg-navy/5 ring-1 ring-navy'
                  : 'border-slate bg-sand/50 hover:bg-mist/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-ink">Автомобиль в наличии</span>
                {car.offerType === 'in_stock' && <CheckCircle2 className="w-4 h-4 text-navy" />}
              </div>
              <p className="text-[11px] text-stone mt-0.5">
                Витрина «Авто в наличии» · Осмотр в Минске
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                updateCar('offerType', 'on_order');
                updateCar('isPreliminaryPrice', true);
              }}
              className={`p-3 border text-left transition-all ${
                car.offerType === 'on_order'
                  ? 'border-navy bg-navy/5 ring-1 ring-navy'
                  : 'border-slate bg-sand/50 hover:bg-mist/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-ink">Автомобиль под заказ</span>
                {car.offerType === 'on_order' && <CheckCircle2 className="w-4 h-4 text-navy" />}
              </div>
              <p className="text-[11px] text-stone mt-0.5">
                Раздел «Пригон авто» · Расчёт под ключ
              </p>
            </button>
          </div>
        </div>

        {/* Прогресс заполнения и быстрый переход к ошибкам */}
        <div className="lg:col-span-6 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-ink">
              Готовность обязательных данных для публикации
            </span>
            <span className="font-mono font-bold text-navy">{progressPercent}%</span>
          </div>
          <div className="w-full h-2 bg-mist overflow-hidden border border-slate/60">
            <div
              className={`h-full transition-all duration-300 ${
                errors.length === 0 ? 'bg-emerald-600' : 'bg-navy'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          {errors.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-semibold text-red-800 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                Осталось заполнить ({errors.length}):
              </span>
              {errors.map((err) => (
                <button
                  key={err.id}
                  type="button"
                  onClick={() => jumpToField(err.fieldKey, err.section)}
                  className="text-[11px] px-2 py-0.5 bg-red-50 hover:bg-red-100 text-red-900 border border-red-300 font-medium transition-colors"
                >
                  {err.label} →
                </button>
              ))}
            </div>
          ) : (
            <div className="text-xs text-emerald-800 font-medium flex items-center gap-1.5 pt-0.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              Все обязательные поля заполнены. Можно открыть предпросмотр и опубликовать карточку.
            </div>
          )}
        </div>
      </div>

      {/* Навигатор шагов для мобильных экранов */}
      <div className="flex lg:hidden gap-1.5 overflow-x-auto pb-1">
        {[
          { idx: 0, title: '1. Марка и цена' },
          { idx: 1, title: '2. Характеристики' },
          { idx: 2, title: car.offerType === 'in_stock' ? '3. Наличие' : '3. Под заказ' },
          { idx: 3, title: '4. Фотографии' },
          { idx: 4, title: '5. Описание' },
        ].map((step) => (
          <button
            key={step.idx}
            type="button"
            onClick={() => setMobileStep(step.idx)}
            className={`px-3 py-2 text-xs font-semibold shrink-0 border ${
              mobileStep === step.idx
                ? 'bg-navy text-sand border-navy'
                : 'bg-snow text-stone border-slate'
            }`}
          >
            {step.title}
          </button>
        ))}
      </div>

      {/* Двухколоночная сетка: слева форма (8 колонок), справа живая карточка сайта и история (4 колонки) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* СЕКЦИЯ 1: Марка, модель, год и цена */}
          <div
            className={`bg-snow border border-slate ${
              mobileStep !== 0 ? 'hidden lg:block' : 'block'
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenSections((p) => ({ ...p, main: !p.main }))}
              className="w-full px-5 py-4 border-b border-slate flex items-center justify-between text-left"
            >
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-navy">
                  Обязательный блок 01
                </span>
                <h2 className="text-base font-extrabold text-ink">
                  Марка, модель, год выпуска и стоимость
                </h2>
              </div>
              {openSections.main ? (
                <ChevronUp className="w-4 h-4 text-stone" />
              ) : (
                <ChevronDown className="w-4 h-4 text-stone" />
              )}
            </button>

            {openSections.main && (
              <div className="p-5 space-y-5">
                {/* Быстрые шаблоны популярных моделей AutoVed */}
                <div className="bg-sand/70 border border-slate p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-ink">
                    <Sparkles className="w-4 h-4 text-navy shrink-0" />
                    <span className="font-semibold">Быстрое заполнение без ручного повтора:</span>
                    <span className="text-stone hidden sm:inline">
                      выберите модель, чтобы автоматически подставить кузов, двигатель, КПП и привод
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { make: 'Toyota', modelIdx: 0 },
                      { make: 'Volkswagen', modelIdx: 0 },
                      { make: 'Skoda', modelIdx: 0 },
                      { make: 'Volvo', modelIdx: 0 },
                      { make: 'BMW', modelIdx: 0 },
                    ].map((item) => {
                      const mObj = CAR_CATALOG_PRESETS[item.make].models[item.modelIdx];
                      return (
                        <button
                          key={`${item.make}-${mObj.name}`}
                          type="button"
                          onClick={() => applyModelPreset(item.make, mObj)}
                          className="text-[11px] font-semibold px-2.5 py-1 bg-snow hover:bg-navy hover:text-sand text-ink border border-slate transition-colors"
                        >
                          + {item.make} {mObj.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Марка с автодополнением */}
                  <div
                    id="field-make"
                    className={`relative ${
                      highlightedField === 'field-make' ? 'ring-2 ring-red-600 p-1 -m-1 bg-red-50/40' : ''
                    }`}
                  >
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Марка автомобиля <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={car.make}
                      onFocus={() => setShowMakeSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowMakeSuggestions(false), 180)}
                      onChange={(e) => updateCar('make', e.target.value)}
                      placeholder="Например, Toyota"
                      className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                    />
                    {showMakeSuggestions && filteredMakes.length > 0 && (
                      <div className="absolute z-20 left-0 right-0 mt-1 bg-snow border border-slate shadow-lg max-h-48 overflow-y-auto">
                        {filteredMakes.map((makeName) => (
                          <button
                            key={makeName}
                            type="button"
                            onMouseDown={() => {
                              updateCar('make', makeName);
                              setShowMakeSuggestions(false);
                            }}
                            className="w-full text-left px-3 py-2 text-xs font-semibold text-ink hover:bg-mist flex items-center justify-between"
                          >
                            <span>{makeName}</span>
                            <span className="text-[10px] text-stone">
                              {CAR_CATALOG_PRESETS[makeName].models.length} мод.
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Модель с автодополнением */}
                  <div
                    id="field-model"
                    className={`relative ${
                      highlightedField === 'field-model' ? 'ring-2 ring-red-600 p-1 -m-1 bg-red-50/40' : ''
                    }`}
                  >
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Модель <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={car.model}
                      onFocus={() => setShowModelSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowModelSuggestions(false), 180)}
                      onChange={(e) => updateCar('model', e.target.value)}
                      placeholder="Например, RAV4"
                      className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                    />
                    {showModelSuggestions && availableModels.length > 0 && (
                      <div className="absolute z-20 left-0 right-0 mt-1 bg-snow border border-slate shadow-lg">
                        <div className="px-3 py-1 bg-mist/60 text-[10px] font-semibold uppercase text-stone">
                          Выберите для автоподстановки КПП и привода
                        </div>
                        {availableModels.map((mod) => (
                          <button
                            key={mod.name}
                            type="button"
                            onMouseDown={() => applyModelPreset(car.make, mod)}
                            className="w-full text-left px-3 py-2 text-xs hover:bg-mist border-t border-slate/50"
                          >
                            <div className="font-bold text-ink">{mod.name}</div>
                            <div className="text-[11px] text-stone">
                              {mod.defaultBody} · {mod.defaultEngine} {mod.defaultFuel} · {mod.defaultDrivetrain}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Год выпуска */}
                  <div
                    id="field-year"
                    className={
                      highlightedField === 'field-year' ? 'ring-2 ring-red-600 p-1 -m-1 bg-red-50/40' : ''
                    }
                  >
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Год выпуска <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="number"
                      min={1995}
                      max={2026}
                      value={car.year}
                      onChange={(e) =>
                        updateCar('year', e.target.value ? Number(e.target.value) : '')
                      }
                      placeholder="2021"
                      className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                    />
                  </div>
                </div>

                {/* Цена, валюта и страна происхождения */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate/60">
                  <div
                    id="field-price"
                    className={`sm:col-span-2 ${
                      highlightedField === 'field-price' ? 'ring-2 ring-red-600 p-1 -m-1 bg-red-50/40' : ''
                    }`}
                  >
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      {car.offerType === 'on_order'
                        ? 'Ориентировочная цена под ключ в Беларуси *'
                        : 'Цена продажи на сайте *'}
                    </label>
                    <div className="flex">
                      <input
                        type="number"
                        min={0}
                        step={100}
                        value={car.price}
                        onChange={(e) =>
                          updateCar('price', e.target.value ? Number(e.target.value) : '')
                        }
                        placeholder="28500"
                        className="flex-1 border border-slate bg-sand/40 px-3 py-2 text-sm font-mono font-bold text-ink focus:border-navy focus:bg-snow focus:outline-none"
                      />
                      <select
                        value={car.currency}
                        onChange={(e) => updateCar('currency', e.target.value as Currency)}
                        className="border border-l-0 border-slate bg-mist px-3 py-2 text-xs font-bold text-ink focus:outline-none"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="BYN">BYN</option>
                      </select>
                    </div>
                    {car.offerType === 'on_order' && (
                      <p className="text-[11px] text-amber-900 mt-1">
                        Для авто под заказ сумма отображается на сайте как ориентир расчёта, а не фиксированная цена.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Страна происхождения
                    </label>
                    <input
                      type="text"
                      value={car.originCountry}
                      onChange={(e) => updateCar('originCountry', e.target.value)}
                      placeholder="Германия / Швеция / РФ"
                      className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* СЕКЦИЯ 2: Технические характеристики автомобиля */}
          <div
            className={`bg-snow border border-slate ${
              mobileStep !== 1 ? 'hidden lg:block' : 'block'
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenSections((p) => ({ ...p, specs: !p.specs }))}
              className="w-full px-5 py-4 border-b border-slate flex items-center justify-between text-left"
            >
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-navy">
                  Обязательный блок 02
                </span>
                <h2 className="text-base font-extrabold text-ink">
                  Характеристики автомобиля (пробег, двигатель, трансмиссия, кузов)
                </h2>
              </div>
              {openSections.specs ? (
                <ChevronUp className="w-4 h-4 text-stone" />
              ) : (
                <ChevronDown className="w-4 h-4 text-stone" />
              )}
            </button>

            {openSections.specs && (
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Пробег */}
                  <div
                    id="field-mileage"
                    className={
                      highlightedField === 'field-mileage'
                        ? 'ring-2 ring-red-600 p-1 -m-1 bg-red-50/40'
                        : ''
                    }
                  >
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Пробег, км <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={car.mileageKm}
                      onChange={(e) =>
                        updateCar('mileageKm', e.target.value ? Number(e.target.value) : '')
                      }
                      placeholder="87000"
                      className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm font-mono text-ink focus:border-navy focus:bg-snow focus:outline-none"
                    />
                  </div>

                  {/* Тип топлива */}
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Тип топлива <span className="text-red-600">*</span>
                    </label>
                    <select
                      value={car.fuelType}
                      onChange={(e) =>
                        updateCar('fuelType', e.target.value as CarListing['fuelType'])
                      }
                      className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                    >
                      <option value="">Выберите топливо</option>
                      <option value="Бензин">Бензин</option>
                      <option value="Дизель">Дизель</option>
                      <option value="Гибрид">Гибрид</option>
                      <option value="Электро">Электро</option>
                    </select>
                  </div>

                  {/* Объём / индекс двигателя */}
                  <div
                    id="field-engine"
                    className={
                      highlightedField === 'field-engine'
                        ? 'ring-2 ring-red-600 p-1 -m-1 bg-red-50/40'
                        : ''
                    }
                  >
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Объём и индекс двигателя <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={car.engineVolume}
                      onChange={(e) => updateCar('engineVolume', e.target.value)}
                      placeholder="2.5 гибрид / 2.0 TSI / 2.0 D4"
                      className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Коробка передач */}
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Коробка передач <span className="text-red-600">*</span>
                    </label>
                    <select
                      value={car.transmission}
                      onChange={(e) =>
                        updateCar('transmission', e.target.value as CarListing['transmission'])
                      }
                      className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                    >
                      <option value="">Выберите КПП</option>
                      <option value="Автомат">Автомат</option>
                      <option value="Робот">Робот (DSG / S-tronic)</option>
                      <option value="Вариатор">Вариатор</option>
                      <option value="Механика">Механика</option>
                    </select>
                  </div>

                  {/* Привод */}
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Привод <span className="text-red-600">*</span>
                    </label>
                    <select
                      value={car.drivetrain}
                      onChange={(e) =>
                        updateCar('drivetrain', e.target.value as CarListing['drivetrain'])
                      }
                      className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                    >
                      <option value="">Выберите привод</option>
                      <option value="Полный привод">Полный привод</option>
                      <option value="Передний привод">Передний привод</option>
                      <option value="Задний привод">Задний привод</option>
                    </select>
                  </div>

                  {/* Тип кузова */}
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Тип кузова <span className="text-red-600">*</span>
                    </label>
                    <select
                      value={car.bodyType}
                      onChange={(e) =>
                        updateCar('bodyType', e.target.value as CarListing['bodyType'])
                      }
                      className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                    >
                      <option value="">Выберите кузов</option>
                      <option value="Кроссовер">Кроссовер</option>
                      <option value="Седан">Седан</option>
                      <option value="Лифтбек">Лифтбек</option>
                      <option value="Универсал">Универсал</option>
                      <option value="Хэтчбек">Хэтчбек</option>
                      <option value="Купе">Купе</option>
                    </select>
                  </div>
                </div>

                {/* Мощность, цвет, VIN */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate/60">
                  <div id="field-power">
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Мощность, л.с. <span className="text-stone font-normal">(если известна)</span>
                    </label>
                    <input
                      type="number"
                      value={car.powerHp}
                      onChange={(e) =>
                        updateCar('powerHp', e.target.value ? Number(e.target.value) : '')
                      }
                      placeholder="190"
                      className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Цвет кузова
                    </label>
                    <input
                      type="text"
                      value={car.color}
                      onChange={(e) => updateCar('color', e.target.value)}
                      placeholder="Серебристый металлик"
                      className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                    />
                  </div>

                  <div id="field-vin">
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      VIN-номер
                    </label>
                    <input
                      type="text"
                      value={car.vin}
                      onChange={(e) => updateCar('vin', e.target.value.toUpperCase())}
                      placeholder="JTMW53FV80D094821"
                      className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm font-mono uppercase text-ink focus:border-navy focus:bg-snow focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* СЕКЦИЯ 3: Специфика типа предложения («В наличии» ИЛИ «Под заказ») */}
          <div
            className={`bg-snow border border-slate ${
              mobileStep !== 2 ? 'hidden lg:block' : 'block'
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenSections((p) => ({ ...p, offer: !p.offer }))}
              className="w-full px-5 py-4 border-b border-slate flex items-center justify-between text-left"
            >
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-navy">
                  Условия предложения · {car.offerType === 'in_stock' ? 'Авто в наличии' : 'Авто под заказ'}
                </span>
                <h2 className="text-base font-extrabold text-ink">
                  {car.offerType === 'in_stock'
                    ? 'Местонахождение, готовность к осмотру и проверка истории'
                    : 'Направление пригона, статус доставки и структура ориентировочной цены'}
                </h2>
              </div>
              {openSections.offer ? (
                <ChevronUp className="w-4 h-4 text-stone" />
              ) : (
                <ChevronDown className="w-4 h-4 text-stone" />
              )}
            </button>

            {openSections.offer && (
              <div className="p-5 space-y-5">
                {car.offerType === 'in_stock' ? (
                  /* ПОЛЯ ДЛЯ АВТОМОБИЛЯ В НАЛИЧИИ */
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div
                        id="field-stock-location"
                        className={
                          highlightedField === 'field-stock-location'
                            ? 'ring-2 ring-red-600 p-1 -m-1 bg-red-50/40'
                            : ''
                        }
                      >
                        <label className="block text-xs font-bold text-ink mb-1.5">
                          Фактическое местонахождение автомобиля <span className="text-red-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={car.stockLocation}
                          onChange={(e) => updateCar('stockLocation', e.target.value)}
                          placeholder="Минск, ул. Тимирязева 74"
                          className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-ink mb-1.5">
                          Готовность к осмотру
                        </label>
                        <select
                          value={car.inspectionReady}
                          onChange={(e) =>
                            updateCar(
                              'inspectionReady',
                              e.target.value as CarListing['inspectionReady']
                            )
                          }
                          className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                        >
                          <option value="Готов к осмотру в Минске">Готов к осмотру в Минске</option>
                          <option value="На подготовке (детейлинг/СТО)">
                            На подготовке (детейлинг/СТО)
                          </option>
                          <option value="Осмотр по предварительной записи">
                            Осмотр по предварительной записи
                          </option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-ink mb-1.5">
                          Статус проверки истории
                        </label>
                        <select
                          value={car.historyCheckStatus}
                          onChange={(e) =>
                            updateCar(
                              'historyCheckStatus',
                              e.target.value as CarListing['historyCheckStatus']
                            )
                          }
                          className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                        >
                          <option value="Проверена по VIN и СТО">Проверена по VIN и СТО</option>
                          <option value="Запрошен отчёт истории">Запрошен отчёт истории</option>
                          <option value="Проверена только по базам">Проверена только по базам</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-ink mb-1.5">
                          Заключение осмотра (для блока «Что мы проверили»)
                        </label>
                        <input
                          type="text"
                          value={car.inspectionCenterNote}
                          onChange={(e) => updateCar('inspectionCenterNote', e.target.value)}
                          placeholder="Проверен в АвтоТехЦентре: заводской окрас"
                          className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-ink mb-1.5">
                        Наличие документов и ключевых сведений
                      </label>
                      <input
                        type="text"
                        value={car.documentsInfo}
                        onChange={(e) => updateCar('documentsInfo', e.target.value)}
                        placeholder="Таможенное удостоверение РБ, ЭПТС, сервисная книга, 2 ключа"
                        className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                      />
                    </div>
                  </>
                ) : (
                  /* ПОЛЯ ДЛЯ АВТОМОБИЛЯ ПОД ЗАКАЗ */
                  <>
                    {/* Заметное предупреждение о предварительной цене */}
                    <div className="p-4 bg-amber-50 border border-amber-300 flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
                      <div className="text-xs text-amber-950 leading-relaxed">
                        <div className="font-bold">
                          Правило витрины AutoVed для автомобилей под заказ:
                        </div>
                        Предварительная цена никогда не показывается покупателю как гарантированная окончательная стоимость. На карточке автоматически выводится пометка, что итоговая сумма зависит от конкретного автомобиля, курса валют и условий таможенного расчёта на дату сделки.
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-ink mb-1.5">
                          Страна или направление пригона <span className="text-red-600">*</span>
                        </label>
                        <select
                          value={car.orderDirection}
                          onChange={(e) =>
                            updateCar(
                              'orderDirection',
                              e.target.value as CarListing['orderDirection']
                            )
                          }
                          className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                        >
                          <option value="Европа (Германия)">Европа (Германия)</option>
                          <option value="Европа (Швеция)">Европа (Швеция)</option>
                          <option value="Европа (Польша / Бельгия)">Европа (Польша / Бельгия)</option>
                          <option value="Россия">Россия</option>
                          <option value="Другая страна">Другая настраиваемая страна</option>
                        </select>
                      </div>

                      {car.orderDirection === 'Другая страна' ? (
                        <div>
                          <label className="block text-xs font-bold text-ink mb-1.5">
                            Укажите страну отправления
                          </label>
                          <input
                            type="text"
                            value={car.customCountryName || ''}
                            onChange={(e) => updateCar('customCountryName', e.target.value)}
                            placeholder="Например: Южная Корея / Нидерланды"
                            className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                          />
                        </div>
                      ) : (
                        <div>
                          <label className="block text-xs font-bold text-ink mb-1.5">
                            Ориентировочный статус поиска или доставки
                          </label>
                          <select
                            value={car.deliveryStage}
                            onChange={(e) =>
                              updateCar(
                                'deliveryStage',
                                e.target.value as CarListing['deliveryStage']
                              )
                            }
                            className="w-full border border-slate bg-sand/40 px-3 py-2 text-sm text-ink focus:border-navy focus:bg-snow focus:outline-none"
                          >
                            <option value="Подбор вариантов на аукционах">
                              Подбор вариантов на аукционах
                            </option>
                            <option value="Проверен, готов к выкупу">
                              Проверен, готов к выкупу
                            </option>
                            <option value="В пути в Беларусь">В пути в Беларусь</option>
                            <option value="На таможенном оформлении">
                              На таможенном оформлении
                            </option>
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Структура ориентировочной стоимости (как в калькуляторе пригона на сайте) */}
                    <div className="bg-sand/60 border border-slate p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-ink">
                          Структура ориентировочного расчёта (для прозрачности на сайте)
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (car.priceBreakdown) {
                              const sum =
                                car.priceBreakdown.carNetto +
                                car.priceBreakdown.delivery +
                                car.priceBreakdown.customsAndDuties +
                                car.priceBreakdown.autovedFee;
                              updateCar('price', sum);
                            }
                          }}
                          className="text-[11px] font-semibold text-navy underline hover:text-navy-dark"
                        >
                          Подставить сумму в поле цены
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-[11px] text-stone mb-1">
                            Покупка авто, $
                          </label>
                          <input
                            type="number"
                            value={car.priceBreakdown?.carNetto ?? 16000}
                            onChange={(e) =>
                              updateCar('priceBreakdown', {
                                ...(car.priceBreakdown || {
                                  carNetto: 16000,
                                  delivery: 1600,
                                  customsAndDuties: 6000,
                                  autovedFee: 1500,
                                }),
                                carNetto: Number(e.target.value),
                              })
                            }
                            className="w-full border border-slate bg-snow px-2.5 py-1.5 text-xs font-mono text-ink"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-stone mb-1">
                            Логистика, $
                          </label>
                          <input
                            type="number"
                            value={car.priceBreakdown?.delivery ?? 1600}
                            onChange={(e) =>
                              updateCar('priceBreakdown', {
                                ...(car.priceBreakdown || {
                                  carNetto: 16000,
                                  delivery: 1600,
                                  customsAndDuties: 6000,
                                  autovedFee: 1500,
                                }),
                                delivery: Number(e.target.value),
                              })
                            }
                            className="w-full border border-slate bg-snow px-2.5 py-1.5 text-xs font-mono text-ink"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-stone mb-1">
                            Таможня и сборы, $
                          </label>
                          <input
                            type="number"
                            value={car.priceBreakdown?.customsAndDuties ?? 6000}
                            onChange={(e) =>
                              updateCar('priceBreakdown', {
                                ...(car.priceBreakdown || {
                                  carNetto: 16000,
                                  delivery: 1600,
                                  customsAndDuties: 6000,
                                  autovedFee: 1500,
                                }),
                                customsAndDuties: Number(e.target.value),
                              })
                            }
                            className="w-full border border-slate bg-snow px-2.5 py-1.5 text-xs font-mono text-ink"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-stone mb-1">
                            Услуги AutoVed, $
                          </label>
                          <input
                            type="number"
                            value={car.priceBreakdown?.autovedFee ?? 1500}
                            onChange={(e) =>
                              updateCar('priceBreakdown', {
                                ...(car.priceBreakdown || {
                                  carNetto: 16000,
                                  delivery: 1600,
                                  customsAndDuties: 6000,
                                  autovedFee: 1500,
                                }),
                                autovedFee: Number(e.target.value),
                              })
                            }
                            className="w-full border border-slate bg-snow px-2.5 py-1.5 text-xs font-mono text-ink"
                          />
                        </div>
                      </div>
                    </div>

                    <div
                      id="field-client-note"
                      className={
                        highlightedField === 'field-client-note'
                          ? 'ring-2 ring-red-600 p-1 -m-1 bg-red-50/40'
                          : ''
                      }
                    >
                      <label className="block text-xs font-bold text-ink mb-1.5">
                        Текстовое пояснение для клиента по условиям заказа <span className="text-red-600">*</span>
                      </label>
                      <textarea
                        rows={2}
                        value={car.clientNote}
                        onChange={(e) => updateCar('clientNote', e.target.value)}
                        placeholder="Опишите сроки доставки, возврат НДС (Netto) и порядок фиксации цены в договоре..."
                        className="w-full border border-slate bg-sand/40 p-3 text-xs text-ink leading-relaxed focus:border-navy focus:bg-snow focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {/* Отметки для карточки сайта (общие для обоих типов) */}
                <div className="pt-2 border-t border-slate/60">
                  <label className="block text-xs font-bold text-ink mb-2">
                    Отметки на карточке сайта AutoVed
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {SITE_BADGE_OPTIONS.map((badge) => {
                      const active = car.siteBadges.includes(badge);
                      return (
                        <button
                          key={badge}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? car.siteBadges.filter((b) => b !== badge)
                              : [...car.siteBadges, badge];
                            updateCar('siteBadges', next);
                          }}
                          className={`px-3 py-1.5 text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                            active
                              ? 'bg-navy text-sand border-navy'
                              : 'bg-sand/50 text-stone border-slate hover:text-ink'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                          {badge}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* СЕКЦИЯ 4: Фотографии и медиатека */}
          <div
            id="field-photos"
            className={`bg-snow border border-slate ${
              mobileStep !== 3 ? 'hidden lg:block' : 'block'
            } ${highlightedField === 'field-photos' ? 'ring-2 ring-red-600' : ''}`}
          >
            <div className="px-5 py-4 border-b border-slate flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-navy">
                  Обязательный блок 03 · Витрина AutoVed
                </span>
                <h2 className="text-base font-extrabold text-ink">
                  Фотографии автомобиля и порядок в галерее
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSimulateErrorPhoto}
                  className="px-2.5 py-1.5 border border-slate bg-sand hover:bg-mist text-[11px] font-semibold text-stone hover:text-ink transition-colors"
                  title="Проверить отображение ошибки неподходящего файла"
                >
                  Тест ошибки файла
                </button>
                <button
                  type="button"
                  onClick={handleAddBatchPhotos}
                  className="px-3 py-1.5 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Загрузить пакет фото
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {/* Подсказка о рекомендуемом качестве и горизонтальной ориентации */}
              <div className="bg-sand/70 border border-slate px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-stone">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-navy shrink-0" />
                  <span>
                    <strong className="text-ink">Рекомендация AutoVed:</strong> горизонтальная ориентация{' '}
                    <span className="font-mono text-ink">16:10</span> (от 1600×1000 px), спокойный фон площадки без рамок и водяных знаков. Перетаскивайте карточки мышью для смены порядка.
                  </span>
                </div>
              </div>

              {/* Список фотографий или честное пустое состояние */}
              {car.photos.length === 0 ? (
                <div className="border-2 border-dashed border-slate bg-sand/40 p-8 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto bg-mist border border-slate flex items-center justify-center text-stone">
                    <ImageOff className="w-6 h-6" />
                  </div>
                  <div className="max-w-md mx-auto">
                    <h3 className="text-sm font-extrabold text-ink">
                      Фотографии автомобиля ещё не добавлены
                    </h3>
                    <p className="text-xs text-stone mt-1 leading-relaxed">
                      Мы не подставляем случайную чужую заглушку на сайт AutoVed. Загрузите реальные фотографии автомобиля и выберите главный ракурс для обложки.
                    </p>
                  </div>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleAddBatchPhotos}
                      className="px-4 py-2.5 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      <Upload className="w-4 h-4" />
                      Выбрать файлы или загрузить демо-серию
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {car.photos.map((photo, index) => (
                    <div
                      key={photo.id}
                      draggable={photo.status === 'ready'}
                      onDragStart={() => setDraggedPhotoIdx(index)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (draggedPhotoIdx === null || draggedPhotoIdx === index) return;
                        const copy = [...car.photos];
                        const [moved] = copy.splice(draggedPhotoIdx, 1);
                        copy.splice(index, 0, moved);
                        updateCar('photos', copy);
                        setDraggedPhotoIdx(null);
                      }}
                      className={`border flex flex-col justify-between transition-all ${
                        photo.status === 'error'
                          ? 'border-red-400 bg-red-50/60'
                          : photo.isMain
                          ? 'border-navy ring-1 ring-navy bg-snow'
                          : 'border-slate bg-sand/30'
                      }`}
                    >
                      <div>
                        <div className="relative aspect-[16/10] bg-mist border-b border-slate overflow-hidden">
                          {photo.status === 'uploading' ? (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-stone">
                              <RefreshCw className="w-5 h-5 animate-spin text-navy" />
                              <span className="text-xs font-semibold">Загрузка и оптимизация…</span>
                            </div>
                          ) : photo.status === 'error' ? (
                            <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center text-red-900">
                              <AlertCircle className="w-6 h-6 text-red-600 mb-1" />
                              <span className="text-xs font-bold">{photo.caption}</span>
                              <span className="text-[11px] text-red-700 mt-1">
                                {photo.errorMessage}
                              </span>
                            </div>
                          ) : (
                            <img
                              src={photo.url}
                              alt={photo.caption}
                              className="w-full h-full object-cover"
                            />
                          )}

                          {/* Бейдж главной фотографии и порядковый номер */}
                          <div className="absolute top-2 left-2 flex items-center gap-1.5">
                            <span className="px-2 py-0.5 bg-ink/80 text-sand font-mono text-[10px] font-bold flex items-center gap-1">
                              <GripVertical className="w-3 h-3" />#{index + 1}
                            </span>
                            {photo.isMain && photo.status === 'ready' && (
                              <span className="px-2 py-0.5 bg-navy text-sand text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1">
                                <Star className="w-3 h-3 fill-current" />
                                Главная обложка
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="p-2.5">
                          <input
                            type="text"
                            value={photo.caption}
                            onChange={(e) => {
                              const copy = [...car.photos];
                              copy[index] = { ...photo, caption: e.target.value };
                              updateCar('photos', copy);
                            }}
                            placeholder="Подпись ракурса..."
                            className="w-full text-xs bg-transparent border-b border-transparent focus:border-slate text-ink focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Панель действий над конкретным фото */}
                      <div className="px-2.5 py-2 border-t border-slate/70 bg-snow flex items-center justify-between gap-1">
                        {photo.status === 'ready' ? (
                          <button
                            type="button"
                            onClick={() => handleSetMainPhoto(photo.id)}
                            className={`text-[11px] font-semibold px-2 py-1 border transition-colors ${
                              photo.isMain
                                ? 'bg-navy/10 text-navy border-navy/30'
                                : 'border-slate text-stone hover:text-ink'
                            }`}
                          >
                            {photo.isMain ? 'Главное фото' : 'Сделать главным'}
                          </button>
                        ) : (
                          <span className="text-[11px] font-semibold text-red-700">
                            Ошибка файла
                          </span>
                        )}

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMovePhoto(index, -1)}
                            className="p-1 text-stone hover:text-ink disabled:opacity-30 border border-slate"
                            title="Переместить раньше"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={index === car.photos.length - 1}
                            onClick={() => handleMovePhoto(index, 1)}
                            className="p-1 text-stone hover:text-ink disabled:opacity-30 border border-slate"
                            title="Переместить позже"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReplacePhoto(photo.id)}
                            className="p-1 text-stone hover:text-navy border border-slate"
                            title="Заменить фотографию"
                          >
                            <RefreshCw className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePhoto(photo.id)}
                            className="p-1 text-stone hover:text-red-700 border border-slate"
                            title="Удалить фото"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* СЕКЦИЯ 5: Краткое описание и комплектация (с раскрываемым блоком особенностей) */}
          <div
            id="field-description"
            className={`bg-snow border border-slate ${
              mobileStep !== 4 ? 'hidden lg:block' : 'block'
            } ${highlightedField === 'field-description' ? 'ring-2 ring-red-600' : ''}`}
          >
            <div className="px-5 py-4 border-b border-slate flex items-center justify-between">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-navy">
                  Обязательный блок 04
                </span>
                <h2 className="text-base font-extrabold text-ink">
                  Краткое описание и комплектация
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  const autoText =
                    car.offerType === 'in_stock'
                      ? `${car.make || 'Автомобиль'} ${car.model} ${car.year} года в наличии в Минске. Двигатель ${car.engineVolume || car.fuelType}, ${car.transmission?.toLowerCase() || 'автомат'}, ${car.drivetrain?.toLowerCase() || 'полный привод'}. Подтверждённый пробег ${formatKm(car.mileageKm)}, прошёл диагностику перед публикацией.`
                      : `${car.make || 'Автомобиль'} ${car.model} ${car.year} года под заказ (${car.orderDirection}). Пробег ${formatKm(car.mileageKm)}, двигатель ${car.engineVolume || car.fuelType}, ${car.drivetrain?.toLowerCase()}. Прозрачная проверка истории по VIN до выкупа.`;
                  updateCar('shortDescription', autoText);
                }}
                className="text-xs font-semibold text-navy hover:text-navy-dark underline"
              >
                Сформировать из характеристик
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-ink mb-1.5">
                  Краткое описание для карточки сайта <span className="text-red-600">*</span>
                </label>
                <textarea
                  rows={3}
                  value={car.shortDescription}
                  onChange={(e) => updateCar('shortDescription', e.target.value)}
                  placeholder="Спокойное информативное описание без рекламных штампов: происхождение, обслуживание, ключевые плюсы..."
                  className="w-full border border-slate bg-sand/40 p-3 text-sm text-ink leading-relaxed focus:border-navy focus:bg-snow focus:outline-none"
                />
                <div className="flex justify-between text-[11px] text-stone mt-1">
                  <span>Минимум 20 символов</span>
                  <span>{car.shortDescription.trim().length} симв.</span>
                </div>
              </div>

              {/* Раскрываемая секция: Комплектация и дополнительные особенности */}
              <div className="border-t border-slate pt-3">
                <button
                  type="button"
                  onClick={() => setOpenSections((p) => ({ ...p, extra: !p.extra }))}
                  className="flex items-center justify-between w-full text-left py-1.5 text-xs font-bold text-ink hover:text-navy"
                >
                  <span>
                    Дополнительные сведения: комплектация, опции и назначенный менеджер ({car.features.length})
                  </span>
                  {openSections.extra ? (
                    <ChevronUp className="w-4 h-4 text-stone" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-stone" />
                  )}
                </button>

                {openSections.extra && (
                  <div className="mt-3 space-y-4 pt-3 border-t border-slate/60">
                    <div>
                      <label className="block text-xs font-bold text-ink mb-2">
                        Комплектация и особенности экземпляра
                      </label>
                      <div className="flex flex-wrap gap-1.5 mb-2.5">
                        {car.features.map((feat, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-sand border border-slate text-xs text-ink"
                          >
                            {feat}
                            <button
                              type="button"
                              onClick={() =>
                                updateCar(
                                  'features',
                                  car.features.filter((_, i) => i !== idx)
                                )
                              }
                              className="text-stone hover:text-red-700"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newFeatureInput}
                          onChange={(e) => setNewFeatureInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && newFeatureInput.trim()) {
                              e.preventDefault();
                              updateCar('features', [...car.features, newFeatureInput.trim()]);
                              setNewFeatureInput('');
                            }
                          }}
                          placeholder="Добавить опцию (например, Камеры 360°, Панорамная крыша)..."
                          className="flex-1 border border-slate bg-sand/40 px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-navy"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newFeatureInput.trim()) return;
                            updateCar('features', [...car.features, newFeatureInput.trim()]);
                            setNewFeatureInput('');
                          }}
                          className="px-3 py-1.5 bg-mist hover:bg-navy hover:text-sand text-ink text-xs font-semibold border border-slate transition-colors"
                        >
                          Добавить
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-ink mb-1.5">
                          Ответственный менеджер
                        </label>
                        <select
                          value={car.assignee}
                          onChange={(e) => updateCar('assignee', e.target.value)}
                          className="w-full border border-slate bg-sand/40 px-3 py-2 text-xs font-semibold text-ink"
                        >
                          {MANAGERS.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-ink mb-1.5">
                          Текущий статус объявления в CRM
                        </label>
                        <select
                          value={car.status}
                          onChange={(e) => updateCar('status', e.target.value as ListingStatus)}
                          className="w-full border border-slate bg-sand/40 px-3 py-2 text-xs font-semibold text-ink"
                        >
                          {Object.entries(STATUS_META).map(([key, meta]) => (
                            <option key={key} value={key}>
                              {meta.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Правая колонка (4 колонки): Живой предпросмотр карточки AutoVed + Предпросмотр изменений + История */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          {/* Живой предпросмотр карточки на сайте AutoVed */}
          <div className="bg-snow border border-slate p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
                Живой предпросмотр карточки сайта
              </span>
              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                className="text-xs font-semibold text-navy hover:text-navy-dark flex items-center gap-1"
              >
                На весь экран →
              </button>
            </div>

            {/* Карточка в точной стилистике https://autoved-production.up.railway.app */}
            <div className="bg-sand border border-slate p-3">
              <div className="relative aspect-[16/10] overflow-hidden bg-mist border border-slate/60">
                {mainPhoto ? (
                  <img
                    src={mainPhoto.url}
                    alt={`${car.make} ${car.model}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-stone">
                    <ImageOff className="w-7 h-7 mb-1.5 text-stone/70" />
                    <span className="text-xs font-bold text-ink">Фото ещё не выбрано</span>
                    <span className="text-[11px] text-stone mt-0.5">
                      Честное пустое состояние без чужих фото-заглушек
                    </span>
                  </div>
                )}
              </div>

              <div className="border-b border-slate px-1 pb-4 pt-3.5">
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {car.offerType === 'on_order' && (
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-900 bg-amber-100 px-2 py-0.5">
                      Под заказ
                    </span>
                  )}
                  {car.siteBadges.slice(0, 2).map((badge) => (
                    <span
                      key={badge}
                      className="text-[10px] font-semibold uppercase tracking-wide text-navy/80 bg-navy/10 px-2 py-0.5"
                    >
                      {badge}
                    </span>
                  ))}
                </div>

                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <h3 className="text-base font-extrabold text-ink tracking-tight">
                    {car.make || 'Марка'} {car.model || 'Модель'}
                  </h3>
                  <span className="text-base font-extrabold text-ink">
                    {car.offerType === 'on_order' && car.isPreliminaryPrice ? '~ ' : ''}
                    {formatMoney(car.price, car.currency)}
                  </span>
                </div>

                {car.offerType === 'on_order' && (
                  <p className="text-[10px] text-amber-900 font-medium mb-1">
                    Ориентир под ключ · зависит от конкретного авто и таможни
                  </p>
                )}

                <p className="text-xs text-stone">
                  {[
                    car.year || 'Год',
                    formatKm(car.mileageKm),
                    car.engineVolume || car.fuelType || 'Двигатель',
                    car.drivetrain || 'Привод',
                  ].join(' · ')}
                </p>

                <div className="mt-2.5 text-xs font-semibold text-navy">Подробнее →</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                className="py-2 px-3 border border-slate bg-sand hover:bg-mist text-xs font-semibold text-ink transition-colors"
              >
                Проверить карточку
              </button>
              <button
                type="button"
                onClick={handlePublishFromEditor}
                className="py-2 px-3 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold transition-colors"
              >
                Опубликовать
              </button>
            </div>
          </div>

          {/* Предпросмотр изменений (если редактируется существующее объявление) */}
          {isEditingExisting && changedFieldsSummary.length > 0 && (
            <div className="bg-amber-50/80 border border-amber-300 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-amber-950">
                  Предпросмотр несохранённых изменений ({changedFieldsSummary.length})
                </span>
              </div>
              <div className="space-y-2">
                {changedFieldsSummary.map((diff, i) => (
                  <div key={i} className="text-xs bg-snow border border-amber-200 p-2.5">
                    <div className="font-bold text-ink">{diff.label}</div>
                    <div className="text-stone line-through text-[11px]">{diff.before}</div>
                    <div className="text-navy font-semibold text-[11px] mt-0.5">→ {diff.after}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Метрики и история изменений существующего объявления */}
          {isEditingExisting && (
            <div className="bg-snow border border-slate p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-slate pb-2.5">
                <span className="text-xs font-extrabold text-ink flex items-center gap-1.5">
                  <History className="w-4 h-4 text-navy" />
                  Статистика и история карточки
                </span>
                <span className="text-[10px] font-semibold uppercase text-stone">Демо-данные</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-sand/60 border border-slate p-2.5">
                  <div className="text-[11px] text-stone">Просмотры (30 дн.)</div>
                  <div className="text-lg font-extrabold text-ink font-mono">{car.views30d}</div>
                </div>
                <div className="bg-sand/60 border border-slate p-2.5">
                  <div className="text-[11px] text-stone">Обращения (30 дн.)</div>
                  <div className="text-lg font-extrabold text-navy font-mono">{car.leads30d}</div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-stone">
                  История изменений цены и статуса
                </div>
                {car.historyLogs.length === 0 ? (
                  <p className="text-xs text-stone">
                    Изменений цены или статуса после создания ещё не зафиксировано.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {car.historyLogs.map((log) => (
                      <div
                        key={log.id}
                        className="text-xs border-l-2 border-navy pl-2.5 py-0.5 space-y-0.5"
                      >
                        <div className="flex justify-between text-[11px] text-stone">
                          <span>{log.date}</span>
                          <span>{log.author}</span>
                        </div>
                        <div className="text-ink font-medium">
                          {log.field}: <span className="text-stone line-through">{log.oldValue}</span>{' '}
                          → <span className="font-bold text-navy">{log.newValue}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Модальное окно проверки публикации и полного предпросмотра */}
      {showPreviewModal && (
        <PublicPreviewModal
          car={car}
          onClose={() => setShowPreviewModal(false)}
          onSaveDraft={handleSaveDraft}
          onPublish={handleConfirmPublish}
          onJumpToField={(fieldKey, section) => jumpToField(fieldKey, section)}
        />
      )}
    </div>
  );
};
