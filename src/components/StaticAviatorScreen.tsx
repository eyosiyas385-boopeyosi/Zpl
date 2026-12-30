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

const DOT_MATRIX_S = [
  '0001111000',
  '0011111100',
  '0111001100',
  '0111000000',
  '0011110000',
  '0000111100',
  '0000001110',
  '0110001110',
  '0011111100',
  '0001111000',
];

function PurpleWheelIcon() {
  return (
    <svg viewBox="0 0 36 36" className="w-[30px] h-[30px] shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="aviatorWheelGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="55%" stopColor="#7e22ce" />
          <stop offset="100%" stopColor="#581c87" />
        </linearGradient>
      </defs>
      <circle cx="18" cy="18" r="17" fill="url(#aviatorWheelGrad)" />
      <circle
        cx="18"
        cy="18"
        r="12.5"
        fill="none"
        stroke="#f3e8ff"
        strokeWidth="4.2"
        strokeDasharray="4.9 4.9"
        opacity="0.92"
      />
      <circle cx="18" cy="18" r="8.2" fill="#f8fafc" />
      <path
        d="M15.2 15.2 L20.8 20.8 M20.8 15.2 L15.2 20.8"
        stroke="#7e22ce"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SpribeStaticSphere() {
  const dots: Array<{ cx: number; cy: number; r: number; o: number }> = [];
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 10; col++) {
      const dx = col - 4.5;
      const dy = row - 4.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 4.75) {
        const active = DOT_MATRIX_S[row][col] === '1';
        dots.push({
          cx: 6 + col * 3.2,
          cy: 6 + row * 3.2,
          r: active ? 1.45 : Math.max(0.55, 0.95 - dist * 0.1),
          o: active ? 1 : Math.max(0.18, 0.42 - dist * 0.05),
        });
      }
    }
  }
  return (
    <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
      {dots.map((d, i) => (
        <circle key={i} cx={d.cx} cy={d.cy} r={d.r} fill="#ffffff" fillOpacity={d.o} />
      ))}
    </svg>
  );
}

function UfcGeometricWordmark() {
  return (
    <svg viewBox="0 0 92 32" className="h-[31px] w-auto shrink-0" aria-label="UFC">
      <g transform="translate(11, 2) skewX(-14)" fill="#d1112e">
        <path d="M0 0 H7 V20.2 C7 21.8 8.2 22.4 11.6 22.4 C15 22.4 16.2 21.8 16.2 20.2 V0 H23.2 V20.8 C23.2 25.8 19.4 28 11.6 28 C3.8 28 0 25.8 0 20.8 Z" />
        <path d="M28 0 H50.5 L48.8 5.6 H35 V11.2 H46.8 L45.2 16.5 H35 V28 H28 Z" />
        <path d="M76 6.8 L73.5 1.8 C71 0.5 68.2 0 64.5 0 C56.6 0 53 4.6 53 14 C53 23.4 56.6 28 64.5 28 C68.4 28 71.6 27.2 74 25.8 L76 20.5 C73.2 22 70.2 22.4 65 22.4 C61.2 22.4 59.8 20.4 59.8 14 C59.8 7.6 61.2 5.6 65 5.6 C69.8 5.6 72.8 6 76 6.8 Z" />
      </g>
    </svg>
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
          <div className="relative rounded-[16px] overflow-hidden bg-black border border-[#242629] h-[222px] select-none shrink-0">
            {/* Static bottom-left sunburst rays */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-[260%] h-[260%] left-[-130%] bottom-[-130%]"
              style={{
                background:
                  'repeating-conic-gradient(from 0deg at 50% 50%, #101113 0deg 6deg, #000000 6deg 12deg)',
              }}
            />

            {/* Static Parked Red Biplane (bottom-left) */}
            <img
              src="/assets/zplay/aviator_plane.png"
              alt="Aviator aircraft"
              draggable={false}
              className="pointer-events-none absolute left-2 bottom-2 w-[90px] h-auto z-10 rotate-[3deg]"
            />

            {/* Centered Static Lockup */}
            <div className="relative z-20 h-full flex flex-col items-center justify-center text-center px-3 pb-1">
              <div className="flex items-center gap-3.5">
                <UfcGeometricWordmark />
                <span className="h-[44px] w-[1px] bg-white/45 rounded-full" />
                <div className="flex flex-col items-center leading-none gap-0.5">
                  <img
                    src="/assets/zplay/aviator_plane.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="w-[50px] h-auto -rotate-[4deg]"
                  />
                  <img
                    src="/assets/zplay/aviator_wordmark.png"
                    alt="Aviator"
                    draggable={false}
                    className="h-[19px] w-auto object-contain select-none"
                  />
                </div>
              </div>

              <p className="mt-1.5 text-[12.5px] font-extrabold tracking-[0.07em] text-white uppercase leading-none">
                OFFICIAL PARTNERS
              </p>

              {/* Static Red Progress Bar (44%) */}
              <div className="w-[228px] h-[3.5px] rounded-full bg-[#3a3c40] overflow-hidden mt-2">
                <div className="h-full w-[44%] bg-[#df062c] rounded-full" />
              </div>

              {/* Static Olive-Green Badge Card */}
              <div className="mt-2 px-3.5 py-2 rounded-[10px] bg-gradient-to-b from-[#1e2b10]/95 to-[#101607]/95 border border-[#619426] flex flex-col items-center gap-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.65)]">
                <div className="flex items-center gap-2">
                  <SpribeStaticSphere />
                  <span className="text-[17px] font-extrabold tracking-[0.05em] text-white leading-none">
                    SPRIBE
                  </span>
                </div>
                <span className="inline-flex items-center gap-2 pl-2.5 pr-1 py-0.5 rounded-full border border-[#629e21] bg-black/50 text-[10.5px] font-semibold text-[#eaf5d8] leading-none">
                  Official Game
                  <span className="w-4 h-4 rounded-full bg-[#28a909] flex items-center justify-center text-white">
                    <Check className="w-2.5 h-2.5" strokeWidth={3} />
                  </span>
                </span>
                <span className="text-[10px] text-white/85 leading-none">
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
