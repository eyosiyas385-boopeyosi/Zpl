import { useEffect, useMemo, useState } from 'react';
import {
  Home,
  Tv,
  Trophy,
  Search,
  SlidersHorizontal,
  Star,
  Flame,
  ChevronLeft,
  ChevronRight,
  Ticket,
  Trash2,
  X,
  ArrowUpRight,
} from 'lucide-react';
import {
  FEATURED_MATCHES,
  LIVE_FIXTURES,
  MULTI_BET_OF_THE_DAY,
  PREDEFINED_BUILDERS,
  SPORT_ICON_COUNTS,
  TOP_SPORTS_WINS,
  UPCOMING_FIXTURES,
} from '../data/mockData';
import {
  calculateCombinedOdds,
  calculatePotentialWin,
  formatEtb,
  formatSpacedEtb,
  tickMatchClock,
  type BetSelection,
} from '../utils/betting';
import { FooterSupport } from './FooterSupport';

interface SportsViewProps {
  initialMode?: 'Home' | 'Live' | 'Sports';
  initialSport?: string;
  feedMode?: 'demo' | 'provider';
  betSlip: BetSelection[];
  onTogglePick: (pick: BetSelection) => void;
  onReplaceSlip: (picks: BetSelection[]) => void;
  onClearSlip: () => void;
  onPlaceBet: (stake: number) => Promise<boolean> | boolean;
  favoriteMatches: string[];
  onToggleFavoriteMatch: (id: string) => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenHowTo: (type: 'deposit' | 'withdraw') => void;
  onOpenSupport: () => void;
  onNotify: (msg: string) => void;
}

export function SportsView({
  initialMode = 'Home',
  initialSport = 'Football',
  feedMode = 'demo',
  betSlip,
  onTogglePick,
  onReplaceSlip,
  onClearSlip,
  onPlaceBet,
  favoriteMatches,
  onToggleFavoriteMatch,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenHowTo,
  onOpenSupport,
  onNotify,
}: SportsViewProps) {
  const [mode, setMode] = useState<'Home' | 'Live' | 'Sports'>(initialMode);
  const [activeSport, setActiveSport] = useState<string>(initialSport);
  const [liveFilter, setLiveFilter] = useState<string>('Highlights');
  const [superTab, setSuperTab] = useState<'builder' | 'multi'>('builder');
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [liveClocks, setLiveClocks] = useState<Record<string, string>>(() =>
    Object.fromEntries(LIVE_FIXTURES.filter((f) => f.clock).map((f) => [f.id, f.clock!]))
  );
  const [stake, setStake] = useState('100');
  const [slipDrawerOpen, setSlipDrawerOpen] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setActiveSport(initialSport);
  }, [initialSport]);

  // Live ticking match clock
  useEffect(() => {
    const id = window.setInterval(() => {
      setLiveClocks((prev) => {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(prev)) {
          next[k] = tickMatchClock(v);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const currentFeatured = FEATURED_MATCHES[featuredIndex];
  const combinedOdds = useMemo(() => calculateCombinedOdds(betSlip), [betSlip]);
  const numericStake = parseFloat(stake) || 0;
  const potentialWin = useMemo(
    () => calculatePotentialWin(betSlip, numericStake),
    [betSlip, numericStake]
  );

  const selectedIds = useMemo(() => new Set(betSlip.map((b) => b.id)), [betSlip]);

  const filteredLive = useMemo(() => {
    return LIVE_FIXTURES.filter((f) => {
      if (liveFilter !== 'Highlights' && f.sport !== liveFilter) return false;
      if (searchQuery.trim()) {
        const hay = `${f.home} ${f.away} ${f.league}`.toLowerCase();
        if (!hay.includes(searchQuery.toLowerCase())) return false;
      }
      return true;
    });
  }, [liveFilter, searchQuery]);

  const filteredUpcoming = useMemo(() => {
    return UPCOMING_FIXTURES.filter((f) => {
      if (activeSport !== 'Top Leagues' && activeSport !== 'Football' && f.sport !== activeSport) {
        return false;
      }
      if (searchQuery.trim()) {
        const hay = `${f.home} ${f.away} ${f.league}`.toLowerCase();
        if (!hay.includes(searchQuery.toLowerCase())) return false;
      }
      return true;
    });
  }, [activeSport, searchQuery]);

  const handleAddMultiBetOfDay = () => {
    const legs: BetSelection[] = MULTI_BET_OF_THE_DAY.map((leg) => ({
      id: `mbod-${leg.id}`,
      matchId: leg.id,
      matchTitle: leg.match,
      league: 'Premier League',
      market: 'Result',
      pick: leg.pick,
      odds: leg.odds,
    }));
    onReplaceSlip(legs);
    onNotify('Added all 4 Multi Bet Of The Day selections (boosted 14.61 odds)!');
  };

  const handleAddBuilder = (builderId: string) => {
    const b = PREDEFINED_BUILDERS.find((p) => p.id === builderId);
    if (!b) return;
    onTogglePick({
      id: `builder-${b.id}`,
      matchId: b.id,
      matchTitle: b.match,
      league: 'Predefined Bet Builder',
      market: 'SUPER Builder',
      pick: b.picks.map((p) => `${p.label} ${p.value}`).join(' · '),
      odds: b.newOdds,
    });
  };

  const handleSubmitSlip = async () => {
    if (betSlip.length === 0) return;
    const ok = await onPlaceBet(numericStake);
    if (ok) {
      setSlipDrawerOpen(false);
    }
  };

  const renderBetSlipPanel = () => (
    <div className="rounded-2xl bg-[#14202e] border border-[#233346] overflow-hidden flex flex-col">
      <div className="px-4 py-3 bg-[#19283a] border-b border-[#25364a] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Ticket className="w-4 h-4 text-[#27b952]" />
          <h3 className="text-sm font-extrabold text-white">Bet Slip</h3>
          <span className="px-1.5 py-0.5 rounded bg-[#27b952] text-[#04170a] text-[10px] font-black tabular-nums">
            {betSlip.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {betSlip.length > 0 && (
            <button
              type="button"
              onClick={onClearSlip}
              aria-label="Clear bet slip"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/5 transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setSlipDrawerOpen(false)}
            aria-label="Close bet slip"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {betSlip.length === 0 ? (
        <div className="p-6 text-center space-y-2">
          <Ticket className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-300">Your bet slip is empty</p>
          <p className="text-xs text-slate-500">Tap any odds button to add selections.</p>
        </div>
      ) : (
        <div className="p-3.5 space-y-3">
          <div className="max-h-[260px] overflow-y-auto z-scroll space-y-2 pr-0.5">
            {betSlip.map((sel) => (
              <div
                key={sel.id}
                className="rounded-xl bg-[#0e1723] border border-[#223246] p-2.5 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400 truncate">
                    {sel.isLive && <span className="text-rose-400 font-bold mr-1">LIVE</span>}
                    {sel.matchTitle}
                  </p>
                  <p className="text-xs font-bold text-white mt-0.5 leading-snug">
                    {sel.pick}
                  </p>
                  <p className="text-[10px] text-slate-500">{sel.market}</p>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onTogglePick(sel)}
                    aria-label={`Remove ${sel.pick}`}
                    className="text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 py-0.5 rounded bg-[#18293c] text-[#27b952] text-xs font-extrabold tabular-nums">
                    {sel.odds.toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Stake input + quick chips */}
          <div className="space-y-2 pt-1 border-t border-[#223246]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Stake (ETB)</span>
              <span className="font-bold text-white tabular-nums">
                Total Odds: <span className="text-[#27b952]">{combinedOdds.toFixed(2)}</span>
              </span>
            </div>
            <input
              type="number"
              min="10"
              value={stake}
              onChange={(e) => setStake(e.target.value)}
              aria-label="Bet stake in ETB"
              className="w-full h-10 px-3 rounded-lg bg-[#0b121c] border border-[#2a3f57] focus:border-[#27b952] focus:outline-none text-sm font-bold text-white tabular-nums"
            />
            <div className="grid grid-cols-4 gap-1.5">
              {[50, 100, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setStake(String(amt))}
                  className="h-7 rounded-md bg-[#1d2d40] hover:bg-[#27b952]/20 text-[11px] font-bold text-slate-200 hover:text-[#27b952] transition tabular-nums cursor-pointer"
                >
                  {amt}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#0e1925] p-3 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">Potential Win</span>
            <span className="text-base font-black text-[#27b952] tabular-nums">
              {formatEtb(potentialWin)} ETB
            </span>
          </div>

          <button
            type="button"
            onClick={handleSubmitSlip}
            className="w-full h-11 rounded-xl bg-[#27b952] hover:bg-[#21a347] text-white text-sm font-extrabold transition active:scale-[0.98] cursor-pointer"
          >
            Place Bet
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 pb-28 lg:pb-10 space-y-4">
      {/* Top Sports Mode Sub-bar */}
      <div className="pt-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'Home' as const, icon: Home },
            { id: 'Live' as const, icon: Tv },
            { id: 'Sports' as const, icon: Trophy },
          ].map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`h-9 px-3.5 rounded-lg inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1b2b3e] text-white border border-[#2f4763]'
                    : 'text-slate-400 hover:text-white hover:bg-[#141f2d]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.id}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {feedMode === 'demo' && (
            <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-wide whitespace-nowrap">
              DEMO ODDS
            </span>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search sports matches"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-200 hover:bg-[#172334] cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNotify('Showing all active Premier League, Turkish Cup & live markets.')}
            aria-label="Sports filters"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-200 hover:bg-[#172334] cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search team or league..."
            className="w-full h-10 pl-9 pr-9 rounded-xl bg-[#131d2b] border border-[#27384d] focus:border-[#27b952] focus:outline-none text-sm text-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear match search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Sport Filter Icon Strip with counts */}
      <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar pb-2 border-b border-[#1c2a3c]">
        {SPORT_ICON_COUNTS.map((s) => {
          const isActive = activeSport === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveSport(s.id)}
              className={`relative flex flex-col items-center gap-1.5 shrink-0 min-w-[66px] cursor-pointer transition ${
                isActive ? 'text-[#27b952]' : 'text-slate-300 hover:text-white'
              }`}
            >
              {s.count !== null && (
                <span className="absolute -top-1 right-0 text-[10px] font-bold text-slate-300 tabular-nums">
                  {s.count}
                </span>
              )}
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center text-base ${
                  isActive ? 'bg-[#27b952]/15 ring-1 ring-[#27b952]' : 'bg-[#162231]'
                }`}
              >
                {s.id === 'Top Leagues' && '🏆'}
                {s.id === 'Football' && '⚽'}
                {s.id === 'Tennis' && '🎾'}
                {s.id === 'Basketball' && '🏀'}
                {s.id === 'Table Tennis' && '🏓'}
                {s.id === 'Ice Hockey' && '🏒'}
              </span>
              <span className="text-[11px] font-semibold whitespace-nowrap">{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Responsive Desktop 2-Column Layout (Sports Feed + Sticky Bet Slip) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 xl:col-span-9 space-y-6 min-w-0">
          {/* Featured Match Hero Carousel */}
          <section aria-label="Featured match" className="rounded-2xl overflow-hidden bg-[#122032] border border-[#223449] shadow-xl">
            <div className="relative">
              <img
                src={currentFeatured.image}
                alt={`${currentFeatured.home} vs ${currentFeatured.away}`}
                referrerPolicy="no-referrer"
                className="w-full h-[185px] sm:h-[260px] lg:h-[300px] object-cover object-[50%_18%]"
              />
              <button
                type="button"
                aria-label="Previous featured match"
                onClick={() =>
                  setFeaturedIndex((i) => (i === 0 ? FEATURED_MATCHES.length - 1 : i - 1))
                }
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next featured match"
                onClick={() => setFeaturedIndex((i) => (i + 1) % FEATURED_MATCHES.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Teams & Date Strip */}
            <div className="bg-gradient-to-r from-[#123663] via-[#13335a] to-[#123663] px-3 sm:px-6 py-2.5 grid grid-cols-3 items-center text-center">
              <div className="flex items-center justify-end gap-2">
                <span className="text-xs sm:text-sm font-extrabold text-white truncate">
                  {currentFeatured.home}
                </span>
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ backgroundColor: currentFeatured.homeColor }}
                />
              </div>
              <div className="leading-tight tabular-nums">
                <p className="text-[10px] sm:text-xs text-slate-200">{currentFeatured.date}</p>
                <p className="text-xs sm:text-sm font-black text-white">{currentFeatured.time}</p>
              </div>
              <div className="flex items-center justify-start gap-2">
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ backgroundColor: currentFeatured.awayColor }}
                />
                <span className="text-xs sm:text-sm font-extrabold text-white truncate">
                  {currentFeatured.away}
                </span>
              </div>
            </div>

            {/* Odds Row */}
            <div className="grid grid-cols-3 divide-x divide-[#223347] bg-[#131e2c]">
              {currentFeatured.odds.map((o) => {
                const selId = `feat-${currentFeatured.id}-${o.label}`;
                const active = selectedIds.has(selId);
                return (
                  <button
                    key={selId}
                    type="button"
                    onClick={() =>
                      onTogglePick({
                        id: selId,
                        matchId: currentFeatured.id,
                        matchTitle: `${currentFeatured.home} - ${currentFeatured.away}`,
                        league: currentFeatured.league,
                        market: 'Result',
                        pick: o.label,
                        odds: o.value,
                      })
                    }
                    className={`py-3 flex flex-col items-center justify-center transition cursor-pointer ${
                      active
                        ? 'bg-[#27b952] text-white'
                        : 'hover:bg-[#1c2b3e] text-slate-100'
                    }`}
                  >
                    <span className={`text-[11px] font-medium ${active ? 'text-white/90' : 'text-slate-400'}`}>
                      {o.label}
                    </span>
                    <span className={`text-sm font-black tabular-nums ${active ? 'text-white' : 'text-[#27b952]'}`}>
                      {o.value}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Carousel Dots */}
            <div className="flex items-center justify-center gap-1.5 py-2 bg-[#0f1824]">
              {FEATURED_MATCHES.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  aria-label={`View featured match ${idx + 1}`}
                  onClick={() => setFeaturedIndex(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === featuredIndex ? 'w-5 bg-[#27b952]' : 'w-1.5 bg-slate-600'
                  }`}
                />
              ))}
            </div>
          </section>

          {/* Top Winning Horizontal Carousel */}
          <section aria-label="Top Winning" className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-extrabold text-white">Top Winning</h2>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {TOP_SPORTS_WINS.map((win) => (
                <div
                  key={win.id}
                  className="shrink-0 w-[210px] sm:w-[230px] rounded-xl bg-[#162334] border border-[#233449] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-md bg-[#27b952] text-[#051a0c] flex items-center justify-center shrink-0">
                      <Ticket className="w-4 h-4" />
                    </span>
                    <span className="text-sm font-bold text-white">Multi ({win.legs})</span>
                  </div>
                  <div className="h-0.5 w-8 rounded bg-[#27b952]" />
                  <div>
                    <p className="text-[11px] text-slate-400">Winning</p>
                    <p className="text-sm sm:text-base font-black text-[#27b952] tabular-nums">
                      {formatSpacedEtb(win.winning, 2)} <span className="text-xs text-slate-200">ETB</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Amount</p>
                    <p className="text-xs sm:text-sm font-bold text-slate-100 tabular-nums">
                      {formatSpacedEtb(win.amount)} ETB
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SUPER PROMOTIONS Section */}
          <section aria-label="Super Promotions" className="space-y-3">
            <h2 className="text-sm sm:text-base font-black text-white uppercase tracking-wide">
              Super Promotions
            </h2>

            <div className="flex items-center gap-2 border-b border-[#1c2a3c]">
              <button
                type="button"
                onClick={() => setSuperTab('builder')}
                className={`px-3 py-2 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
                  superTab === 'builder'
                    ? 'border-[#27b952] text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Predefined Bet Builder
              </button>
              <button
                type="button"
                onClick={() => setSuperTab('multi')}
                className={`px-3 py-2 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
                  superTab === 'multi'
                    ? 'border-[#27b952] text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Multi Bet Of The Day
              </button>
            </div>

            {superTab === 'builder' ? (
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1a293b] border border-[#2a3f57] text-xs font-bold text-slate-200">
                  <span>⚽</span>
                  <span>Football</span>
                </div>

                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                  {PREDEFINED_BUILDERS.map((builder) => {
                    const active = selectedIds.has(`builder-${builder.id}`);
                    return (
                      <div
                        key={builder.id}
                        className="relative shrink-0 w-[270px] sm:w-[290px] rounded-xl bg-[#162231] border border-[#28394f] p-3.5 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-extrabold text-white">{builder.match}</h3>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gradient-to-r from-[#ff4500] to-[#ff7b00] text-white text-[10px] font-black shrink-0">
                            <Flame className="w-3 h-3" />
                            SUPER
                          </span>
                        </div>
                        <ul className="space-y-1 text-xs">
                          {builder.picks.map((p) => (
                            <li key={p.label} className="text-slate-300 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#f5b800] shrink-0" />
                              <span>{p.label}</span>
                              <span className="font-bold text-white">{p.value}</span>
                            </li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          onClick={() => handleAddBuilder(builder.id)}
                          className={`w-full h-10 rounded-lg border text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer tabular-nums ${
                            active
                              ? 'bg-[#27b952] border-[#27b952] text-white'
                              : 'bg-[#0e1723] border-[#2a3f57] hover:border-[#f5b800] text-white'
                          }`}
                        >
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#f5b800]" />
                          <span className="line-through text-slate-400 font-semibold">
                            {builder.oldOdds}
                          </span>
                          <span className="text-sm font-black">{builder.newOdds}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#162231] border border-[#28394f] p-4 space-y-3">
                <div className="divide-y divide-[#223347]">
                  {MULTI_BET_OF_THE_DAY.map((leg) => (
                    <div key={leg.id} className="py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm">
                      <div className="min-w-0">
                        <p className="text-slate-100 font-bold truncate">
                          <span className="text-slate-400 font-medium mr-2 tabular-nums">{leg.time}</span>
                          {leg.match}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Result: <span className="font-bold text-slate-200">{leg.pick}</span>
                        </p>
                      </div>
                      <span className="font-extrabold text-[#27b952] tabular-nums shrink-0">
                        {leg.odds}
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleAddMultiBetOfDay}
                  className="w-full h-11 rounded-lg bg-[#0e1723] hover:bg-[#19283a] border border-[#2c435e] text-white flex items-center justify-center gap-2 transition cursor-pointer tabular-nums"
                >
                  <ArrowUpRight className="w-4 h-4 text-[#f5b800]" />
                  <span className="line-through text-slate-400 text-xs font-semibold">11.24</span>
                  <span className="text-sm font-black text-white">14.61</span>
                  <span className="text-[11px] font-bold text-[#27b952] ml-1">Add to Slip</span>
                </button>
              </div>
            )}
          </section>

          {/* LIVE BETTING Section */}
          <section aria-label="Live Betting" className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ff4757] animate-pulse" />
              <h2 className="text-sm sm:text-base font-black text-white uppercase tracking-wide">
                Live Betting
              </h2>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {['Highlights', 'Football', 'Tennis', 'Basketball', 'Table Tennis', 'Ice Hockey'].map(
                (tab) => {
                  const active = liveFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setLiveFilter(tab)}
                      className={`h-8 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#27b952] text-[#051a0c]'
                          : 'bg-[#162231] text-slate-300 border border-[#24364a] hover:border-slate-500'
                      }`}
                    >
                      {tab === 'Highlights' && <Flame className="w-3.5 h-3.5" />}
                      <span>{tab}</span>
                    </button>
                  );
                }
              )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              {filteredLive.map((fixture) => {
                const isFav = favoriteMatches.includes(fixture.id);
                const liveClock = liveClocks[fixture.id];
                return (
                  <div
                    key={fixture.id}
                    className="rounded-xl bg-[#152232] border border-[#233449] p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-slate-300 min-w-0">
                        <span>{fixture.flag}</span>
                        <span className="truncate font-semibold">{fixture.league}</span>
                      </div>
                      <button
                        type="button"
                        aria-label={`Favorite ${fixture.home} vs ${fixture.away}`}
                        onClick={() => onToggleFavoriteMatch(fixture.id)}
                        className={`p-1 cursor-pointer ${isFav ? 'text-[#f5b800]' : 'text-slate-500 hover:text-slate-200'}`}
                      >
                        <Star className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <div className="text-[11px] font-semibold text-[#27b952] tabular-nums">
                      {fixture.period} {liveClock ?? ''}
                    </div>

                    <div className="space-y-1.5 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white truncate">{fixture.home}</span>
                        <div className="flex items-center gap-2 tabular-nums">
                          {fixture.homeScores?.map((sc, i) => (
                            <span
                              key={i}
                              className={`text-xs font-extrabold ${
                                i === fixture.homeScores!.length - 1
                                  ? 'text-[#27b952]'
                                  : 'text-slate-400'
                              }`}
                            >
                              {sc}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white truncate">{fixture.away}</span>
                        <div className="flex items-center gap-2 tabular-nums">
                          {fixture.awayScores?.map((sc, i) => (
                            <span
                              key={i}
                              className={`text-xs font-extrabold ${
                                i === fixture.awayScores!.length - 1
                                  ? 'text-[#27b952]'
                                  : 'text-slate-400'
                              }`}
                            >
                              {sc}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] text-slate-400">{fixture.marketLabel}</p>
                      <div
                        className={`grid gap-2 ${
                          fixture.odds.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
                        }`}
                      >
                        {fixture.odds.map((o) => {
                          const active = selectedIds.has(o.id);
                          return (
                            <button
                              key={o.id}
                              type="button"
                              onClick={() =>
                                onTogglePick({
                                  id: o.id,
                                  matchId: fixture.id,
                                  matchTitle: `${fixture.home} - ${fixture.away}`,
                                  league: fixture.league,
                                  market: fixture.marketLabel,
                                  pick: o.label,
                                  odds: o.value,
                                  isLive: true,
                                })
                              }
                              className={`h-10 px-2.5 rounded-lg flex items-center justify-between text-xs font-bold transition cursor-pointer tabular-nums ${
                                active
                                  ? 'bg-[#27b952] text-white'
                                  : 'bg-[#0e1723] border border-[#23354b] hover:border-[#27b952]/70 text-slate-200'
                              }`}
                            >
                              <span className={active ? 'text-white/90' : 'text-slate-400'}>
                                {o.label}
                              </span>
                              <span className={active ? 'text-white' : 'text-[#27b952]'}>
                                {o.value}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Upcoming Premier League & Championship Section */}
          {mode !== 'Live' && (
            <section aria-label="Upcoming matches" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm sm:text-base font-black text-white uppercase tracking-wide">
                  Premier League & Championship
                </h2>
                <span className="text-xs text-slate-400 tabular-nums">
                  {filteredUpcoming.length} matches
                </span>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                {filteredUpcoming.map((fixture) => {
                  const isFav = favoriteMatches.includes(fixture.id);
                  return (
                    <div
                      key={fixture.id}
                      className="rounded-xl bg-[#152232] border border-[#233449] p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                          <span>{fixture.flag}</span>
                          <span>{fixture.league}</span>
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-400 tabular-nums">{fixture.dateTime}</span>
                        </span>
                        <button
                          type="button"
                          aria-label={`Favorite ${fixture.home} vs ${fixture.away}`}
                          onClick={() => onToggleFavoriteMatch(fixture.id)}
                          className={`p-1 cursor-pointer ${isFav ? 'text-[#f5b800]' : 'text-slate-500 hover:text-slate-200'}`}
                        >
                          <Star className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                        </button>
                      </div>

                      <div className="space-y-0.5 text-sm font-bold text-white">
                        <p>{fixture.home}</p>
                        <p>{fixture.away}</p>
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[11px] text-slate-400">{fixture.marketLabel}</p>
                        <div className="grid grid-cols-3 gap-2">
                          {fixture.odds.map((o) => {
                            const active = selectedIds.has(o.id);
                            return (
                              <button
                                key={o.id}
                                type="button"
                                onClick={() =>
                                  onTogglePick({
                                    id: o.id,
                                    matchId: fixture.id,
                                    matchTitle: `${fixture.home} - ${fixture.away}`,
                                    league: fixture.league,
                                    market: fixture.marketLabel,
                                    pick: o.label,
                                    odds: o.value,
                                  })
                                }
                                className={`h-10 px-2.5 rounded-lg flex items-center justify-between text-xs font-bold transition cursor-pointer tabular-nums ${
                                  active
                                    ? 'bg-[#27b952] text-white'
                                    : 'bg-[#0e1723] border border-[#23354b] hover:border-[#27b952]/70 text-slate-200'
                                }`}
                              >
                                <span className={active ? 'text-white/90' : 'text-slate-400'}>
                                  {o.label}
                                </span>
                                <span className={active ? 'text-white' : 'text-[#27b952]'}>
                                  {o.value}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Sticky Desktop Bet Slip Column */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-[132px]">
          {renderBetSlipPanel()}
        </aside>
      </div>

      {/* Mobile Floating Bet Slip Pill */}
      {betSlip.length > 0 && (
        <button
          type="button"
          onClick={() => setSlipDrawerOpen(true)}
          className="lg:hidden fixed bottom-20 left-1/2 -translate-x-1/2 z-40 h-11 px-5 rounded-full bg-[#27b952] text-white text-sm font-extrabold shadow-2xl inline-flex items-center gap-2.5 cursor-pointer tabular-nums"
        >
          <Ticket className="w-4 h-4" />
          <span>Bet Slip ({betSlip.length})</span>
          <span className="px-2 py-0.5 rounded-full bg-black/25 text-xs">
            {combinedOdds.toFixed(2)}x
          </span>
        </button>
      )}

      {/* Mobile Bet Slip Drawer */}
      {slipDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end">
          <div className="w-full max-h-[85vh] overflow-y-auto bg-[#0e1723] rounded-t-3xl p-4 pb-8">
            {renderBetSlipPanel()}
          </div>
        </div>
      )}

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
