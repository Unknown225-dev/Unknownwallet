import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import { playSoundEffect } from '../storage';
import { AppLanguage } from '../types';

export interface SectionHubCard {
  id: string;
  title: string;
  description: string;
  status?: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
  keywords?: string[];
  render: () => React.ReactNode;
}

interface SectionHubLayoutProps {
  hubKey: string;
  lang: AppLanguage;
  soundEnabled: boolean;
  title?: string;
  subtitle?: string;
  cards: SectionHubCard[];
  headerContent?: React.ReactNode;
  enableSearch?: boolean;
  searchPlaceholder?: string;
}

export function SectionHubLayout({
  hubKey,
  lang,
  soundEnabled,
  title,
  subtitle,
  cards,
  headerContent,
  enableSearch = false,
  searchPlaceholder,
}: SectionHubLayoutProps) {
  const isEn = lang === 'en';
  const [activeId, setActiveId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const topRef = useRef<HTMLDivElement | null>(null);

  const ChevronIcon = isEn ? ChevronRight : ChevronLeft;
  const BackArrowIcon = isEn ? ArrowLeft : ArrowRight;

  const openCard = (cardId: string) => {
    playSoundEffect('tap', soundEnabled);
    setActiveId(cardId);
    window.setTimeout(() => {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 25);
  };

  const backToHub = () => {
    playSoundEffect('tap', soundEnabled);
    setActiveId(null);
    window.setTimeout(() => {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 20);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleCards =
    enableSearch && normalizedQuery
      ? cards.filter((card) => {
          const haystack = [
            card.title,
            card.description,
            card.status ?? '',
            ...(card.keywords ?? []),
          ]
            .join(' ')
            .toLowerCase();
          return haystack.includes(normalizedQuery);
        })
      : cards;

  const activeCard = activeId
    ? cards.find((card) => card.id === activeId) ?? null
    : null;

  return (
    <div ref={topRef} data-hub-key={hubKey} className="space-y-5 scroll-mt-20">
      {/* Hub View */}
      {!activeCard && (
        <div className="space-y-4">
          {headerContent}

          {(title || subtitle) && (
            <div className="space-y-0.5 px-0.5">
              {title && (
                <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                  {subtitle}
                </p>
              )}
            </div>
          )}

          {enableSearch && (
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  searchPlaceholder ||
                  (isEn ? 'Search inside this section...' : 'ابحث داخل هذا القسم...')
                }
                className="w-full min-h-[44px] ps-10 pe-10 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 dark:focus:border-white/60 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={isEn ? 'Clear search' : 'مسح البحث'}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-950 dark:hover:text-white absolute top-1/2 -translate-y-1/2 end-2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {visibleCards.length === 0 ? (
            <div className="p-8 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] text-center space-y-2">
              <p className="text-sm font-bold text-zinc-900 dark:text-white">
                {isEn ? 'No matching items found' : 'لا توجد أقسام مطابقة لبحثك'}
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
              >
                {isEn ? 'Show all' : 'عرض الكل'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {visibleCards.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    type="button"
                    data-keep-shape="true"
                    onClick={() => openCard(card.id)}
                    className="w-full p-4 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] hover:border-zinc-950/35 dark:hover:border-white/30 hover:bg-white dark:hover:bg-[#141414] flex items-start gap-3.5 text-start transition-all cursor-pointer group"
                  >
                    <div
                      className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${card.accentClass}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <h3 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white truncate">
                            {card.title}
                          </h3>
                          {card.badge && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-red-600 text-white shrink-0">
                              {card.badge}
                            </span>
                          )}
                        </div>
                        <ChevronIcon className="w-4 h-4 text-zinc-400 group-hover:text-zinc-950 dark:group-hover:text-white shrink-0 transition-colors" />
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2">
                        {card.description}
                      </p>
                      {card.status && (
                        <p className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 truncate pt-0.5">
                          {card.status}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Focused Sub-Section View */}
      {activeCard && (
        <div className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424]">
              <button
                type="button"
                onClick={backToHub}
                className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#181818] border border-zinc-200 dark:border-[#2e2e2e] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
              >
                <BackArrowIcon className="w-4 h-4" />
                <span>{isEn ? 'All' : 'الأقسام'}</span>
              </button>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-zinc-950 dark:text-white truncate">
                  {activeCard.title}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {activeCard.description}
                </p>
              </div>
            </div>

            {cards.length > 1 && (
              <nav
                aria-label={isEn ? 'Switch sub-section' : 'التبديل بين الأقسام الفرعية'}
                className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
              >
                {cards.map((item) => {
                  const Icon = item.icon;
                  const isSelected = activeCard.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openCard(item.id)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                          : 'bg-zinc-100 dark:bg-[#141414] border-transparent hover:bg-zinc-200 dark:hover:bg-[#202020] text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.title}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>

          <div>{activeCard.render()}</div>
        </div>
      )}
    </div>
  );
}
