import { useCallback, useEffect, useRef, useState } from 'react';
import { X, ThumbsUp, Star, ArrowLeftRight } from 'lucide-react';
import type { GameItem } from '../utils/betting';

interface GamePreviewModalProps {
  game: GameItem;
  isFavorite: boolean;
  onToggleFavorite: (gameId: string) => void;
  onClose: () => void;
  onPlayNow: (game: GameItem) => void;
}

export function GamePreviewModal({
  game,
  isFavorite,
  onToggleFavorite,
  onClose,
  onPlayNow,
}: GamePreviewModalProps) {
  const baseLikes = game.id === 'aviator' ? 11024 : game.id === 'jetx' ? 8941 : game.id === 'maestro' ? 5412 : 3280;
  const [liked, setLiked] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (game.isCrash) {
      [
        '/assets/zplay/aviator_wordmark.png',
        '/assets/aistudio/career_ce1aed6d.png',
        '/assets/aistudio/images__2__1c15e2c6.jpeg',
        '/assets/aviator-plane-cutout.png',
        '/assets/aviator-plane-body.png',
        '/assets/aviator-plane-prop.png',
      ].forEach((src) => {
        const img = new Image();
        img.src = src;
      });
    }
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, [game.isCrash]);

  const handleClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      onClose();
    }, 220);
  }, [closing, onClose]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${game.title} details`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      {/* Independent fading backdrop so the sliding sheet stays solid opaque */}
      <div
        aria-hidden="true"
        onClick={handleClose}
        className={`absolute inset-0 bg-black/70 backdrop-blur-[2px] ${
          closing ? 'animate-backdrop-fade-out' : 'animate-backdrop-fade-in'
        }`}
      />
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative z-10 w-full max-w-md rounded-t-[20px] sm:rounded-2xl bg-[#141d2b] border-t border-x sm:border border-[#243447] overflow-hidden shadow-2xl pb-safe ${
          closing ? 'animate-sheet-slide-down' : 'animate-sheet-slide-up'
        }`}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <span className="w-11 h-1 rounded-full bg-white/30" />
        </div>
        {/* Modal Header */}
        <div className="px-4 py-2.5 flex items-center justify-between">
          <h2 className="text-[17px] font-extrabold text-white tracking-tight truncate">
            {game.title}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close game preview"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-4 pb-4 pt-1 space-y-3.5">
          {/* Artwork Card */}
          <div className="rounded-xl overflow-hidden border border-white/10 bg-[#1a1f24] aspect-[3/2]">
            <img
              src={game.image}
              alt={game.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
          </div>

          {/* Likes & Favorite Row */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setLiked((v) => !v)}
              className={`h-11 rounded-xl border flex items-center justify-center gap-2 text-sm font-bold transition cursor-pointer tabular-nums ${
                liked
                  ? 'bg-[#27b952]/15 border-[#27b952] text-[#27b952]'
                  : 'bg-[#1f2b3c] border-[#2b3b50] text-white hover:bg-[#273549]'
              }`}
            >
              <ThumbsUp className="w-4 h-4" fill={liked ? 'currentColor' : 'none'} />
              <span>{baseLikes + (liked ? 1 : 0)}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(game.id)}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              className={`h-11 rounded-xl border flex items-center justify-center gap-2 text-sm font-bold transition cursor-pointer ${
                isFavorite
                  ? 'bg-[#f5b800]/15 border-[#f5b800] text-[#f5b800]'
                  : 'bg-[#1f2b3c] border-[#2b3b50] text-white hover:bg-[#273549]'
              }`}
            >
              <Star className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Min Stake Range Row */}
          <div className="h-11 px-3.5 rounded-xl bg-[#1f2b3c] border border-[#2b3b50] flex items-center justify-between text-xs sm:text-sm">
            <span className="inline-flex items-center gap-2 text-slate-300 font-medium">
              <ArrowLeftRight className="w-4 h-4 text-slate-400" />
              Min Stake Range
            </span>
            <span className="font-extrabold text-white tabular-nums">
              {game.limit ?? '4 - 4K ETB'}
            </span>
          </div>

          {/* Bright Green Play Now CTA */}
          <button
            type="button"
            onClick={() => onPlayNow(game)}
            className="w-full h-12 rounded-xl bg-[#27d466] hover:bg-[#22be5b] active:scale-[0.98] text-white text-[15px] font-extrabold shadow-lg transition cursor-pointer"
          >
            Play Now
          </button>
        </div>
      </div>
    </div>
  );
}
