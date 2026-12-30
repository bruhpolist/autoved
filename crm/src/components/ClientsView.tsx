import React, { useState } from 'react';
import { Phone, Plus, Search, UserCheck } from 'lucide-react';
import { ClientRecord, INITIAL_CLIENTS, MANAGERS } from '../data/mockData';

interface ClientsViewProps {
  globalSearchQuery: string;
}

export const ClientsView: React.FC<ClientsViewProps> = ({ globalSearchQuery }) => {
  const [clients, setClients] = useState<ClientRecord[]>(INITIAL_CLIENTS);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('+375 29 ');
  const [newBudget, setNewBudget] = useState('$25 000 – $30 000');
  const [newType, setNewType] = useState<ClientRecord['preferredType']>('В наличии');

  const filtered = clients.filter((c) => {
    if (typeFilter !== 'all' && c.preferredType !== typeFilter) return false;
    const q = globalSearchQuery.trim().toLowerCase();
    if (q) {
      const hay = `${c.name} ${c.phone} ${c.telegram} ${c.interestedCars.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created: ClientRecord = {
      id: `CL-0${clients.length + 1}`,
      name: newName.trim(),
      phone: newPhone.trim(),
      telegram: '—',
      city: 'Минск',
      preferredType: newType,
      budgetRange: newBudget,
      interestedCars: ['Подбор варианта'],
      manager: MANAGERS[0],
      status: 'Активный подбор',
      lastContact: 'Только что',
    };
    setClients([created, ...clients]);
    setNewName('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate pb-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
            База покупателей и заказчиков пригона
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-ink tracking-tight mt-1">
            Клиенты AutoVed ({filtered.length})
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="border border-slate bg-snow px-3 py-2 text-xs font-semibold text-ink"
          >
            <option value="all">Все направления</option>
            <option value="В наличии">Авто в наличии</option>
            <option value="Пригон из Европы">Пригон из Европы</option>
            <option value="Продажа своего авто">Продажа / Trade-in</option>
          </select>
          <button
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Добавить клиента
          </button>
        </div>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddClient}
          className="bg-snow border border-slate p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-bold text-ink mb-1">Имя клиента *</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Иван Петров"
              className="w-full border border-slate bg-sand/40 px-3 py-1.5 text-xs text-ink"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-ink mb-1">Телефон</label>
            <input
              type="text"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className="w-full border border-slate bg-sand/40 px-3 py-1.5 text-xs font-mono text-ink"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-ink mb-1">Запрос</label>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as ClientRecord['preferredType'])}
              className="w-full border border-slate bg-sand/40 px-3 py-1.5 text-xs text-ink"
            >
              <option value="В наличии">В наличии</option>
              <option value="Пригон из Европы">Пригон из Европы</option>
              <option value="Пригон из России">Пригон из России</option>
              <option value="Продажа своего авто">Продажа своего авто</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-ink mb-1">Бюджет</label>
            <input
              type="text"
              value={newBudget}
              onChange={(e) => setNewBudget(e.target.value)}
              className="w-full border border-slate bg-sand/40 px-3 py-1.5 text-xs text-ink"
            />
          </div>
          <button
            type="submit"
            className="py-2 px-4 bg-navy text-sand text-xs font-semibold"
          >
            Сохранить
          </button>
        </form>
      )}

      <div className="bg-snow border border-slate overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate bg-sand/70 text-[11px] font-bold uppercase tracking-wider text-stone">
              <th className="py-3 px-4">Клиент и контакты</th>
              <th className="py-3 px-3">Направление</th>
              <th className="py-3 px-3">Бюджет</th>
              <th className="py-3 px-3">Интересующие автомобили</th>
              <th className="py-3 px-3">Статус</th>
              <th className="py-3 px-3">Менеджер</th>
              <th className="py-3 px-4 text-right">Последний контакт</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate">
            {filtered.map((client) => (
              <tr key={client.id} className="hover:bg-sand/40">
                <td className="py-3.5 px-4">
                  <div className="font-extrabold text-sm text-ink">{client.name}</div>
                  <div className="text-[11px] text-stone font-mono mt-0.5">
                    {client.phone} · {client.telegram} · {client.city}
                  </div>
                </td>
                <td className="py-3.5 px-3">
                  <span className="px-2 py-0.5 bg-sand border border-slate font-semibold text-ink text-[11px]">
                    {client.preferredType}
                  </span>
                </td>
                <td className="py-3.5 px-3 font-mono font-semibold text-ink">
                  {client.budgetRange}
                </td>
                <td className="py-3.5 px-3">
                  <div className="flex flex-wrap gap-1">
                    {client.interestedCars.map((carName) => (
                      <span
                        key={carName}
                        className="px-2 py-0.5 bg-navy/10 text-navy font-semibold text-[11px]"
                      >
                        {carName}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-3.5 px-3 font-semibold text-ink">{client.status}</td>
                <td className="py-3.5 px-3 text-stone">{client.manager}</td>
                <td className="py-3.5 px-4 text-right text-stone">{client.lastContact}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
