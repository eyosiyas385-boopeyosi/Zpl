import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Heart, SearchX, Play } from 'lucide-react';
import {
  GAMES_CATALOG,
  GAMES_PROVIDERS,
  TOP_WINNERS_GAMES,
} from '../data/mockData';
import { filterGames, formatSpacedEtb, type GameItem } from '../utils/betting';
import { FooterSupport } from './FooterSupport';

interface GamesViewProps {
  favorites: string[];
  onToggleFavorite: (gameId: string) => void;
  onLaunchGame: (game: GameItem) => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenHowTo: (type: 'deposit' | 'withdraw') => void;
  onOpenSupport: () => void;
  onNotify: (msg: string) => void;
}

const CATEGORIES = ['All', 'Most Popular', 'Exclusive', 'Christmas', 'New', 'Crash Game'];

export function GamesView({
  favorites,
  onToggleFavorite,
  onLaunchGame,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenHowTo,
  onOpenSupport,
  onNotify,
}: GamesViewProps) {
  const [winnerPeriod, setWinnerPeriod] = useState<'MONTHLY' | 'DAILY'>('MONTHLY');
  const [category, setCategory] = useState('All');
  const [provider, setProvider] = useState('ALL');
  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const visibleWinners = useMemo(
    () => TOP_WINNERS_GAMES.filter((w) => w.period === winnerPeriod),
    [winnerPeriod]
  );

  const filteredGames = useMemo(
    () =>
      filterGames(GAMES_CATALOG, {
        query,
        category,
        provider,
      }),
    [query, category, provider]
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 pb-24 lg:pb-10 space-y-5">
      {/* Buffalo Fury Hero Banner */}
      <section className="pt-2.5">
        <div
          onClick={() => onLaunchGame(GAMES_CATALOG.find((g) => g.id === 'empire-gold') ?? GAMES_CATALOG[0])}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onLaunchGame(GAMES_CATALOG[0]);
            }
          }}
          className="relative rounded-2xl overflow-hidden border border-[#f5b800]/30 shadow-xl cursor-pointer group bg-[radial-gradient(ellipse_at_center,#5a3316_0%,#19110d_72%)] flex items-center justify-center"
        >
          <img
            src="/assets/zplay/hero_buffalo.jpg"
            alt="Wild Power Bigger Rewards - Buffalo Fury"
            referrerPolicy="no-referrer"
            className="w-full max-h-[300px] object-contain mx-auto block group-hover:scale-[1.015] transition-transform duration-300"
          />
          <div className="hidden md:flex absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent items-end justify-end p-5 pointer-events-none">
            <span className="px-5 py-2.5 rounded-full bg-[#38e0ff] hover:bg-[#62e8ff] text-[#051822] text-sm font-black shadow-lg inline-flex items-center gap-2 transition">
              <Play className="w-4 h-4 fill-current" />
              JOIN NOW
            </span>
          </div>
        </div>
      </section>

      {/* Top Winners Panel (MONTHLY / DAILY) */}
      <section aria-label="Top Winners" className="space-y-3">
        <div className="grid grid-cols-2 border-b border-[#223347]">
          {(['MONTHLY', 'DAILY'] as const).map((period) => {
            const active = winnerPeriod === period;
            return (
              <button
                key={period}
                type="button"
                onClick={() => setWinnerPeriod(period)}
                className={`py-2.5 text-xs sm:text-sm font-extrabold tracking-wide transition cursor-pointer ${
                  active
                    ? 'bg-[#172434] text-[#27b952] border-b-2 border-[#27b952]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {period}
              </button>
            );
          })}
        </div>

        <p className="text-xs font-semibold text-slate-400">Top Winners</p>

        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {visibleWinners.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => {
                const match = GAMES_CATALOG.find((g) => g.title.toLowerCase().includes(w.gameTitle.toLowerCase().split(' ')[0]));
                if (match) onLaunchGame(match);
              }}
              className="shrink-0 w-[300px] sm:w-[330px] rounded-2xl bg-[#162231] hover:bg-[#1b2a3c] border border-[#24364a] p-3 flex items-center gap-3.5 text-left transition cursor-pointer"
            >
              <img
                src={w.image}
                alt={w.gameTitle}
                referrerPolicy="no-referrer"
                className="w-24 h-16 rounded-xl object-cover shrink-0 border border-white/10"
              />
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-bold text-slate-200 tabular-nums">{w.playerMask}</p>
                <p className="text-base font-black text-[#27b952] tabular-nums">
                  {formatSpacedEtb(w.amount)} ETB
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums">{w.date}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Category Filter Tabs */}
      <section className="space-y-3">
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar border-b border-[#1c2a3c]">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`pb-2.5 text-sm font-bold border-b-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#27b952] text-[#27b952]'
                    : 'border-transparent text-slate-200 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Search Input + Filter Button */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              aria-label="Search games"
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#0e1723] border border-[#24364a] focus:border-[#27b952] focus:outline-none text-sm text-white placeholder:text-slate-400"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-label="Toggle game filters"
            className={`w-11 h-11 rounded-full flex items-center justify-center border transition shrink-0 cursor-pointer ${
              showFilters
                ? 'bg-[#27b952] border-[#27b952] text-[#051a0c]'
                : 'bg-[#14202e] border-[#24364a] text-white hover:border-[#27b952]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {showFilters && (
          <div className="rounded-xl bg-[#14202e] border border-[#24364a] p-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400 font-semibold mr-1">Quick filter:</span>
            {['Crash Game', 'Slots', 'TV Games', 'Virtual sport'].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setCategory(tag === category ? 'All' : tag)}
                className={`px-3 py-1 rounded-full font-bold transition cursor-pointer ${
                  category === tag
                    ? 'bg-[#27b952] text-[#051a0c]'
                    : 'bg-[#1e2d40] text-slate-200 hover:bg-[#273a52]'
                }`}
              >
                {tag}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setProvider('ALL');
                setQuery('');
              }}
              className="ml-auto text-[#27b952] font-bold hover:underline cursor-pointer"
            >
              Reset all
            </button>
          </div>
        )}

        {/* Provider Chips Row */}
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar pt-5 pb-1">
          {GAMES_PROVIDERS.map((prov) => {
            const active = provider === prov.id;
            return (
              <button
                key={prov.id}
                type="button"
                onClick={() => setProvider(prov.id)}
                className={`relative text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 pb-1 transition cursor-pointer ${
                  active ? 'text-[#27b952]' : 'text-slate-200 hover:text-white'
                }`}
              >
                {prov.premium && (
                  <span className="absolute -top-4 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#6d4aff] text-white text-[9px] font-extrabold leading-none">
                    Premium
                  </span>
                )}
                {prov.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Games Grid or Empty State */}
      <section aria-label="Games catalog">
        {filteredGames.length === 0 ? (
          <div className="py-14 px-4 text-center space-y-3 rounded-2xl bg-[#111b28] border border-[#1f2e42]">
            <div className="w-16 h-16 rounded-2xl bg-[#1a293a] border border-[#2a3f57] mx-auto flex items-center justify-center">
              <SearchX className="w-8 h-8 text-[#27b952]" />
            </div>
            <h3 className="text-lg font-extrabold text-white">No Result</h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-xs mx-auto">
              No exact matches found. Check the spelling or try a different search term.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('All');
                setProvider('ALL');
              }}
              className="mt-2 h-9 px-4 rounded-lg bg-[#27b952] hover:bg-[#21a347] text-white text-xs font-bold transition cursor-pointer"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-3.5">
            {filteredGames.map((game) => {
              const isFav = favorites.includes(game.id);
              return (
                <div
                  key={game.id}
                  onClick={() => onLaunchGame(game)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onLaunchGame(game);
                    }
                  }}
                  className="group relative rounded-2xl overflow-hidden bg-[#162231] border border-[#24364a] hover:border-[#27b952]/70 transition cursor-pointer shadow-md"
                >
                  <div className="aspect-[3/2] w-full overflow-hidden bg-[#0e1723]">
                    <img
                      src={game.image}
                      alt={game.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  {/* Favorite Heart Button */}
                  <button
                    type="button"
                    aria-label={isFav ? `Remove ${game.title} from favorites` : `Add ${game.title} to favorites`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(game.id);
                    }}
                    className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-sm transition cursor-pointer ${
                      isFav
                        ? 'bg-rose-500 text-white'
                        : 'bg-black/45 text-white/80 hover:bg-black/75 opacity-90 sm:opacity-0 sm:group-hover:opacity-100'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                  </button>

                  {/* Hover Play overlay */}
                  <div className="pointer-events-none hidden sm:flex absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center">
                    <span className="h-9 px-4 rounded-full bg-[#27b952] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-lg">
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Play
                    </span>
                  </div>

                  {/* Subtle bottom limit bar if present */}
                  {game.limit && (
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/85 to-transparent px-2.5 py-1">
                      <span className="text-[10px] font-extrabold text-[#4ade80] tabular-nums">
                        {game.limit}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <FooterSupport
        onOpenSupport={onOpenSupport}
        onOpenDeposit={onOpenDeposit}
        onOpenWithdraw={onOpenWithdraw}
        onOpenHowTo={onOpenHowTo}
        onNotify={onNotify}
      />
    </div>
  );
}
