import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Car,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  Menu,
  PlusCircle,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import {
  CarListing,
  formatMoney,
  INITIAL_CAR_LISTINGS,
  INITIAL_LEADS,
  ListingStatus,
  SiteLead,
  STATUS_META,
} from './data/mockData';
import { OverviewView } from './components/OverviewView';
import { ListingsView } from './components/ListingsView';
import { CarEditorView } from './components/CarEditorView';
import { LeadsView } from './components/LeadsView';
import { ClientsView } from './components/ClientsView';
import { ContentView } from './components/ContentView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';
import { PublicPreviewModal } from './components/PublicPreviewModal';

type NavSection =
  | 'overview'
  | 'listings'
  | 'add_car'
  | 'leads'
  | 'clients'
  | 'content'
  | 'analytics'
  | 'settings';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', label: 'Обзор', icon: LayoutDashboard },
  { id: 'listings', label: 'Объявления', icon: Car },
  { id: 'add_car', label: 'Добавить автомобиль', icon: PlusCircle },
  { id: 'leads', label: 'Заявки на авто', icon: Inbox },
  { id: 'clients', label: 'Клиенты', icon: Users },
  { id: 'content', label: 'Истории и контент', icon: BookOpen },
  { id: 'analytics', label: 'Аналитика', icon: BarChart3 },
  { id: 'settings', label: 'Настройки', icon: Settings },
];

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [cars, setCars] = useState<CarListing[]>(INITIAL_CAR_LISTINGS);
  const [leads, setLeads] = useState<SiteLead[]>(INITIAL_LEADS);

  const [editingCar, setEditingCar] = useState<CarListing | null>(null);
  const [previewCar, setPreviewCar] = useState<CarListing | null>(null);
  const [presetListingStatus, setPresetListingStatus] = useState<string>('all');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(INITIAL_LEADS[0].id);

  const [globalSearch, setGlobalSearch] = useState('');
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);

  const unansweredLeadsCount = useMemo(
    () => leads.filter((l) => l.status === 'new').length,
    [leads]
  );

  const quickSearchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return { matchedCars: [], matchedLeads: [] };
    const matchedCars = cars
      .filter((c) =>
        `${c.make} ${c.model} ${c.id} ${c.vin} ${c.year}`.toLowerCase().includes(q)
      )
      .slice(0, 4);
    const matchedLeads = leads
      .filter((l) =>
        `${l.clientName} ${l.clientPhone} ${l.id} ${l.carTitle || ''}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 3);
    return { matchedCars, matchedLeads };
  }, [globalSearch, cars, leads]);

  const handleStartCreateCar = () => {
    setEditingCar(null);
    setActiveNav('add_car');
    setMobileMenuOpen(false);
  };

  const handleStartEditCar = (car: CarListing) => {
    setEditingCar(car);
    setActiveNav('add_car');
    setMobileMenuOpen(false);
  };

  const handleSaveCar = (updatedCar: CarListing) => {
    setCars((prev) => {
      const exists = prev.some((c) => c.id === updatedCar.id);
      if (exists) {
        return prev.map((c) => (c.id === updatedCar.id ? updatedCar : c));
      }
      return [updatedCar, ...prev];
    });
    setEditingCar(updatedCar);
  };

  const handleDuplicateCar = (sourceCar: CarListing) => {
    const newId = `AV-${Math.floor(1055 + Math.random() * 90)}`;
    const duplicated: CarListing = {
      ...JSON.parse(JSON.stringify(sourceCar)),
      id: newId,
      slug: `${sourceCar.slug}-copy`,
      status: 'draft',
      vin: '',
      updatedAt: 'Только что (копия)',
      publishedAt: undefined,
      views30d: 0,
      leads30d: 0,
      views7d: 0,
      leads7d: 0,
      historyLogs: [
        {
          id: `hl-dup-${Date.now()}`,
          date: 'Сегодня, сейчас',
          author: sourceCar.assignee,
          field: 'Создание',
          oldValue: sourceCar.id,
          newValue: `Дубликат карточки ${newId}`,
        },
      ],
    };
    setCars((prev) => [duplicated, ...prev]);
    setEditingCar(duplicated);
    setActiveNav('add_car');
  };

  const handleChangeCarStatus = (carId: string, newStatus: ListingStatus) => {
    setCars((prev) =>
      prev.map((c) =>
        c.id === carId
          ? {
              ...c,
              status: newStatus,
              updatedAt: 'Только что',
              publishErrorReason: newStatus === 'published' ? undefined : c.publishErrorReason,
              historyLogs: [
                {
                  id: `hl-st-${Date.now()}`,
                  date: 'Сегодня, сейчас',
                  author: c.assignee,
                  field: 'Статус',
                  oldValue: STATUS_META[c.status].label,
                  newValue: STATUS_META[newStatus].label,
                },
                ...c.historyLogs,
              ],
            }
          : c
      )
    );
  };

  const handleQuickUpdatePrice = (carId: string, newPrice: number) => {
    setCars((prev) =>
      prev.map((c) =>
        c.id === carId
          ? {
              ...c,
              price: newPrice,
              needsPriceUpdate: false,
              updatedAt: 'Только что',
              historyLogs: [
                {
                  id: `hl-pr-${Date.now()}`,
                  date: 'Сегодня, сейчас',
                  author: c.assignee,
                  field: 'Цена',
                  oldValue: formatMoney(c.price, c.currency),
                  newValue: formatMoney(newPrice, c.currency),
                },
                ...c.historyLogs,
              ],
            }
          : c
      )
    );
  };

  const handleUpdateLead = (updatedLead: SiteLead) => {
    setLeads((prev) => prev.map((l) => (l.id === updatedLead.id ? updatedLead : l)));
  };

  const currentNavMeta = NAV_ITEMS.find((n) => n.id === activeNav) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-sand text-ink">
      {/* ЛЕВАЯ БОКОВАЯ НАВИГАЦИЯ (Desktop) */}
      <aside className="hidden lg:flex lg:w-64 xl:w-68 bg-snow border-r border-slate flex-col justify-between shrink-0 select-none">
        <div>
          {/* Бренд AutoVed Минск в стиле публичного сайта */}
          <div className="h-16 px-5 border-b border-slate flex items-center justify-between">
            <button
              type="button"
              onClick={() => setActiveNav('overview')}
              className="flex items-center gap-3 text-left group"
            >
              <div className="w-7 h-7 bg-navy flex items-center justify-center shrink-0">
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
              <div className="flex flex-col leading-none">
                <span className="font-extrabold text-ink text-[15px] tracking-tight group-hover:text-navy transition-colors">
                  AutoVed
                </span>
                <span className="text-[9px] font-semibold text-stone uppercase tracking-[0.2em]">
                  Минск · CRM
                </span>
              </div>
            </button>

            <span className="text-[10px] font-mono px-1.5 py-0.5 bg-sand border border-slate text-stone">
              v2.4
            </span>
          </div>

          {/* Быстрая кнопка создания объявления */}
          <div className="p-4 border-b border-slate">
            <button
              type="button"
              onClick={handleStartCreateCar}
              className="w-full py-2.5 px-3.5 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              Создать объявление
            </button>
          </div>

          {/* 8 основных разделов навигации */}
          <nav className="p-3 space-y-1">
            <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
              Разделы управления
            </div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'add_car') {
                      handleStartCreateCar();
                    } else {
                      setActiveNav(item.id);
                    }
                  }}
                  className={`w-full px-3 py-2.5 text-xs font-semibold flex items-center justify-between transition-colors ${
                    isActive
                      ? 'bg-navy text-sand'
                      : 'text-ink hover:bg-sand/80'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? 'text-sand' : 'text-stone'
                      }`}
                    />
                    {item.label}
                  </span>
                  {item.id === 'listings' && (
                    <span
                      className={`text-[11px] font-mono px-1.5 py-0.2 ${
                        isActive ? 'bg-navy-dark text-sand' : 'bg-sand text-stone'
                      }`}
                    >
                      {cars.length}
                    </span>
                  )}
                  {item.id === 'leads' && unansweredLeadsCount > 0 && (
                    <span
                      className={`text-[11px] font-mono font-bold px-1.5 py-0.2 ${
                        isActive ? 'bg-sand text-navy' : 'bg-navy text-sand'
                      }`}
                    >
                      {unansweredLeadsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Связь с публичными разделами сайта AutoVed */}
        <div className="p-4 border-t border-slate bg-sand/50 space-y-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
            Публичные разделы сайта
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px] text-stone">
            <span className="px-2 py-1 bg-snow border border-slate text-ink font-medium truncate">
              • Авто в наличии
            </span>
            <span className="px-2 py-1 bg-snow border border-slate text-ink font-medium truncate">
              • Пригон авто
            </span>
            <span className="px-2 py-1 bg-snow border border-slate text-ink font-medium truncate">
              • Подобрать авто
            </span>
            <span className="px-2 py-1 bg-snow border border-slate text-ink font-medium truncate">
              • Продать авто
            </span>
          </div>
          <a
            href="https://autoved-production.up.railway.app"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between text-xs font-semibold text-navy hover:text-navy-dark pt-1"
          >
            <span>Открыть публичный сайт</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </aside>

      {/* МОБИЛЬНОЕ ВЫДВИЖНОЕ МЕНЮ */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-snow h-full border-r border-slate flex flex-col justify-between z-10 p-4">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-navy flex items-center justify-center">
                    <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
                      <path
                        d="M1 8.5L3.5 3h7L13 8.5H1z"
                        stroke="#F4F1EB"
                        strokeWidth="1"
                        fill="none"
                      />
                      <circle cx="4" cy="8.5" r="1" fill="#F4F1EB" />
                      <circle cx="10" cy="8.5" r="1" fill="#F4F1EB" />
                    </svg>
                  </div>
                  <div className="leading-none">
                    <span className="font-extrabold text-sm text-ink block">AutoVed</span>
                    <span className="text-[9px] uppercase tracking-widest text-stone">
                      Минск · CRM
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 border border-slate text-stone"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="my-3">
                <button
                  type="button"
                  onClick={handleStartCreateCar}
                  className="w-full py-2.5 px-3 bg-navy text-sand text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <PlusCircle className="w-4 h-4" />
                  Добавить автомобиль
                </button>
              </div>

              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.id === 'add_car') {
                          handleStartCreateCar();
                        } else {
                          setActiveNav(item.id);
                          setMobileMenuOpen(false);
                        }
                      }}
                      className={`w-full px-3 py-2.5 text-xs font-semibold flex items-center justify-between ${
                        isActive ? 'bg-navy text-sand' : 'text-ink hover:bg-sand'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="pt-3 border-t border-slate text-xs text-stone">
              Алексей Воронов · Старший менеджер
            </div>
          </div>
        </div>
      )}

      {/* ОСНОВНАЯ ЧАСТЬ ЭКРАНА */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* ВЕРХНЯЯ ПАНЕЛЬ CRM */}
        <header className="h-16 bg-snow border-b border-slate px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 border border-slate bg-sand text-ink"
              title="Открыть меню"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 truncate">
              <span className="hidden sm:inline text-xs font-bold text-stone">
                AutoVed CRM
              </span>
              <span className="hidden sm:inline text-stone">/</span>
              <span className="text-sm font-extrabold text-ink truncate">
                {activeNav === 'add_car' && editingCar
                  ? `Редактирование: ${editingCar.make} ${editingCar.model}`
                  : currentNavMeta.label}
              </span>
            </div>
          </div>

          {/* Быстрый поиск по марке, модели, VIN, ID объявления и клиенту */}
          <div className="relative flex-1 max-w-md">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onFocus={() => setSearchDropdownOpen(true)}
                onBlur={() => setTimeout(() => setSearchDropdownOpen(false), 200)}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  setSearchDropdownOpen(true);
                }}
                placeholder="Поиск по марке, модели, VIN, ID (AV-1042) или клиенту..."
                className="w-full border border-slate bg-sand/60 pl-9 pr-8 py-1.5 text-xs text-ink placeholder:text-stone/75 focus:border-navy focus:bg-snow focus:outline-none"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone hover:text-ink text-xs"
                >
                  ×
                </button>
              )}
            </div>

            {/* Выпадающие результаты быстрого поиска */}
            {searchDropdownOpen && globalSearch.trim().length > 0 && (
              <div className="absolute left-0 right-0 mt-1 bg-snow border border-slate shadow-xl z-50 divide-y divide-slate text-xs">
                <div className="p-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-stone mb-1.5">
                    Автомобили ({quickSearchResults.matchedCars.length})
                  </div>
                  {quickSearchResults.matchedCars.length === 0 ? (
                    <div className="text-stone py-1">Автомобили не найдены</div>
                  ) : (
                    <div className="space-y-1">
                      {quickSearchResults.matchedCars.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onMouseDown={() => {
                            handleStartEditCar(c);
                            setSearchDropdownOpen(false);
                          }}
                          className="w-full text-left px-2 py-1.5 hover:bg-sand flex items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-bold text-ink">
                              {c.make} {c.model} {c.year}
                            </span>{' '}
                            <span className="font-mono text-[11px] text-stone">
                              ({c.id})
                            </span>
                          </div>
                          <span className="font-mono font-bold text-navy">
                            {formatMoney(c.price, c.currency)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-stone mb-1.5">
                    Заявки и клиенты ({quickSearchResults.matchedLeads.length})
                  </div>
                  {quickSearchResults.matchedLeads.length === 0 ? (
                    <div className="text-stone py-1">Заявки не найдены</div>
                  ) : (
                    <div className="space-y-1">
                      {quickSearchResults.matchedLeads.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onMouseDown={() => {
                            setSelectedLeadId(l.id);
                            setActiveNav('leads');
                            setSearchDropdownOpen(false);
                          }}
                          className="w-full text-left px-2 py-1.5 hover:bg-sand flex items-center justify-between gap-2"
                        >
                          <span className="font-bold text-ink">{l.clientName}</span>
                          <span className="font-mono text-[11px] text-stone">
                            {l.clientPhone}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Профиль сотрудника */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:block text-right leading-tight">
              <div className="text-xs font-extrabold text-ink">Алексей Воронов</div>
              <div className="text-[10px] text-stone">Отдел продаж · Минск</div>
            </div>
            <div className="w-8 h-8 bg-navy text-sand font-extrabold text-xs flex items-center justify-center border border-navy-dark">
              АВ
            </div>
          </div>
        </header>

        {/* РАБОЧАЯ ОБЛАСТЬ ТЕКУЩЕГО РАЗДЕЛА */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          {activeNav === 'overview' && (
            <OverviewView
              cars={cars}
              leads={leads}
              onCreateNewCar={handleStartCreateCar}
              onEditCar={handleStartEditCar}
              onPreviewCar={(car) => setPreviewCar(car)}
              onUnpublishCarWithConfirm={(car) => {
                setPresetListingStatus('reserved');
                setActiveNav('listings');
                handleChangeCarStatus(car.id, 'unpublished');
              }}
              onQuickUpdatePrice={handleQuickUpdatePrice}
              onOpenLead={(lead) => {
                setSelectedLeadId(lead.id);
                setActiveNav('leads');
              }}
              onNavigateTab={(tab, statusFilter) => {
                if (statusFilter) setPresetListingStatus(statusFilter);
                setActiveNav(tab as NavSection);
              }}
            />
          )}

          {activeNav === 'listings' && (
            <ListingsView
              cars={cars}
              initialStatusFilter={presetListingStatus}
              globalSearchQuery={globalSearch}
              onCreateNew={handleStartCreateCar}
              onEdit={handleStartEditCar}
              onPreview={(car) => setPreviewCar(car)}
              onDuplicate={handleDuplicateCar}
              onChangeStatus={handleChangeCarStatus}
            />
          )}

          {activeNav === 'add_car' && (
            <CarEditorView
              initialCar={editingCar}
              onSave={(savedCar) => handleSaveCar(savedCar)}
              onDuplicate={handleDuplicateCar}
              onCancel={() => setActiveNav('listings')}
            />
          )}

          {activeNav === 'leads' && (
            <LeadsView
              leads={leads}
              cars={cars}
              selectedLeadId={selectedLeadId}
              onSelectLead={(id) => setSelectedLeadId(id)}
              onUpdateLead={handleUpdateLead}
              onOpenCarFromLead={(carId) => {
                const target = cars.find((c) => c.id === carId);
                if (target) handleStartEditCar(target);
              }}
            />
          )}

          {activeNav === 'clients' && <ClientsView globalSearchQuery={globalSearch} />}

          {activeNav === 'content' && <ContentView />}

          {activeNav === 'analytics' && (
            <AnalyticsView cars={cars} onEditCar={handleStartEditCar} />
          )}

          {activeNav === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Глобальное модальное окно проверки и предпросмотра из таблиц и обзора */}
      {previewCar && (
        <PublicPreviewModal
          car={previewCar}
          onClose={() => setPreviewCar(null)}
          onSaveDraft={() => {
            handleChangeCarStatus(previewCar.id, 'draft');
            setPreviewCar(null);
          }}
          onPublish={() => {
            handleChangeCarStatus(previewCar.id, 'published');
          }}
          onJumpToField={() => {
            const target = previewCar;
            setPreviewCar(null);
            handleStartEditCar(target);
          }}
        />
      )}
    </div>
  );
}
