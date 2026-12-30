import { useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Heart,
  Play,
  Flame,
  SearchX,
  Dices,
  Trophy,
  Zap,
  Tv,
} from 'lucide-react';
import {
  GAMES_CATALOG,
  POPULAR_PROVIDERS,
  TOP_WINNERS_GAMES,
} from '../data/mockData';
import { filterGames, formatSpacedEtb, type GameItem } from '../utils/betting';
import { FooterSupport } from './FooterSupport';

interface PopularViewProps {
  favorites: string[];
  onToggleFavorite: (gameId: string) => void;
  onLaunchGame: (game: GameItem) => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenHowTo: (type: 'deposit' | 'withdraw') => void;
  onOpenSupport: () => void;
  onNotify: (msg: string) => void;
}

const POPULAR_CATEGORIES = ['All', 'Most Liked', 'Most Popular', 'Slots', 'New'];

const CIRCLE_CATS = [
  { id: 'LiveCasino', label: 'LiveCasino', img: '/assets/zplay/cat_livecasino.jpg', badge: Dices },
  { id: 'Virtual sport', label: 'Virtual sport', img: '/assets/zplay/cat_virtual.jpg', badge: Trophy },
  { id: 'Crash Game', label: 'Crash Game', img: '/assets/zplay/cat_crash.jpg', badge: Zap },
  { id: 'TV Games', label: 'TV Games', img: '/assets/zplay/cat_tvgames.jpg', badge: Tv },
];

export function PopularView({
  favorites,
  onToggleFavorite,
  onLaunchGame,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenHowTo,
  onOpenSupport,
  onNotify,
}: PopularViewProps) {
  const [scope, setScope] = useState<'ALL' | 'MY'>('ALL');
  const [winnerPeriod, setWinnerPeriod] = useState<'MONTHLY' | 'DAILY'>('MONTHLY');
  const [category, setCategory] = useState('All');
  const [provider, setProvider] = useState('ALL');
  const [query, setQuery] = useState('');

  const mostLikedGames = useMemo(
    () => GAMES_CATALOG.filter((g) => g.isMostLiked),
    []
  );

  const visibleWinners = useMemo(
    () => TOP_WINNERS_GAMES.filter((w) => w.period === winnerPeriod).reverse(),
    [winnerPeriod]
  );

  const filteredGames = useMemo(
    () =>
      filterGames(GAMES_CATALOG, {
        query,
        category,
        provider,
        favorites,
        onlyFavorites: scope === 'MY',
      }),
    [query, category, provider, favorites, scope]
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 pb-24 lg:pb-10 space-y-5">
      {/* ALL GAMES / MY GAMES Toggle Tabs */}
      <div className="grid grid-cols-2 border-b border-[#223347] pt-1">
        <button
          type="button"
          onClick={() => setScope('ALL')}
          className={`py-3 text-xs sm:text-sm font-extrabold tracking-wide transition cursor-pointer ${
            scope === 'ALL'
              ? 'text-[#27b952] border-b-2 border-[#27b952] bg-[#132030]'
              : 'text-slate-200 hover:text-white'
          }`}
        >
          ALL GAMES
        </button>
        <button
          type="button"
          onClick={() => setScope('MY')}
          className={`py-3 text-xs sm:text-sm font-extrabold tracking-wide transition cursor-pointer ${
            scope === 'MY'
              ? 'text-[#27b952] border-b-2 border-[#27b952] bg-[#132030]'
              : 'text-slate-200 hover:text-white'
          }`}
        >
          MY GAMES {favorites.length > 0 && `(${favorites.length})`}
        </button>
      </div>

      {/* GALAXSYS RACE Hero Banner */}
      <section aria-label="Galaxsys Race promotion">
        <div
          onClick={() => onLaunchGame(GAMES_CATALOG.find((g) => g.id === 'fruity-wilds') ?? GAMES_CATALOG[0])}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onLaunchGame(GAMES_CATALOG[0]);
            }
          }}
          className="relative rounded-2xl overflow-hidden border border-[#7c3aed]/35 shadow-xl cursor-pointer group bg-[radial-gradient(ellipse_at_center,#2a1252_0%,#0c0c1f_70%)] flex items-center justify-center"
        >
          <img
            src="/assets/zplay/hero_galaxsys_race.jpg"
            alt="Zplay Galaxsys Race"
            referrerPolicy="no-referrer"
            className="w-full max-h-[340px] object-contain mx-auto block group-hover:scale-[1.015] transition-transform duration-300"
          />
        </div>
      </section>

      {/* Circular Quick Category Row */}
      <section aria-label="Game categories">
        <div className="grid grid-cols-4 gap-2 sm:gap-5 max-w-2xl mx-auto">
          {CIRCLE_CATS.map((cat) => {
            const BadgeIcon = cat.badge;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(active ? 'All' : cat.id)}
                className="flex flex-col items-center gap-2 group cursor-pointer"
              >
                <div className="relative">
                  <div
                    className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full p-0.5 transition-transform duration-150 group-hover:scale-105 ${
                      active ? 'bg-[#27b952] ring-2 ring-[#27b952]/50' : 'bg-[#27b952]'
                    }`}
                  >
                    <img
                      src={cat.img}
                      alt={cat.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover"
                    />
                  </div>
                  <span className="absolute -top-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#27b952] text-[#051a0c] border-2 border-[#0b121c] flex items-center justify-center shadow">
                    <BadgeIcon className="w-3 h-3" />
                  </span>
                </div>
                <span className="text-[11px] sm:text-xs font-semibold text-slate-100 text-center leading-tight">
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* MOST LIKED Row */}
      <section aria-label="Most Liked Games" className="space-y-3">
        <div className="inline-flex items-center px-3 py-1 rounded-lg bg-[#162231] border border-[#24364a]">
          <span className="text-xs font-black tracking-wide text-white uppercase">Most Liked</span>
        </div>
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {mostLikedGames.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => onLaunchGame(game)}
              className="shrink-0 w-[160px] sm:w-[190px] rounded-xl overflow-hidden border border-[#24364a] hover:border-[#27b952]/70 transition cursor-pointer group"
            >
              <div className="aspect-[3/2] bg-[#0e1723] overflow-hidden">
                <img
                  src={game.image}
                  alt={game.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Top Winners Section (Very Hot 5 Extreme etc.) */}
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
            <div
              key={w.id}
              className="shrink-0 w-[300px] sm:w-[330px] rounded-2xl bg-[#162231] border border-[#24364a] p-3 flex items-center gap-3.5"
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
            </div>
          ))}
        </div>
      </section>

      {/* Filter Tabs + Search + Provider Chips */}
      <section className="space-y-3">
        <div className="flex items-center gap-5 overflow-x-auto no-scrollbar border-b border-[#1c2a3c] pt-3">
          {POPULAR_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`relative pb-2.5 text-sm font-bold border-b-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#27b952] text-[#27b952]'
                    : 'border-transparent text-slate-200 hover:text-white'
                }`}
              >
                {cat === 'All' && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#ef4444] text-white text-[9px] font-black leading-none flex items-center gap-0.5">
                    <Flame className="w-2.5 h-2.5" /> HOT
                  </span>
                )}
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              aria-label="Search popular games"
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#0e1723] border border-[#24364a] focus:border-[#27b952] focus:outline-none text-sm text-white placeholder:text-slate-400"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setProvider('ALL');
              setQuery('');
            }}
            aria-label="Reset popular game filters"
            className="w-11 h-11 rounded-full bg-[#14202e] border border-[#24364a] text-white hover:border-[#27b952] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-5 overflow-x-auto no-scrollbar py-1">
          {POPULAR_PROVIDERS.map((prov) => {
            const active = provider === prov.id;
            return (
              <button
                key={prov.id}
                type="button"
                onClick={() => setProvider(prov.id)}
                className={`text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 pb-1 transition cursor-pointer ${
                  active ? 'text-[#27b952]' : 'text-slate-200 hover:text-white'
                }`}
              >
                {prov.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Games Grid */}
      <section aria-label="Popular Games">
        {filteredGames.length === 0 ? (
          <div className="py-14 px-4 text-center space-y-3 rounded-2xl bg-[#111b28] border border-[#1f2e42]">
            <div className="w-16 h-16 rounded-2xl bg-[#1a293a] border border-[#2a3f57] mx-auto flex items-center justify-center">
              <SearchX className="w-8 h-8 text-[#27b952]" />
            </div>
            <h3 className="text-lg font-extrabold text-white">
              {scope === 'MY' ? 'No Saved Games Yet' : 'No Result'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-xs mx-auto">
              {scope === 'MY'
                ? 'Tap the heart icon on any game to save it to My Games.'
                : 'No exact matches found. Check the spelling or try a different search term.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setScope('ALL');
                setCategory('All');
                setProvider('ALL');
                setQuery('');
              }}
              className="mt-2 h-9 px-4 rounded-lg bg-[#27b952] text-white text-xs font-bold cursor-pointer"
            >
              Browse All Games
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-3.5">
            {filteredGames.map((game) => {
              const isFav = favorites.includes(game.id);
              const isTall = game.id === 'aviator' || game.id === 'maestro';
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
                  <div className={`${isTall ? 'aspect-[4/5] sm:aspect-[3/2]' : 'aspect-[3/2]'} w-full overflow-hidden bg-[#0e1723]`}>
                    <img
                      src={game.image}
                      alt={game.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={isFav ? `Remove ${game.title} from favorites` : `Save ${game.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(game.id);
                    }}
                    className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-sm transition cursor-pointer ${
                      isFav
                        ? 'bg-rose-500 text-white'
                        : 'bg-black/45 text-white/80 hover:bg-black/75'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                  <div className="pointer-events-none hidden sm:flex absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center">
                    <span className="h-9 px-4 rounded-full bg-[#27b952] text-white text-xs font-extrabold inline-flex items-center gap-1.5">
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Play
                    </span>
                  </div>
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
