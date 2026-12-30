import {
  Anchor,
  Check,
  Compass,
  Crown,
  Menu,
  MessageCircle,
  Minus,
  MinusSquare,
  MoreHorizontal,
  Plus,
  X,
} from 'lucide-react';

interface StaticAviatorScreenProps {
  onClose: () => void;
  onOpenChat: () => void;
}

const STATIC_HISTORY: Array<{ label: string; colorClass: string }> = [
  { label: '8.84x', colorClass: 'text-[#913ef8]' },
  { label: '11.80x', colorClass: 'text-[#c017b4]' },
  { label: '1.47x', colorClass: 'text-[#34b4ff]' },
  { label: '8.61x', colorClass: 'text-[#913ef8]' },
  { label: '1.18x', colorClass: 'text-[#34b4ff]' },
  { label: '4.32x', colorClass: 'text-[#913ef8]' },
  { label: '1.31x', colorClass: 'text-[#34b4ff]' },
  { label: '1.68x', colorClass: 'text-[#34b4ff]' },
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
    <svg viewBox="0 0 40 40" className="w-6 h-6 shrink-0" aria-hidden="true">
      {dots.map((d, i) => (
        <circle key={i} cx={d.cx} cy={d.cy} r={d.r} fill="#ffffff" fillOpacity={d.o} />
      ))}
    </svg>
  );
}

function UfcWordmark({ className = 'h-8 w-auto' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 34" className={className} aria-label="UFC">
      <text
        x="4"
        y="28"
        fill="#d1112e"
        fontFamily="'Arial Black', Impact, 'Inter', sans-serif"
        fontStyle="italic"
        fontWeight="900"
        fontSize="31"
        letterSpacing="-1.5"
      >
        UFC
      </text>
    </svg>
  );
}

function AviatorScriptWordmark({ className = 'h-7 w-auto' }: { className?: string }) {
  return (
    <svg viewBox="0 0 132 38" className={className} aria-label="Aviator">
      <text
        x="2"
        y="30"
        fill="#e50539"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontStyle="italic"
        fontWeight="700"
        fontSize="31"
        letterSpacing="-0.5"
      >
        Aviator
      </text>
    </svg>
  );
}

function StaticBetCard({ showMinusToggle }: { showMinusToggle?: boolean }) {
  return (
    <div className="rounded-[15px] bg-[#1b1c1d] p-2 space-y-1.5 border border-[#232528]/80">
      <div className="relative flex items-center justify-center">
        <div className="inline-flex p-[2px] rounded-full bg-[#141516]">
          <span className="px-8 py-1 rounded-full bg-[#2c2d30] text-[12px] font-medium text-white leading-none">
            Bet
          </span>
          <span className="px-8 py-1 rounded-full text-[12px] font-medium text-[#9ca3af] leading-none">
            Auto
          </span>
        </div>
        {showMinusToggle && (
          <span
            aria-hidden="true"
            className="absolute right-0 w-6 h-6 rounded-full bg-[#26282a] text-[#9ca3af] flex items-center justify-center"
          >
            <MinusSquare className="w-3.5 h-3.5" />
          </span>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.22fr)] gap-2 items-stretch">
        <div className="min-w-0 flex flex-col justify-between gap-1.5">
          <div className="h-[34px] rounded-full bg-[#0d0e0f] px-1.5 flex items-center justify-between border border-[#2a2b2d]">
            <span className="w-6 h-6 rounded-full bg-[#2c2d30] text-slate-200 flex items-center justify-center shrink-0">
              <Minus className="w-3.5 h-3.5" />
            </span>
            <span className="text-[15px] font-bold text-white tabular-nums">4.00</span>
            <span className="w-6 h-6 rounded-full bg-[#2c2d30] text-slate-200 flex items-center justify-center shrink-0">
              <Plus className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1">
            {PRESETS.map((amount) => (
              <span
                key={amount}
                className="h-[24px] rounded-full bg-[#141516] border border-[#232528] text-[12px] font-medium text-[#c0c4ca] tabular-nums flex items-center justify-center"
              >
                {amount}
              </span>
            ))}
          </div>
        </div>

        <div className="min-h-[88px] rounded-[16px] bg-[#28a909] border border-[#b2f1a2]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] text-white flex flex-col items-center justify-center select-none">
          <span className="text-[19px] font-medium leading-tight">Bet</span>
          <span className="text-[20px] font-semibold tabular-nums leading-tight mt-0.5">
            4.00 <span className="text-[15px] font-normal">ETB</span>
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Pure code-rendered static Aviator screen matching the user's screenshot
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
      {/* Top Black Title Bar */}
      <header className="h-[46px] px-4 bg-black flex items-center justify-between shrink-0">
        <span className="text-[17px] font-bold tracking-tight text-white lowercase">
          aviator
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Aviator"
          className="w-9 h-9 rounded-full bg-[#1a1a1a] hover:bg-[#262626] text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-4.5 h-4.5" strokeWidth={2.2} />
        </button>
      </header>

      {/* Secondary Game Header */}
      <div className="h-[42px] px-3 bg-[#1b1c1d] border-t border-b border-[#252628] flex items-center justify-between shrink-0">
        <AviatorScriptWordmark className="h-7 w-auto shrink-0" />
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-[15px] font-bold tabular-nums whitespace-nowrap">
            <span className="text-[#28a909]">4.20</span>{' '}
            <span className="text-[13px] font-semibold text-[#9ca3af]">ETB</span>
          </span>
          <span className="text-[#9ca3af] flex items-center justify-center" aria-hidden="true">
            <Menu className="w-5 h-5" />
          </span>
          <button
            type="button"
            onClick={onOpenChat}
            aria-label="Open support chat"
            className="text-[#9ca3af] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <MessageCircle className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Scrollable Static Body */}
      <div className="flex-1 overflow-y-auto z-scroll">
        <div className="max-w-lg mx-auto px-2 py-2 space-y-2">
          {/* Static History Multiplier Strip */}
          <div className="relative flex items-center gap-2 px-1 h-[28px]">
            <div className="relative flex-1 min-w-0 overflow-hidden">
              <div className="flex items-center gap-3 leading-none whitespace-nowrap">
                {STATIC_HISTORY.map((item, idx) => (
                  <span
                    key={`${item.label}-${idx}`}
                    className={`text-[13px] font-bold tabular-nums leading-none shrink-0 ${item.colorClass}`}
                  >
                    {item.label}
                  </span>
                ))}
              </div>
              <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#0e0f10] via-[#0e0f10]/85 to-transparent" />
            </div>
            <span
              aria-hidden="true"
              className="h-6 px-2.5 rounded-full bg-[#222426] border border-[#3a3d42] text-slate-300 inline-flex items-center justify-center shrink-0"
            >
              <MoreHorizontal className="w-4 h-4" />
            </span>
          </div>

          {/* Static Black Sunburst Stage */}
          <div className="relative rounded-[16px] overflow-hidden bg-black border border-[#242629] h-[238px] select-none">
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
              className="pointer-events-none absolute left-2 bottom-2 w-[88px] h-auto z-10 rotate-[4deg]"
            />

            {/* Centered Static Lockup */}
            <div className="relative z-20 h-full flex flex-col items-center justify-center text-center px-3 pb-2">
              <div className="flex items-center gap-2.5">
                <UfcWordmark className="h-8 w-auto" />
                <span className="h-11 w-[1.5px] bg-white/40 rounded-full" />
                <div className="flex flex-col items-center leading-none gap-0.5">
                  <img
                    src="/assets/zplay/aviator_plane.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="w-[48px] h-auto"
                  />
                  <AviatorScriptWordmark className="h-[22px] w-auto" />
                </div>
              </div>

              <p className="mt-1 text-[12px] font-extrabold tracking-[0.14em] text-white uppercase leading-none">
                OFFICIAL PARTNERS
              </p>

              {/* Static Red Progress Bar */}
              <div className="w-[224px] h-[4.5px] rounded-full bg-[#3a3c40] overflow-hidden mt-2">
                <div className="h-full w-[78%] bg-[#df062c] rounded-full" />
              </div>

              {/* Static Olive-Green Badge Card */}
              <div className="mt-2.5 px-4 py-2 rounded-[11px] bg-gradient-to-b from-[#1a260d]/95 to-[#0f1607]/95 border border-[#619426] flex flex-col items-center gap-1.5 shadow-[0_6px_22px_rgba(0,0,0,0.65)]">
                <div className="flex items-center gap-2">
                  <SpribeStaticSphere />
                  <span className="text-[18px] font-extrabold tracking-[0.06em] text-white leading-none">
                    SPRIBE
                  </span>
                </div>
                <span className="inline-flex items-center gap-2 pl-3 pr-1 py-1 rounded-full border border-[#629e21] bg-black/55 text-[11px] font-semibold text-white leading-none">
                  Official Game
                  <span className="w-4 h-4 rounded-full bg-[#28a909] flex items-center justify-center text-white">
                    <Check className="w-2.5 h-2.5" strokeWidth={3.2} />
                  </span>
                </span>
                <span className="text-[10.5px] text-white/85 leading-none">
                  Since 2019
                </span>
              </div>
            </div>

            {/* Static Bottom-Right Players Pill */}
            <div className="absolute bottom-2.5 right-2.5 z-10 flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/80 border border-white/15">
              <div className="flex -space-x-2 shrink-0">
                <span className="w-6 h-6 rounded-full border-[1.5px] border-white/75 bg-gradient-to-br from-slate-500 to-slate-800 flex items-center justify-center text-white">
                  <Compass className="w-3 h-3" strokeWidth={2.3} />
                </span>
                <span className="w-6 h-6 rounded-full border-[1.5px] border-white/75 bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-white">
                  <Crown className="w-3 h-3" strokeWidth={2.3} />
                </span>
                <span className="w-6 h-6 rounded-full border-[1.5px] border-white/75 bg-gradient-to-br from-emerald-400 to-teal-700 flex items-center justify-center text-white">
                  <Anchor className="w-3 h-3" strokeWidth={2.3} />
                </span>
              </div>
              <span className="text-[13px] font-bold text-white tabular-nums pr-0.5 leading-none">
                87
              </span>
            </div>
          </div>

          {/* Two Static Bet Panels */}
          <StaticBetCard />
          <StaticBetCard showMinusToggle />

          {/* Static All Bets Summary Card */}
          <section className="rounded-[16px] bg-[#1b1c1d] p-2.5 space-y-2.5 border border-[#232528]/80">
            <div className="grid grid-cols-3 p-[3px] rounded-full bg-[#141516]">
              <span className="py-1.5 rounded-full bg-[#2c2d30] text-[12px] font-medium text-white text-center leading-none">
                All Bets
              </span>
              <span className="py-1.5 rounded-full text-[12px] font-medium text-[#9ca3af] text-center leading-none">
                Previous
              </span>
              <span className="py-1.5 rounded-full text-[12px] font-medium text-[#9ca3af] text-center leading-none">
                Top
              </span>
            </div>

            <div className="rounded-[12px] bg-[#141516]/65 px-3 pt-2.5 pb-2 space-y-2 border border-[#252629]">
              <div className="flex items-end justify-between">
                <p className="text-[12px] font-semibold text-white tabular-nums leading-none">
                  128/128 <span className="text-[#9ca3af] font-normal">Bets</span>
                </p>
                <div className="text-right tabular-nums leading-tight">
                  <p className="text-[20px] font-bold text-white">0.00</p>
                  <p className="text-[11px] text-[#9ca3af]">Total win ETB</p>
                </div>
              </div>
              <div className="h-[3px] rounded-full bg-[#2c2d30] overflow-hidden">
                <div className="h-full w-[52%] bg-[#4eaf11] rounded-full" />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
