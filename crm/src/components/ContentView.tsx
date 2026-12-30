import React, { useState } from 'react';
import { BookOpen, Plus, Truck } from 'lucide-react';
import {
  DeliveredStory,
  EditorialArticle,
  formatMoney,
  INITIAL_ARTICLES,
  INITIAL_DELIVERED_STORIES,
} from '../data/mockData';

export const ContentView: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'delivered' | 'articles'>('delivered');
  const [deliveredList, setDeliveredList] = useState<DeliveredStory[]>(
    INITIAL_DELIVERED_STORIES
  );
  const [articlesList, setArticlesList] = useState<EditorialArticle[]>(INITIAL_ARTICLES);

  const [editingStory, setEditingStory] = useState<DeliveredStory | null>(null);
  const [editingArticle, setEditingArticle] = useState<EditorialArticle | null>(null);

  const toggleStoryStatus = (id: string) => {
    setDeliveredList((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status:
                item.status === 'Опубликовано на сайте' ? 'Черновик' : 'Опубликовано на сайте',
            }
          : item
      )
    );
  };

  const toggleArticleStatus = (id: string) => {
    setArticlesList((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status:
                item.status === 'Опубликовано на сайте' ? 'Черновик' : 'Опубликовано на сайте',
            }
          : item
      )
    );
  };

  const handleSaveStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStory) return;
    setDeliveredList((prev) => {
      const exists = prev.some((s) => s.id === editingStory.id);
      return exists
        ? prev.map((s) => (s.id === editingStory.id ? editingStory : s))
        : [editingStory, ...prev];
    });
    setEditingStory(null);
  };

  const handleSaveArticle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArticle) return;
    setArticlesList((prev) => {
      const exists = prev.some((a) => a.id === editingArticle.id);
      return exists
        ? prev.map((a) => (a.id === editingArticle.id ? editingArticle : a))
        : [editingArticle, ...prev];
    });
    setEditingArticle(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate pb-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
            Редакционные блоки главной страницы и раздела «Пригон»
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-ink tracking-tight mt-1">
            Истории доставки и статьи сайта
          </h1>
          <p className="text-xs text-stone mt-1">
            Лёгкое управление блоками «Недавно доставленные» и «Разбираем по делу» без сложного конструктора страниц
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex border border-slate bg-snow p-0.5">
            <button
              type="button"
              onClick={() => setActiveSubTab('delivered')}
              className={`px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                activeSubTab === 'delivered' ? 'bg-navy text-sand' : 'text-stone hover:text-ink'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              Недавно доставленные ({deliveredList.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('articles')}
              className={`px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                activeSubTab === 'articles' ? 'bg-navy text-sand' : 'text-stone hover:text-ink'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Статьи и советы ({articlesList.length})
            </button>
          </div>

          {activeSubTab === 'delivered' ? (
            <button
              type="button"
              onClick={() =>
                setEditingStory({
                  id: `DS-0${deliveredList.length + 1}`,
                  title: 'Audi A4 Avant',
                  year: 2021,
                  priceUsd: 27400,
                  originCountry: 'Германия',
                  deliveryDays: 24,
                  summary:
                    'Дизельный универсал с прозрачной историей обслуживания из Мюнхена. Полная проверка ЛКП и доставка автовозом до Минска за 24 дня.',
                  coverUrl:
                    'https://images.unsplash.com/photo-1604430096113-f3806ab7c810?w=600&h=420&fit=crop&auto=format',
                  status: 'Черновик',
                  publishedDate: '14 мая 2025',
                })
              }
              className="px-4 py-2 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Добавить доставленный авто
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                setEditingArticle({
                  id: `ART-0${articlesList.length + 1}`,
                  title: 'Чек-лист приёмки автомобиля после доставки автовозом',
                  category: 'Проверка авто',
                  readTimeMin: 6,
                  excerpt:
                    'Какие документы, отметки таможни и узлы автомобиля мы проверяем вместе с клиентом при выдаче в Минске.',
                  coverUrl:
                    'https://images.unsplash.com/photo-1687039618665-9588be0d3fe4?w=600&h=380&fit=crop&auto=format',
                  status: 'Черновик',
                  publishedDate: '14 мая 2025',
                })
              }
              className="px-4 py-2 bg-navy hover:bg-navy-dark text-sand text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Новая статья
            </button>
          )}
        </div>
      </div>

      {editingStory && (
        <form
          onSubmit={handleSaveStory}
          className="bg-snow border-2 border-navy p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate pb-3">
            <h3 className="text-sm font-extrabold text-ink">
              Карточка блока «Недавно доставленные» ({editingStory.id})
            </h3>
            <button
              type="button"
              onClick={() => setEditingStory(null)}
              className="text-xs text-stone hover:text-ink"
            >
              Закрыть
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-bold text-ink mb-1">Модель автомобиля</label>
              <input
                type="text"
                value={editingStory.title}
                onChange={(e) => setEditingStory({ ...editingStory, title: e.target.value })}
                className="w-full border border-slate bg-sand/40 px-3 py-2 text-ink"
              />
            </div>
            <div>
              <label className="block font-bold text-ink mb-1">Год выпуска</label>
              <input
                type="number"
                value={editingStory.year}
                onChange={(e) =>
                  setEditingStory({ ...editingStory, year: Number(e.target.value) })
                }
                className="w-full border border-slate bg-sand/40 px-3 py-2 text-ink"
              />
            </div>
            <div>
              <label className="block font-bold text-ink mb-1">Итоговый бюджет ($)</label>
              <input
                type="number"
                value={editingStory.priceUsd}
                onChange={(e) =>
                  setEditingStory({ ...editingStory, priceUsd: Number(e.target.value) })
                }
                className="w-full border border-slate bg-sand/40 px-3 py-2 font-mono text-ink"
              />
            </div>
            <div>
              <label className="block font-bold text-ink mb-1">Страна и срок (дней)</label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={editingStory.originCountry}
                  onChange={(e) =>
                    setEditingStory({ ...editingStory, originCountry: e.target.value })
                  }
                  className="w-full border border-slate bg-sand/40 px-2 py-2 text-ink"
                />
                <input
                  type="number"
                  value={editingStory.deliveryDays}
                  onChange={(e) =>
                    setEditingStory({ ...editingStory, deliveryDays: Number(e.target.value) })
                  }
                  className="w-full border border-slate bg-sand/40 px-2 py-2 font-mono text-ink"
                />
              </div>
            </div>
          </div>
          <div className="text-xs">
            <label className="block font-bold text-ink mb-1">Краткое описание кейса</label>
            <textarea
              rows={2}
              value={editingStory.summary}
              onChange={(e) => setEditingStory({ ...editingStory, summary: e.target.value })}
              className="w-full border border-slate bg-sand/40 p-2.5 text-ink"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingStory(null)}
              className="px-4 py-2 border border-slate text-xs font-semibold text-ink"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-navy text-sand text-xs font-semibold"
            >
              Сохранить карточку
            </button>
          </div>
        </form>
      )}

      {editingArticle && (
        <form
          onSubmit={handleSaveArticle}
          className="bg-snow border-2 border-navy p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate pb-3">
            <h3 className="text-sm font-extrabold text-ink">
              Редакционный материал «Разбираем по делу» ({editingArticle.id})
            </h3>
            <button
              type="button"
              onClick={() => setEditingArticle(null)}
              className="text-xs text-stone hover:text-ink"
            >
              Закрыть
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-bold text-ink mb-1">Заголовок материала</label>
              <input
                type="text"
                value={editingArticle.title}
                onChange={(e) =>
                  setEditingArticle({ ...editingArticle, title: e.target.value })
                }
                className="w-full border border-slate bg-sand/40 px-3 py-2 text-ink"
              />
            </div>
            <div>
              <label className="block font-bold text-ink mb-1">Категория</label>
              <select
                value={editingArticle.category}
                onChange={(e) =>
                  setEditingArticle({
                    ...editingArticle,
                    category: e.target.value as EditorialArticle['category'],
                  })
                }
                className="w-full border border-slate bg-sand/40 px-3 py-2 text-ink"
              >
                <option value="Проверка авто">Проверка авто</option>
                <option value="Пригон авто">Пригон авто</option>
                <option value="Финансы">Финансы</option>
                <option value="Сравнение">Сравнение</option>
              </select>
            </div>
          </div>
          <div className="text-xs">
            <label className="block font-bold text-ink mb-1">Краткое описание (анонс на карточке)</label>
            <textarea
              rows={2}
              value={editingArticle.excerpt}
              onChange={(e) =>
                setEditingArticle({ ...editingArticle, excerpt: e.target.value })
              }
              className="w-full border border-slate bg-sand/40 p-2.5 text-ink"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingArticle(null)}
              className="px-4 py-2 border border-slate text-xs font-semibold text-ink"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-navy text-sand text-xs font-semibold"
            >
              Сохранить материал
            </button>
          </div>
        </form>
      )}

      {activeSubTab === 'delivered' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {deliveredList.map((story) => (
            <div
              key={story.id}
              className="bg-snow border border-slate flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[16/10] bg-mist border-b border-slate overflow-hidden relative">
                  <img
                    src={story.coverUrl}
                    alt={story.title}
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-2.5 left-2.5 text-[10px] font-semibold uppercase px-2 py-0.5 border ${
                      story.status === 'Опубликовано на сайте'
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                        : 'bg-sand text-stone border-slate'
                    }`}
                  >
                    {story.status}
                  </span>
                </div>

                <div className="p-4 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-base font-extrabold text-ink">
                      {story.title} {story.year}
                    </h3>
                    <span className="text-sm font-extrabold text-ink font-mono">
                      {formatMoney(story.priceUsd, 'USD')}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-navy">
                    {story.originCountry} · {story.deliveryDays} дней
                  </div>
                  <p className="text-xs text-stone leading-relaxed">{story.summary}</p>
                </div>
              </div>

              <div className="px-4 py-3 border-t border-slate bg-sand/40 flex items-center justify-between text-xs">
                <span className="text-stone">{story.publishedDate}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingStory(story)}
                    className="font-semibold text-ink hover:text-navy"
                  >
                    Изменить
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleStoryStatus(story.id)}
                    className="font-semibold text-navy hover:text-navy-dark"
                  >
                    {story.status === 'Опубликовано на сайте' ? 'В черновик' : 'Опубликовать'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {articlesList.map((art) => (
            <div
              key={art.id}
              className="bg-snow border border-slate flex flex-col sm:flex-row overflow-hidden"
            >
              <div className="sm:w-48 aspect-[16/10] sm:aspect-auto bg-mist border-b sm:border-b-0 sm:border-r border-slate shrink-0">
                <img
                  src={art.coverUrl}
                  alt={art.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 bg-navy/10 text-navy">
                      {art.category} · {art.readTimeMin} мин
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 border ${
                        art.status === 'Опубликовано на сайте'
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                          : 'bg-sand text-stone border-slate'
                      }`}
                    >
                      {art.status}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-ink leading-snug">
                    {art.title}
                  </h3>
                  <p className="text-xs text-stone mt-1 leading-relaxed">{art.excerpt}</p>
                </div>

                <div className="pt-2 border-t border-slate/70 flex items-center justify-between text-xs">
                  <span className="text-stone">{art.publishedDate}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setEditingArticle(art)}
                      className="font-semibold text-ink hover:text-navy"
                    >
                      Редактировать
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleArticleStatus(art.id)}
                      className="font-semibold text-navy hover:text-navy-dark"
                    >
                      {art.status === 'Опубликовано на сайте' ? 'Скрыть' : 'Опубликовать'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
