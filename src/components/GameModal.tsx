import { useState } from 'react';
import { X, Sparkles, RotateCw } from 'lucide-react';
import type { GameItem } from '../utils/betting';
import { formatEtb } from '../utils/betting';
import { apiRequest, type PublicUser } from '../lib/api';

interface GameModalProps {
  game: GameItem;
  balance: number;
  isLoggedIn: boolean;
  onClose: () => void;
  onUserUpdated: (user: PublicUser) => void;
  onRequireLogin: () => void;
}

export function GameModal({
  game,
  balance,
  isLoggedIn,
  onClose,
  onUserUpdated,
  onRequireLogin,
}: GameModalProps) {
  const [betAmount, setBetAmount] = useState('50');
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [reels, setReels] = useState(['7️⃣', '⭐', '7️⃣']);
  const [spinning, setSpinning] = useState(false);

  const numericBet = Math.max(2, parseFloat(betAmount) || 50);

  const handleSpinSlot = async () => {
    if (!isLoggedIn) {
      onRequireLogin();
      return;
    }
    if (numericBet > balance) {
      setLastResult('Insufficient available balance — add Demo ETB in Deposit first.');
      return;
    }
    setSpinning(true);
    setLastResult(null);
    const spinSymbols = ['🍒', '🍋', '🔔', '7️⃣', '⭐', '💎'];
    const animId = window.setInterval(() => {
      setReels([
        spinSymbols[Math.floor(Math.random() * spinSymbols.length)],
        spinSymbols[Math.floor(Math.random() * spinSymbols.length)],
        spinSymbols[Math.floor(Math.random() * spinSymbols.length)],
      ]);
    }, 80);

    try {
      const res = await apiRequest<{
        reels: string[];
        multiplier: number;
        payout: number;
        demoMode: boolean;
        user: PublicUser;
      }>(`/api/games/${encodeURIComponent(game.id)}/spin`, {
        method: 'POST',
        body: { stake: numericBet },
      });
      await new Promise((r) => window.setTimeout(r, 380));
      window.clearInterval(animId);
      setReels(res.reels);
      onUserUpdated(res.user);
      if (res.payout > 0) {
        setLastResult(`Win (${res.multiplier}x)! +${formatEtb(res.payout)} ETB (DEMO)`);
      } else {
        setLastResult(`No match (-${formatEtb(numericBet, 0)} ETB). Try again!`);
      }
    } catch (err) {
      window.clearInterval(animId);
      setLastResult(err instanceof Error ? err.message : 'Spin failed.');
    } finally {
      setSpinning(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={game.title}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-[#101824] border border-[#24364a] overflow-hidden shadow-2xl"
      >
        <div className="px-4 py-3 bg-[#172334] border-b border-[#25364a] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
                {game.title}
              </h3>
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase shrink-0">
                DEMO
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {game.provider} · Server-side RNG demo
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-xs font-extrabold text-[#27b952] tabular-nums">
              {formatEtb(balance)} ETB
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close game"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-4">
          <div className="rounded-2xl bg-[radial-gradient(circle_at_50%_0%,#2f1e4f,#0b121c)] border border-[#3a2d61] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1 font-bold text-[#f5b800]">
                <Sparkles className="w-3.5 h-3.5" /> 3× 7️⃣ = 12x · 3× = 6x · Pair = 1.6x
              </span>
              <img
                src={game.image}
                alt={game.title}
                referrerPolicy="no-referrer"
                className="w-12 h-8 rounded object-cover border border-white/15 shrink-0"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              {reels.map((sym, idx) => (
                <div
                  key={idx}
                  className={`h-24 rounded-xl bg-[#101824] border-2 border-[#f5b800]/50 flex items-center justify-center text-5xl shadow-inner ${
                    spinning ? 'animate-pulse' : ''
                  }`}
                >
                  {sym}
                </div>
              ))}
            </div>
          </div>

          {lastResult && (
            <p className="rounded-xl bg-[#172536] border border-[#2a3f57] px-3 py-2 text-center text-xs font-bold text-white">
              {lastResult}
            </p>
          )}

          <div className="grid grid-cols-12 gap-2.5 items-center">
            <div className="col-span-5 space-y-1">
              <label htmlFor="game-bet" className="text-[10px] font-semibold text-slate-400 uppercase">
                Bet (ETB)
              </label>
              <input
                id="game-bet"
                type="number"
                min="2"
                max="10000"
                disabled={spinning}
                value={betAmount}
                onChange={(e) => setBetAmount(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#0b121c] border border-[#2a3f57] text-sm font-extrabold text-white tabular-nums focus:border-[#27b952] focus:outline-none"
              />
            </div>

            <div className="col-span-7 pt-4">
              <button
                type="button"
                disabled={spinning}
                onClick={() => void handleSpinSlot()}
                className="w-full h-11 rounded-xl bg-[#27b952] hover:bg-[#22a648] disabled:opacity-60 text-white text-sm font-black inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <RotateCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
                {isLoggedIn ? (spinning ? 'Spinning...' : 'Spin (Demo)') : 'Login to Spin'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
