import {
  Bell,
  Check,
  ChevronUp,
  Menu,
  Minus,
  MinusSquare,
  MoreHorizontal,
  Plus,
} from 'lucide-react';

interface StaticAviatorScreenProps {
  onClose: () => void;
  onOpenChat: () => void;
}

const STATIC_HISTORY: Array<{ label: string; colorClass: string }> = [
  { label: '6.93x', colorClass: 'text-[#913ef8]' },
  { label: '7.24x', colorClass: 'text-[#913ef8]' },
  { label: '34.75x', colorClass: 'text-[#c017b4]' },
  { label: '4.06x', colorClass: 'text-[#913ef8]' },
  { label: '1.19x', colorClass: 'text-[#34b4ff]' },
  { label: '1.39x', colorClass: 'text-[#34b4ff]' },
  { label: '1.38x', colorClass: 'text-[#34b4ff]' },
];

const PRESETS = ['16', '40', '80', '400'];

function LogoFilterDefs() {
  return (
    <svg className="sr-only w-0 h-0" aria-hidden="true">
      <defs>
        <filter id="staticSpribeWhiteInk" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -0.45 -0.45 -0.45 1.15 0"
          />
        </filter>
        <filter id="staticUfcRedInk" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0.96 0 0 0 0  0 0.22 0 0 0  0 0 0.22 0 0  1.6 -1.9 0 0 -0.12"
          />
        </filter>
        <filter id="staticAviatorPlaneRed" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="1.06 0 0 0 0  0 0.3 0 0 0  0 0 0.5 0 0  2.6 -2.8 0 0 -0.24"
          />
        </filter>
      </defs>
    </svg>
  );
}

function PurpleWheelIcon() {
  const sectors = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <svg viewBox="0 0 36 36" className="w-[30px] h-[30px] shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="aviatorWheelRing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d8b4fe" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#5b21b6" />
        </linearGradient>
        <radialGradient id="aviatorHubGrad" cx="42%" cy="36%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#ede9fe" />
        </radialGradient>
      </defs>
      <circle cx="18" cy="18" r="17.2" fill="url(#aviatorWheelRing)" />
      <circle cx="18" cy="18" r="15.4" fill="#6d28d9" />
      <g>
        {sectors.map((deg, i) => (
          <path
            key={deg}
            d="M18 18 L18 2.6 A15.4 15.4 0 0 1 28.89 7.11 Z"
            fill={i % 2 === 0 ? '#f5f3ff' : '#7c3aed'}
            fillOpacity={i % 2 === 0 ? 0.94 : 0.96}
            transform={`rotate(${deg - 22.5} 18 18)`}
          />
        ))}
      </g>
      <circle cx="18" cy="18" r="15.4" fill="none" stroke="#c084fc" strokeWidth="1" opacity="0.7" />
      <circle cx="18" cy="18" r="8.6" fill="url(#aviatorHubGrad)" stroke="#7c3aed" strokeWidth="0.9" />
      <g transform="rotate(45 18 18)" fill="#9333ea" opacity="0.72">
        <rect x="16.5" y="11.8" width="3" height="12.4" rx="1.5" />
        <rect x="11.8" y="16.5" width="12.4" height="3" rx="1.5" />
      </g>
      <circle cx="18" cy="18" r="2.2" fill="#f5f3ff" />
    </svg>
  );
}

function SpribeOfficialLogo() {
  return (
    <div className="w-[96px] h-[29px] overflow-hidden flex items-center justify-center shrink-0">
      <img
        src="/assets/aistudio/career_ce1aed6d.png"
        alt="SPRIBE"
        draggable={false}
        style={{ filter: 'url(#staticSpribeWhiteInk)' }}
        className="h-[74px] w-auto max-w-none select-none pointer-events-none"
      />
    </div>
  );
}

function UfcOfficialLogo() {
  return (
    <div className="w-[82px] h-[28px] overflow-hidden flex items-center justify-center shrink-0">
      <img
        src="/assets/aistudio/images__2__1c15e2c6.jpeg"
        alt="UFC"
        draggable={false}
        style={{ filter: 'url(#staticUfcRedInk)' }}
        className="h-[44px] w-auto max-w-none select-none pointer-events-none"
      />
    </div>
  );
}

function AviatorOfficialPlane({ className = '' }: { className?: string }) {
  return (
    <img
      src="/assets/aviator-plane-cutout.png"
      alt="Aviator aircraft"
      draggable={false}
      className={`object-contain select-none pointer-events-none ${className}`}
    />
  );
}

function StaticAvatarCluster() {
  return (
    <div className="flex -space-x-2 shrink-0" aria-hidden="true">
      <span className="w-[24px] h-[24px] rounded-full border-[1.5px] border-[#4ade80]/85 bg-[#0f172a] overflow-hidden flex items-center justify-center">
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <circle cx="12" cy="12" r="11" fill="#131c2e" />
          <circle cx="12" cy="12" r="7.5" fill="none" stroke="#eab308" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="12" cy="12" r="3" fill="#e2e8f0" />
        </svg>
      </span>
      <span className="w-[24px] h-[24px] rounded-full border-[1.5px] border-[#4ade80]/85 bg-[#7c2d12] overflow-hidden flex items-center justify-center">
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <circle cx="12" cy="12" r="11" fill="#c2410c" />
          <path d="M5 17 C8 12, 16 12, 19 17 Z" fill="#fdba74" />
          <circle cx="12" cy="9" r="3.5" fill="#fed7aa" />
        </svg>
      </span>
    </div>
  );
}

function LuckyJackpotPotIcon() {
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" aria-hidden="true">
      <circle cx="13" cy="12" r="3.5" fill="#facc15" stroke="#92400e" strokeWidth="0.9" />
      <circle cx="18" cy="10" r="3.8" fill="#fde047" stroke="#92400e" strokeWidth="0.9" />
      <circle cx="23" cy="12" r="3.5" fill="#facc15" stroke="#92400e" strokeWidth="0.9" />
      <path d="M8 14 H28 C29 22, 26 28, 18 28 C10 28, 7 22, 8 14 Z" fill="#78350f" stroke="#f59e0b" strokeWidth="1.2" />
      <rect x="7" y="13" width="22" height="3.2" rx="1.6" fill="#d97706" stroke="#fde047" strokeWidth="0.8" />
      <path d="M21 15 L29 8 L28 13 L32 10" fill="none" stroke="#4ade80" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="10" y="24" width="16" height="5.5" rx="2.5" fill="#1d4ed8" stroke="#facc15" strokeWidth="1" />
      <circle cx="14" cy="26.7" r="1.1" fill="#fde047" />
      <circle cx="18" cy="26.7" r="1.1" fill="#fde047" />
      <circle cx="22" cy="26.7" r="1.1" fill="#fde047" />
    </svg>
  );
}

function StaticBetCard({ showMinusToggle }: { showMinusToggle?: boolean }) {
  return (
    <div className="rounded-[16px] bg-[#1b1c1d] px-2.5 py-2 space-y-2 border border-[#232528]/80">
      <div className="relative flex items-center justify-center">
        <div className="inline-flex p-[2px] rounded-full bg-[#141516]">
          <span className="px-10 py-1 rounded-full bg-[#2c2d30] text-[12px] font-medium text-white leading-none">
            Bet
          </span>
          <span className="px-10 py-1 rounded-full text-[12px] font-medium text-[#7e838c] leading-none">
            Auto
          </span>
        </div>
        {showMinusToggle && (
          <span
            aria-hidden="true"
            className="absolute right-0 w-7 h-7 rounded-full bg-[#26282a] text-[#848992] flex items-center justify-center"
          >
            <MinusSquare className="w-3.5 h-3.5" />
          </span>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,0.92fr)_minmax(0,1.15fr)] gap-2 items-stretch">
        <div className="min-w-0 flex flex-col justify-between gap-1.5">
          <div className="h-[34px] rounded-full bg-[#0d0e0f] px-1.5 flex items-center justify-between border border-[#2a2b2d]">
            <span className="w-6 h-6 rounded-full bg-[#2c2d30] text-[#b4b8c0] flex items-center justify-center shrink-0">
              <Minus className="w-3.5 h-3.5" />
            </span>
            <span className="text-[15.5px] font-bold text-white tabular-nums">5.00</span>
            <span className="w-6 h-6 rounded-full bg-[#2c2d30] text-[#b4b8c0] flex items-center justify-center shrink-0">
              <Plus className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {PRESETS.map((amount) => (
              <span
                key={amount}
                className="h-[23px] rounded-full bg-[#141516] border border-[#232528] text-[12px] font-medium text-[#7d828b] tabular-nums flex items-center justify-center"
              >
                {amount}
              </span>
            ))}
          </div>
        </div>

        <div className="min-h-[86px] rounded-[16px] bg-[#28a909] border border-[#9be888]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] text-white flex flex-col items-center justify-center select-none">
          <span className="text-[19px] font-normal leading-tight">Bet</span>
          <span className="text-[20px] font-normal tabular-nums leading-tight mt-0.5">
            5.00 <span className="text-[17px] font-normal">ETB</span>
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Pure code-rendered static Aviator screen matching the user's reference screenshot
 * with zero motion, timers, animation loops, or audio.
 */
export function StaticAviatorScreen({ onClose, onOpenChat }: StaticAviatorScreenProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Aviator"
      className="fixed inset-0 z-[70] bg-[#0e0f10] text-slate-100 flex flex-col overflow-hidden font-['Inter',sans-serif]"
    >
      <LogoFilterDefs />

      {/* Top Game Header */}
      <header className="h-[46px] px-3 bg-[#1b1c1d] border-b border-[#242628] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Aviator"
            className="rounded-full flex items-center justify-center hover:brightness-110 cursor-pointer"
          >
            <PurpleWheelIcon />
          </button>
          <img
            src="/assets/zplay/aviator_wordmark.png"
            alt="Aviator"
            draggable={false}
            className="h-[24px] w-auto object-contain select-none"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[15px] font-bold text-white tabular-nums tracking-tight whitespace-nowrap mr-1">
            0.00 ETB
          </span>
          <button
            type="button"
            onClick={onOpenChat}
            aria-label="Open support chat"
            className="w-[30px] h-[30px] rounded-full bg-[#2a2c2f] hover:bg-[#35383c] text-[#e2e4e9] flex items-center justify-center cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
              <path d="M12 3C6.48 3 2 6.82 2 11.5c0 2.13.94 4.08 2.49 5.56L3.6 20.6a.6.6 0 0 0 .82.7l3.78-1.64A11.3 11.3 0 0 0 12 20c5.52 0 10-3.82 10-8.5S17.52 3 12 3Z" />
            </svg>
          </button>
          <span
            aria-hidden="true"
            className="w-[30px] h-[30px] rounded-full bg-[#2a2c2f] text-[#e2e4e9] flex items-center justify-center"
          >
            <Menu className="w-4 h-4" />
          </span>
        </div>
      </header>

      {/* Scrollable Static Body */}
      <div className="flex-1 min-h-0 overflow-y-auto z-scroll">
        <div className="max-w-lg mx-auto min-h-full px-2 pt-1.5 pb-0 flex flex-col gap-2">
          {/* Static History Multiplier Strip */}
          <div className="relative flex items-center gap-1.5 px-1 h-[30px] shrink-0">
            <div className="relative flex-1 min-w-0 overflow-hidden">
              <div className="flex items-center gap-2.5 leading-none whitespace-nowrap">
                {STATIC_HISTORY.map((item, idx) => (
                  <span
                    key={`${item.label}-${idx}`}
                    className={`text-[12.5px] font-bold tabular-nums leading-none shrink-0 ${item.colorClass}`}
                  >
                    {item.label}
                  </span>
                ))}
              </div>
              <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#0e0f10] via-[#0e0f10]/85 to-transparent" />
            </div>
            <span
              aria-hidden="true"
              className="h-[22px] px-2.5 rounded-full bg-[#222426] border border-[#3a3d42] text-[#9ca3af] inline-flex items-center justify-center shrink-0"
            >
              <MoreHorizontal className="w-4 h-4" />
            </span>
          </div>

          {/* Static Black Sunburst Stage */}
          <div className="relative rounded-[16px] overflow-hidden bg-black border border-[#242629] h-[218px] select-none shrink-0">
            {/* Static bottom-left sunburst rays (full-canvas coverage, matches video 10° period) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute"
              style={{
                width: '280vmax',
                height: '280vmax',
                left: '-140vmax',
                bottom: '-140vmax',
                background:
                  'repeating-conic-gradient(from 0deg at 50% 50%, #0d0d0f 0deg 5deg, #000000 5deg 10deg)',
              }}
            />

            {/* Static Parked Red Biplane (bottom-left) */}
            <AviatorOfficialPlane className="absolute left-1 bottom-1 w-[106px] h-auto z-10 rotate-[2deg]" />

            {/* Centered Static Lockup */}
            <div className="relative z-20 h-full flex flex-col items-center justify-center text-center px-3 pb-1">
              <div className="flex items-center gap-2.5">
                <UfcOfficialLogo />
                <span className="h-[38px] w-[1px] bg-white/45 rounded-full" />
                <div className="flex flex-col items-center leading-none gap-0.5">
                  <AviatorOfficialPlane className="w-[46px] h-auto -rotate-[4deg]" />
                  <img
                    src="/assets/zplay/aviator_wordmark.png"
                    alt="Aviator"
                    draggable={false}
                    className="h-[16px] w-auto object-contain select-none"
                  />
                </div>
              </div>

              <p className="mt-1 text-[11px] font-extrabold tracking-[0.06em] text-white uppercase leading-none">
                OFFICIAL PARTNERS
              </p>

              {/* Static Red Progress Bar (44%) */}
              <div className="w-[198px] h-[3px] rounded-full bg-[#3a3c40] overflow-hidden mt-1.5">
                <div className="h-full w-[44%] bg-[#df062c] rounded-full" />
              </div>

              {/* Static Olive-Green Badge Card */}
              <div className="mt-2 px-3.5 py-1.5 rounded-[10px] bg-gradient-to-b from-[#1e2912]/95 to-[#121909]/95 border border-[#5f9624] flex flex-col items-center gap-1 shadow-[0_6px_20px_rgba(0,0,0,0.65)]">
                <SpribeOfficialLogo />
                <span className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-[2.5px] rounded-full border border-[#6ca828] bg-[#121a08]/90 text-[10px] font-medium text-[#b5c4a8] leading-none">
                  Official Game
                  <span className="w-[15px] h-[15px] rounded-full bg-[#3ba60c] flex items-center justify-center text-white">
                    <Check className="w-2.5 h-2.5" strokeWidth={3} />
                  </span>
                </span>
                <span className="text-[9.5px] font-normal text-[#b7c0af] leading-none">
                  Since 2019
                </span>
              </div>
            </div>

            {/* Static Bottom-Right Players Pill */}
            <div className="absolute bottom-2 right-2 z-10 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/80 border border-white/15">
              <StaticAvatarCluster />
              <span className="text-[12.5px] font-bold text-white tabular-nums pr-0.5 leading-none">
                52
              </span>
            </div>
          </div>

          {/* Two Static Bet Panels */}
          <StaticBetCard />
          <StaticBetCard showMinusToggle />

          {/* Static All Bets Summary Card */}
          <section className="flex-1 rounded-t-[16px] bg-[#1b1c1d] p-2.5 space-y-2 border border-b-0 border-[#232528]/80">
            <div className="grid grid-cols-3 p-[2px] rounded-full bg-[#141516]">
              <span className="py-1.5 rounded-full bg-[#2c2d30] text-[12px] font-medium text-white text-center leading-none">
                All Bets
              </span>
              <span className="py-1.5 rounded-full text-[12px] font-medium text-[#8a8f98] text-center leading-none">
                Previous
              </span>
              <span className="py-1.5 rounded-full text-[12px] font-medium text-[#8a8f98] text-center leading-none">
                Top
              </span>
            </div>

            <div className="rounded-[12px] bg-[#141516]/65 px-3 pt-2.5 pb-2 space-y-1.5 border border-[#252629]">
              <div className="flex items-center justify-between">
                <StaticAvatarCluster />
                <p className="text-[19px] font-bold text-white tabular-nums leading-none">
                  0.00
                </p>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-[11.5px] font-semibold text-white tabular-nums leading-none">
                  52/52 <span className="text-[#8a8f98] font-normal">Bets</span>
                </p>
                <p className="text-[11px] text-[#8a8f98] leading-none">
                  Total win ETB
                </p>
              </div>
              <div className="h-[3px] rounded-full bg-[#2c2d30] overflow-hidden">
                <div className="h-full w-[42%] bg-[#4eaf11] rounded-full" />
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Pinned Lucky Jackpot Bottom Bar */}
      <footer className="h-[44px] px-3 bg-[#22232b] border-t border-white/10 flex items-center justify-between shrink-0">
        <LuckyJackpotPotIcon />
        <div className="text-center leading-tight">
          <span className="block text-[10px] text-white/60 font-medium">
            Lucky Jackpot
          </span>
          <span className="block text-[14px] font-bold text-white tabular-nums">
            2 034.10 <span className="text-[12px] font-semibold text-white/90">ETB</span>
          </span>
        </div>
        <div className="flex items-center gap-3 text-[#9ca3af] shrink-0" aria-hidden="true">
          <ChevronUp className="w-4 h-4" />
          <Bell className="w-4 h-4" />
        </div>
      </footer>
    </div>
  );
}
