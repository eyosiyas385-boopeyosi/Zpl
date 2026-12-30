import { Headphones, Send, ChevronRight, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';

interface FooterSupportProps {
  onOpenSupport: () => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenHowTo: (type: 'deposit' | 'withdraw') => void;
  onNotify: (msg: string) => void;
}

export function FooterSupport({
  onOpenSupport,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenHowTo,
  onNotify,
}: FooterSupportProps) {
  return (
    <footer className="mt-8 pb-6 space-y-4 w-full">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between gap-3.5">
          {/* Green Need Help card */}
          <div className="rounded-2xl bg-gradient-to-r from-[#26be55] to-[#1fa647] p-4 flex items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-[#0c1d18] flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5 text-[#27b952]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0c2618]">
                  Need Help?
                </p>
                <p className="text-base sm:text-lg font-bold text-[#07190f] leading-tight truncate">
                  Chat with Support
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenSupport}
              className="h-10 px-4 rounded-xl bg-[#091522] hover:bg-[#0f2236] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1 shrink-0 transition cursor-pointer"
            >
              <span>Chat now</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Telegram Channel & Bot row */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNotify('Opening Zplay official Telegram channel (@zplay_channel)')}
              className="rounded-2xl bg-[#162231] hover:bg-[#1c2b3e] border border-[#233346] p-3.5 flex items-center gap-3 text-left transition cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-[#1a8cd8] flex items-center justify-center shrink-0">
                <Send className="w-4 h-4 text-white -translate-x-px translate-y-px" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white leading-tight truncate">Channel</p>
                <p className="text-[11px] text-slate-400 truncate">News & promos</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNotify('Opening Zplay Telegram Bot (@zplay_et_bot)')}
              className="rounded-2xl bg-[#162231] hover:bg-[#1c2b3e] border border-[#233346] p-3.5 flex items-center gap-3 text-left transition cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-[#1a8cd8] flex items-center justify-center shrink-0">
                <Send className="w-4 h-4 text-white -translate-x-px translate-y-px" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white leading-tight truncate">Bot</p>
                <p className="text-[11px] text-slate-400 truncate">Deposit in chat</p>
              </div>
            </button>
          </div>
        </div>

        {/* Fast & secure payments card */}
        <div className="lg:col-span-6 rounded-2xl bg-[#14202e] border border-[#213144] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <span className="w-2 h-2 rounded-full bg-[#27b952]" />
            <span>Fast & secure payments</span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenHowTo('deposit');
                }}
                className="absolute -top-3.5 right-2 z-10 h-6 px-2.5 rounded-full bg-[#facc15] hover:bg-[#fde047] text-[#111827] text-[11px] font-bold inline-flex items-center gap-1 shadow transition cursor-pointer"
              >
                <span className="w-3.5 h-3.5 rounded-full bg-[#111827] text-[#facc15] flex items-center justify-center text-[9px] font-extrabold">
                  ?
                </span>
                How to
              </button>
              <button
                type="button"
                onClick={onOpenDeposit}
                className="w-full h-12 rounded-xl bg-[#27b952] hover:bg-[#21a347] text-[#051a0c] font-bold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <ArrowDownToLine className="w-4 h-4" />
                <span>Deposit</span>
              </button>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenHowTo('withdraw');
                }}
                className="absolute -top-3.5 right-2 z-10 h-6 px-2.5 rounded-full bg-[#facc15] hover:bg-[#fde047] text-[#111827] text-[11px] font-bold inline-flex items-center gap-1 shadow transition cursor-pointer"
              >
                <span className="w-3.5 h-3.5 rounded-full bg-[#111827] text-[#facc15] flex items-center justify-center text-[9px] font-extrabold">
                  ?
                </span>
                How to
              </button>
              <button
                type="button"
                onClick={onOpenWithdraw}
                className="w-full h-12 rounded-xl bg-[#e8eef5] hover:bg-white text-[#0b121c] font-bold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <ArrowUpFromLine className="w-4 h-4" />
                <span>Withdraw</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Responsible gaming disclaimer */}
      <div className="flex items-center gap-3 px-1 pt-1">
        <span className="w-9 h-9 rounded-full border-2 border-[#e03e3e] text-[#ff5a5a] text-xs font-extrabold flex items-center justify-center shrink-0">
          21+
        </span>
        <p className="text-xs text-slate-400 leading-relaxed">
          Play responsibly. Betting can be addictive — set deposit limits, take cooling-off breaks, or self-exclude in Account Settings.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-xs font-medium text-slate-300">
        <button
          type="button"
          onClick={() => onNotify('Responsible Gambling: Configure limits or self-exclusion inside Account > Responsible Gambling.')}
          className="hover:text-[#27b952] transition cursor-pointer"
        >
          Responsible gaming
        </button>
        <button
          type="button"
          onClick={() => onNotify('Terms & Conditions: Players must be 21+ and verify identity prior to live payouts.')}
          className="hover:text-[#27b952] transition cursor-pointer"
        >
          Terms
        </button>
        <button
          type="button"
          onClick={() => onNotify('Privacy Policy: Passwords are salted & hashed server-side. Sessions stay in memory.')}
          className="hover:text-[#27b952] transition cursor-pointer"
        >
          Privacy
        </button>
      </div>

      <p className="px-1 text-[11px] text-slate-500">
        © 2026 Zplay. Demo/sandbox integrations are clearly labeled until licensed operator & payment credentials are connected.
      </p>
    </footer>
  );
}
