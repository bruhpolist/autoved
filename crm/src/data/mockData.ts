export type OfferType = 'in_stock' | 'on_order';

export type ListingStatus =
  | 'draft'
  | 'needs_info'
  | 'in_review'
  | 'published'
  | 'reserved'
  | 'sold'
  | 'unpublished'
  | 'publish_error';

export type Currency = 'USD' | 'EUR' | 'BYN';

export interface CarPhoto {
  id: string;
  url: string;
  caption: string;
  isMain: boolean;
  orientation: 'landscape' | 'portrait';
  status: 'ready' | 'uploading' | 'error';
  errorMessage?: string;
}

export interface HistoryLogEntry {
  id: string;
  date: string;
  author: string;
  field: string;
  oldValue: string;
  newValue: string;
}

export interface CarListing {
  id: string;
  slug: string;
  offerType: OfferType;
  status: ListingStatus;
  make: string;
  model: string;
  year: number | '';
  price: number | '';
  currency: Currency;
  mileageKm: number | '';
  fuelType: 'Бензин' | 'Дизель' | 'Гибрид' | 'Электро' | '';
  engineVolume: string;
  powerHp: number | '';
  transmission: 'Автомат' | 'Робот' | 'Механика' | 'Вариатор' | '';
  drivetrain: 'Полный привод' | 'Передний привод' | 'Задний привод' | '';
  bodyType: 'Кроссовер' | 'Седан' | 'Универсал' | 'Хэтчбек' | 'Лифтбек' | 'Купе' | '';
  color: string;
  vin: string;
  originCountry: string;
  shortDescription: string;
  features: string[];
  photos: CarPhoto[];

  // Поля для «Автомобиль в наличии»
  stockLocation: string;
  inspectionReady: 'Готов к осмотру в Минске' | 'На подготовке (детейлинг/СТО)' | 'Осмотр по предварительной записи';
  historyCheckStatus: 'Проверена по VIN и СТО' | 'Запрошен отчёт истории' | 'Проверена только по базам';
  siteBadges: string[];
  documentsInfo: string;
  inspectionCenterNote: string;

  // Поля для «Автомобиль под заказ»
  orderDirection: 'Европа (Германия)' | 'Европа (Швеция)' | 'Европа (Польша / Бельгия)' | 'Россия' | 'Другая страна';
  customCountryName?: string;
  deliveryStage: 'Подбор вариантов на аукционах' | 'Проверен, готов к выкупу' | 'В пути в Беларусь' | 'На таможенном оформлении';
  clientNote: string;
  isPreliminaryPrice: boolean;
  priceBreakdown?: {
    carNetto: number;
    delivery: number;
    customsAndDuties: number;
    autovedFee: number;
  };

  // Метаданные CRM
  assignee: string;
  updatedAt: string;
  updatedDateISO: string;
  publishedAt?: string;
  views30d: number;
  leads30d: number;
  views7d: number;
  leads7d: number;
  needsPriceUpdate?: boolean;
  publishErrorReason?: string;
  historyLogs: HistoryLogEntry[];
}

export type LeadSource = 'car_card' | 'selection_form' | 'import_calc' | 'sell_car';
export type LeadStatus = 'new' | 'in_progress' | 'waiting_client' | 'processed';

export interface SiteLead {
  id: string;
  createdAt: string;
  clientName: string;
  clientPhone: string;
  clientTelegram?: string;
  source: LeadSource;
  carId?: string;
  carTitle?: string;
  requestSummary: string;
  clientMessage: string;
  budgetText?: string;
  assignee: string;
  status: LeadStatus;
  actionHistory: {
    id: string;
    time: string;
    actor: string;
    text: string;
  }[];
}

export interface ClientRecord {
  id: string;
  name: string;
  phone: string;
  telegram: string;
  city: string;
  preferredType: 'В наличии' | 'Пригон из Европы' | 'Пригон из России' | 'Продажа своего авто';
  budgetRange: string;
  interestedCars: string[];
  manager: string;
  status: 'Активный подбор' | 'Записан на осмотр' | 'Сделка оформлена' | 'Ожидает расчёт';
  lastContact: string;
}

export interface DeliveredStory {
  id: string;
  title: string;
  year: number;
  priceUsd: number;
  originCountry: string;
  deliveryDays: number;
  summary: string;
  coverUrl: string;
  status: 'Опубликовано на сайте' | 'Черновик';
  publishedDate: string;
}

export interface EditorialArticle {
  id: string;
  title: string;
  category: 'Проверка авто' | 'Пригон авто' | 'Финансы' | 'Сравнение';
  readTimeMin: number;
  excerpt: string;
  coverUrl: string;
  status: 'Опубликовано на сайте' | 'Черновик';
  publishedDate: string;
}

export const MANAGERS = [
  'Алексей Воронов',
  'Дмитрий Ковалёв',
  'Екатерина Лебедева',
  'Игорь Савицкий',
];

export const CAR_CATALOG_PRESETS: Record<
  string,
  {
    models: {
      name: string;
      defaultBody: CarListing['bodyType'];
      defaultDrivetrain: CarListing['drivetrain'];
      defaultEngine: string;
      defaultFuel: CarListing['fuelType'];
      defaultTransmission: CarListing['transmission'];
      defaultPower: number;
    }[];
  }
> = {
  Toyota: {
    models: [
      {
        name: 'RAV4',
        defaultBody: 'Кроссовер',
        defaultDrivetrain: 'Полный привод',
        defaultEngine: '2.5',
        defaultFuel: 'Гибрид',
        defaultTransmission: 'Автомат',
        defaultPower: 218,
      },
      {
        name: 'Camry',
        defaultBody: 'Седан',
        defaultDrivetrain: 'Передний привод',
        defaultEngine: '2.5',
        defaultFuel: 'Бензин',
        defaultTransmission: 'Автомат',
        defaultPower: 200,
      },
      {
        name: 'Corolla',
        defaultBody: 'Седан',
        defaultDrivetrain: 'Передний привод',
        defaultEngine: '1.8',
        defaultFuel: 'Гибрид',
        defaultTransmission: 'Вариатор',
        defaultPower: 122,
      },
    ],
  },
  Volkswagen: {
    models: [
      {
        name: 'Tiguan',
        defaultBody: 'Кроссовер',
        defaultDrivetrain: 'Полный привод',
        defaultEngine: '2.0 TSI',
        defaultFuel: 'Бензин',
        defaultTransmission: 'Робот',
        defaultPower: 150,
      },
      {
        name: 'Golf 8',
        defaultBody: 'Хэтчбек',
        defaultDrivetrain: 'Передний привод',
        defaultEngine: '1.5 eTSI',
        defaultFuel: 'Бензин',
        defaultTransmission: 'Робот',
        defaultPower: 150,
      },
      {
        name: 'Passat B8',
        defaultBody: 'Универсал',
        defaultDrivetrain: 'Передний привод',
        defaultEngine: '2.0 TDI',
        defaultFuel: 'Дизель',
        defaultTransmission: 'Робот',
        defaultPower: 150,
      },
    ],
  },
  Skoda: {
    models: [
      {
        name: 'Octavia',
        defaultBody: 'Лифтбек',
        defaultDrivetrain: 'Передний привод',
        defaultEngine: '1.5 TSI',
        defaultFuel: 'Бензин',
        defaultTransmission: 'Робот',
        defaultPower: 150,
      },
      {
        name: 'Kodiaq',
        defaultBody: 'Кроссовер',
        defaultDrivetrain: 'Полный привод',
        defaultEngine: '2.0 TDI',
        defaultFuel: 'Дизель',
        defaultTransmission: 'Робот',
        defaultPower: 150,
      },
      {
        name: 'Superb',
        defaultBody: 'Лифтбек',
        defaultDrivetrain: 'Передний привод',
        defaultEngine: '2.0 TDI',
        defaultFuel: 'Дизель',
        defaultTransmission: 'Робот',
        defaultPower: 190,
      },
    ],
  },
  Volvo: {
    models: [
      {
        name: 'XC60',
        defaultBody: 'Кроссовер',
        defaultDrivetrain: 'Полный привод',
        defaultEngine: '2.0 D4',
        defaultFuel: 'Дизель',
        defaultTransmission: 'Автомат',
        defaultPower: 190,
      },
      {
        name: 'XC90',
        defaultBody: 'Кроссовер',
        defaultDrivetrain: 'Полный привод',
        defaultEngine: '2.0 B5',
        defaultFuel: 'Дизель',
        defaultTransmission: 'Автомат',
        defaultPower: 235,
      },
      {
        name: 'V60 Cross Country',
        defaultBody: 'Универсал',
        defaultDrivetrain: 'Полный привод',
        defaultEngine: '2.0 D4',
        defaultFuel: 'Дизель',
        defaultTransmission: 'Автомат',
        defaultPower: 190,
      },
    ],
  },
  BMW: {
    models: [
      {
        name: '320i (G20)',
        defaultBody: 'Седан',
        defaultDrivetrain: 'Задний привод',
        defaultEngine: '2.0',
        defaultFuel: 'Бензин',
        defaultTransmission: 'Автомат',
        defaultPower: 184,
      },
      {
        name: 'X3 xDrive20d',
        defaultBody: 'Кроссовер',
        defaultDrivetrain: 'Полный привод',
        defaultEngine: '2.0d',
        defaultFuel: 'Дизель',
        defaultTransmission: 'Автомат',
        defaultPower: 190,
      },
      {
        name: '520d (G30)',
        defaultBody: 'Седан',
        defaultDrivetrain: 'Полный привод',
        defaultEngine: '2.0d',
        defaultFuel: 'Дизель',
        defaultTransmission: 'Автомат',
        defaultPower: 190,
      },
    ],
  },
  Hyundai: {
    models: [
      {
        name: 'Tucson',
        defaultBody: 'Кроссовер',
        defaultDrivetrain: 'Полный привод',
        defaultEngine: '2.0',
        defaultFuel: 'Бензин',
        defaultTransmission: 'Автомат',
        defaultPower: 150,
      },
      {
        name: 'Santa Fe',
        defaultBody: 'Кроссовер',
        defaultDrivetrain: 'Полный привод',
        defaultEngine: '2.2 CRDi',
        defaultFuel: 'Дизель',
        defaultTransmission: 'Робот',
        defaultPower: 199,
      },
    ],
  },
  'Mercedes-Benz': {
    models: [
      {
        name: 'C220d',
        defaultBody: 'Седан',
        defaultDrivetrain: 'Задний привод',
        defaultEngine: '2.0d',
        defaultFuel: 'Дизель',
        defaultTransmission: 'Автомат',
        defaultPower: 194,
      },
      {
        name: 'GLC 220d',
        defaultBody: 'Кроссовер',
        defaultDrivetrain: 'Полный привод',
        defaultEngine: '2.0d',
        defaultFuel: 'Дизель',
        defaultTransmission: 'Автомат',
        defaultPower: 194,
      },
    ],
  },
};

export const SITE_BADGE_OPTIONS = [
  'История проверена',
  'Есть данные осмотра',
  'Из Европы',
  'Из Германии',
  'Из Швеции',
  'Оригинальный окрас',
  '1 владелец',
  'Полный НДС (Netto)',
];

export const INITIAL_CAR_LISTINGS: CarListing[] = [
  {
    id: 'AV-1042',
    slug: 'rav4-2021',
    offerType: 'in_stock',
    status: 'published',
    make: 'Toyota',
    model: 'RAV4',
    year: 2021,
    price: 28500,
    currency: 'USD',
    mileageKm: 87000,
    fuelType: 'Гибрид',
    engineVolume: '2.5 гибрид',
    powerHp: 218,
    transmission: 'Автомат',
    drivetrain: 'Полный привод',
    bodyType: 'Кроссовер',
    color: 'Серебристый металлик',
    vin: 'JTMW53FV80D094821',
    originCountry: 'Германия',
    shortDescription:
      'Гибридная версия с полным приводом E-Four. Привезён из Германии, прошёл комплексную диагностику гибридной установки и ходовой части в АвтоТехЦентре в Минске.',
    features: [
      'Полный привод E-Four',
      'Адаптивный круиз-контроль Toyota Safety Sense',
      'Камера заднего вида и парктроники по кругу',
      'Подогрев сидений и руля',
      'Двухзонный климат-контроль',
      'Бесключевой доступ и электропривод багажника',
    ],
    photos: [
      {
        id: 'ph-rav4-1',
        url: 'https://images.unsplash.com/photo-1748214547306-360d11024747?w=800&h=560&fit=crop&auto=format',
        caption: 'Вид спереди 3/4 — площадка Минск',
        isMain: true,
        orientation: 'landscape',
        status: 'ready',
      },
      {
        id: 'ph-rav4-2',
        url: 'https://images.unsplash.com/photo-1622210642960-0f6a2cdbdc9f?w=800&h=560&fit=crop&auto=format',
        caption: 'Профиль кузова и колёсные диски',
        isMain: false,
        orientation: 'landscape',
        status: 'ready',
      },
      {
        id: 'ph-rav4-3',
        url: 'https://images.unsplash.com/photo-1687039618665-9588be0d3fe4?w=800&h=560&fit=crop&auto=format',
        caption: 'Интерьер и мультимедиа',
        isMain: false,
        orientation: 'landscape',
        status: 'ready',
      },
    ],
    stockLocation: 'Минск, ул. Тимирязева 74 (крытый паркинг)',
    inspectionReady: 'Готов к осмотру в Минске',
    historyCheckStatus: 'Проверена по VIN и СТО',
    siteBadges: ['История проверена', 'Есть данные осмотра', 'Из Германии'],
    documentsInfo: 'Таможенное удостоверение РБ, ЭПТС, сервисная книга из Германии, 2 ключа',
    inspectionCenterNote: 'Проверен в АвтоТехЦентре: заводской окрас, батарея гибрида в штатном допуске',
    orderDirection: 'Европа (Германия)',
    deliveryStage: 'В пути в Беларусь',
    clientNote: '',
    isPreliminaryPrice: false,
    assignee: 'Алексей Воронов',
    updatedAt: 'Сегодня, 11:40',
    updatedDateISO: '2025-05-14',
    publishedAt: '02 мая 2025',
    views30d: 142,
    leads30d: 7,
    views7d: 48,
    leads7d: 3,
    historyLogs: [
      {
        id: 'hl-1',
        date: '14 мая, 11:40',
        author: 'Алексей Воронов',
        field: 'Цена',
        oldValue: '$28 900',
        newValue: '$28 500',
      },
      {
        id: 'hl-2',
        date: '02 мая, 16:15',
        author: 'Алексей Воронов',
        field: 'Статус',
        oldValue: 'На проверке',
        newValue: 'Опубликовано',
      },
    ],
  },
  {
    id: 'AV-1041',
    slug: 'tiguan-2020',
    offerType: 'in_stock',
    status: 'published',
    make: 'Volkswagen',
    model: 'Tiguan',
    year: 2020,
    price: 26900,
    currency: 'USD',
    mileageKm: 76000,
    fuelType: 'Бензин',
    engineVolume: '2.0 TSI',
    powerHp: 150,
    transmission: 'Робот',
    drivetrain: 'Полный привод',
    bodyType: 'Кроссовер',
    color: 'Тёмно-синий металлик',
    vin: 'WVGZZZ5NZLW083412',
    originCountry: 'Германия',
    shortDescription:
      'Сбалансированный семейный кроссовер с полным приводом 4Motion. Подтверждённый немецкий пробег, регламентное обслуживание DSG-7 у официального дилера.',
    features: [
      'Полный привод 4Motion',
      'Цифровая приборная панель Active Info Display',
      'Светодиодная оптика IQ.Light',
      'Трёхзонный климат-контроль Air Care',
      'Ассистент удержания в полосе Lane Assist',
    ],
    photos: [
      {
        id: 'ph-tig-1',
        url: 'https://images.unsplash.com/photo-1656199133291-8bd65cc1369f?w=800&h=560&fit=crop&auto=format',
        caption: 'Volkswagen Tiguan — вид спереди',
        isMain: true,
        orientation: 'landscape',
        status: 'ready',
      },
      {
        id: 'ph-tig-2',
        url: 'https://images.unsplash.com/photo-1760713173223-59ef015ad368?w=800&h=560&fit=crop&auto=format',
        caption: 'Передняя оптика и решётка радиатора',
        isMain: false,
        orientation: 'landscape',
        status: 'ready',
      },
    ],
    stockLocation: 'Минск, ул. Тимирязева 74',
    inspectionReady: 'Готов к осмотру в Минске',
    historyCheckStatus: 'Проверена по VIN и СТО',
    siteBadges: ['Из Европы', 'История проверена'],
    documentsInfo: 'Полный пакет документов для постановки на учёт в ГАИ РБ, сервисные заказ-наряды',
    inspectionCenterNote: 'Коробка DSG и муфта Haldex обслужены на 68 000 км',
    orderDirection: 'Европа (Германия)',
    deliveryStage: 'В пути в Беларусь',
    clientNote: '',
    isPreliminaryPrice: false,
    assignee: 'Дмитрий Ковалёв',
    updatedAt: 'Вчера, 18:20',
    updatedDateISO: '2025-05-13',
    publishedAt: '28 апреля 2025',
    views30d: 118,
    leads30d: 5,
    views7d: 34,
    leads7d: 2,
    needsPriceUpdate: true,
    historyLogs: [
      {
        id: 'hl-tig-1',
        date: '28 апреля, 14:00',
        author: 'Дмитрий Ковалёв',
        field: 'Статус',
        oldValue: 'Черновик',
        newValue: 'Опубликовано',
      },
    ],
  },
  {
    id: 'AV-1039',
    slug: 'octavia-2022',
    offerType: 'in_stock',
    status: 'published',
    make: 'Skoda',
    model: 'Octavia',
    year: 2022,
    price: 21800,
    currency: 'USD',
    mileageKm: 42000,
    fuelType: 'Бензин',
    engineVolume: '1.5 TSI',
    powerHp: 150,
    transmission: 'Робот',
    drivetrain: 'Передний привод',
    bodyType: 'Лифтбек',
    color: 'Серый графит',
    vin: 'TMBJR7NX4NY051209',
    originCountry: 'Германия',
    shortDescription:
      'Поколение A8 из Германии с малым пробегом 42 000 км. Экономичный мотор 1.5 TSI (150 л.с.), просторный салон и большой багажник лифтбека.',
    features: [
      'Матричные фары Skoda Crystal Lighting',
      'Беспроводной Apple CarPlay и Android Auto',
      'Цифровой кокпит 10.25"',
      'Подогрев лобового стекла и всех сидений',
    ],
    photos: [
      {
        id: 'ph-oct-1',
        url: 'https://images.unsplash.com/photo-1691111375360-81227c67d093?w=800&h=560&fit=crop&auto=format',
        caption: 'Skoda Octavia A8 — вид 3/4',
        isMain: true,
        orientation: 'landscape',
        status: 'ready',
      },
    ],
    stockLocation: 'Минск, пр. Победителей 115',
    inspectionReady: 'Готов к осмотру в Минске',
    historyCheckStatus: 'Проверена по VIN и СТО',
    siteBadges: ['Из Германии', 'История проверена', '1 владелец'],
    documentsInfo: 'Таможенные документы РБ, бриф, 2 ключа',
    inspectionCenterNote: 'Заводское ЛКП по всем элементам, износ тормозов не более 20%',
    orderDirection: 'Европа (Германия)',
    deliveryStage: 'В пути в Беларусь',
    clientNote: '',
    isPreliminaryPrice: false,
    assignee: 'Екатерина Лебедева',
    updatedAt: '12 мая, 15:10',
    updatedDateISO: '2025-05-12',
    publishedAt: '30 апреля 2025',
    views30d: 89,
    leads30d: 4,
    views7d: 26,
    leads7d: 1,
    historyLogs: [],
  },
  {
    id: 'AV-1038',
    slug: 'xc60-2020',
    offerType: 'in_stock',
    status: 'published',
    make: 'Volvo',
    model: 'XC60',
    year: 2020,
    price: 34500,
    currency: 'USD',
    mileageKm: 71000,
    fuelType: 'Дизель',
    engineVolume: '2.0 D4',
    powerHp: 190,
    transmission: 'Автомат',
    drivetrain: 'Полный привод',
    bodyType: 'Кроссовер',
    color: 'Синий Denim Blue',
    vin: 'YV1UZ68UCK1482015',
    originCountry: 'Швеция',
    shortDescription:
      'Привезён напрямую со шведского лизингового аукциона KVD. Надёжный дизель D4 190 л.с. в паре с 8-ступенчатым автоматом Aisin и полным приводом AWD.',
    features: [
      'Ассистент движения Pilot Assist + City Safety',
      'Аудиосистема Harman Kardon',
      'Пакет зимнего обогрева (руль, все сиденья, автономный отопитель Webasto)',
      'Кожаный салон с памятью и вентиляцией',
      'Камеры 360 градусов',
    ],
    photos: [
      {
        id: 'ph-xc60-1',
        url: 'https://images.unsplash.com/photo-1616788414898-0d7ec43cbe24?w=800&h=560&fit=crop&auto=format',
        caption: 'Volvo XC60 D4 AWD — главный ракурс',
        isMain: true,
        orientation: 'landscape',
        status: 'ready',
      },
      {
        id: 'ph-xc60-2',
        url: 'https://images.unsplash.com/photo-1656772118305-1c1937d1717a?w=800&h=560&fit=crop&auto=format',
        caption: 'Салон и передняя консоль',
        isMain: false,
        orientation: 'landscape',
        status: 'ready',
      },
    ],
    stockLocation: 'Минск, ул. Тимирязева 74',
    inspectionReady: 'Готов к осмотру в Минске',
    historyCheckStatus: 'Проверена по VIN и СТО',
    siteBadges: ['Из Швеции', 'История проверена', 'Есть данные осмотра'],
    documentsInfo: 'Полный отчёт KVD Швеция, ЭПТС, таможня РБ',
    inspectionCenterNote: 'Полное ТО с заменой ремня ГРМ выполнено в Стокгольме на 66 000 км',
    orderDirection: 'Европа (Швеция)',
    deliveryStage: 'В пути в Беларусь',
    clientNote: '',
    isPreliminaryPrice: false,
    assignee: 'Алексей Воронов',
    updatedAt: '10 мая, 10:05',
    updatedDateISO: '2025-05-10',
    publishedAt: '24 апреля 2025',
    views30d: 71,
    leads30d: 2,
    views7d: 19,
    leads7d: 1,
    historyLogs: [
      {
        id: 'hl-xc-1',
        date: '10 мая, 10:05',
        author: 'Алексей Воронов',
        field: 'Цена',
        oldValue: '$35 200',
        newValue: '$34 500',
      },
    ],
  },
  {
    id: 'AV-1037',
    slug: 'bmw320-2019',
    offerType: 'in_stock',
    status: 'reserved',
    make: 'BMW',
    model: '320i (G20)',
    year: 2019,
    price: 29900,
    currency: 'USD',
    mileageKm: 98000,
    fuelType: 'Бензин',
    engineVolume: '2.0 бензин',
    powerHp: 184,
    transmission: 'Автомат',
    drivetrain: 'Задний привод',
    bodyType: 'Седан',
    color: 'Чёрный сапфир',
    vin: 'WBA5F31080AK91234',
    originCountry: 'Германия',
    shortDescription:
      'Кузов G20 в комплектации Sport Line. Оригинальный пробег по автобанам Германии, 8-ст. АКПП ZF, прозрачная сервисная история в базе BMW AIR.',
    features: ['Спортивные сиденья', 'BMW Live Cockpit Professional', 'LED-оптика', 'Ассистент парковки'],
    photos: [
      {
        id: 'ph-bmw-1',
        url: 'https://images.unsplash.com/photo-1601742039554-d828f6866215?w=800&h=560&fit=crop&auto=format',
        caption: 'BMW 320i G20 — вид спереди',
        isMain: true,
        orientation: 'landscape',
        status: 'ready',
      },
    ],
    stockLocation: 'Минск, ул. Тимирязева 74',
    inspectionReady: 'Осмотр по предварительной записи',
    historyCheckStatus: 'Проверена по VIN и СТО',
    siteBadges: ['История проверена', 'Из Германии'],
    documentsInfo: 'Задаток внесён до 18 мая, готовится договор купли-продажи',
    inspectionCenterNote: 'Проверен эндоскопом и толщиномером',
    orderDirection: 'Европа (Германия)',
    deliveryStage: 'В пути в Беларусь',
    clientNote: '',
    isPreliminaryPrice: false,
    assignee: 'Игорь Савицкий',
    updatedAt: '11 мая, 17:30',
    updatedDateISO: '2025-05-11',
    publishedAt: '19 апреля 2025',
    views30d: 64,
    leads30d: 0,
    views7d: 12,
    leads7d: 0,
    historyLogs: [],
  },
  {
    id: 'AV-1045',
    slug: 'kodiaq-2021-order',
    offerType: 'on_order',
    status: 'in_review',
    make: 'Skoda',
    model: 'Kodiaq',
    year: 2021,
    price: 27800,
    currency: 'USD',
    mileageKm: 71000,
    fuelType: 'Дизель',
    engineVolume: '2.0 TDI',
    powerHp: 150,
    transmission: 'Робот',
    drivetrain: 'Полный привод',
    bodyType: 'Кроссовер',
    color: 'Белый перламутр',
    vin: 'TMBLJ7NS5M8044112',
    originCountry: 'Польша',
    shortDescription:
      'Предложение под заказ из Европы (лизинговый аукцион). Полный привод 4x4, дизель 2.0 TDI 150 л.с., полный возврат НДС (Netto). Доставка до Минска 18–22 дня.',
    features: [
      'Полный привод 4x4',
      'Адаптивный круиз-контроль до 210 км/ч',
      'Фаркоп с электроприводом',
      'Зимний пакет',
    ],
    photos: [
      {
        id: 'ph-kod-1',
        url: 'https://images.unsplash.com/photo-1547559418-8d7437f53b5b?w=800&h=560&fit=crop&auto=format',
        caption: 'Фото с европейского аукциона',
        isMain: true,
        orientation: 'landscape',
        status: 'ready',
      },
    ],
    stockLocation: '',
    inspectionReady: 'Осмотр по предварительной записи',
    historyCheckStatus: 'Проверена по VIN и СТО',
    siteBadges: ['Из Европы', 'Полный НДС (Netto)'],
    documentsInfo: 'Отчёт DEKRA приложен к карточке лота',
    inspectionCenterNote: '',
    orderDirection: 'Европа (Польша / Бельгия)',
    deliveryStage: 'Проверен, готов к выкупу',
    clientNote:
      'Расчёт выполнен под ключ в Минске с учётом доставки автовозом и таможенного оформления. Точная сумма фиксируется в договоре по курсу на день оплаты инвойса.',
    isPreliminaryPrice: true,
    priceBreakdown: {
      carNetto: 18400,
      delivery: 1600,
      customsAndDuties: 6300,
      autovedFee: 1500,
    },
    assignee: 'Дмитрий Ковалёв',
    updatedAt: 'Сегодня, 09:50',
    updatedDateISO: '2025-05-14',
    views30d: 0,
    leads30d: 0,
    views7d: 0,
    leads7d: 0,
    historyLogs: [],
  },
  {
    id: 'AV-1046',
    slug: 'tucson-2021',
    offerType: 'in_stock',
    status: 'needs_info',
    make: 'Hyundai',
    model: 'Tucson',
    year: 2021,
    price: 24500,
    currency: 'USD',
    mileageKm: 65000,
    fuelType: 'Бензин',
    engineVolume: '2.0 бензин',
    powerHp: 150,
    transmission: 'Автомат',
    drivetrain: 'Полный привод',
    bodyType: 'Кроссовер',
    color: 'Тёмно-серый',
    vin: '',
    originCountry: 'Германия',
    shortDescription: '',
    features: ['Подогрев сидений', 'Камера заднего вида', 'Климат-контроль'],
    photos: [],
    stockLocation: 'Минск, ул. Тимирязева 74',
    inspectionReady: 'На подготовке (детейлинг/СТО)',
    historyCheckStatus: 'Запрошен отчёт истории',
    siteBadges: ['История проверена'],
    documentsInfo: 'Ожидается выгрузка фотосессии после детейлинга',
    inspectionCenterNote: '',
    orderDirection: 'Европа (Германия)',
    deliveryStage: 'В пути в Беларусь',
    clientNote: '',
    isPreliminaryPrice: false,
    assignee: 'Екатерина Лебедева',
    updatedAt: 'Сегодня, 10:15',
    updatedDateISO: '2025-05-14',
    views30d: 0,
    leads30d: 0,
    views7d: 0,
    leads7d: 0,
    historyLogs: [],
  },
  {
    id: 'AV-1047',
    slug: 'x3-2021-order',
    offerType: 'on_order',
    status: 'publish_error',
    make: 'BMW',
    model: 'X3 xDrive20d',
    year: 2021,
    price: 35000,
    currency: 'USD',
    mileageKm: 64000,
    fuelType: 'Дизель',
    engineVolume: '2.0d',
    powerHp: 190,
    transmission: 'Автомат',
    drivetrain: 'Полный привод',
    bodyType: 'Кроссовер',
    color: 'Белый Alpine White',
    vin: 'WBA35BG020N099210',
    originCountry: 'Германия',
    shortDescription:
      'Дизельный кроссовер из Мюнхена от официального дилера BMW. Полный привод xDrive, М-пакет, проекция на лобовое стекло.',
    features: ['M Sport пакет', 'Проекционный дисплей', 'Адаптивная подвеска', 'Панорамная крыша'],
    photos: [
      {
        id: 'ph-x3-1',
        url: 'https://images.unsplash.com/photo-1623013274387-45cbcbc1725b?w=800&h=560&fit=crop&auto=format',
        caption: 'Внешний вид BMW X3',
        isMain: false,
        orientation: 'landscape',
        status: 'ready',
      },
    ],
    stockLocation: '',
    inspectionReady: 'Осмотр по предварительной записи',
    historyCheckStatus: 'Проверена по VIN и СТО',
    siteBadges: ['Из Германии', 'Полный НДС (Netto)'],
    documentsInfo: 'Дилерский сертификат BMW Premium Selection',
    inspectionCenterNote: '',
    orderDirection: 'Европа (Германия)',
    deliveryStage: 'Подбор вариантов на аукционах',
    clientNote: 'Предварительный расчёт под ключ до Минска. Срок доставки 21 день.',
    isPreliminaryPrice: true,
    priceBreakdown: {
      carNetto: 24500,
      delivery: 1700,
      customsAndDuties: 7300,
      autovedFee: 1500,
    },
    assignee: 'Игорь Савицкий',
    updatedAt: 'Вчера, 19:45',
    updatedDateISO: '2025-05-13',
    views30d: 0,
    leads30d: 0,
    views7d: 0,
    leads7d: 0,
    publishErrorReason: 'Не выбрана главная фотография карточки для витрины сайта AutoVed',
    historyLogs: [],
  },
  {
    id: 'AV-1048',
    slug: 'camry-2021-draft',
    offerType: 'on_order',
    status: 'draft',
    make: 'Toyota',
    model: 'Camry',
    year: 2021,
    price: 29400,
    currency: 'USD',
    mileageKm: 58000,
    fuelType: 'Бензин',
    engineVolume: '2.5',
    powerHp: 200,
    transmission: 'Автомат',
    drivetrain: 'Передний привод',
    bodyType: 'Седан',
    color: 'Чёрный металлик',
    vin: 'XW7BF4HK60S182731',
    originCountry: 'Россия',
    shortDescription:
      'Подбор и доставка проверенной Toyota Camry XV70 рестайлинг от официального дилера. Один собственник, полный пакет диагностики.',
    features: ['Кожаный салон', 'Камера заднего вида', 'Подогрев всех сидений', 'Круиз-контроль'],
    photos: [
      {
        id: 'ph-camry-1',
        url: 'https://images.unsplash.com/photo-1617469767053-d3b523a0b982?w=800&h=560&fit=crop&auto=format',
        caption: 'Toyota Camry — вид спереди',
        isMain: true,
        orientation: 'landscape',
        status: 'ready',
      },
    ],
    stockLocation: '',
    inspectionReady: 'Осмотр по предварительной записи',
    historyCheckStatus: 'Проверена по VIN и СТО',
    siteBadges: ['История проверена', '1 владелец'],
    documentsInfo: 'ЭПТС, дилерская диагностика',
    inspectionCenterNote: '',
    orderDirection: 'Россия',
    deliveryStage: 'Подбор вариантов на аукционах',
    clientNote: 'Доставка крытым автовозом из Москвы в Минск за 7–10 дней без таможенных пошлин.',
    isPreliminaryPrice: true,
    priceBreakdown: {
      carNetto: 26800,
      delivery: 1100,
      customsAndDuties: 0,
      autovedFee: 1500,
    },
    assignee: 'Алексей Воронов',
    updatedAt: '12 мая, 12:00',
    updatedDateISO: '2025-05-12',
    views30d: 0,
    leads30d: 0,
    views7d: 0,
    leads7d: 0,
    historyLogs: [],
  },
];

export const INITIAL_LEADS: SiteLead[] = [
  {
    id: 'LD-409',
    createdAt: 'Сегодня, 12:18',
    clientName: 'Андрей Кравцов',
    clientPhone: '+375 29 641-82-19',
    clientTelegram: '@akravtsov_by',
    source: 'car_card',
    carId: 'AV-1042',
    carTitle: 'Toyota RAV4 2021 · $28 500',
    requestSummary: 'Запись на живой осмотр автомобиля в Минске',
    clientMessage:
      'Добрый день! Хочу посмотреть серебристый Toyota RAV4 2021 сегодня после 18:00 или завтра утром. Подскажите, есть ли на руках распечатка диагностики гибридной батареи?',
    budgetText: '$28 500',
    assignee: 'Алексей Воронов',
    status: 'new',
    actionHistory: [
      {
        id: 'ah-1',
        time: 'Сегодня, 12:18',
        actor: 'Сайт AutoVed',
        text: 'Заявка со страницы автомобиля /cars/rav4-2021 («Записаться на просмотр»)',
      },
    ],
  },
  {
    id: 'LD-408',
    createdAt: 'Сегодня, 10:42',
    clientName: 'Марина Селиванова',
    clientPhone: '+375 44 712-09-54',
    clientTelegram: '@marina_selivanova',
    source: 'selection_form',
    carId: 'AV-1041',
    carTitle: 'Volkswagen Tiguan 2020 · $26 900',
    requestSummary: 'Подбор семейного кроссовера ($20 000 – $30 000)',
    clientMessage:
      'Прошла квиз подбора на сайте: сценарий «Семья», приоритет «Надёжность и безопасность». Понравились ваши варианты VW Tiguan 2020 и Toyota RAV4. Можно сравнить оба на площадке?',
    budgetText: '$25 000 – $28 500',
    assignee: 'Дмитрий Ковалёв',
    status: 'new',
    actionHistory: [
      {
        id: 'ah-2',
        time: 'Сегодня, 10:42',
        actor: 'Сайт AutoVed',
        text: 'Заявка из раздела «Подобрать авто» (/select) — сценарий: Семья, бюджет $20k–$30k',
      },
    ],
  },
  {
    id: 'LD-407',
    createdAt: 'Вчера, 19:05',
    clientName: 'Павел Дорофеев',
    clientPhone: '+375 29 308-55-12',
    clientTelegram: '@p_dorofeev',
    source: 'import_calc',
    carId: 'AV-1045',
    carTitle: 'Skoda Kodiaq 2021 · $27 800 (Под заказ)',
    requestSummary: 'Расчёт пригона дизельного кроссовера из Германии/Польши',
    clientMessage:
      'Считал в калькуляторе пригона Skoda Kodiaq / VW Tiguan 2.0 TDI 2021 года в бюджет до $28 000 под ключ. Интересует вариант с чистым Netto и пробегом до 80 000 км.',
    budgetText: 'До $28 000 под ключ',
    assignee: 'Дмитрий Ковалёв',
    status: 'in_progress',
    actionHistory: [
      {
        id: 'ah-3',
        time: 'Вчера, 19:05',
        actor: 'Сайт AutoVed',
        text: 'Заявка из блока «Калькулятор пригона» (/import)',
      },
      {
        id: 'ah-4',
        time: 'Вчера, 19:25',
        actor: 'Дмитрий Ковалёв',
        text: 'Отправлен расчёт таможни и 3 актуальных лота с аукциона в Telegram',
      },
    ],
  },
  {
    id: 'LD-406',
    createdAt: 'Вчера, 15:30',
    clientName: 'Виктор Романовский',
    clientPhone: '+375 33 689-11-40',
    source: 'sell_car',
    requestSummary: 'Оценка и продажа Mazda CX-5 2019 (112 000 км)',
    clientMessage:
      'Хочу продать свой Mazda CX-5 2019, 2.5 бензин, полный привод, пробег 112 000 км, покупался новым в Минске. Рассматриваю зачёт в счёт вашего Volvo XC60 2020.',
    budgetText: 'Оценка / Trade-in на Volvo XC60',
    carId: 'AV-1038',
    carTitle: 'Volvo XC60 2020 · $34 500',
    assignee: 'Алексей Воронов',
    status: 'waiting_client',
    actionHistory: [
      {
        id: 'ah-5',
        time: 'Вчера, 15:30',
        actor: 'Сайт AutoVed',
        text: 'Заявка из раздела «Продать авто» (/sell) — предварительная онлайн-оценка',
      },
      {
        id: 'ah-6',
        time: 'Вчера, 16:10',
        actor: 'Алексей Воронов',
        text: 'Предложен коридор оценки $21 500 – $22 500 после осмотра на подъёмнике',
      },
    ],
  },
  {
    id: 'LD-405',
    createdAt: '12 мая, 14:12',
    clientName: 'Сергей Литвинов',
    clientPhone: '+375 29 119-40-88',
    clientTelegram: '@slitvinov',
    source: 'car_card',
    carId: 'AV-1039',
    carTitle: 'Skoda Octavia 2022 · $21 800',
    requestSummary: 'Вопрос по истории обслуживания Skoda Octavia 2022',
    clientMessage:
      'Здравствуйте! Подскажите, красились ли какие-то элементы по каско в Германии и есть ли зимний комплект колёс?',
    budgetText: '$21 800',
    assignee: 'Екатерина Лебедева',
    status: 'processed',
    actionHistory: [
      {
        id: 'ah-7',
        time: '12 мая, 14:12',
        actor: 'Сайт AutoVed',
        text: 'Обращение из карточки Skoda Octavia 2022',
      },
      {
        id: 'ah-8',
        time: '12 мая, 14:35',
        actor: 'Екатерина Лебедева',
        text: 'Отправлен толщиномер-отчёт и выписка дилера, клиент записан на субботу',
      },
    ],
  },
];

export const INITIAL_CLIENTS: ClientRecord[] = [
  {
    id: 'CL-01',
    name: 'Андрей Кравцов',
    phone: '+375 29 641-82-19',
    telegram: '@akravtsov_by',
    city: 'Минск',
    preferredType: 'В наличии',
    budgetRange: '$27 000 – $29 500',
    interestedCars: ['Toyota RAV4 2021'],
    manager: 'Алексей Воронов',
    status: 'Записан на осмотр',
    lastContact: 'Сегодня, 12:18',
  },
  {
    id: 'CL-02',
    name: 'Марина Селиванова',
    phone: '+375 44 712-09-54',
    telegram: '@marina_selivanova',
    city: 'Минск',
    preferredType: 'В наличии',
    budgetRange: '$25 000 – $28 500',
    interestedCars: ['Volkswagen Tiguan 2020', 'Toyota RAV4 2021'],
    manager: 'Дмитрий Ковалёв',
    status: 'Активный подбор',
    lastContact: 'Сегодня, 10:42',
  },
  {
    id: 'CL-03',
    name: 'Павел Дорофеев',
    phone: '+375 29 308-55-12',
    telegram: '@p_dorofeev',
    city: 'Гродно',
    preferredType: 'Пригон из Европы',
    budgetRange: 'До $28 000 под ключ',
    interestedCars: ['Skoda Kodiaq 2021', 'VW Tiguan 2020'],
    manager: 'Дмитрий Ковалёв',
    status: 'Ожидает расчёт',
    lastContact: 'Вчера, 19:25',
  },
  {
    id: 'CL-04',
    name: 'Виктор Романовский',
    phone: '+375 33 689-11-40',
    telegram: '—',
    city: 'Минск',
    preferredType: 'Продажа своего авто',
    budgetRange: 'Trade-in + доплата $12 500',
    interestedCars: ['Volvo XC60 2020'],
    manager: 'Алексей Воронов',
    status: 'Активный подбор',
    lastContact: 'Вчера, 16:10',
  },
  {
    id: 'CL-05',
    name: 'Олег Мирошниченко',
    phone: '+375 29 804-31-22',
    telegram: '@oleg_mirosh',
    city: 'Брест',
    preferredType: 'В наличии',
    budgetRange: '$30 000',
    interestedCars: ['BMW 320i (G20) 2019'],
    manager: 'Игорь Савицкий',
    status: 'Сделка оформлена',
    lastContact: '11 мая, 17:30',
  },
];

export const INITIAL_DELIVERED_STORIES: DeliveredStory[] = [
  {
    id: 'DS-01',
    title: 'Mercedes-Benz C220d',
    year: 2021,
    priceUsd: 38200,
    originCountry: 'Германия',
    deliveryDays: 28,
    summary:
      'Клиент чётко знал, чего хочет: дизельный Мерседес до $40k. Нашли вариант из первых рук на немецком аукционе, проверили историю. Доставка заняла 28 дней.',
    coverUrl: 'https://images.unsplash.com/photo-1618767747322-64e376fd4826?w=600&h=420&fit=crop&auto=format',
    status: 'Опубликовано на сайте',
    publishedDate: '05 мая 2025',
  },
  {
    id: 'DS-02',
    title: 'Volkswagen Golf 8',
    year: 2022,
    priceUsd: 22800,
    originCountry: 'Германия',
    deliveryDays: 21,
    summary:
      'Молодой автомобиль 8-го поколения с пробегом 38 000 км. Полная история обслуживания. Привезли из Берлина за 21 день.',
    coverUrl: 'https://images.unsplash.com/photo-1572811298797-9eecadf6cb24?w=600&h=420&fit=crop&auto=format',
    status: 'Опубликовано на сайте',
    publishedDate: '27 апреля 2025',
  },
  {
    id: 'DS-03',
    title: 'Toyota Camry',
    year: 2020,
    priceUsd: 31500,
    originCountry: 'Россия',
    deliveryDays: 12,
    summary:
      'Клиент хотел Camry с пробегом до 80 000 км. Нашли у официального дилера в Москве. Проверили VIN, организовали доставку за 12 дней.',
    coverUrl: 'https://images.unsplash.com/photo-1565786089437-496904c48734?w=600&h=420&fit=crop&auto=format',
    status: 'Опубликовано на сайте',
    publishedDate: '18 апреля 2025',
  },
];

export const INITIAL_ARTICLES: EditorialArticle[] = [
  {
    id: 'ART-01',
    title: 'Что проверить перед покупкой BMW 3-серии (G20)',
    category: 'Проверка авто',
    readTimeMin: 7,
    excerpt:
      'Подвеска, АКПП, электроника: слабые места популярного немецкого седана и на что обратить внимание при покупке.',
    coverUrl: 'https://images.unsplash.com/photo-1601742039554-d828f6866215?w=600&h=380&fit=crop&auto=format',
    status: 'Опубликовано на сайте',
    publishedDate: '08 мая 2025',
  },
  {
    id: 'ART-02',
    title: 'Сколько стоит привезти авто из Германии в Беларусь',
    category: 'Пригон авто',
    readTimeMin: 5,
    excerpt:
      'Полный расчёт: цена автомобиля, логистика, таможня и сборы. На реальном примере с VW Tiguan 2021 года.',
    coverUrl: 'https://images.unsplash.com/photo-1572811298797-9eecadf6cb24?w=600&h=380&fit=crop&auto=format',
    status: 'Опубликовано на сайте',
    publishedDate: '01 мая 2025',
  },
  {
    id: 'ART-03',
    title: 'Европа или Россия: откуда выгоднее везти автомобиль?',
    category: 'Пригон авто',
    readTimeMin: 8,
    excerpt:
      'Сравниваем стоимость, риски, ассортимент и скорость доставки из двух основных направлений для белорусских покупателей.',
    coverUrl: 'https://images.unsplash.com/photo-1533630217389-3a5e4dff5683?w=600&h=380&fit=crop&auto=format',
    status: 'Опубликовано на сайте',
    publishedDate: '22 апреля 2025',
  },
  {
    id: 'ART-04',
    title: 'Как считать реальную стоимость владения автомобилем',
    category: 'Финансы',
    readTimeMin: 6,
    excerpt:
      'Цена покупки — лишь начало. Топливо, обслуживание, страховка и ремонтный резерв: считаем регулярные расходы.',
    coverUrl: 'https://images.unsplash.com/photo-1618767747322-64e376fd4826?w=600&h=380&fit=crop&auto=format',
    status: 'Опубликовано на сайте',
    publishedDate: '14 апреля 2025',
  },
];

export const STATUS_META: Record<
  ListingStatus,
  { label: string; bg: string; text: string; border: string; dot: string }
> = {
  draft: {
    label: 'Черновик',
    bg: 'bg-mist',
    text: 'text-stone',
    border: 'border-slate',
    dot: 'bg-stone',
  },
  needs_info: {
    label: 'Требует заполнения',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-300',
    dot: 'bg-amber-600',
  },
  in_review: {
    label: 'На проверке',
    bg: 'bg-sky-50',
    text: 'text-navy',
    border: 'border-navy/25',
    dot: 'bg-navy',
  },
  published: {
    label: 'Опубликовано',
    bg: 'bg-emerald-50',
    text: 'text-emerald-900',
    border: 'border-emerald-300',
    dot: 'bg-emerald-600',
  },
  reserved: {
    label: 'Зарезервировано',
    bg: 'bg-indigo-50',
    text: 'text-indigo-900',
    border: 'border-indigo-300',
    dot: 'bg-indigo-600',
  },
  sold: {
    label: 'Продано',
    bg: 'bg-stone-200/70',
    text: 'text-ink',
    border: 'border-stone-400',
    dot: 'bg-ink',
  },
  unpublished: {
    label: 'Снято с публикации',
    bg: 'bg-sand',
    text: 'text-stone',
    border: 'border-slate',
    dot: 'bg-stone/60',
  },
  publish_error: {
    label: 'Ошибка публикации',
    bg: 'bg-red-50',
    text: 'text-red-800',
    border: 'border-red-300',
    dot: 'bg-red-600',
  },
};

export interface ValidationIssue {
  id: string;
  fieldKey: string;
  section: 'main' | 'specs' | 'offer' | 'photos' | 'description';
  label: string;
  severity: 'error' | 'warning';
}

export function validateCarListing(car: CarListing): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!car.make.trim()) {
    issues.push({
      id: 'err-make',
      fieldKey: 'field-make',
      section: 'main',
      label: 'Не указана марка автомобиля',
      severity: 'error',
    });
  }
  if (!car.model.trim()) {
    issues.push({
      id: 'err-model',
      fieldKey: 'field-model',
      section: 'main',
      label: 'Не указана модель автомобиля',
      severity: 'error',
    });
  }
  if (!car.year || Number(car.year) < 1990 || Number(car.year) > 2027) {
    issues.push({
      id: 'err-year',
      fieldKey: 'field-year',
      section: 'main',
      label: 'Укажите корректный год выпуска (1990–2026)',
      severity: 'error',
    });
  }
  if (!car.price || Number(car.price) <= 0) {
    issues.push({
      id: 'err-price',
      fieldKey: 'field-price',
      section: 'main',
      label: 'Укажите цену и валюту предложения',
      severity: 'error',
    });
  }
  if (car.mileageKm === '' || Number(car.mileageKm) < 0) {
    issues.push({
      id: 'err-mileage',
      fieldKey: 'field-mileage',
      section: 'specs',
      label: 'Не указан пробег в километрах',
      severity: 'error',
    });
  }
  if (!car.fuelType || !car.engineVolume.trim() || !car.transmission || !car.drivetrain || !car.bodyType) {
    issues.push({
      id: 'err-specs',
      fieldKey: 'field-engine',
      section: 'specs',
      label: 'Не согласованы ключевые характеристики (двигатель, КПП, привод или кузов)',
      severity: 'error',
    });
  }

  const readyPhotos = car.photos.filter((p) => p.status === 'ready');
  const hasMainPhoto = readyPhotos.some((p) => p.isMain);
  if (readyPhotos.length === 0) {
    issues.push({
      id: 'err-photos',
      fieldKey: 'field-photos',
      section: 'photos',
      label: 'Добавьте хотя бы одну фотографию автомобиля',
      severity: 'error',
    });
  } else if (!hasMainPhoto) {
    issues.push({
      id: 'err-main-photo',
      fieldKey: 'field-photos',
      section: 'photos',
      label: 'Выберите главную фотографию для обложки карточки',
      severity: 'error',
    });
  }

  if (!car.shortDescription.trim() || car.shortDescription.trim().length < 20) {
    issues.push({
      id: 'err-desc',
      fieldKey: 'field-description',
      section: 'description',
      label: 'Краткое описание пустое или слишком короткое (минимум 20 символов)',
      severity: 'error',
    });
  }

  if (car.offerType === 'in_stock' && !car.stockLocation.trim()) {
    issues.push({
      id: 'err-location',
      fieldKey: 'field-stock-location',
      section: 'offer',
      label: 'Укажите фактическое местонахождение автомобиля в наличии',
      severity: 'error',
    });
  }

  if (car.offerType === 'on_order' && !car.clientNote.trim()) {
    issues.push({
      id: 'err-order-note',
      fieldKey: 'field-client-note',
      section: 'offer',
      label: 'Добавьте пояснение по условиям расчёта и доставки для клиента',
      severity: 'error',
    });
  }

  // Неблокирующие предупреждения (warnings)
  if (!car.vin.trim()) {
    issues.push({
      id: 'warn-vin',
      fieldKey: 'field-vin',
      section: 'specs',
      label: 'Не указан VIN-номер (рекомендуется для доверия и отметки «История проверена»)',
      severity: 'warning',
    });
  }
  if (!car.powerHp) {
    issues.push({
      id: 'warn-power',
      fieldKey: 'field-power',
      section: 'specs',
      label: 'Не указана мощность в л.с. (не блокирует публикацию)',
      severity: 'warning',
    });
  }
  if (readyPhotos.length > 0 && readyPhotos.length < 3) {
    issues.push({
      id: 'warn-more-photos',
      fieldKey: 'field-photos',
      section: 'photos',
      label: `Загружено ${readyPhotos.length} фото — рекомендуем от 3 горизонтальных ракурсов`,
      severity: 'warning',
    });
  }

  return issues;
}

export function formatMoney(amount: number | '', currency: Currency = 'USD'): string {
  if (amount === '' || isNaN(Number(amount))) return 'Цена не указана';
  const formatted = Number(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  if (currency === 'USD') return `$${formatted}`;
  if (currency === 'EUR') return `€${formatted}`;
  return `${formatted} BYN`;
}

export function formatKm(km: number | ''): string {
  if (km === '' || isNaN(Number(km))) return '— км';
  return `${Number(km)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} км`;
}
