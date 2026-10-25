export interface Car {
  id: string
  make: string
  model: string
  year: number
  mileage: number
  engine: string
  engineCC: number
  fuel: 'gasoline' | 'diesel' | 'hybrid'
  drivetrain?: string
  price: number
  trustBadge: string
  image: string
  country: string
  bodyType?: string
  description?: string
  color?: string
  transmission?: string
  owners?: number
  inspection?: string
  highlights?: string[]
}

export const stockCars: Car[] = [
  {
    id: 'rav4-2021',
    make: 'Toyota',
    model: 'RAV4',
    bodyType: 'Кроссовер',
    year: 2021,
    mileage: 87000,
    engine: '2.5 гибрид',
    engineCC: 2487,
    fuel: 'hybrid',
    drivetrain: 'Полный привод',
    price: 28500,
    trustBadge: 'История проверена',
    image: 'https://images.unsplash.com/photo-1748214547306-360d11024747?w=800&h=560&fit=crop&auto=format',
    country: 'Германия',
    color: 'Серебристый металлик',
    transmission: 'Автомат',
    owners: 1,
    inspection: 'Проверен в АвтоТехЦентре',
    highlights: ['Один владелец', 'Полная сервисная история', 'Без ДТП'],
    description: 'Отличный семейный кроссовер с гибридной системой. Экономичный в городе, мощный на трассе. Полный привод E-Four обеспечивает уверенное движение в любых условиях.',
  },
  {
    id: 'tiguan-2020',
    make: 'Volkswagen',
    model: 'Tiguan',
    bodyType: 'Кроссовер',
    year: 2020,
    mileage: 76000,
    engine: '2.0 TSI 150 л.с.',
    engineCC: 1984,
    fuel: 'gasoline',
    drivetrain: 'Полный привод',
    price: 26900,
    trustBadge: 'Из Европы',
    image: 'https://images.unsplash.com/photo-1656199133291-8bd65cc1369f?w=800&h=560&fit=crop&auto=format',
    country: 'Польша',
    color: 'Белый перламутр',
    transmission: 'DSG-7',
    owners: 1,
    inspection: 'Проверен по CARFAX',
    highlights: ['Пробег подтверждён', 'Из Западной Европы', 'Комплектация Highline'],
    description: 'Один из наиболее надёжных кроссоверов в сегменте. Богатая комплектация Highline: адаптивный круиз-контроль, панорамная крыша, матричные фары. Обслуживался в официальном дилере.',
  },
  {
    id: 'bmw320-2019',
    make: 'BMW',
    model: '320i',
    bodyType: 'Седан',
    year: 2019,
    mileage: 98000,
    engine: '2.0 бензин 184 л.с.',
    engineCC: 1998,
    fuel: 'gasoline',
    price: 29900,
    trustBadge: 'История проверена',
    image: 'https://images.unsplash.com/photo-1601742039554-d828f6866215?w=800&h=560&fit=crop&auto=format',
    country: 'Германия',
    color: 'Альпийский белый',
    transmission: 'Автомат 8-ступ.',
    owners: 2,
    inspection: 'Проверен по DEKRA',
    highlights: ['Немецкий рынок', 'Полная история в BMW', 'Sport Line'],
    description: 'Классика немецкого автомобилестроения. Спортивная линия Sport Line с адаптивной подвеской. Все ТО выполнены в официальных дилерах BMW. Пробег подтверждён сервисными документами.',
  },
  {
    id: 'octavia-2022',
    make: 'Skoda',
    model: 'Octavia',
    bodyType: 'Универсал',
    year: 2022,
    mileage: 42000,
    engine: '1.5 TSI 150 л.с.',
    engineCC: 1498,
    fuel: 'gasoline',
    drivetrain: 'Передний привод',
    price: 21800,
    trustBadge: 'Из Германии',
    image: 'https://images.unsplash.com/photo-1691111375360-81227c67d093?w=800&h=560&fit=crop&auto=format',
    country: 'Германия',
    color: 'Черный металлик',
    transmission: 'DSG-7',
    owners: 1,
    inspection: 'Проверен по TÜV',
    highlights: ['Молодой автомобиль', 'Один владелец', 'Комплектация Style'],
    description: 'Практичный и надёжный универсал для всей семьи. Большой багажник, современная мультимедиа, экономичный двигатель. Идеальный выбор для тех, кто ценит разумное соотношение цены и качества.',
  },
  {
    id: 'xc60-2020',
    make: 'Volvo',
    model: 'XC60',
    bodyType: 'Кроссовер',
    year: 2020,
    mileage: 71000,
    engine: '2.0 D4 190 л.с.',
    engineCC: 1969,
    fuel: 'diesel',
    drivetrain: 'Полный привод',
    price: 34500,
    trustBadge: 'Из Швеции',
    image: 'https://images.unsplash.com/photo-1616788414898-0d7ec43cbe24?w=800&h=560&fit=crop&auto=format',
    country: 'Швеция',
    color: 'Серебристо-серый',
    transmission: 'Автомат 8-ступ.',
    owners: 1,
    inspection: 'Сканирование электроники',
    highlights: ['Скандинавское качество', '5 звёзд Euro NCAP', 'Премиальный комфорт'],
    description: 'Эталон комфорта и безопасности в своём классе. Шведское качество сборки, превосходная шумоизоляция, дизельный двигатель с низким расходом на трассе. Один владелец, обслуживался у официального дилера.',
  },
  {
    id: 'tucson-2021',
    make: 'Hyundai',
    model: 'Tucson',
    bodyType: 'Кроссовер',
    year: 2021,
    mileage: 65000,
    engine: '2.0 бензин 150 л.с.',
    engineCC: 1999,
    fuel: 'gasoline',
    price: 24500,
    trustBadge: 'История проверена',
    image: 'https://images.unsplash.com/photo-1748214547184-d994bfe53322?w=800&h=560&fit=crop&auto=format',
    country: 'Корея',
    color: 'Синий металлик',
    transmission: 'Автомат 6-ступ.',
    owners: 1,
    inspection: 'Проверен по Autocheck',
    highlights: ['Отличный пробег', 'Полный привод опционально', 'Богатая комплектация'],
    description: 'Новое поколение Tucson с дерзким дизайном и современными технологиями. Полный контроль над автомобилем с помощью приложения Hyundai, автоматическое экстренное торможение.',
  },
  {
    id: 'bmwx3-2021',
    make: 'BMW',
    model: 'X3 xDrive20d',
    year: 2021,
    mileage: 62000,
    engine: '2.0 Diesel 190 л.с.',
    engineCC: 1995,
    fuel: 'diesel',
    drivetrain: 'Полный привод',
    price: 38500,
    trustBadge: 'Из Германии',
    bodyType: 'Кроссовер',
    image: 'https://images.unsplash.com/photo-1601742039554-d828f6866215?w=800&h=560&fit=crop&auto=format',
    country: 'Германия',
    color: 'Серый металлик',
    transmission: 'Автомат 8-ступ.',
    owners: 1,
    inspection: 'Проверен по DEKRA',
    highlights: ['Один владелец', 'Немецкий рынок', 'M Sport Package'],
    description: 'BMW X3 в комплектации M Sport — один из наиболее сбалансированных кроссоверов премиального класса. Дизельный двигатель, полный привод xDrive, адаптивная подвеска.',
  },
  {
    id: 'audi-q5-2020',
    make: 'Audi',
    model: 'Q5 2.0 TDI',
    year: 2020,
    mileage: 84000,
    engine: '2.0 TDI 190 л.с.',
    engineCC: 1968,
    fuel: 'diesel',
    drivetrain: 'Полный привод',
    price: 36200,
    trustBadge: 'История проверена',
    bodyType: 'Кроссовер',
    image: 'https://images.unsplash.com/photo-1616788414898-0d7ec43cbe24?w=800&h=560&fit=crop&auto=format',
    country: 'Австрия',
    color: 'Белый металлик',
    transmission: 'S tronic 7',
    owners: 1,
    inspection: 'Проверен по CarVertical',
    highlights: ['Полная история', 'Quattro AWD', 'Комплектация Sport'],
    description: 'Audi Q5 второго поколения с дизелем и полным приводом Quattro. Один владелец, полная история обслуживания, комплектация Sport с адаптивными амортизаторами.',
  },
  {
    id: 'kodiaq-2021',
    make: 'Skoda',
    model: 'Kodiaq 2.0 TDI',
    year: 2021,
    mileage: 71000,
    engine: '2.0 TDI 150 л.с.',
    engineCC: 1968,
    fuel: 'diesel',
    drivetrain: 'Полный привод',
    price: 27800,
    trustBadge: 'Из Польши',
    bodyType: 'Кроссовер',
    image: 'https://images.unsplash.com/photo-1691111375360-81227c67d093?w=800&h=560&fit=crop&auto=format',
    country: 'Польша',
    color: 'Черный металлик',
    transmission: 'DSG-7',
    owners: 1,
    inspection: 'Проверен по VIN',
    highlights: ['7 мест', 'Дизель экономичный', 'Большой багажник'],
    description: 'Skoda Kodiaq в 7-местном исполнении. Практичный семейный кроссовер с просторным салоном, дизельным двигателем и полным приводом. Отличный выбор для большой семьи.',
  },
  {
    id: 'golf8-2022',
    make: 'Volkswagen',
    model: 'Golf 8 1.5 TSI',
    year: 2022,
    mileage: 38000,
    engine: '1.5 TSI 130 л.с.',
    engineCC: 1498,
    fuel: 'gasoline',
    drivetrain: 'Передний привод',
    price: 22500,
    trustBadge: 'Из Германии',
    bodyType: 'Хэтчбек',
    image: 'https://images.unsplash.com/photo-1572811298797-9eecadf6cb24?w=800&h=560&fit=crop&auto=format',
    country: 'Германия',
    color: 'Серебристый',
    transmission: 'DSG-7',
    owners: 1,
    inspection: 'Проверен по TÜV',
    highlights: ['Малый пробег', '8-е поколение', 'Один владелец'],
    description: 'Golf 8-го поколения — современный хэтчбек с цифровой приборной панелью и улучшенными системами помощи водителю. Практичный и технологичный выбор для города.',
  },
]

export const deliveredCars = [
  {
    id: 'd1',
    make: 'Mercedes-Benz',
    model: 'C220d',
    year: 2021,
    country: 'Германия',
    source: 'Европейский аукцион',
    price: 38200,
    deliveryDays: 28,
    image: 'https://images.unsplash.com/photo-1618767747322-64e376fd4826?w=600&h=420&fit=crop&auto=format',
    story: 'Клиент чётко знал, чего хочет: дизельный Мерседес до $40k. Нашли вариант из первых рук на немецком аукционе, проверили историю. Доставка заняла 28 дней.',
  },
  {
    id: 'd2',
    make: 'Volkswagen',
    model: 'Golf 8',
    year: 2022,
    country: 'Германия',
    source: 'Частный продавец, Берлин',
    price: 22800,
    deliveryDays: 21,
    image: 'https://images.unsplash.com/photo-1572811298797-9eecadf6cb24?w=600&h=420&fit=crop&auto=format',
    story: 'Молодой автомобиль 8-го поколения с пробегом 38 000 км. Полная история обслуживания. Привезли из Берлина за 21 день.',
  },
  {
    id: 'd3',
    make: 'Toyota',
    model: 'Camry',
    year: 2020,
    country: 'Россия',
    source: 'Дилер, Москва',
    price: 31500,
    deliveryDays: 12,
    image: 'https://images.unsplash.com/photo-1565786089437-496904c48734?w=600&h=420&fit=crop&auto=format',
    story: 'Клиент хотел Camry с пробегом до 80 000 км. Нашли у официального дилера в Москве. Проверили VIN, организовали доставку за 12 дней.',
  },
]

export const blogPosts = [
  {
    id: 'b1',
    title: 'Что проверить перед покупкой BMW 3-серии (G20)',
    category: 'Проверка авто',
    readTime: '7 мин',
    image: 'https://images.unsplash.com/photo-1601742039554-d828f6866215?w=600&h=380&fit=crop&auto=format',
    excerpt: 'Подвеска, АКПП, электроника: слабые места популярного немецкого седана и на что обратить внимание при покупке.',
  },
  {
    id: 'b2',
    title: 'Сколько стоит привезти авто из Германии в Беларусь',
    category: 'Пригон авто',
    readTime: '5 мин',
    image: 'https://images.unsplash.com/photo-1572811298797-9eecadf6cb24?w=600&h=380&fit=crop&auto=format',
    excerpt: 'Полный расчёт: цена автомобиля, логистика, таможня и сборы. На реальном примере с VW Tiguan 2021 года.',
  },
  {
    id: 'b3',
    title: 'Европа или Россия: откуда выгоднее везти автомобиль?',
    category: 'Пригон авто',
    readTime: '8 мин',
    image: 'https://images.unsplash.com/photo-1533630217389-3a5e4dff5683?w=600&h=380&fit=crop&auto=format',
    excerpt: 'Сравниваем стоимость, риски, ассортимент и скорость доставки из двух основных направлений для белорусских покупателей.',
  },
  {
    id: 'b4',
    title: 'Как считать реальную стоимость владения автомобилем',
    category: 'Финансы',
    readTime: '6 мин',
    image: 'https://images.unsplash.com/photo-1618767747322-64e376fd4826?w=600&h=380&fit=crop&auto=format',
    excerpt: 'Цена покупки — лишь начало. Топливо, обслуживание, страховка и амортизация: считаем полную картину расходов.',
  },
]

export function calculateImport(
  carValueUSD: number,
  year: number,
  engineCC: number,
  source: 'eu' | 'russia'
) {
  const age = 2026 - year

  if (source === 'eu') {
    const logistics = 1800
    let customs: number
    if (age <= 3) {
      customs = Math.max(carValueUSD * 0.18, engineCC * 2.5)
    } else if (age <= 7) {
      customs = Math.max(carValueUSD * 0.15, engineCC * 1.5)
    } else {
      customs = Math.max(carValueUSD * 0.12, engineCC * 2.0)
    }
    const excise = engineCC < 1000 ? engineCC * 0.3 : engineCC < 2000 ? engineCC * 0.5 : engineCC * 0.7
    const vat = (carValueUSD + customs + excise) * 0.2
    const service = 1200
    return {
      carValue: carValueUSD,
      logistics,
      customs: Math.round(customs),
      excise: Math.round(excise),
      vat: Math.round(vat),
      service,
      total: Math.round(carValueUSD + logistics + customs + excise + vat + service),
    }
  } else {
    const logistics = 450
    const customs = Math.max(carValueUSD * 0.2, engineCC * 1.0)
    const excise = engineCC * 0.3
    const vat = (carValueUSD + customs + excise) * 0.2
    const service = 800
    return {
      carValue: carValueUSD,
      logistics,
      customs: Math.round(customs),
      excise: Math.round(excise),
      vat: Math.round(vat),
      service,
      total: Math.round(carValueUSD + logistics + customs + excise + vat + service),
    }
  }
}

export function calculateOwnership(
  carValueUSD: number,
  fuelType: 'gasoline' | 'diesel' | 'hybrid',
  annualKm: number,
  cityPercent: number
) {
  const cityL = fuelType === 'diesel' ? 7.5 : fuelType === 'hybrid' ? 5 : 10
  const hwL = fuelType === 'diesel' ? 5.5 : fuelType === 'hybrid' ? 4.5 : 7.5
  const avgL = (cityL * cityPercent + hwL * (100 - cityPercent)) / 100
  const fuelPrice = fuelType === 'diesel' ? 1.98 : 1.85
  const annualFuel = Math.round((annualKm / 100) * avgL * fuelPrice)

  const maintenanceAnnual = fuelType === 'hybrid' ? 1100 : fuelType === 'diesel' ? 1300 : 900
  const insuranceAnnual = 750
  const repairsAnnual = Math.round(carValueUSD * 0.022 * 3.3)
  const depreciationAnnual = Math.round(carValueUSD * 0.13 * 3.3)

  return {
    fuel: Math.round(annualFuel / 12),
    maintenance: Math.round(maintenanceAnnual / 12),
    insurance: Math.round(insuranceAnnual / 12),
    repairs: Math.round(repairsAnnual / 12),
    depreciation: Math.round(depreciationAnnual / 12),
    total: Math.round((annualFuel + maintenanceAnnual + insuranceAnnual + repairsAnnual + depreciationAnnual) / 12),
  }
}

export const budgetCarsData: Record<number, Array<{
  make: string; model: string; year: number; abroadPrice: number; logistics: number; taxes: number; totalPrice: number; image: string; engine: string;
}>> = {
  15000: [
    { make: 'Volkswagen', model: 'Polo', year: 2019, abroadPrice: 8200, logistics: 1600, taxes: 4900, totalPrice: 14700, image: 'https://images.unsplash.com/photo-1572811298797-9eecadf6cb24?w=500&h=340&fit=crop&auto=format', engine: '1.0 TSI' },
    { make: 'Skoda', model: 'Fabia', year: 2020, abroadPrice: 8500, logistics: 1600, taxes: 4800, totalPrice: 14900, image: 'https://images.unsplash.com/photo-1565786089437-496904c48734?w=500&h=340&fit=crop&auto=format', engine: '1.0 TSI' },
    { make: 'Renault', model: 'Megane', year: 2018, abroadPrice: 7900, logistics: 1500, taxes: 4600, totalPrice: 14000, image: 'https://images.unsplash.com/photo-1618767747322-64e376fd4826?w=500&h=340&fit=crop&auto=format', engine: '1.5 dCi' },
  ],
  20000: [
    { make: 'Skoda', model: 'Octavia', year: 2019, abroadPrice: 12000, logistics: 1700, taxes: 6100, totalPrice: 19800, image: 'https://images.unsplash.com/photo-1691111375360-81227c67d093?w=500&h=340&fit=crop&auto=format', engine: '1.5 TSI' },
    { make: 'VW', model: 'Golf', year: 2019, abroadPrice: 12500, logistics: 1700, taxes: 6300, totalPrice: 20500, image: 'https://images.unsplash.com/photo-1572811298797-9eecadf6cb24?w=500&h=340&fit=crop&auto=format', engine: '1.5 TSI' },
    { make: 'Hyundai', model: 'i30', year: 2020, abroadPrice: 11500, logistics: 1600, taxes: 5900, totalPrice: 19000, image: 'https://images.unsplash.com/photo-1748214547184-d994bfe53322?w=500&h=340&fit=crop&auto=format', engine: '1.4 T-GDi' },
  ],
  25000: [
    { make: 'VW', model: 'Tiguan', year: 2020, abroadPrice: 16000, logistics: 1800, taxes: 7900, totalPrice: 25700, image: 'https://images.unsplash.com/photo-1656199133291-8bd65cc1369f?w=500&h=340&fit=crop&auto=format', engine: '2.0 TSI 4M' },
    { make: 'Toyota', model: 'Corolla', year: 2021, abroadPrice: 16500, logistics: 1800, taxes: 7200, totalPrice: 25500, image: 'https://images.unsplash.com/photo-1748214547184-d994bfe53322?w=500&h=340&fit=crop&auto=format', engine: '1.8 Hybrid' },
    { make: 'BMW', model: '118i', year: 2020, abroadPrice: 16000, logistics: 1800, taxes: 7800, totalPrice: 25600, image: 'https://images.unsplash.com/photo-1601742039554-d828f6866215?w=500&h=340&fit=crop&auto=format', engine: '1.5 136 л.с.' },
  ],
  30000: [
    { make: 'Toyota', model: 'RAV4 Hybrid', year: 2021, abroadPrice: 20000, logistics: 1900, taxes: 9500, totalPrice: 31400, image: 'https://images.unsplash.com/photo-1748214547306-360d11024747?w=500&h=340&fit=crop&auto=format', engine: '2.5 Hybrid' },
    { make: 'BMW', model: '320i', year: 2020, abroadPrice: 19500, logistics: 1900, taxes: 9200, totalPrice: 30600, image: 'https://images.unsplash.com/photo-1601742039554-d828f6866215?w=500&h=340&fit=crop&auto=format', engine: '2.0 184 л.с.' },
    { make: 'Volvo', model: 'XC40', year: 2020, abroadPrice: 20000, logistics: 1900, taxes: 9300, totalPrice: 31200, image: 'https://images.unsplash.com/photo-1616788414898-0d7ec43cbe24?w=500&h=340&fit=crop&auto=format', engine: '2.0 190 л.с.' },
  ],
  40000: [
    { make: 'Volvo', model: 'XC60 D4', year: 2021, abroadPrice: 27000, logistics: 2000, taxes: 11800, totalPrice: 40800, image: 'https://images.unsplash.com/photo-1616788414898-0d7ec43cbe24?w=500&h=340&fit=crop&auto=format', engine: '2.0 D4 AWD' },
    { make: 'BMW', model: 'X3 xDrive', year: 2020, abroadPrice: 26500, logistics: 2000, taxes: 11500, totalPrice: 40000, image: 'https://images.unsplash.com/photo-1601742039554-d828f6866215?w=500&h=340&fit=crop&auto=format', engine: '2.0 184 л.с.' },
    { make: 'Mercedes-Benz', model: 'GLC 220d', year: 2019, abroadPrice: 25500, logistics: 2000, taxes: 11200, totalPrice: 38700, image: 'https://images.unsplash.com/photo-1618767747322-64e376fd4826?w=500&h=340&fit=crop&auto=format', engine: '2.2 194 л.с.' },
  ],
}
