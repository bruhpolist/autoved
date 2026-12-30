import React, { useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Phone,
} from 'lucide-react';
import {
  CarListing,
  formatKm,
  formatMoney,
  LeadSource,
  LeadStatus,
  MANAGERS,
  SiteLead,
  STATUS_META,
} from '../data/mockData';

interface LeadsViewProps {
  leads: SiteLead[];
  cars: CarListing[];
  selectedLeadId?: string | null;
  onSelectLead: (leadId: string) => void;
  onUpdateLead: (lead: SiteLead) => void;
  onOpenCarFromLead: (carId: string) => void;
}

const SOURCE_LABELS: Record<LeadSource, { label: string; badgeClass: string }> = {
  car_card: {
    label: 'Карточка авто',
    badgeClass: 'bg-navy/10 text-navy border-navy/25',
  },
  selection_form: {
    label: 'Форма подбора',
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  },
  import_calc: {
    label: 'Пригон авто',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  sell_car: {
    label: 'Продажа автомобиля',
    badgeClass: 'bg-mist text-ink border-slate',
  },
};

const LEAD_STATUS_LABELS: Record<
  LeadStatus,
  { label: string; dot: string; bg: string; text: string; border: string }
> = {
  new: {
    label: 'Новая заявка',
    dot: 'bg-red-600',
    bg: 'bg-red-50',
    text: 'text-red-900',
    border: 'border-red-300',
  },
  in_progress: {
    label: 'В работе',
    dot: 'bg-navy',
    bg: 'bg-sky-50',
    text: 'text-navy',
    border: 'border-navy/30',
  },
  waiting_client: {
    label: 'Ожидает клиента',
    dot: 'bg-amber-600',
    bg: 'bg-amber-50',
    text: 'text-amber-900',
    border: 'border-amber-300',
  },
  processed: {
    label: 'Обработана',
    dot: 'bg-emerald-600',
    bg: 'bg-emerald-50',
    text: 'text-emerald-900',
    border: 'border-emerald-300',
  },
};

export const LeadsView: React.FC<LeadsViewProps> = ({
  leads,
  cars,
  selectedLeadId,
  onSelectLead,
  onUpdateLead,
  onOpenCarFromLead,
}) => {
  const [sourceFilter, setSourceFilter] = useState<'all' | LeadSource>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');
  const [noteInput, setNoteInput] = useState('');

  const filteredLeads = leads.filter((l) => {
    if (sourceFilter !== 'all' && l.source !== sourceFilter) return false;
    if (statusFilter !== 'all' && l.status !== statusFilter) return false;
    return true;
  });

  const activeLead =
    leads.find((l) => l.id === selectedLeadId) || filteredLeads[0] || leads[0];
  const linkedCar = activeLead?.carId
    ? cars.find((c) => c.id === activeLead.carId)
    : undefined;

  const handleAssignManager = (manager: string) => {
    if (!activeLead) return;
    const updated: SiteLead = {
      ...activeLead,
      assignee: manager,
      status: activeLead.status === 'new' ? 'in_progress' : activeLead.status,
      actionHistory: [
        ...activeLead.actionHistory,
        {
          id: `ah-${Date.now()}`,
          time: 'Только что',
          actor: 'Администратор CRM',
          text: `Назначен ответственный: ${manager}`,
        },
      ],
    };
    onUpdateLead(updated);
  };

  const handleMarkProcessed = () => {
    if (!activeLead) return;
    const updated: SiteLead = {
      ...activeLead,
      status: 'processed',
      actionHistory: [
        ...activeLead.actionHistory,
        {
          id: `ah-${Date.now()}`,
          time: 'Только что',
          actor: activeLead.assignee,
          text: 'Заявка отмечена как обработанная',
        },
      ],
    };
    onUpdateLead(updated);
  };

  const handleAddActionNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLead || !noteInput.trim()) return;
    const updated: SiteLead = {
      ...activeLead,
      status: activeLead.status === 'new' ? 'in_progress' : activeLead.status,
      actionHistory: [
        ...activeLead.actionHistory,
        {
          id: `ah-${Date.now()}`,
          time: 'Только что',
          actor: activeLead.assignee,
          text: noteInput.trim(),
        },
      ],
    };
    onUpdateLead(updated);
    setNoteInput('');
  };

  return (
    <div className="space-y-5">
      {/* Заголовок и фильтры по разделам сайта AutoVed */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate pb-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
            Обращения с публичного сайта AutoVed
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-ink tracking-tight mt-1">
            Заявки на авто и подбор ({filteredLeads.length})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'all' | LeadSource)}
            className="border border-slate bg-snow px-3 py-2 text-xs font-semibold text-ink"
          >
            <option value="all">Все источники сайта</option>
            <option value="car_card">Карточка авто (/cars)</option>
            <option value="selection_form">Форма подбора (/select)</option>
            <option value="import_calc">Пригон авто (/import)</option>
            <option value="sell_car">Продажа автомобиля (/sell)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | LeadStatus)}
            className="border border-slate bg-snow px-3 py-2 text-xs font-semibold text-ink"
          >
            <option value="all">Все статусы обработки</option>
            <option value="new">Новые (без ответа)</option>
            <option value="in_progress">В работе</option>
            <option value="waiting_client">Ожидает клиента</option>
            <option value="processed">Обработана</option>
          </select>
        </div>
      </div>

      {/* Двухпанельный интерфейс: слева список заявок, справа детальная карточка */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Список обращений (7 колонок) */}
        <div className="lg:col-span-7 bg-snow border border-slate divide-y divide-slate">
          {filteredLeads.map((lead) => {
            const srcMeta = SOURCE_LABELS[lead.source];
            const stMeta = LEAD_STATUS_LABELS[lead.status];
            const isSelected = activeLead?.id === lead.id;
            return (
              <div
                key={lead.id}
                onClick={() => onSelectLead(lead.id)}
                className={`p-4 cursor-pointer transition-colors ${
                  isSelected ? 'bg-navy/5 border-l-4 border-l-navy' : 'hover:bg-sand/50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-stone">{lead.id}</span>
                    <span className="text-xs text-stone">{lead.createdAt}</span>
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 border ${srcMeta.badgeClass}`}
                    >
                      {srcMeta.label}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 border ${stMeta.bg} ${stMeta.text} ${stMeta.border}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${stMeta.dot}`} />
                    {stMeta.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-ink">
                    {lead.clientName}{' '}
                    <span className="font-mono font-normal text-xs text-stone ml-1">
                      {lead.clientPhone}
                    </span>
                  </h3>
                  <span className="text-xs text-stone">
                    Ответственный: <strong className="text-ink">{lead.assignee}</strong>
                  </span>
                </div>

                <div className="mt-1.5 text-xs font-semibold text-navy">
                  {lead.carTitle ? `Автомобиль: ${lead.carTitle}` : lead.requestSummary}
                </div>
                <p className="text-xs text-stone mt-1 line-clamp-2 leading-relaxed">
                  {lead.clientMessage}
                </p>
              </div>
            );
          })}
        </div>

        {/* Детальная карточка заявки (5 колонок) */}
        {activeLead && (
          <div className="lg:col-span-5 bg-snow border border-slate p-5 space-y-5 lg:sticky lg:top-20">
            <div className="flex items-start justify-between gap-3 border-b border-slate pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-stone">{activeLead.id}</span>
                  <span
                    className={`text-[10px] font-semibold uppercase px-2 py-0.5 border ${
                      SOURCE_LABELS[activeLead.source].badgeClass
                    }`}
                  >
                    {SOURCE_LABELS[activeLead.source].label}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-ink mt-1">
                  {activeLead.clientName}
                </h2>
                <div className="text-xs text-stone mt-0.5">
                  Поступила: {activeLead.createdAt}
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 border ${
                  LEAD_STATUS_LABELS[activeLead.status].bg
                } ${LEAD_STATUS_LABELS[activeLead.status].text} ${
                  LEAD_STATUS_LABELS[activeLead.status].border
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    LEAD_STATUS_LABELS[activeLead.status].dot
                  }`}
                />
                {LEAD_STATUS_LABELS[activeLead.status].label}
              </span>
            </div>

            {/* Контакты клиента */}
            <div className="grid grid-cols-2 gap-3 bg-sand/60 border border-slate p-3.5 text-xs">
              <div>
                <span className="text-stone block text-[11px]">Телефон</span>
                <a
                  href={`tel:${activeLead.clientPhone}`}
                  className="font-mono font-bold text-ink hover:text-navy flex items-center gap-1 mt-0.5"
                >
                  <Phone className="w-3 h-3 text-navy" />
                  {activeLead.clientPhone}
                </a>
              </div>
              <div>
                <span className="text-stone block text-[11px]">Telegram / Бюджет</span>
                <div className="font-semibold text-ink mt-0.5">
                  {activeLead.clientTelegram || activeLead.budgetText || '—'}
                </div>
              </div>
            </div>

            {/* Сообщение клиента */}
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone block mb-1.5">
                Сообщение и запрос клиента
              </span>
              <div className="bg-sand/50 border border-slate p-3.5 text-xs text-ink leading-relaxed">
                <div className="font-bold text-ink mb-1">{activeLead.requestSummary}</div>
                «{activeLead.clientMessage}»
              </div>
            </div>

            {/* Связанный автомобиль (с переходом к объявлению) */}
            {linkedCar && (
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone block mb-1.5">
                  Связанный автомобиль в базе AutoVed
                </span>
                <div className="border border-slate bg-sand/30 p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {linkedCar.photos[0] && (
                      <img
                        src={linkedCar.photos[0].url}
                        alt={linkedCar.model}
                        className="w-16 aspect-[16/10] object-cover border border-slate"
                      />
                    )}
                    <div>
                      <div className="text-xs font-extrabold text-ink">
                        {linkedCar.make} {linkedCar.model} {linkedCar.year}
                      </div>
                      <div className="text-xs font-mono font-bold text-navy">
                        {formatMoney(linkedCar.price, linkedCar.currency)} ·{' '}
                        {formatKm(linkedCar.mileageKm)}
                      </div>
                      <div className="text-[10px] text-stone">
                        Статус: {STATUS_META[linkedCar.status].label}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenCarFromLead(linkedCar.id)}
                    className="px-3 py-2 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold shrink-0 flex items-center gap-1 transition-colors"
                  >
                    Открыть объявление
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Быстрые действия: Назначить ответственного и Отметить обработанной */}
            <div className="space-y-3 pt-2 border-t border-slate">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <label className="block text-[11px] font-bold text-stone mb-1">
                    Назначить ответственного
                  </label>
                  <select
                    value={activeLead.assignee}
                    onChange={(e) => handleAssignManager(e.target.value)}
                    className="w-full border border-slate bg-sand/50 px-3 py-2 text-xs font-semibold text-ink"
                  >
                    {MANAGERS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-4">
                  <button
                    type="button"
                    disabled={activeLead.status === 'processed'}
                    onClick={handleMarkProcessed}
                    className={`px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      activeLead.status === 'processed'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 cursor-default'
                        : 'bg-navy hover:bg-navy-dark text-sand'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {activeLead.status === 'processed'
                      ? 'Уже обработана'
                      : 'Отметить обработанной'}
                  </button>
                </div>
              </div>
            </div>

            {/* История действий по заявке */}
            <div className="space-y-2.5 pt-2 border-t border-slate">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone block">
                История действий ({activeLead.actionHistory.length})
              </span>
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {activeLead.actionHistory.map((item) => (
                  <div
                    key={item.id}
                    className="text-xs border-l-2 border-navy pl-2.5 py-0.5 space-y-0.5"
                  >
                    <div className="flex justify-between text-[11px] text-stone">
                      <span>{item.time}</span>
                      <span className="font-semibold text-ink">{item.actor}</span>
                    </div>
                    <div className="text-ink">{item.text}</div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddActionNote} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Записать результат звонка или отправки отчёта..."
                  className="flex-1 border border-slate bg-sand/40 px-3 py-1.5 text-xs text-ink focus:border-navy focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-snow hover:bg-mist border border-slate text-xs font-semibold text-ink"
                >
                  Добавить
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
