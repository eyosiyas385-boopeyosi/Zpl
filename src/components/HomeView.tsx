import { useEffect, useState } from 'react';
import {
  Radio,
  Trophy,
  Megaphone,
  Plane,
  ChevronRight,
  ArrowDownToLine,
  ArrowUpFromLine,
  Users,
} from 'lucide-react';
import { FooterSupport } from './FooterSupport';
import type { NavTab } from './Header';
import type { GameItem } from '../utils/betting';
import { GAMES_CATALOG } from '../data/mockData';

interface HomeViewProps {
  onSelectTab: (tab: NavTab) => void;
  onSelectSportsFilter: (mode: 'Home' | 'Live' | 'Sports', sport?: string) => void;
  onLaunchGame: (game: GameItem) => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenHowTo: (type: 'deposit' | 'withdraw') => void;
  onOpenSupport: () => void;
  onNotify: (msg: string) => void;
}

function SoccerBallIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" fill="currentColor" />
      <polygon points="12,7.8 15.2,10.1 14,13.9 10,13.9 8.8,10.1" fill="#172536" />
      <path
        d="M12 3v4.8M15.2 10.1l4.8-1.4M14 13.9l2.9 4.5M10 13.9L7.1 18.4M8.8 10.1L4 8.7"
        stroke="#172536"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Slots777Icon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <text
        x="12"
        y="16.2"
        textAnchor="middle"
        fill="currentColor"
        fontSize="13"
        fontWeight="900"
        fontStyle="italic"
        fontFamily="sans-serif"
      >
        777
      </text>
    </svg>
  );
}

function LiveDealerIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="7.5" r="3.4" />
      <path d="M5.5 19.2c0-3.2 2.9-5.2 6.5-5.2s6.5 2 6.5 5.2v.8h-13v-.8Z" />
      <path d="M10.2 14.3l1.8 1.5 1.8-1.5" fill="none" stroke="#172536" strokeWidth="1.3" />
    </svg>
  );
}

function TelegramPlaneIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M20.9 4.5 3.3 11.3c-1.2.5-1.2 1.2-.2 1.5l4.5 1.4 1.7 5.3c.2.6.1.8.8.8.5 0 .8-.2 1.1-.5l2.2-2.1 4.5 3.3c.8.5 1.4.2 1.6-.8l2.9-13.8c.3-1.2-.4-1.8-1.5-1.4ZM8.6 13.7l8.8-5.5c.4-.3.8-.1.5.2l-7.2 6.5-.3 3.1-1.8-4.3Z" />
    </svg>
  );
}

export function HomeView({
  onSelectTab,
  onSelectSportsFilter,
  onLaunchGame,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenHowTo,
  onOpenSupport,
  onNotify,
}: HomeViewProps) {
  const [multiplier, setMultiplier] = useState(1.57);
  const [flew, setFlew] = useState(false);
  const [activeChipIdx, setActiveChipIdx] = useState(0);

  // Cycle glowing white highlight across Telegram bot chips (Deposit -> Password -> Bonuses -> Promos)
  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveChipIdx((idx) => (idx + 1) % 4);
    }, 1750);
    return () => window.clearInterval(id);
  }, []);

  // Live animated JetX promo strip cycling like the screen recording (1.57x -> 2.08x -> 3.91x -> FLEW!)
  useEffect(() => {
    const id = window.setInterval(() => {
      setFlew((prevFlew) => {
        if (prevFlew) {
          setMultiplier(1.0);
          return false;
        }
        return prevFlew;
      });
      setMultiplier((m) => {
        const next = Math.round((m + 0.14 + Math.random() * 0.22) * 100) / 100;
        if (next >= 4.2) {
          setFlew(true);
          return 4.2;
        }
        return next;
      });
    }, 650);
    return () => window.clearInterval(id);
  }, []);

  const launchJetX = () => {
    const jetx = GAMES_CATALOG.find((g) => g.id === 'jetx') ?? GAMES_CATALOG[0];
    onLaunchGame(jetx);
  };

  const quickShortcuts = [
    {
      id: 'live',
      label: 'Live',
      icon: Radio,
      dot: true,
      onClick: () => onSelectSportsFilter('Live'),
    },
    {
      id: 'football',
      label: 'Football',
      icon: SoccerBallIcon,
      onClick: () => onSelectSportsFilter('Sports', 'Football'),
    },
    {
      id: 'top-leagues',
      label: 'Top Leagues',
      icon: Trophy,
      onClick: () => onSelectSportsFilter('Home', 'Top Leagues'),
    },
    {
      id: 'bonuses',
      label: 'Bonuses',
      icon: Megaphone,
      activeGold: true,
      onClick: () => {
        document.getElementById('bonuses-section')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    {
      id: 'jetx',
      label: 'JetX',
      icon: Plane,
      badge: 'NEW',
      onClick: launchJetX,
    },
    {
      id: 'slots',
      label: 'Slots',
      icon: Slots777Icon,
      onClick: () => onSelectTab('games'),
    },
    {
      id: 'live-casino',
      label: 'Live Casino',
      icon: LiveDealerIcon,
      onClick: () => onSelectTab('popular'),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-2.5 sm:px-5 pb-24 lg:pb-10 space-y-3 sm:space-y-5">
      {/* Quick Category Shortcut Strip */}
      <section aria-label="Quick categories" className="pt-2 sm:pt-3">
        <div className="rounded-2xl bg-gradient-to-b from-[#0e1a29] to-[#0a1420] border border-[#192b3f] px-1.5 py-2.5 sm:px-5 sm:py-3 shadow-inner">
          <div className="grid grid-cols-7 gap-0.5 sm:flex sm:items-start sm:justify-center sm:gap-7">
            {quickShortcuts.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="relative flex flex-col items-center gap-1.5 sm:w-[76px] group cursor-pointer focus-visible:outline-none pt-1"
                >
                  {item.dot && (
                    <span className="absolute top-1 right-1 sm:right-2 w-2.5 h-2.5 rounded-full bg-[#ff4757] border-2 border-[#0b121c] z-10" />
                  )}
                  {item.badge && (
                    <span className="absolute -top-0.5 right-0 sm:right-0.5 px-1.5 py-0.5 rounded bg-[#22c55e] text-[8px] font-black text-[#051a0c] tracking-wide leading-none z-10 shadow">
                      {item.badge}
                    </span>
                  )}
                  <div
                    className={`w-10 h-10 sm:w-13 sm:h-13 rounded-full flex items-center justify-center transition-transform duration-150 group-hover:scale-105 group-active:scale-95 ${
                      item.activeGold
                        ? 'bg-[#f5b800] text-[#0b121c] animate-gold-glow'
                        : 'bg-[#1a293a] border border-[#2a3f57] text-slate-100 group-hover:border-[#27b952]/60'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
                  </div>
                  <span
                    className={`text-[10px] sm:text-[11px] font-medium text-center leading-[1.15] whitespace-normal ${
                      item.activeGold ? 'text-[#f5b800] font-semibold' : 'text-slate-200 group-hover:text-white'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Zplay Telegram Bot Banner */}
      <section aria-label="Telegram bot promotion">
        <a
          href="https://t.me/betconnectet"
          target="_blank"
          rel="noopener noreferrer"
          className="relative overflow-hidden rounded-[18px] bg-gradient-to-r from-[#2172be] via-[#1c5fa3] to-[#124273] border border-[#5aa4e6]/45 px-2.5 sm:px-5 py-2.5 sm:py-3 flex items-center gap-2 sm:gap-4 shadow-lg cursor-pointer hover:brightness-105 transition group"
        >
          {/* Subtle diagonal glass sheen matching the video banner */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -top-10 w-36 sm:w-56 h-36 sm:h-48 rotate-[18deg] bg-gradient-to-l from-white/12 via-white/6 to-transparent"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-20 -bottom-10 w-24 h-36 rotate-[-18deg] bg-white/[0.04]"
          />

          <div className="relative flex items-center justify-center shrink-0">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-white/35 animate-telegram-halo"
            />
            <div className="relative w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-white flex items-center justify-center shadow">
              <TelegramPlaneIcon className="w-[18px] h-[18px] sm:w-6 sm:h-6 text-[#1e88e5] -translate-x-0.5" />
            </div>
          </div>

          <div className="relative flex-1 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap">
              <span className="text-[13px] sm:text-base font-extrabold text-white tracking-tight whitespace-nowrap truncate">
                Zplay Telegram bot
              </span>
              <span className="px-1.5 sm:px-2 py-0.5 rounded bg-[#f5c518] text-[#111827] text-[8.5px] sm:text-[10px] font-black tracking-wide leading-none whitespace-nowrap shrink-0">
                RECOMMENDED
              </span>
            </div>
            <div className="flex items-center gap-1 sm:gap-2 mt-1.5 flex-nowrap">
              {['Deposit', 'Password', 'Bonuses', 'Promos'].map((chip, idx) => {
                const isLit = idx === activeChipIdx;
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (chip === 'Deposit') onOpenDeposit();
                      else onNotify(`Open @betconnectet on Telegram for ${chip}.`);
                    }}
                    className={`px-[7px] sm:px-3 py-[2px] rounded-full border text-[9.5px] sm:text-[11px] font-semibold transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                      isLit
                        ? 'bg-white border-white text-[#145596] shadow-[0_0_12px_rgba(255,255,255,0.55)] scale-[1.03]'
                        : 'bg-white/15 hover:bg-white/25 border-white/35 text-white'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>

          <span className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/15 border border-white/30 flex items-center justify-center text-white shrink-0 group-hover:bg-white/25 transition">
            <ChevronRight className="w-4 h-4" />
          </span>
        </a>
      </section>

      {/* Main Responsive Top Grid: Tournament Hero + Desktop Wallet Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* ZPLAY TOURNAMENTS Hero Banner */}
        <div className="lg:col-span-8 relative rounded-2xl overflow-visible sm:overflow-hidden bg-transparent sm:bg-[#0b121c]">
          <div className="sm:hidden w-full -mt-1.5">
            <img
              src="/assets/zplay/hero_tournament_full.jpg"
              alt="Zplay Tournaments - Daily 1,300,000 ETB, Monthly 35,000,000 ETB"
              referrerPolicy="no-referrer"
              className="w-full h-auto block object-cover rounded-2xl"
              style={{
                WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 16%, black 100%)',
                maskImage: 'linear-gradient(to bottom, transparent 0%, black 16%, black 100%)',
              }}
            />
          </div>

          <div className="hidden sm:block w-full h-full min-h-[304px] relative overflow-hidden">
            {/* Golden lower backdrop aligned seamlessly to hero_woman.jpg gold top edge */}
            <div className="absolute top-[21.5%] bottom-0 left-0 right-0 rounded-2xl bg-gradient-to-br from-[#fae066] via-[#f2c21a] to-[#d99d09] shadow-xl" />
            <div className="relative z-10 flex w-full h-full min-h-[304px] items-stretch">
              <div className="relative w-[44%] flex items-end overflow-hidden rounded-bl-2xl">
                <img
                  src="/assets/zplay/hero_woman.jpg"
                  alt="Zplay Tournament Champion"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                  style={{
                    WebkitMaskImage:
                      'linear-gradient(to right, black 72%, transparent 98%), linear-gradient(to bottom, transparent 0%, black 8%, black 100%)',
                    WebkitMaskComposite: 'source-in',
                    maskImage:
                      'linear-gradient(to right, black 72%, transparent 98%), linear-gradient(to bottom, transparent 0%, black 8%, black 100%)',
                    maskComposite: 'intersect',
                  }}
                />
              </div>
              <div className="relative z-10 w-[56%] pt-[12%] pb-4 px-5 lg:px-6 flex flex-col justify-center gap-2.5">
                <div className="flex items-center gap-2 text-[#111827] font-extrabold text-sm lg:text-base tracking-wide">
                  <Trophy className="w-4 h-4" />
                  <span>ZPLAY TOURNAMENTS</span>
                </div>
                <div className="rounded-xl bg-[#0d1c2e] border border-[#8a6a12] px-4 py-2.5 shadow-lg">
                  <p className="text-[11px] font-bold text-[#f5b800] tracking-wider">DAILY</p>
                  <p className="text-2xl lg:text-[26px] font-extrabold text-white tabular-nums leading-tight">
                    1,300,000 <span className="text-sm font-bold text-[#f5b800]">ETB</span>
                  </p>
                </div>
                <div className="rounded-xl bg-[#0d1c2e] border border-[#8a6a12] px-4 py-2.5 shadow-lg">
                  <p className="text-[11px] font-bold text-[#f5b800] tracking-wider">MONTHLY</p>
                  <p className="text-2xl lg:text-[26px] font-extrabold text-[#f5c828] tabular-nums leading-tight">
                    35,000,000 <span className="text-sm font-bold text-white">ETB</span>
                  </p>
                </div>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-xs font-semibold text-[#1f2937]">21+ · Terms apply</span>
                  <button
                    type="button"
                    onClick={() => onSelectTab('games')}
                    className="px-4 py-1.5 rounded-lg bg-[#0d1c2e] hover:bg-[#162b45] text-white text-xs font-extrabold transition cursor-pointer shadow"
                  >
                    Join Tournament
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Wallet Green Bar (mobile inline below hero, desktop sleek right panel) */}
        <div className="lg:col-span-4 rounded-2xl bg-gradient-to-br from-[#37cc66] via-[#2ab956] to-[#1f9e46] p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-xl">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#061c0d] leading-tight">
              Wallet
            </h2>
            <p className="text-xs sm:text-sm font-medium text-[#0c2d17]">
              Fast & secure payments
            </p>
          </div>

          <div className="hidden lg:block rounded-xl bg-[#072310]/15 border border-[#072310]/15 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#051d0d]">
              <span>Quick deposit presets</span>
              <span className="px-1.5 py-0.5 rounded bg-[#072310] text-[#4ade80] text-[10px]">
                0% fee
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[100, 500, 1000, 5000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={onOpenDeposit}
                  className="h-8 rounded-lg bg-[#092713]/85 hover:bg-[#092713] text-white text-[11px] font-bold tabular-nums transition cursor-pointer"
                >
                  {amt.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => onOpenHowTo('deposit')}
                className="absolute -top-3.5 right-1.5 z-10 h-6 px-2 rounded-full bg-[#facc15] hover:bg-[#fde047] text-[#111827] text-[10px] font-bold inline-flex items-center gap-1 shadow cursor-pointer"
              >
                <span className="w-3.5 h-3.5 rounded-full bg-[#111827] text-[#facc15] flex items-center justify-center text-[9px] font-black">
                  ?
                </span>
                How to
              </button>
              <button
                type="button"
                onClick={onOpenDeposit}
                className="w-full h-12 rounded-xl bg-[#0e1928] hover:bg-[#152438] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow transition active:scale-[0.98] cursor-pointer"
              >
                <ArrowDownToLine className="w-4 h-4 text-[#27b952]" />
                <span>Deposit</span>
              </button>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => onOpenHowTo('withdraw')}
                className="absolute -top-3.5 right-1.5 z-10 h-6 px-2 rounded-full bg-[#facc15] hover:bg-[#fde047] text-[#111827] text-[10px] font-bold inline-flex items-center gap-1 shadow cursor-pointer"
              >
                <span className="w-3.5 h-3.5 rounded-full bg-[#111827] text-[#facc15] flex items-center justify-center text-[9px] font-black">
                  ?
                </span>
                How to
              </button>
              <button
                type="button"
                onClick={onOpenWithdraw}
                className="w-full h-12 rounded-xl bg-white hover:bg-slate-100 text-[#0c1a2c] text-sm font-bold inline-flex items-center justify-center gap-2 shadow transition active:scale-[0.98] cursor-pointer"
              >
                <ArrowUpFromLine className="w-4 h-4 text-[#0c1a2c]" />
                <span>Withdraw</span>
              </button>
            </div>
          </div>

          <div className="hidden lg:flex items-center justify-between pt-2 border-t border-black/15 text-xs font-bold text-[#062410]">
            <span>Telebirr · CBE Birr · M-Pesa</span>
            <span>5% cashback</span>
          </div>
        </div>
      </section>

      {/* Bonuses Carousel Section */}
      <section id="bonuses-section" aria-label="Bonuses" className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              Bonuses
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#27b952] text-[#051a0c] text-xs font-extrabold tabular-nums">
              10
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNotify('Showing all 10 active Zplay bonuses and daily promotions.')}
            className="text-sm font-bold text-[#27b952] hover:text-[#3be06c] transition cursor-pointer"
          >
            See all
          </button>
        </div>

        <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-4 pt-2 snap-x snap-mandatory lg:grid lg:grid-cols-4 lg:overflow-visible">
          {/* Card 1: 500K ETB Jackpot */}
          <div
            onClick={() => onNotify('500K ETB Jackpot: Play eligible slots for up to 5,000 ETB daily prizes!')}
            className="relative snap-start shrink-0 w-[262px] sm:w-[278px] lg:w-auto h-[196px] rounded-2xl overflow-visible bg-gradient-to-br from-[#6d3fc4] via-[#5128a1] to-[#34166e] border border-[#8e63e0]/40 shadow-lg cursor-pointer group"
          >
            <div className="absolute inset-0 rounded-2xl overflow-hidden flex items-end justify-end">
              <img
                src="/assets/zplay/bonus_pot_art.jpg"
                alt="500K ETB Jackpot pot of gold"
                referrerPolicy="no-referrer"
                className="w-[62%] h-full object-cover object-right group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#4b2399] via-[#4b2399]/75 to-transparent" />
            </div>
            {/* NEW burst badge */}
            <span className="absolute -top-2.5 -left-2 z-20 px-2.5 py-1 rounded-full bg-[#e62e3d] text-white text-[11px] font-black -rotate-12 shadow-md">
              NEW
            </span>
            <div className="relative z-10 p-3.5 pt-9 flex flex-col items-start gap-2.5">
              <div className="rounded-xl bg-[#271055]/85 border border-white/15 px-3 py-1.5 backdrop-blur-sm">
                <p className="text-[10px] font-bold text-slate-200 uppercase">WIN UP TO</p>
                <p className="text-lg font-black text-white leading-none tabular-nums">5,000</p>
                <p className="text-[10px] font-bold text-slate-300">ETB</p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#facc15] text-[#111827] text-[11px] font-extrabold shadow">
                <Users className="w-3 h-3" />
                1,000 winners / day
              </span>
            </div>
            <div className="absolute -bottom-3 left-3 right-12 z-20 rounded-xl bg-white px-3 py-2 shadow-lg border-2 border-[#7c4dff]/40">
              <span className="text-base font-black text-[#5b21b6] tabular-nums">500K</span>
              <span className="text-xs font-extrabold text-[#111827] ml-1.5">ETB jackpot</span>
            </div>
          </div>

          {/* Card 2: 5% Casino cashback */}
          <div
            onClick={() => onNotify('5% Daily Casino Cashback is automatically credited every morning!')}
            className="relative snap-start shrink-0 w-[262px] sm:w-[278px] lg:w-auto h-[196px] rounded-2xl overflow-visible bg-gradient-to-br from-[#34c759] via-[#27b952] to-[#1a8a3b] border border-[#6be68d]/40 shadow-lg cursor-pointer group"
          >
            <div className="absolute inset-0 rounded-2xl overflow-hidden">
              <img
                src="/assets/zplay/bonus_cashback_art.jpg"
                alt="5% Casino cashback"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="absolute -bottom-3 left-3 right-6 z-20 rounded-xl bg-white px-3 py-2 shadow-lg border-2 border-[#27b952]/50">
              <span className="text-base font-black text-[#1d9f43] tabular-nums">5%</span>
              <span className="text-xs font-extrabold text-[#111827] ml-1.5">Casino cashback</span>
            </div>
          </div>

          {/* Card 3: 2UP Early win */}
          <div
            onClick={() => onSelectSportsFilter('Sports', 'Football')}
            className="relative snap-start shrink-0 w-[262px] sm:w-[278px] lg:w-auto h-[196px] rounded-2xl overflow-visible bg-gradient-to-br from-[#7e57d2] via-[#6b46c1] to-[#553c9a] border border-[#a78bfa]/40 shadow-lg cursor-pointer group"
          >
            <div className="absolute inset-0 rounded-2xl overflow-hidden">
              <img
                src="/assets/zplay/bonus_2up_art.jpg"
                alt="2UP Early win"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="absolute -bottom-3 left-3 right-12 z-20 rounded-xl bg-white px-3 py-2 shadow-lg border-2 border-[#7c3aed]/50">
              <span className="text-base font-black text-[#6d28d9]">2UP</span>
              <span className="text-xs font-extrabold text-[#111827] ml-1.5">Early win</span>
            </div>
          </div>

          {/* Card 4: Live Cash Out */}
          <div
            onClick={() => onSelectSportsFilter('Live')}
            className="relative snap-start shrink-0 w-[262px] sm:w-[278px] lg:w-auto h-[196px] rounded-2xl overflow-visible bg-gradient-to-br from-[#e11d48] via-[#be123c] to-[#881337] border border-[#fb7185]/40 shadow-lg cursor-pointer group"
          >
            <div className="absolute inset-0 rounded-2xl overflow-hidden p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/35 text-white text-[11px] font-bold">
                  <span className="w-2 h-2 rounded-full bg-[#ff4757] animate-pulse" />
                  LIVE
                </span>
                <span className="text-xs font-bold text-rose-100">In-play</span>
              </div>
              <div className="space-y-1.5">
                <p className="text-2xl font-black text-white tracking-tight">Cash Out</p>
                <p className="text-xs text-rose-100/90 max-w-[190px]">
                  Lock in your profit before the final whistle blows.
                </p>
              </div>
              <div className="h-6" />
            </div>
            <div className="absolute -bottom-3 left-3 right-12 z-20 rounded-xl bg-white px-3 py-2 shadow-lg border-2 border-[#e11d48]/40">
              <span className="text-sm font-black text-[#be123c]">Live Cash Out</span>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">21+ · Terms apply to every bonus</p>
      </section>

      {/* Live ZPLAY x JetX Animated Crash Banner */}
      <section aria-label="JetX Crash Game">
        <button
          type="button"
          onClick={launchJetX}
          className="w-full rounded-2xl bg-gradient-to-r from-[#ff4b5c] via-[#e0324e] to-[#bf2442] hover:brightness-105 p-3.5 sm:px-5 flex items-center justify-between gap-3 shadow-xl transition cursor-pointer group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Plane className="w-5 h-5 text-white -rotate-12 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
            <div className="text-left min-w-0">
              <div className="flex items-center gap-1.5 text-sm sm:text-base font-extrabold text-white">
                <span className="italic tracking-tight">ZPLAY</span>
                <span className="text-white/70 font-normal">×</span>
                <span>JetX</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1 overflow-x-auto no-scrollbar">
                {['Crash game', 'Auto cash-out', 'Instant'].map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded bg-black/25 text-white/95 text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shrink-0"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-[#0e1520] border border-white/15 min-w-[78px] text-center shadow-inner shrink-0">
            <span
              className={`text-sm sm:text-base font-black tabular-nums ${
                flew ? 'text-[#ff5a5f]' : 'text-[#27b952]'
              }`}
            >
              {flew ? 'FLEW!' : `${multiplier.toFixed(2)}x`}
            </span>
          </div>
        </button>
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
