import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MessageCircle,
  Volume2,
  VolumeX,
  Plus,
  Minus,
  Menu,
  MoreHorizontal,
  Check,
  ChevronUp,
  Bell,
  Trophy,
  History,
  MinusSquare,
  PlusSquare,
  Crown,
  ArrowLeft,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { GameItem } from '../utils/betting';
import { formatEtb, formatSpacedEtb } from '../utils/betting';
import {
  apiRequest,
  makeIdempotencyKey,
  type AviatorStateResponse,
  type PublicUser,
} from '../lib/api';
import {
  AVIATOR_INTRO_TOTAL_MS,
  calculateCashout,
  computeFlightCoords,
  countJoinedDuringWait,
  generateSimulatedBets,
  getInitialHistory,
  multiplierAtElapsedMs,
  resolveAviatorIntroStep,
  resolveSimulatedCashouts,
  type SimulatedBet,
} from '../utils/aviatorEngine';
import { aviatorSound } from '../utils/aviatorSound';

interface AviatorGameViewProps {
  game: GameItem;
  balance: number;
  isLoggedIn: boolean;
  mode?: 'demo' | 'provider';
  onClose: () => void;
  onUserUpdated?: (user: PublicUser) => void;
  onRequireLogin?: () => void;
  onGrantDemoFunds: () => Promise<void> | void;
  onOpenChat: () => void;
}

type RoundPhase = 'waiting' | 'flying' | 'crashed';
type BetsTab = 'all' | 'previous' | 'top';
type InGamePanelTab = 'jackpot' | 'tournaments' | 'notifications';

interface InGameNotification {
  id: string;
  title: string;
  body: string;
  age: string;
  unread: boolean;
}

interface BetPanelState {
  amount: number;
  mode: 'bet' | 'auto';
  autoBet: boolean;
  autoCashoutEnabled: boolean;
  autoCashoutTarget: number;
  queuedForNext: boolean;
  activeStake: number | null;
  cashedOutAt: number | null;
  lastWin: number | null;
}

const PRESET_AMOUNTS = [16, 40, 80, 400];
const WAITING_DURATION_MS = 5000;
const CRASHED_HOLD_MS = 2500;
const FLY_OFF_DURATION_MS = 420;
const CUSTOM_AVIATOR_IFRAME_URL =
  (import.meta.env.VITE_AVIATOR_GAME_URL as string | undefined)?.trim() || '';

/** Authentic SPRIBE Aviator multiplier text colors. */
function getRealMultiplierColor(val: number): string {
  if (val >= 10) return 'text-[#c017b4]';
  if (val >= 2) return 'text-[#913ef8]';
  return 'text-[#34b4ff]';
}

/** Global SVG color-key filters for the user's official SPRIBE, UFC, and Aviator logos. */
function LiveLogoFilterDefs() {
  return (
    <svg className="sr-only w-0 h-0" aria-hidden="true">
      <defs>
        <filter id="liveSpribeWhiteInk" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -0.45 -0.45 -0.45 1.15 0"
          />
        </filter>
        <filter id="liveUfcRedInk" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0.96 0 0 0 0  0 0.22 0 0 0  0 0 0.22 0 0  1.6 -1.9 0 0 -0.12"
          />
        </filter>
      </defs>
    </svg>
  );
}

/** Crisp dotted-matrix sphere emblem (retained for JetX fallback). */
function SpribeDotSphere({ className = 'w-11 h-11' }: { className?: string }) {
  const dots = useMemo(() => {
    const out: Array<{ cx: number; cy: number; r: number; o: number }> = [];
    const zRows = [
      '0000000000',
      '0111111110',
      '0111111110',
      '0000011100',
      '0000111000',
      '0001110000',
      '0011100000',
      '0111111110',
      '0111111110',
      '0000000000',
    ];
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 10; col++) {
        const dx = col - 4.5;
        const dy = row - 4.5;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= 4.75) {
          const isZ = zRows[row][col] === '1';
          out.push({
            cx: 8 + col * 3.8,
            cy: 8 + row * 3.8,
            r: isZ ? 1.75 : Math.max(0.65, 1.15 - dist * 0.13),
            o: isZ ? 1 : Math.max(0.18, 0.45 - dist * 0.06),
          });
        }
      }
    }
    return out;
  }, []);

  return (
    <svg viewBox="0 0 50 50" className={className} aria-hidden="true">
      {dots.map((d, i) => (
        <circle key={i} cx={d.cx} cy={d.cy} r={d.r} fill="#ffffff" opacity={d.o} />
      ))}
    </svg>
  );
}

function SpribeOfficialLogo({ variant = 'card' }: { variant?: 'card' | 'splash' }) {
  const wrapperClass =
    variant === 'splash'
      ? 'w-[172px] h-[52px] overflow-hidden flex items-center justify-center shrink-0'
      : 'w-[88px] h-[25px] sm:w-[104px] sm:h-[30px] overflow-hidden flex items-center justify-center shrink-0';
  const imgClass =
    variant === 'splash'
      ? 'h-[132px] w-auto max-w-none select-none pointer-events-none'
      : 'h-[66px] sm:h-[80px] w-auto max-w-none select-none pointer-events-none';
  return (
    <div className={wrapperClass}>
      <img
        src="/assets/aistudio/career_ce1aed6d.png"
        alt="SPRIBE"
        draggable={false}
        style={{ filter: 'url(#liveSpribeWhiteInk)' }}
        className={imgClass}
      />
    </div>
  );
}

function UfcOfficialLogo() {
  return (
    <div className="w-[74px] sm:w-[96px] h-[24px] sm:h-[32px] overflow-hidden flex items-center justify-center shrink-0">
      <img
        src="/assets/aistudio/images__2__1c15e2c6.jpeg"
        alt="UFC"
        draggable={false}
        style={{ filter: 'url(#liveUfcRedInk)' }}
        className="h-[40px] sm:h-[52px] w-auto max-w-none select-none pointer-events-none"
      />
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

/** Aviator script wordmark from user's uploaded artwork. */
function AviatorWordmark({
  color = '#e50539',
  className = 'h-7 w-auto',
  label = 'Aviator',
}: {
  color?: string;
  className?: string;
  label?: string;
}) {
  if (label !== 'Aviator') {
    return (
      <span
        className="text-xl sm:text-2xl font-black italic tracking-tight leading-none"
        style={{ color }}
      >
        {label}
      </span>
    );
  }
  return (
    <img
      src="/assets/zplay/aviator_wordmark.png"
      alt="Aviator"
      draggable={false}
      className={`${className} object-contain select-none`}
    />
  );
}

/** Glossy violet-lavender sphere badge matching the real Aviator top-left More Games icon. */
function PurpleMoreGamesIcon({ className = 'w-[30px] h-[30px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={`${className} shrink-0`} aria-hidden="true">
      <defs>
        <radialGradient id="liveOrbBase" cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#efe9ff" />
          <stop offset="32%" stopColor="#c4b5fd" />
          <stop offset="68%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#5b21b6" />
        </radialGradient>
        <linearGradient id="liveOrbSlice" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <circle cx="18" cy="18" r="17" fill="url(#liveOrbBase)" />
      <path
        d="M18 1.5 A16.5 16.5 0 0 1 33.5 14 L18 18 Z"
        fill="url(#liveOrbSlice)"
        opacity="0.28"
      />
      <path
        d="M2.5 22 A16.5 16.5 0 0 0 18 34.5 L18 18 Z"
        fill="#4c1d95"
        opacity="0.22"
      />
      <path
        d="M8.5 10.5 A12 12 0 0 1 25 8.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.6"
        strokeOpacity="0.48"
        strokeLinecap="round"
      />
      <circle cx="18" cy="18" r="16.4" fill="none" stroke="#ddd6fe" strokeOpacity="0.45" strokeWidth="1" />
    </svg>
  );
}

/**
 * Transparent sprite cutout from the user's uploaded Aviator image,
 * with live propeller shimmer & soft crimson glow during active flight.
 */
function RealAviatorPlane({
  className = '',
  accent = '#e50539',
  propellerPhase = 0,
}: {
  className?: string;
  accent?: string;
  propellerPhase?: number;
}) {
  if (accent !== '#e50539') {
    const bladeScale = 0.55 + Math.abs(Math.sin(propellerPhase * 0.25)) * 0.55;
    return (
      <svg viewBox="0 0 160 88" className={className} aria-hidden="true">
        <path
          d="M22 50 C44 43, 86 30, 118 33 C130 34, 136 40, 134 47 C131 55, 108 61, 78 63 C50 64, 28 60, 22 50 Z"
          fill="#061d2e"
          stroke={accent}
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
        <g transform={`translate(133 43) rotate(-14) scale(1 ${bladeScale.toFixed(2)})`}>
          <ellipse cx="0" cy="0" rx="2.8" ry="26" fill={accent} fillOpacity="0.85" />
        </g>
        <circle cx="133" cy="43" r="4.5" fill="#041522" stroke={accent} strokeWidth="2.6" />
      </svg>
    );
  }

  if (propellerPhase <= 0) {
    return (
      <span className={`relative inline-block select-none ${className}`}>
        <img
          src="/assets/aviator-plane-cutout.png"
          alt="Aviator aircraft"
          draggable={false}
          className="w-full h-auto block"
        />
      </span>
    );
  }

  // Matched directly to the real Aviator video frames (v3z_sheet):
  // Single crisp, 100%-opaque blade pair cycles cleanly between tall/slender (1.04y, 0.94x)
  // and compressed/wide (0.56y, 1.26x) with a slight ±4° perspective sway around the nose hub.
  const wave = 0.5 + 0.5 * Math.cos(propellerPhase * Math.PI * 2);
  const bladeScaleY = 0.56 + wave * 0.48;
  const bladeScaleX = 1.26 - wave * 0.32;
  const bladeTilt = -10.5 + (1 - wave) * 4.2;

  // Exact spinner hub centroid measured from aviator-plane-body.png (547.0, 107.1 of 578x252).
  const propOrigin = '94.64% 42.50%';

  return (
    <span className={`relative inline-block select-none ${className}`}>
      <img
        src="/assets/aviator-plane-body.png"
        alt="Aviator aircraft"
        draggable={false}
        className="w-full h-auto block"
      />
      <img
        src="/assets/aviator-plane-prop.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute inset-0 w-full h-full block will-change-transform"
        style={{
          transformOrigin: propOrigin,
          transform: `rotate(${bladeTilt.toFixed(2)}deg) scale(${bladeScaleX.toFixed(3)}, ${bladeScaleY.toFixed(3)}) rotate(${(-bladeTilt).toFixed(2)}deg)`,
        }}
      />
    </span>
  );
}

const AVATAR_ART: Array<{ id: string; render: () => React.ReactNode }> = [
  {
    id: 'pup',
    render: () => (
      <svg viewBox="0 0 32 32" className="w-full h-full">
        <rect width="32" height="32" fill="#e5e7eb" />
        <circle cx="16" cy="18" r="9.5" fill="#f8fafc" />
        <ellipse cx="9" cy="12" rx="3.8" ry="6" fill="#d1d5db" transform="rotate(-18 9 12)" />
        <ellipse cx="23" cy="12" rx="3.8" ry="6" fill="#d1d5db" transform="rotate(18 23 12)" />
        <circle cx="12.5" cy="17" r="1.4" fill="#1f2937" />
        <circle cx="19.5" cy="17" r="1.4" fill="#1f2937" />
        <ellipse cx="16" cy="20.5" rx="2.2" ry="1.5" fill="#1f2937" />
      </svg>
    ),
  },
  {
    id: 'citrus',
    render: () => (
      <svg viewBox="0 0 32 32" className="w-full h-full">
        <rect width="32" height="32" fill="#fff7ed" />
        <circle cx="16" cy="16" r="13.5" fill="#ea580c" />
        <circle cx="16" cy="16" r="11" fill="#fed7aa" />
        <g fill="#f97316">
          <path d="M16 16 L16 6.5 A9.5 9.5 0 0 1 24 11 Z" />
          <path d="M16 16 L24.5 12 A9.5 9.5 0 0 1 24.5 20 Z" />
          <path d="M16 16 L24 21 A9.5 9.5 0 0 1 16 25.5 Z" />
          <path d="M16 16 L15 25.5 A9.5 9.5 0 0 1 7.5 20.5 Z" />
          <path d="M16 16 L7 19.5 A9.5 9.5 0 0 1 7 12 Z" />
          <path d="M16 16 L7.5 11 A9.5 9.5 0 0 1 15 6.5 Z" />
        </g>
        <circle cx="16" cy="16" r="2" fill="#fff7ed" />
      </svg>
    ),
  },
  {
    id: 'cool',
    render: () => (
      <svg viewBox="0 0 32 32" className="w-full h-full">
        <rect width="32" height="32" fill="#1e293b" />
        <circle cx="16" cy="13" r="6" fill="#fde68a" />
        <path d="M7 29 C8 21, 24 21, 25 29 Z" fill="#0f172a" />
        <rect x="10.5" y="10.5" width="4.8" height="3.2" rx="1" fill="#111827" />
        <rect x="16.7" y="10.5" width="4.8" height="3.2" rx="1" fill="#111827" />
        <rect x="15" y="11.4" width="2" height="1" fill="#111827" />
        <path d="M13 16.3 Q16 18 19 16.3" stroke="#92400e" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'sunset',
    render: () => (
      <svg viewBox="0 0 32 32" className="w-full h-full">
        <rect width="32" height="32" fill="#38bdf8" />
        <circle cx="16" cy="15" r="7" fill="#fde047" />
        <path d="M0 24 L10 15 L19 22 L25 16 L32 24 L32 32 L0 32 Z" fill="#0f766e" />
      </svg>
    ),
  },
  {
    id: 'cat',
    render: () => (
      <svg viewBox="0 0 32 32" className="w-full h-full">
        <rect width="32" height="32" fill="#fef3c7" />
        <path d="M8 14 L10 6 L15 12 Z" fill="#f59e0b" />
        <path d="M24 14 L22 6 L17 12 Z" fill="#f59e0b" />
        <circle cx="16" cy="18" r="8.5" fill="#fbbf24" />
        <circle cx="13" cy="17" r="1.4" fill="#1f2937" />
        <circle cx="19" cy="17" r="1.4" fill="#1f2937" />
        <path d="M14.5 20.5 L16 21.8 L17.5 20.5" stroke="#78350f" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'aviator',
    render: () => (
      <svg viewBox="0 0 32 32" className="w-full h-full">
        <rect width="32" height="32" fill="#0f172a" />
        <circle cx="16" cy="16" r="11" fill="#1d4ed8" />
        <path d="M8 18 L24 13 L17 19 L14 23 Z" fill="#f8fafc" />
      </svg>
    ),
  },
];

function AvatarCluster({ seed = 0, size = 'sm' }: { seed?: number; size?: 'sm' | 'md' }) {
  const dim = size === 'md' ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-[22px] h-[22px] sm:w-6 sm:h-6';
  return (
    <div className="flex -space-x-2 shrink-0">
      {[0, 1, 2].map((idx) => {
        const entry = AVATAR_ART[(seed + idx) % AVATAR_ART.length];
        return (
          <span
            key={`${entry.id}-${idx}`}
            className={`${dim} rounded-full overflow-hidden border-[1.5px] border-[#86efac]/70 bg-[#1f2937] shadow-md shrink-0`}
          >
            {entry.render()}
          </span>
        );
      })}
    </div>
  );
}

function BetAmountInput({
  value,
  label,
  onChange,
}: {
  value: number;
  label: string;
  onChange: (val: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value.toFixed(2));

  useEffect(() => {
    if (!editing) {
      setDraft(value.toFixed(2));
    }
  }, [value, editing]);

  return (
    <input
      type="text"
      inputMode="decimal"
      value={editing ? draft : value.toFixed(2)}
      onFocus={() => {
        setEditing(true);
        setDraft(String(value));
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        const parsed = parseFloat(raw);
        if (!Number.isNaN(parsed)) {
          onChange(parsed);
        }
      }}
      onBlur={() => {
        setEditing(false);
        const parsed = parseFloat(draft);
        onChange(Number.isNaN(parsed) ? 4 : parsed);
      }}
      aria-label={label}
      className="flex-1 min-w-0 w-full bg-transparent text-center text-[14.5px] sm:text-[16.5px] font-bold text-white focus:outline-none tabular-nums"
    />
  );
}

function createDefaultPanel(amount = 5): BetPanelState {
  return {
    amount,
    mode: 'bet',
    autoBet: false,
    autoCashoutEnabled: false,
    autoCashoutTarget: 2.0,
    queuedForNext: false,
    activeStake: null,
    cashedOutAt: null,
    lastWin: null,
  };
}

export function AviatorGameView(props: AviatorGameViewProps) {
  return <LiveCrashGameView {...props} />;
}

function LiveCrashGameView({
  game,
  balance,
  isLoggedIn,
  mode = 'demo',
  onClose,
  onUserUpdated,
  onRequireLogin,
  onGrantDemoFunds,
  onOpenChat,
}: AviatorGameViewProps) {
  const hasExternalUrl = game.id !== 'jetx' && Boolean(CUSTOM_AVIATOR_IFRAME_URL);
  const [useExternalFrame, setUseExternalFrame] = useState<boolean>(hasExternalUrl);
  const [phase, setPhase] = useState<RoundPhase>('waiting');
  const [multiplier, setMultiplier] = useState(1.0);
  const [waitProgress, setWaitProgress] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [flyOffProgress, setFlyOffProgress] = useState(0);
  const [history, setHistory] = useState<number[]>(getInitialHistory);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [betsTab, setBetsTab] = useState<BetsTab>('all');
  const [simBets, setSimBets] = useState<SimulatedBet[]>(() => generateSimulatedBets(45));
  const [prevBets, setPrevBets] = useState<SimulatedBet[]>([]);
  const [targetWaitCount, setTargetWaitCount] = useState(78);
  const [totalBetsTarget, setTotalBetsTarget] = useState(142);
  const [introElapsedMs, setIntroElapsedMs] = useState<number>(() =>
    hasExternalUrl ? AVIATOR_INTRO_TOTAL_MS : 0
  );
  const [jackpot, setJackpot] = useState(33163.81);
  const [soundOn, setSoundOn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fairOpen, setFairOpen] = useState(false);
  const [fairState, setFairState] = useState<AviatorStateResponse | null>(null);
  const [verifyResult, setVerifyResult] = useState<string | null>(null);
  const [showSecondPanel, setShowSecondPanel] = useState(true);
  const [panel1, setPanel1] = useState<BetPanelState>(() => createDefaultPanel(5));
  const [panel2, setPanel2] = useState<BetPanelState>(() => createDefaultPanel(5));
  const [notice, setNotice] = useState<string | null>(null);
  const [cashoutBanner, setCashoutBanner] = useState<{ multiplier: number; win: number } | null>(
    null
  );
  const [roundSeed, setRoundSeed] = useState(1);
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [widgetTab, setWidgetTab] = useState<InGamePanelTab>('jackpot');
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');
  const [joinedTournament, setJoinedTournament] = useState(false);
  const [lowBalanceModalOpen, setLowBalanceModalOpen] = useState(false);
  const [inGameNotifs, setInGameNotifs] = useState<InGameNotification[]>([
    {
      id: 'n-tourn',
      title: 'Zplay Tournaments Live',
      body: 'Daily 1,300,000 ETB & Monthly 35,000,000 ETB prize pools are active on Aviator.',
      age: '2m ago',
      unread: true,
    },
    {
      id: 'n-cashback',
      title: '5% Daily Cashback',
      body: 'All eligible crash rounds count toward daily cashback rewards.',
      age: '1h ago',
      unread: false,
    },
  ]);

  const crashPointRef = useRef<number>(4.85);
  const freezeElapsedRef = useRef<number>(0);
  const phaseStartRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : 0);
  const phaseRef = useRef<RoundPhase>(phase);
  const serverPhaseRef = useRef<string>('waiting');
  const lastRoundIdRef = useRef<string>('');
  const lastAutoBetRoundRef = useRef<{ 1: string; 2: string }>({ 1: '', 2: '' });
  const prevCashedRef = useRef<{ 1: number | null; 2: number | null }>({ 1: null, 2: null });
  const balanceRef = useRef(balance);
  const panel1Ref = useRef(panel1);
  const panel2Ref = useRef(panel2);
  const simBetsRef = useRef(simBets);
  const gameTitleRef = useRef(game.title);
  const renderedElapsedRef = useRef(0);
  const renderedMultRef = useRef(1.0);

  balanceRef.current = balance;
  panel1Ref.current = panel1;
  panel2Ref.current = panel2;
  simBetsRef.current = simBets;
  gameTitleRef.current = game.title;
  phaseRef.current = phase;

  const isJetX = game.id === 'jetx';
  const brandColor = isJetX ? '#38bdf8' : '#e50539';

  const flashNotice = useCallback((text: string) => {
    setNotice(text);
    window.setTimeout(() => {
      setNotice((prev) => (prev === text ? null : prev));
    }, 2600);
  }, []);

  const showCashoutWin = useCallback((mult: number, win: number) => {
    setCashoutBanner({ multiplier: mult, win });
    aviatorSound.playCashout();
    window.setTimeout(() => {
      setCashoutBanner((prev) =>
        prev && prev.multiplier === mult && prev.win === win ? null : prev
      );
    }, 3200);
  }, []);

  // Sync sound engine enabled state & stop audio on unmount
  useEffect(() => {
    aviatorSound.setEnabled(soundOn);
  }, [soundOn]);

  useEffect(() => {
    aviatorSound.setSessionActive(!useExternalFrame);
    return () => {
      aviatorSound.setSessionActive(false);
    };
  }, [useExternalFrame]);

  // Gentle jackpot ticker matching persistent footer bar in real video
  useEffect(() => {
    const id = window.setInterval(() => {
      setJackpot((j) => Math.round((j + 0.14 + Math.random() * 2.45) * 100) / 100);
    }, 900);
    return () => window.clearInterval(id);
  }, []);

  // Authentic launch sequence timer (zplay-loading -> dark-handoff -> spribe-splash -> connecting -> live)
  useEffect(() => {
    if (useExternalFrame) {
      setIntroElapsedMs(AVIATOR_INTRO_TOTAL_MS);
      return;
    }
    const start = performance.now();
    let rafId = 0;
    const step = (now: number) => {
      const elapsed = Math.min(AVIATOR_INTRO_TOTAL_MS, Math.max(0, now - start));
      setIntroElapsedMs(elapsed);
      if (elapsed < AVIATOR_INTRO_TOTAL_MS) {
        rafId = window.requestAnimationFrame(step);
      }
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [useExternalFrame]);

  // Prepare fresh round cleanly on launch & poll authoritative server state smoothly (~200ms)
  useEffect(() => {
    if (useExternalFrame) {
      return;
    }
    let cancelled = false;
    let inFlight = false;

    const syncState = async () => {
      if (inFlight || cancelled) return;
      inFlight = true;
      try {
        const state = await apiRequest<AviatorStateResponse>('/api/aviator/state');
        if (cancelled) return;
        setFairState(state);
        serverPhaseRef.current = state.phase;
        if (state.history.length > 0) {
          setHistory(state.history.map((h) => h.crashPoint));
        }

        const isNewRound = state.roundId !== lastRoundIdRef.current;
        if (isNewRound) {
          lastRoundIdRef.current = state.roundId;
          if (state.phase === 'waiting') {
            const freshPool = generateSimulatedBets(44 + Math.floor(Math.random() * 10));
            simBetsRef.current = freshPool;
            setSimBets(freshPool);
            setTargetWaitCount(68 + Math.floor(Math.random() * 24));
            setTotalBetsTarget(128 + Math.floor(Math.random() * 64));
            setRoundSeed((s) => s + 1);
          }
        }

        const syncPanel = (
          which: 1 | 2,
          prev: BetPanelState,
          serverBet: AviatorStateResponse['userBets']['panel1']
        ): BetPanelState => {
          if (!serverBet) {
            prevCashedRef.current[which] = null;
            return { ...prev, activeStake: null, queuedForNext: false };
          }
          if (serverBet.cashedOutAt !== null) {
            if (prevCashedRef.current[which] !== serverBet.cashedOutAt) {
              prevCashedRef.current[which] = serverBet.cashedOutAt;
              if (serverBet.payout !== null && serverBet.payout > 0) {
                showCashoutWin(serverBet.cashedOutAt, serverBet.payout);
              }
            }
            return {
              ...prev,
              activeStake: null,
              queuedForNext: false,
              cashedOutAt: serverBet.cashedOutAt,
              lastWin: serverBet.payout,
            };
          }
          prevCashedRef.current[which] = null;
          return {
            ...prev,
            activeStake: state.phase === 'flying' ? serverBet.stake : null,
            queuedForNext: state.phase === 'waiting',
            cashedOutAt: null,
          };
        };

        if (isLoggedIn) {
          setPanel1((prev) => syncPanel(1, prev, state.userBets.panel1));
          setPanel2((prev) => syncPanel(2, prev, state.userBets.panel2));
        }

        if (state.phase === 'waiting') {
          const spent = Math.max(0, WAITING_DURATION_MS - state.waitRemainingMs);
          const targetStart = performance.now() - spent;
          if (phaseRef.current !== 'waiting') {
            aviatorSound.setFlying(false);
            renderedMultRef.current = 1.0;
            renderedElapsedRef.current = 0;
            phaseStartRef.current = targetStart;
            setWaitProgress(Math.min(100, (spent / WAITING_DURATION_MS) * 100));
          } else if (Math.abs(targetStart - phaseStartRef.current) > 450) {
            phaseStartRef.current = targetStart;
          }
          phaseRef.current = 'waiting';
          setPhase('waiting');

          // Real Auto Bet: place once per round when enabled & funded
          if (isLoggedIn) {
            const tryAutoBet = (which: 1 | 2, panelState: BetPanelState) => {
              const serverBet = which === 1 ? state.userBets.panel1 : state.userBets.panel2;
              if (
                panelState.autoBet &&
                !serverBet &&
                lastAutoBetRoundRef.current[which] !== state.roundId &&
                balanceRef.current >= panelState.amount
              ) {
                lastAutoBetRoundRef.current[which] = state.roundId;
                void apiRequest<{ user: PublicUser }>('/api/aviator/bet', {
                  method: 'POST',
                  body: {
                    panel: which,
                    stake: panelState.amount,
                    autoCashoutTarget: panelState.autoCashoutEnabled
                      ? panelState.autoCashoutTarget
                      : null,
                  },
                  idempotencyKey: makeIdempotencyKey(`ab${which}`),
                })
                  .then((res) => {
                    const setter = which === 1 ? setPanel1 : setPanel2;
                    setter((prev) => ({ ...prev, queuedForNext: true, cashedOutAt: null }));
                    onUserUpdated?.(res.user);
                  })
                  .catch(() => {
                    // Skip silent auto-bet errors cleanly
                  });
              }
            };
            tryAutoBet(1, panel1Ref.current);
            tryAutoBet(2, panel2Ref.current);
          }
        } else if (state.phase === 'flying') {
          const targetStart = performance.now() - state.elapsedMs;
          if (phaseRef.current !== 'flying') {
            aviatorSound.playTakeoff();
            aviatorSound.setFlying(true);
            phaseStartRef.current = targetStart;
            renderedElapsedRef.current = Math.max(0, state.elapsedMs);
            renderedMultRef.current = multiplierAtElapsedMs(state.elapsedMs);
            setMultiplier(renderedMultRef.current);
          } else if (Math.abs(targetStart - phaseStartRef.current) > 450) {
            phaseStartRef.current = targetStart;
          }
          phaseRef.current = 'flying';
          setPhase('flying');
        } else if (state.phase === 'crashed' && state.crashPoint !== null) {
          crashPointRef.current = state.crashPoint;
          setMultiplier(state.crashPoint);
          if (phaseRef.current !== 'crashed') {
            const wasFlying = phaseRef.current === 'flying';
            aviatorSound.setFlying(false);
            aviatorSound.playCrash();
            freezeElapsedRef.current = wasFlying
              ? Math.max(0, renderedElapsedRef.current)
              : Math.max(
                  0,
                  Math.round((Math.log(Math.max(1, state.crashPoint)) / 0.0835) * 1000)
                );
            phaseStartRef.current =
              performance.now() - (wasFlying ? 0 : Math.min(FLY_OFF_DURATION_MS, state.elapsedMs));
            setPrevBets(simBetsRef.current);
            setFlyOffProgress(wasFlying ? 0 : Math.min(1, state.elapsedMs / FLY_OFF_DURATION_MS));
            phaseRef.current = 'crashed';
            setPhase('crashed');
          }
        }
      } catch {
        // Fallback smoothly to visual RAF interpolation if a poll misses
      } finally {
        inFlight = false;
      }
    };

    let intervalId = 0;
    void apiRequest<AviatorStateResponse>('/api/aviator/prepare-launch', {
      method: 'POST',
    })
      .catch(() => {})
      .finally(() => {
        if (cancelled) return;
        void syncState();
        intervalId = window.setInterval(() => void syncState(), 200);
      });

    return () => {
      cancelled = true;
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [useExternalFrame, isLoggedIn]);

  const cashOutPanel = useCallback(
    async (which: 1 | 2, _multValue: number) => {
      if (!isLoggedIn) {
        onRequireLogin?.();
        return;
      }
      try {
        const res = await apiRequest<{ multiplier: number; payout: number; user: PublicUser }>(
          '/api/aviator/cashout',
          { method: 'POST', body: { panel: which }, idempotencyKey: makeIdempotencyKey(`co${which}`) }
        );
        const setter = which === 1 ? setPanel1 : setPanel2;
        setter((prev) => ({
          ...prev,
          activeStake: null,
          queuedForNext: false,
          cashedOutAt: res.multiplier,
          lastWin: res.payout,
        }));
        prevCashedRef.current[which] = res.multiplier;
        onUserUpdated?.(res.user);
        showCashoutWin(res.multiplier, res.payout);
      } catch (err) {
        flashNotice(err instanceof Error ? err.message : 'Cash out unavailable.');
      }
    },
    [flashNotice, isLoggedIn, onRequireLogin, onUserUpdated, showCashoutWin]
  );

  // Smooth 60fps requestAnimationFrame interpolation between server state polls
  useEffect(() => {
    if (useExternalFrame) {
      return;
    }

    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - phaseStartRef.current);
      renderedElapsedRef.current = elapsed;
      setElapsedMs(elapsed);

      if (phaseRef.current === 'waiting') {
        setWaitProgress(Math.min(100, (elapsed / WAITING_DURATION_MS) * 100));
      } else if (phaseRef.current === 'flying') {
        const nextMult = Math.max(renderedMultRef.current, multiplierAtElapsedMs(elapsed));
        renderedMultRef.current = nextMult;
        setMultiplier(nextMult);
        setSimBets((prev) => resolveSimulatedCashouts(prev, nextMult));
      } else if (phaseRef.current === 'crashed') {
        setFlyOffProgress(Math.min(1, elapsed / FLY_OFF_DURATION_MS));
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [useExternalFrame]);

  const handlePanelPrimaryClick = async (which: 1 | 2) => {
    aviatorSound.unlock();
    aviatorSound.playBetClick();
    const p = which === 1 ? panel1 : panel2;
    const setter = which === 1 ? setPanel1 : setPanel2;

    if (!isLoggedIn) {
      onRequireLogin?.();
      return;
    }

    if (phase === 'flying' && p.activeStake !== null) {
      await cashOutPanel(which, multiplier);
      return;
    }

    if (p.queuedForNext) {
      try {
        const res = await apiRequest<{ user: PublicUser }>('/api/aviator/cancel', {
          method: 'POST',
          body: { panel: which },
        });
        setter((prev) => ({ ...prev, queuedForNext: false }));
        onUserUpdated?.(res.user);
      } catch (err) {
        flashNotice(err instanceof Error ? err.message : 'Unable to cancel bet.');
      }
      return;
    }

    if (p.amount > balance && !p.activeStake) {
      setLowBalanceModalOpen(true);
      return;
    }

    try {
      const res = await apiRequest<{ user: PublicUser }>('/api/aviator/bet', {
        method: 'POST',
        body: {
          panel: which,
          stake: p.amount,
          autoCashoutTarget: p.autoCashoutEnabled ? p.autoCashoutTarget : null,
        },
        idempotencyKey: makeIdempotencyKey(`av${which}`),
      });
      setter((prev) => ({ ...prev, queuedForNext: true, cashedOutAt: null }));
      onUserUpdated?.(res.user);
      flashNotice(`Bet ${formatEtb(p.amount)} ETB locked for round.`);
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Bet could not be placed.');
    }
  };

  const adjustAmount = (which: 1 | 2, delta: number) => {
    const setter = which === 1 ? setPanel1 : setPanel2;
    setter((prev) => ({
      ...prev,
      amount: Math.max(4, Math.min(4000, Math.round((prev.amount + delta) * 100) / 100)),
    }));
  };

  const setAmount = (which: 1 | 2, value: number) => {
    const setter = which === 1 ? setPanel1 : setPanel2;
    setter((prev) => ({
      ...prev,
      amount: Math.max(4, Math.min(4000, value)),
    }));
  };

  const coords = useMemo(() => {
    if (phase === 'waiting') {
      return computeFlightCoords(1.0, elapsedMs, 0);
    }
    if (phase === 'crashed') {
      return computeFlightCoords(multiplier, freezeElapsedRef.current, flyOffProgress);
    }
    return computeFlightCoords(multiplier, elapsedMs, 0);
  }, [phase, multiplier, elapsedMs, flyOffProgress]);

  const ambientGlow = useMemo(() => {
    if (phase !== 'flying') return 'transparent';
    if (multiplier >= 10) return 'rgba(192, 23, 180, 0.46)';
    if (multiplier >= 2) return 'rgba(145, 62, 248, 0.42)';
    return 'rgba(52, 180, 255, 0.36)';
  }, [phase, multiplier]);

  // Progressive arrivals during the 5-second waiting phase
  const visibleSimBets = useMemo(() => {
    if (phase !== 'waiting') return simBets;
    const joined = countJoinedDuringWait(simBets.length, waitProgress);
    return simBets.slice(0, joined);
  }, [phase, simBets, waitProgress]);

  const liveWaitingPlayers = useMemo(() => {
    if (phase === 'waiting') {
      return countJoinedDuringWait(targetWaitCount, waitProgress);
    }
    const cashed = simBets.filter((b) => b.cashedOutAt !== null).length;
    return Math.max(24, targetWaitCount - Math.floor(cashed * 0.72));
  }, [phase, targetWaitCount, waitProgress, simBets]);

  const activeBetsList = useMemo(() => {
    if (betsTab === 'previous') return prevBets;
    if (betsTab === 'top') {
      return [...simBets, ...prevBets]
        .filter((b) => b.win !== null)
        .sort((a, b) => (b.win ?? 0) - (a.win ?? 0))
        .slice(0, 25);
    }
    const userRows: SimulatedBet[] = [];
    ([
      [1, panel1],
      [2, panel2],
    ] as const).forEach(([which, p]) => {
      if (p.queuedForNext || p.activeStake !== null || p.cashedOutAt !== null) {
        userRows.push({
          id: `you-panel-${which}`,
          player: `You (Bet ${which})`,
          avatarColor: '#28a909',
          bet: p.activeStake ?? p.amount,
          targetCashout: p.autoCashoutEnabled ? p.autoCashoutTarget : null,
          cashedOutAt: p.cashedOutAt,
          win: p.lastWin,
          isUser: true,
        });
      }
    });
    return [...userRows, ...visibleSimBets];
  }, [betsTab, visibleSimBets, simBets, prevBets, panel1, panel2]);

  const totalRoundWin = useMemo(() => {
    if (phase === 'waiting') return 0;
    const raw = simBets.reduce((sum, b) => sum + (b.win ?? 0), 0);
    return Math.round(raw * 0.58 * 100) / 100;
  }, [phase, simBets]);

  const cashedCount = useMemo(
    () => (phase === 'waiting' ? 0 : simBets.filter((b) => b.cashedOutAt !== null).length),
    [phase, simBets]
  );
  const displayedTotalBets = useMemo(
    () =>
      phase === 'waiting'
        ? countJoinedDuringWait(totalBetsTarget, waitProgress)
        : totalBetsTarget,
    [phase, totalBetsTarget, waitProgress]
  );
  const displayedActiveBets = useMemo(() => {
    if (phase === 'waiting') return displayedTotalBets;
    const scaledCashed = Math.round(
      (cashedCount / Math.max(1, simBets.length)) * totalBetsTarget
    );
    return Math.max(0, totalBetsTarget - scaledCashed);
  }, [phase, displayedTotalBets, cashedCount, simBets.length, totalBetsTarget]);
  const betProgressPct =
    phase === 'waiting'
      ? 0
      : Math.max(
          0,
          Math.min(100, Math.round((displayedActiveBets / Math.max(1, totalBetsTarget)) * 100))
        );

  const unreadNotifCount = inGameNotifs.filter((n) => n.unread).length;
  const visibleNotifs = notifFilter === 'unread' ? inGameNotifs.filter((n) => n.unread) : inGameNotifs;

  const openWidgetTab = (tab: InGamePanelTab) => {
    if (widgetOpen && widgetTab === tab) {
      setWidgetOpen(false);
      return;
    }
    setWidgetTab(tab);
    setWidgetOpen(true);
  };

  const handleJoinInGameTournament = () => {
    if (joinedTournament) return;
    setJoinedTournament(true);
    setInGameNotifs((prev) => [
      {
        id: `n-join-${Date.now()}`,
        title: 'Tournament Entry Confirmed',
        body: 'You joined Zplay Tournaments. Points accrue automatically on qualifying rounds.',
        age: 'Now',
        unread: true,
      },
      ...prev,
    ]);
    flashNotice('Joined Zplay Tournaments!');
  };

  // Persistent RGS <in-game-panel> 44px bar + expandable #2B2D38 drawer (from f2p2_98ec378a.txt)
  const renderLuckyJackpotFooter = () => (
    <div
      id="panelBox"
      className="relative shrink-0 z-30 font-['Roboto',sans-serif]"
      style={
        {
          '--in-game-primary-color': '#46FDAB',
          '--in-game-background-color': '#22232B',
          '--in-game-collapsed-widget-surface-color': '#2B2D38',
          '--in-game-expanded-widget-surface-color': '#2B2D38',
          '--in-game-text-color': '#FFFFFF',
          '--in-game-amount-color': '#FFFFFF',
          '--in-game-button-text-color': '#000000',
          '--in-game-positive-state-color': '#46FDAB',
          '--in-game-info-state-color': '#FF914D',
          '--in-game-negative-state-color': '#707070',
          '--in-game-inactive-state-color': '#F13232',
        } as React.CSSProperties
      }
    >
      {widgetOpen && (
        <div
          role="region"
          aria-label="In-game jackpots, tournaments, and notifications"
          className="absolute bottom-[40px] left-0 right-0 bg-[#22232B] border-t border-white/10 shadow-[0_-12px_36px_rgba(0,0,0,0.75)] max-h-[65vh] flex flex-col"
        >
          <div className="px-3 py-2 flex items-center justify-between gap-2 border-b border-white/10">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'jackpot', label: 'Jackpot' },
                  { id: 'tournaments', label: 'Tournaments' },
                  {
                    id: 'notifications',
                    label: unreadNotifCount > 0 ? `Notifications (${unreadNotifCount})` : 'Notifications',
                  },
                ] as const
              ).map((t) => {
                const active = widgetTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setWidgetTab(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-bold whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#46FDAB] text-[#000000]'
                        : 'bg-[#2B2D38] text-white/75 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setWidgetOpen(false)}
              aria-label="Close in-game panel"
              className="w-8 h-8 rounded-lg bg-[#2B2D38] text-white/80 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 overflow-y-auto z-scroll space-y-2.5 max-w-2xl w-full mx-auto">
            {hasExternalUrl && (
              <div className="rounded-xl bg-[#2B2D38] border border-white/10 px-3 py-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-white/75 truncate">
                  {useExternalFrame ? 'External Provider Frame' : 'Built-in Aviator Game'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = !useExternalFrame;
                    setUseExternalFrame(next);
                    if (!next) {
                      phaseStartRef.current = performance.now();
                      phaseRef.current = 'waiting';
                      setPhase('waiting');
                    }
                    setWidgetOpen(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#46FDAB] text-[#000000] text-[11px] font-bold whitespace-nowrap hover:brightness-105 cursor-pointer shrink-0"
                >
                  {useExternalFrame ? 'Switch to Built-in Game' : 'Open External Frame'}
                </button>
              </div>
            )}

            {widgetTab === 'jackpot' && (
              <div className="space-y-2.5">
                <div className="rounded-xl bg-[#2B2D38] border border-white/10 p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#f5b800] to-[#b45309] flex items-center justify-center shrink-0">
                      <Trophy className="w-5 h-5 text-[#111827]" />
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-white/60 uppercase tracking-wide">
                        Lucky Jackpot Pool
                      </p>
                      <p className="text-[20px] font-bold text-white tabular-nums leading-tight">
                        {formatSpacedEtb(jackpot, 2)}{' '}
                        <span className="text-[13px] font-semibold text-white/80">ETB</span>
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-[#46FDAB]/15 text-[#46FDAB] text-[11px] font-bold whitespace-nowrap">
                    Live Drop
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-[#2B2D38] border border-white/10 p-2.5">
                    <p className="text-[11px] text-white/60">Min Qualifying Bet</p>
                    <p className="text-[14px] font-bold text-white tabular-nums mt-0.5">4.00 ETB</p>
                  </div>
                  <div className="rounded-xl bg-[#2B2D38] border border-white/10 p-2.5">
                    <p className="text-[11px] text-white/60">Recent Winner</p>
                    <p className="text-[14px] font-bold text-[#46FDAB] tabular-nums mt-0.5">
                      a***9 · 412.80 ETB
                    </p>
                  </div>
                </div>
              </div>
            )}

            {widgetTab === 'tournaments' && (
              <div className="rounded-xl bg-[#2B2D38] border border-white/10 p-3 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF914D]">
                      In-Game Tournament
                    </p>
                    <h3 className="text-[15px] font-bold text-white mt-0.5">Zplay Crash Race</h3>
                    <p className="text-[12px] text-white/60 mt-0.5">
                      Daily 1,300,000 ETB · Monthly 35,000,000 ETB prize pools
                    </p>
                  </div>
                  <Crown className="w-5 h-5 text-[#f5b800] shrink-0" />
                </div>
                <button
                  type="button"
                  onClick={handleJoinInGameTournament}
                  className={`w-full h-10 rounded-lg text-[13px] font-bold transition cursor-pointer ${
                    joinedTournament
                      ? 'bg-[#46FDAB]/20 border border-[#46FDAB] text-[#46FDAB]'
                      : 'bg-[#46FDAB] hover:brightness-105 text-[#000000]'
                  }`}
                >
                  {joinedTournament ? 'Joined · Active on Aviator' : 'Join Tournament'}
                </button>
              </div>
            )}

            {widgetTab === 'notifications' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {(['all', 'unread'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setNotifFilter(f)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold capitalize cursor-pointer ${
                          notifFilter === f
                            ? 'bg-[#46FDAB] text-[#000000]'
                            : 'bg-[#2B2D38] text-white/70 hover:text-white'
                        }`}
                      >
                        {f === 'all' ? 'All' : 'Unread'}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setInGameNotifs((prev) => prev.map((n) => ({ ...n, unread: false })))
                    }
                    className="text-[11px] font-semibold text-[#46FDAB] hover:underline cursor-pointer"
                  >
                    Mark all as read
                  </button>
                </div>

                {visibleNotifs.length === 0 ? (
                  <p className="py-6 text-center text-[12px] text-white/60">
                    {notifFilter === 'unread'
                      ? 'You have no unread notifications.'
                      : 'You have no notifications.'}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {visibleNotifs.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl bg-[#2B2D38] border border-white/10 px-3 py-2 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {n.unread && (
                              <span className="px-1.5 py-0.5 rounded bg-[#46FDAB]/20 text-[#46FDAB] text-[9px] font-bold uppercase">
                                new
                              </span>
                            )}
                            <p className="text-[12px] font-bold text-white truncate">{n.title}</p>
                          </div>
                          <p className="text-[11px] text-white/65 mt-0.5 leading-snug">{n.body}</p>
                        </div>
                        <span className="text-[10px] text-white/50 shrink-0 tabular-nums">
                          {n.age}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <footer className="h-[40px] px-3 sm:px-4 bg-[#22232B] border-t border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => openWidgetTab('jackpot')}
            aria-label="Open Lucky Jackpot details"
            className="rounded-full flex items-center justify-center hover:brightness-110 transition cursor-pointer"
          >
            <LuckyJackpotPotIcon />
          </button>
          <button
            type="button"
            onClick={() => openWidgetTab('tournaments')}
            aria-label="Open in-game tournaments"
            className={`hidden sm:flex w-8 h-8 rounded-full border items-center justify-center transition cursor-pointer ${
              widgetOpen && widgetTab === 'tournaments'
                ? 'bg-[#46FDAB] border-[#46FDAB] text-[#000000]'
                : 'bg-[#2B2D38] border-white/10 text-[#FF914D] hover:border-white/25'
            }`}
          >
            <Crown className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => openWidgetTab(widgetOpen ? widgetTab : 'jackpot')}
          aria-label="Toggle Lucky Jackpot panel"
          className="text-center leading-tight px-2 py-0.5 rounded-lg hover:bg-[#2B2D38]/70 transition cursor-pointer"
        >
          <span className="block text-[10px] text-white/60 font-medium">Lucky Jackpot</span>
          <span className="block text-[14px] font-bold text-white tabular-nums">
            {formatSpacedEtb(jackpot, 2)}{' '}
            <span className="text-[12px] font-semibold text-white/90">ETB</span>
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => openWidgetTab(widgetOpen ? widgetTab : 'tournaments')}
            aria-expanded={widgetOpen}
            aria-label="Toggle in-game promotions panel"
            className="w-8 h-8 rounded-lg hover:bg-[#2B2D38] text-white/75 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <ChevronUp
              className={`w-4 h-4 transition-transform duration-200 ${
                widgetOpen ? 'rotate-180 text-[#46FDAB]' : ''
              }`}
            />
          </button>
          <button
            type="button"
            onClick={() => openWidgetTab('notifications')}
            aria-label="Open in-game notifications"
            className="relative w-8 h-8 rounded-lg hover:bg-[#2B2D38] text-white/75 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <Bell className={`w-4 h-4 ${widgetOpen && widgetTab === 'notifications' ? 'text-[#46FDAB]' : ''}`} />
            {unreadNotifCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#F13232] text-white text-[9px] font-bold flex items-center justify-center leading-none">
                {unreadNotifCount}
              </span>
            )}
          </button>
        </div>
      </footer>
    </div>
  );

  // External provider iframe (only active when VITE_AVIATOR_GAME_URL is explicitly configured)
  if (useExternalFrame && CUSTOM_AVIATOR_IFRAME_URL) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${game.title} live game`}
        className="fixed inset-0 z-[70] bg-black text-slate-100 flex flex-col overflow-hidden"
      >
        <iframe
          id="spribeFrame"
          title={game.title}
          src={CUSTOM_AVIATOR_IFRAME_URL}
          allow="autoplay; fullscreen; clipboard-write"
          className="flex-1 min-h-0 w-full border-0 bg-black"
        />
        {renderLuckyJackpotFooter()}
      </div>
    );
  }

  const renderBetPanel = (which: 1 | 2, panel: BetPanelState) => {
    const setter = which === 1 ? setPanel1 : setPanel2;
    const isFlyingWithBet = phase === 'flying' && panel.activeStake !== null;
    const potentialCash = isFlyingWithBet ? calculateCashout(panel.activeStake!, multiplier) : 0;

    return (
      <div
        key={which}
        className={`relative rounded-[14px] sm:rounded-[16px] bg-[#1b1c1d] px-2.5 py-1.5 sm:px-3 sm:py-2 space-y-1.5 sm:space-y-2 border transition-colors ${
          isFlyingWithBet
            ? 'border-[#d07206]'
            : panel.queuedForNext
            ? 'border-[#cb011a]'
            : 'border-[#232528]/80'
        }`}
      >
        <div className="relative flex items-center justify-center">
          <div className="inline-flex p-[2px] rounded-full bg-[#141516]">
            {(['bet', 'auto'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setter((prev) => ({ ...prev, mode: m }))}
                className={`px-9 sm:px-11 py-[3.5px] sm:py-[5px] rounded-full text-[11.5px] sm:text-[12.5px] font-medium capitalize leading-none transition cursor-pointer ${
                  panel.mode === m ? 'bg-[#2c2d30] text-white' : 'text-[#7e838c] hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {which === 2 && (
            <button
              type="button"
              onClick={() => setShowSecondPanel(false)}
              aria-label="Hide second bet panel"
              className="absolute right-0 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#26282a] hover:bg-[#34363a] text-[#848992] hover:text-white flex items-center justify-center cursor-pointer"
            >
              <MinusSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          )}
          {which === 1 && !showSecondPanel && (
            <button
              type="button"
              onClick={() => setShowSecondPanel(true)}
              aria-label="Show second bet panel"
              className="absolute right-0 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#26282a] hover:bg-[#34363a] text-[#848992] hover:text-white flex items-center justify-center cursor-pointer"
            >
              <PlusSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-[minmax(0,0.92fr)_minmax(0,1.15fr)] gap-2 sm:gap-2.5 items-stretch">
          <div className="min-w-0 flex flex-col justify-between gap-1 sm:gap-1.5">
            <div className="h-[31px] sm:h-[38px] rounded-full bg-[#0d0e0f] px-1.5 flex items-center gap-1 border border-[#2a2b2d]">
              <button
                type="button"
                aria-label={`Decrease Bet ${which}`}
                onClick={() => adjustAmount(which, -5)}
                className="w-[22px] h-[22px] sm:w-[26px] sm:h-[26px] rounded-full bg-[#2c2d30] hover:bg-[#3a3c40] text-[#b4b8c0] flex items-center justify-center cursor-pointer shrink-0"
              >
                <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
              <BetAmountInput
                value={panel.amount}
                label={`Bet ${which} amount`}
                onChange={(val) => setAmount(which, val)}
              />
              <button
                type="button"
                aria-label={`Increase Bet ${which}`}
                onClick={() => adjustAmount(which, 5)}
                className="w-[22px] h-[22px] sm:w-[26px] sm:h-[26px] rounded-full bg-[#2c2d30] hover:bg-[#3a3c40] text-[#b4b8c0] flex items-center justify-center cursor-pointer shrink-0"
              >
                <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 sm:gap-1.5">
              {PRESET_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(which, preset)}
                  className="h-[22px] sm:h-[26px] rounded-full bg-[#141516] hover:bg-[#232528] border border-[#232528] text-[11px] sm:text-[12.5px] font-medium text-[#7d828b] hover:text-white tabular-nums transition cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="min-w-0 flex">
            {isFlyingWithBet ? (
              <button
                type="button"
                onClick={() => handlePanelPrimaryClick(which)}
                className="w-full min-h-[76px] sm:min-h-[96px] rounded-[15px] sm:rounded-[18px] bg-[#d07206] hover:bg-[#de7b08] active:scale-[0.985] border border-[#f5cb86]/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] text-white flex flex-col items-center justify-center transition cursor-pointer"
              >
                <span className="text-[17px] sm:text-[19px] font-normal leading-tight">Cash Out</span>
                <span className="text-[18px] sm:text-[20px] font-normal tabular-nums leading-tight mt-0.5">
                  {formatEtb(potentialCash)} <span className="text-[14px] sm:text-[16px] font-normal">ETB</span>
                </span>
              </button>
            ) : panel.queuedForNext ? (
              <button
                type="button"
                onClick={() => handlePanelPrimaryClick(which)}
                className="w-full min-h-[76px] sm:min-h-[96px] rounded-[15px] sm:rounded-[18px] bg-[#cb011a] hover:bg-[#dc0a24] active:scale-[0.985] border border-[#ff8a96]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] text-white flex flex-col items-center justify-center transition cursor-pointer"
              >
                <span className="text-[17px] sm:text-[19px] font-normal leading-tight">Cancel</span>
                <span className="text-[10.5px] sm:text-[11px] text-rose-100/90 mt-0.5">
                  {phase === 'waiting' ? 'Ready for takeoff' : 'Waiting for next round'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handlePanelPrimaryClick(which)}
                className="w-full min-h-[76px] sm:min-h-[96px] rounded-[15px] sm:rounded-[18px] bg-[#28a909] hover:bg-[#2db90b] active:scale-[0.985] border border-[#9be888]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.48)] text-white flex flex-col items-center justify-center transition cursor-pointer"
              >
                <span className="text-[18px] sm:text-[21px] font-normal leading-tight">Bet</span>
                <span className="text-[19px] sm:text-[22px] font-normal tabular-nums leading-tight mt-0.5">
                  {formatEtb(panel.amount)} <span className="text-[15px] sm:text-[18px] font-normal">ETB</span>
                </span>
              </button>
            )}
          </div>
        </div>

        {panel.mode === 'auto' && (
          <div className="pt-1.5 border-t border-[#2a2c30] flex flex-wrap items-center justify-between gap-1.5 text-[10.5px]">
            <button
              type="button"
              role="switch"
              aria-checked={panel.autoBet}
              onClick={() => {
                aviatorSound.unlock();
                aviatorSound.playBetClick();
                setter((prev) => ({ ...prev, autoBet: !prev.autoBet }));
              }}
              className="inline-flex items-center gap-1.5 text-slate-300 font-medium cursor-pointer"
            >
              <span>Auto Bet</span>
              <span
                className={`relative w-8 h-4 rounded-full border transition-colors ${
                  panel.autoBet
                    ? 'bg-[#28a909] border-[#4ade80]/60'
                    : 'bg-[#0d0e0f] border-[#3a3d42]'
                }`}
              >
                <span
                  className={`absolute top-[1px] w-3 h-3 rounded-full bg-white shadow transition-transform ${
                    panel.autoBet ? 'left-[16px]' : 'left-[1px]'
                  }`}
                />
              </span>
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                role="switch"
                aria-checked={panel.autoCashoutEnabled}
                onClick={() => {
                  aviatorSound.unlock();
                  aviatorSound.playBetClick();
                  setter((prev) => ({ ...prev, autoCashoutEnabled: !prev.autoCashoutEnabled }));
                }}
                className="inline-flex items-center gap-1.5 text-slate-300 font-medium cursor-pointer"
              >
                <span>Auto Cash Out</span>
                <span
                  className={`relative w-8 h-4 rounded-full border transition-colors ${
                    panel.autoCashoutEnabled
                      ? 'bg-[#28a909] border-[#4ade80]/60'
                      : 'bg-[#0d0e0f] border-[#3a3d42]'
                  }`}
                >
                  <span
                    className={`absolute top-[1px] w-3 h-3 rounded-full bg-white shadow transition-transform ${
                      panel.autoCashoutEnabled ? 'left-[16px]' : 'left-[1px]'
                    }`}
                  />
                </span>
              </button>
              <input
                type="number"
                step="0.1"
                min="1.1"
                value={panel.autoCashoutTarget}
                onChange={(e) =>
                  setter((prev) => ({
                    ...prev,
                    autoCashoutTarget: Math.max(1.1, parseFloat(e.target.value) || 2.0),
                  }))
                }
                aria-label={`Auto cash out multiplier for bet ${which}`}
                className="w-14 h-6 px-1.5 rounded-full bg-[#0d0e0f] border border-[#3a3d42] text-white text-[11px] text-center font-bold tabular-nums focus:border-[#28a909] focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>
    );
  };

  const idleBobY = phase === 'waiting' ? Math.sin(elapsedMs * 0.014) * 1.4 : 0;
  const intro = resolveAviatorIntroStep(introElapsedMs);

  // Full authentic Zplay -> SPRIBE splash -> Connection... launch flow (00:14 - 00:26 in video)
  if (!useExternalFrame && intro.phase !== 'live') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${game.title} loading`}
        className="fixed inset-0 z-[70] bg-black text-slate-100 flex flex-col overflow-hidden font-['Inter',sans-serif]"
      >
        <LiveLogoFilterDefs />

        {intro.phase === 'zplay-loading' && (
          <div className="flex-1 bg-[#0b121c] flex flex-col">
            <div className="h-[46px] px-3 bg-[#101b29] border-b border-white/5 flex items-center justify-between">
              <div className="h-4 w-24 rounded-full bg-[#1d2b3d] animate-pulse" />
              <div className="flex items-center gap-2">
                <div className="h-5 w-16 rounded-full bg-[#1d2b3d] animate-pulse" />
                <div className="h-6 w-6 rounded-full bg-[#1d2b3d] animate-pulse" />
              </div>
            </div>
            <div className="py-2 text-center text-[11px] font-semibold text-white/75 border-b border-white/5">
              31.12.2026 · GMT+3
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-3 pb-16">
              <div className="w-10 h-10 rounded-full border-[2.5px] border-[#27b952]/20 border-t-[#27b952] animate-spin" />
            </div>
          </div>
        )}

        {intro.phase === 'dark-handoff' && (
          <div className="flex-1 bg-[#2b2c30]" />
        )}

        {(intro.phase === 'spribe-splash' || intro.phase === 'connecting') && (
          <div className="flex-1 min-h-0 flex flex-col bg-black">
            {/* Animated Top Header matching 00:19 - 00:26 */}
            <header
              className={`h-[46px] px-3 bg-[#1b1c1d] border-b border-[#242628] flex items-center justify-between shrink-0 gap-2 transition-opacity duration-300 ${
                intro.headerVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <div className="relative flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="More Games - Back to Zplay"
                  className={`inline-flex items-center gap-1.5 rounded-full transition-all duration-300 cursor-pointer shrink-0 ${
                    intro.moreGamesExpanded
                      ? 'bg-gradient-to-r from-[#7c3aed] to-[#9333ea] pr-3 pl-0.5 py-0.5 shadow-lg'
                      : 'bg-transparent p-0'
                  }`}
                >
                  <PurpleMoreGamesIcon className="w-[30px] h-[30px]" />
                  {intro.moreGamesExpanded && (
                    <span className="text-[12px] font-bold text-white whitespace-nowrap leading-none">
                      More Games ↑
                    </span>
                  )}
                </button>
                {intro.showWordmark && (
                  <AviatorWordmark
                    color={brandColor}
                    label={game.title}
                    className="h-[24px] w-auto shrink-0"
                  />
                )}
                {intro.phase === 'connecting' && !intro.moreGamesExpanded && (
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[6px] top-[26px] w-5 h-5 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] animate-pulse"
                    fill="currentColor"
                  >
                    <path d="M9 11.24V7.5C9 6.12 10.12 5 11.5 5S14 6.12 14 7.5v3.74c1.21-.81 2-2.18 2-3.74C16 5.01 13.99 3 11.5 3S7 5.01 7 7.5c0 1.56.79 2.93 2 3.74zm9.84 4.63-4.54-2.26c-.17-.07-.35-.11-.54-.11H13v-6c0-.83-.67-1.5-1.5-1.5S10 6.67 10 7.5v10.74l-3.43-.72c-.08-.01-.15-.03-.24-.03-.31 0-.59.13-.79.33l-.79.8 4.94 4.94c.27.27.65.44 1.06.44h6.79c.75 0 1.33-.55 1.44-1.28l.75-5.27c.01-.07.02-.14.02-.2 0-.62-.38-1.16-.91-1.38z" />
                  </svg>
                )}
              </div>

              <div
                className={`flex items-center gap-2 shrink-0 transition-opacity duration-300 ${
                  intro.showRightActions ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <span className="text-[15px] font-bold text-white tabular-nums tracking-tight whitespace-nowrap mr-0.5">
                  {formatEtb(balance)}{' '}
                  <span className="text-[13.5px] font-semibold text-white">ETB</span>
                </span>
                <button
                  type="button"
                  onClick={onOpenChat}
                  aria-label="Open support chat"
                  className="w-[30px] h-[30px] rounded-full bg-[#2a2c2f] flex items-center justify-center text-[#e2e4e9] cursor-pointer shrink-0"
                >
                  <MessageCircle className="w-4 h-4 fill-current" />
                </button>
                {intro.phase === 'connecting' && (
                  <span
                    aria-hidden="true"
                    className="w-[30px] h-[30px] rounded-full bg-[#2a2c2f] flex items-center justify-center text-[#e2e4e9] shrink-0"
                  >
                    <Menu className="w-4 h-4" />
                  </span>
                )}
              </div>
            </header>

            <div className="flex-1 flex flex-col items-center justify-center px-6">
              {intro.phase === 'spribe-splash' ? (
                <div className="flex flex-col items-center text-center gap-3">
                  <span className="text-[10.5px] font-medium tracking-[0.14em] text-white/80 uppercase">
                    POWERED BY
                  </span>
                  {isJetX ? (
                    <div className="flex items-center gap-2.5">
                      <SpribeDotSphere className="w-11 h-11" />
                      <span className="text-[28px] font-black tracking-[0.06em] text-white">
                        ZPLAY
                      </span>
                    </div>
                  ) : (
                    <SpribeOfficialLogo variant="splash" />
                  )}
                  <div className="aviator-main-spinner mt-1" aria-hidden="true">
                    <div />
                    <div />
                    <div />
                  </div>
                </div>
              ) : (
                <p className="text-[16px] font-medium text-white tracking-wide">
                  Connection...
                </p>
              )}
            </div>
          </div>
        )}

        {intro.footerVisible && renderLuckyJackpotFooter()}
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${game.title} live game`}
      onPointerDown={() => aviatorSound.unlock()}
      className="fixed inset-0 z-[70] bg-[#0e0f10] text-slate-100 flex flex-col overflow-hidden font-['Inter',sans-serif]"
    >
      <LiveLogoFilterDefs />
      {/* Game container sized strictly above the 40px RGS in-game panel */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Top Header Bar matched to real Aviator */}
      <header className="h-[42px] sm:h-[46px] px-2.5 sm:px-3 bg-[#1b1c1d] border-b border-[#242628] flex items-center justify-between shrink-0 gap-2">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="More Games - Back to Zplay"
            title="More Games (Back to Zplay)"
            className="rounded-full flex items-center shrink-0 cursor-pointer hover:brightness-110 transition"
          >
            <PurpleMoreGamesIcon className="w-[26px] h-[26px] sm:w-[30px] sm:h-[30px]" />
          </button>
          <AviatorWordmark color={brandColor} label={game.title} className="h-[21px] sm:h-[24px] w-auto shrink-0" />
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="text-[14px] sm:text-[15px] font-bold text-white tabular-nums tracking-tight whitespace-nowrap mr-0.5">
            {formatEtb(balance)}{' '}
            <span className="text-[12.5px] sm:text-[13.5px] font-semibold text-white">ETB</span>
          </span>
          <button
            type="button"
            onClick={onOpenChat}
            aria-label="Open support chat"
            className="w-[28px] h-[28px] sm:w-[30px] sm:h-[30px] rounded-full bg-[#2a2c2f] hover:bg-[#383b40] flex items-center justify-center text-[#e2e4e9] cursor-pointer shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Game menu"
            className="w-[28px] h-[28px] sm:w-[30px] sm:h-[30px] rounded-full bg-[#2a2c2f] hover:bg-[#383b40] flex items-center justify-center text-[#e2e4e9] cursor-pointer shrink-0"
          >
            <Menu className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </header>

      {/* Dropdown game menu */}
      {menuOpen && (
        <div className="bg-[#232528] border-b border-[#34373b] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs z-40">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to Zplay Games"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              More Games
            </button>
            <button
              type="button"
              onClick={() => {
                setFairOpen(true);
                setMenuOpen(false);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#151618] border border-[#28a909]/50 text-[#4ade80] font-semibold cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Provably Fair
            </button>
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#151618] text-slate-200 cursor-pointer"
            >
              {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              {soundOn ? 'Sound On' : 'Muted'}
            </button>
          </div>
          {mode === 'demo' && (
            <button
              type="button"
              onClick={() => {
                void onGrantDemoFunds();
                setMenuOpen(false);
              }}
              className="px-3 py-1 rounded-full bg-[#28a909] hover:bg-[#2db90b] text-white font-bold cursor-pointer"
            >
              Add +1,000 Play ETB
            </button>
          )}
        </div>
      )}

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
        <div className="max-w-7xl mx-auto p-1 sm:p-2 grid grid-cols-1 lg:grid-cols-12 gap-1 sm:gap-2 items-start">
          {/* Desktop Left / Mobile Bottom: Compact Pill-Row Live Bets Table */}
          <aside className="order-2 lg:order-1 lg:col-span-4 rounded-[16px] bg-[#1b1c1d] overflow-hidden flex flex-col">
            <div className="px-2.5 pt-2.5 pb-1.5 flex items-center justify-center">
              <div className="grid grid-cols-3 w-full max-w-[330px] p-[2px] rounded-full bg-[#141516]">
                {(
                  [
                    { id: 'all', label: 'All Bets' },
                    { id: 'previous', label: 'Previous' },
                    { id: 'top', label: 'Top' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBetsTab(tab.id)}
                    className={`py-1.5 rounded-full text-[12px] font-medium transition cursor-pointer ${
                      betsTab === tab.id ? 'bg-[#2c2d30] text-white' : 'text-[#9ca3af] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-2.5 pb-1.5 space-y-1 border-b border-[#252629]">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <AvatarCluster seed={roundSeed} size="sm" />
                  <p className="text-[11px] text-white font-semibold tabular-nums leading-none">
                    {phase === 'waiting'
                      ? `${displayedTotalBets}/${displayedTotalBets}`
                      : `${displayedActiveBets}/${totalBetsTarget}`}{' '}
                    <span className="text-[#9ca3af] font-normal">Bets</span>
                  </p>
                </div>
                <div className="text-right tabular-nums leading-tight">
                  <p className="text-[16px] font-bold text-white">{formatEtb(totalRoundWin)}</p>
                  <p className="text-[10px] text-[#9ca3af]">Total win ETB</p>
                </div>
              </div>
              <div className="h-[2.5px] rounded-full bg-[#2c2d30] overflow-hidden">
                <div
                  className="h-full bg-[#28a909] transition-all duration-150"
                  style={{ width: `${betProgressPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-12 px-3 py-1 text-[9.5px] text-[#7c7d80] font-medium">
              <span className="col-span-5">Player</span>
              <span className="col-span-3 text-right">Bet ETB</span>
              <span className="col-span-2 text-center">X</span>
              <span className="col-span-2 text-right">Win ETB</span>
            </div>

            <div className="max-h-[260px] lg:max-h-[520px] overflow-y-auto z-scroll px-1.5 pb-1.5 space-y-0.5">
              {activeBetsList.length === 0 ? (
                <p className="py-6 text-center text-[11px] text-slate-500">
                  No bets recorded in this tab yet.
                </p>
              ) : (
                activeBetsList.map((row) => {
                  const won = row.cashedOutAt !== null;
                  return (
                    <div
                      key={row.id}
                      className={`grid grid-cols-12 items-center px-1.5 py-0.5 rounded-full text-[10.5px] border transition-colors duration-150 ${
                        won
                          ? 'bg-[#123405] border-[#427f00]'
                          : row.isUser
                          ? 'bg-[#202630] border-[#34b4ff]/60'
                          : 'bg-[#101112] border-transparent'
                      }`}
                    >
                      <div className="col-span-5 flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-[9px] font-bold text-white border border-white/15"
                          style={{ backgroundColor: row.avatarColor }}
                        >
                          {row.player[0].toUpperCase()}
                        </span>
                        <span className="text-[10.5px] text-[#cbd0d6] font-medium truncate">
                          {row.player}
                        </span>
                      </div>
                      <span className="col-span-3 text-right font-semibold text-white tabular-nums">
                        {formatEtb(row.bet)}
                      </span>
                      <div className="col-span-2 flex justify-center">
                        {row.cashedOutAt !== null && (
                          <span
                            className={`px-1 py-0.5 rounded-full bg-black/55 text-[9.5px] font-bold tabular-nums ${getRealMultiplierColor(
                              row.cashedOutAt
                            )}`}
                          >
                            {row.cashedOutAt.toFixed(2)}x
                          </span>
                        )}
                      </div>
                      <span className="col-span-2 text-right font-semibold text-white tabular-nums">
                        {row.win !== null ? formatEtb(row.win) : ''}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Provably Fair footer row inside All Bets panel */}
            <button
              type="button"
              onClick={() => setFairOpen(true)}
              className="w-full px-2.5 py-1.5 border-t border-[#252629] flex items-center justify-between text-[10px] text-[#9ca3af] hover:text-white bg-[#161719] cursor-pointer transition"
            >
              <span className="inline-flex items-center gap-1 font-medium text-slate-200">
                <ShieldCheck className="w-3 h-3 text-[#28a909]" />
                Provably Fair Game
              </span>
              <span>
                Powered by <strong className="text-white font-bold tracking-wide">SPRIBE</strong>
              </span>
            </button>
          </aside>

          {/* Desktop Right / Mobile Top: History Strip + Flight Canvas + Dual Bet Panels */}
          <main className="order-1 lg:order-2 lg:col-span-8 space-y-1 sm:space-y-2 min-w-0">
            {/* Compact Bare-Text Multiplier History Strip */}
            <div className="relative flex items-center gap-1.5 px-1 h-[24px] sm:h-[30px]">
              <div className="relative flex-1 min-w-0">
                <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar leading-[1.2] py-0.5 pr-6">
                  {history.slice(0, 14).map((val, idx) => (
                    <span
                      key={`${val}-${idx}`}
                      className={`text-[11.5px] sm:text-[12.5px] font-semibold tabular-nums leading-[1.2] shrink-0 ${getRealMultiplierColor(
                        val
                      )}`}
                    >
                      {val.toFixed(2)}x
                    </span>
                  ))}
                </div>
                <div className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#0e0f10] via-[#0e0f10]/85 to-transparent" />
              </div>
              <button
                type="button"
                onClick={() => setShowAllHistory((v) => !v)}
                aria-label="Toggle full multiplier history"
                className="h-[20px] sm:h-[22px] px-2 sm:px-2.5 rounded-full bg-[#222426] border border-[#3a3d42] text-slate-300 hover:text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <MoreHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              {showAllHistory && (
                <div className="absolute top-7 sm:top-8 right-0 left-0 z-30 rounded-xl bg-[#1b1c1d] border border-[#34373c] p-2.5 shadow-2xl space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300">
                    <History className="w-3 h-3" />
                    Round History
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {history.map((val, idx) => (
                      <span
                        key={`${val}-${idx}`}
                        className={`px-2 py-0.5 rounded-full bg-[#101112] text-[10.5px] font-bold tabular-nums ${getRealMultiplierColor(
                          val
                        )}`}
                      >
                        {val.toFixed(2)}x
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Viewport-Adaptive Black Flight Canvas: compact (~176px) in short preview iframes, tall (~234px) on full mobile screens */}
            <div className="relative rounded-[14px] sm:rounded-[16px] overflow-hidden bg-black border border-[#242629] h-[clamp(174px,28vh,234px)] sm:h-[296px] lg:h-[360px] select-none">
              {/* Full-coverage sunburst rays anchored strictly at bottom-left corner (matches video: 10° period, #0d0d0f/#000000, clockwise 12.6°/s) */}
              <div
                className="pointer-events-none absolute will-change-transform"
                style={{
                  width: '280vmax',
                  height: '280vmax',
                  left: '-140vmax',
                  bottom: '-140vmax',
                  background:
                    'repeating-conic-gradient(from 0deg at 50% 50%, #0d0d0f 0deg 5deg, #000000 5deg 10deg)',
                  transform:
                    phase === 'flying'
                      ? `rotate(${((elapsedMs * 0.0126) % 360).toFixed(2)}deg) translateZ(0)`
                      : phase === 'crashed'
                      ? `rotate(${((freezeElapsedRef.current * 0.0126) % 360).toFixed(2)}deg) translateZ(0)`
                      : 'rotate(0deg) translateZ(0)',
                }}
              />

              {/* Dynamic Multiplier-Band Radial Glow behind live multiplier (smooth falloff with zero muddy outer band) */}
              {phase === 'flying' && (
                <div
                  className="pointer-events-none absolute inset-0 transition-colors duration-500"
                  style={{
                    background: `radial-gradient(ellipse 62% 58% at 50% 48%, ${ambientGlow}, transparent 72%)`,
                  }}
                />
              )}

              {/* Solid Crimson Flight Trajectory Curve & Rich Vertical Drop Fill */}
              {phase === 'flying' && (
                <svg
                  viewBox="0 0 480 240"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  <defs>
                    <linearGradient id="realAviatorFill" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor={brandColor} stopOpacity="0.68" />
                      <stop offset="55%" stopColor={brandColor} stopOpacity="0.42" />
                      <stop offset="100%" stopColor={brandColor} stopOpacity="0.16" />
                    </linearGradient>
                  </defs>
                  <path
                    d={`M 0 240 Q ${coords.controlX} ${coords.controlY} ${coords.tipX} ${coords.tipY} L ${coords.tipX} 240 Z`}
                    fill="url(#realAviatorFill)"
                  />
                  <path
                    d={`M 0 240 Q ${coords.controlX} ${coords.controlY} ${coords.tipX} ${coords.tipY}`}
                    stroke={brandColor}
                    strokeOpacity="0.32"
                    strokeWidth="10"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={`M 0 240 Q ${coords.controlX} ${coords.controlY} ${coords.tipX} ${coords.tipY}`}
                    stroke={brandColor}
                    strokeWidth="4.8"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
              )}

              {/* Red Biplane pinned cleanly under rear belly (22%, 86%) onto curve tip */}
              {(phase === 'flying' || (phase === 'crashed' && flyOffProgress < 0.98)) && (
                <div
                  className="absolute pointer-events-none z-10 will-change-[transform,opacity]"
                  style={{
                    left: `${(coords.tipX / 480) * 100}%`,
                    top: `${(coords.tipY / 240) * 100}%`,
                    opacity:
                      phase === 'crashed'
                        ? flyOffProgress > 0.72
                          ? Math.max(0, 1 - (flyOffProgress - 0.72) / 0.28)
                          : 1
                        : 1,
                    transformOrigin: '18% 92%',
                    transform: `translate3d(-18%, -92%, 0) translateY(${(
                      phase === 'flying' ? Math.sin(elapsedMs * 0.045) * 0.7 : 0
                    ).toFixed(2)}px) rotate(${(coords.pitchDeg * 0.85).toFixed(1)}deg)`,
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-3 rounded-full"
                    style={{
                      background:
                        'radial-gradient(ellipse 68% 58% at 52% 54%, rgba(229, 5, 57, 0.24), rgba(229, 5, 57, 0.0) 70%)',
                    }}
                  />
                  <RealAviatorPlane
                    accent={brandColor}
                    propellerPhase={elapsedMs / 190 + 0.001}
                    className="w-[88px] sm:w-[116px] lg:w-[136px]"
                  />
                </div>
              )}

              {/* Waiting screen parked plane tucked cleanly in bottom-left corner with zero card overlap */}
              {phase === 'waiting' && (
                <div
                  className="absolute left-2 bottom-2 pointer-events-none z-10 will-change-transform"
                  style={{ transform: `translate3d(0, ${idleBobY.toFixed(2)}px, 0) rotate(0deg)` }}
                >
                  <RealAviatorPlane
                    accent={brandColor}
                    propellerPhase={elapsedMs / 320 + 0.001}
                    className="w-[98px] sm:w-[128px] lg:w-[152px]"
                  />
                </div>
              )}

              {/* Centered Arena States (lifted gently in waiting phase to stay completely clear of plane & player pill) */}
              <div
                className={`relative z-20 h-full flex flex-col items-center justify-center text-center px-3 ${
                  phase === 'waiting' ? 'pb-3 sm:pb-2' : 'pb-1'
                }`}
              >
                {phase === 'waiting' && (
                  <div className="flex flex-col items-center text-center">
                    {isJetX ? (
                      <div className="flex items-center gap-2 sm:gap-2.5">
                        <span className="text-[20px] sm:text-[26px] font-black italic tracking-[-0.04em] text-white leading-none">
                          ZPLAY
                        </span>
                        <span className="h-5 sm:h-6 w-[1.5px] bg-white/45 rounded-full" />
                        <AviatorWordmark
                          color={brandColor}
                          label={game.title}
                          className="h-5 sm:h-7 w-auto"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 sm:gap-3">
                        <UfcOfficialLogo />
                        <span className="h-[32px] sm:h-[42px] w-[1px] bg-white/55 rounded-full" />
                        <div className="flex flex-col items-center leading-none gap-0.5">
                          <RealAviatorPlane
                            accent={brandColor}
                            propellerPhase={0}
                            className="w-[36px] sm:w-[46px] h-auto -rotate-[4deg]"
                          />
                          <AviatorWordmark
                            color={brandColor}
                            label={game.title}
                            className="h-[14px] sm:h-[18px] w-auto"
                          />
                        </div>
                      </div>
                    )}

                    <p className="mt-1 text-[10px] sm:text-[12px] font-extrabold tracking-[0.05em] text-white uppercase leading-none">
                      OFFICIAL PARTNERS
                    </p>

                    {/* Shrinking bright red progress bar (5s countdown) */}
                    <div className="w-[174px] sm:w-[238px] h-[3px] sm:h-[4px] rounded-full bg-[#45474b] overflow-hidden mt-1.5 sm:mt-2">
                      <div
                        className="h-full bg-[#e50539] rounded-full"
                        style={{ width: `${Math.max(0, 100 - waitProgress)}%` }}
                      />
                    </div>

                    {/* Compact olive-green SPRIBE Official Game badge card — stays clear of parked plane & player pill */}
                    <div className="mt-1.5 sm:mt-2 px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-[10px] sm:rounded-[12px] bg-gradient-to-b from-[#1e2912]/95 to-[#121909]/95 border border-[#65a324] flex flex-col items-center gap-1 shadow-[0_6px_22px_rgba(0,0,0,0.68)]">
                      {isJetX ? (
                        <div className="flex items-center gap-1.5">
                          <SpribeDotSphere className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                          <span className="text-[13px] sm:text-[15px] font-extrabold tracking-[0.06em] text-white leading-none">
                            ZPLAY
                          </span>
                        </div>
                      ) : (
                        <SpribeOfficialLogo variant="card" />
                      )}
                      <span className="inline-flex items-center gap-1 sm:gap-1.5 pl-2 pr-0.5 sm:pl-2.5 sm:pr-1 py-[2px] sm:py-[2.5px] rounded-full border border-[#6ca828] bg-[#121a08]/90 text-[9.5px] sm:text-[10.5px] font-medium text-[#b5c4a8] leading-none">
                        Official Game
                        <span className="w-[13px] h-[13px] sm:w-[16px] sm:h-[16px] rounded-full bg-[#3ba60c] flex items-center justify-center text-white">
                          <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3" strokeWidth={3} />
                        </span>
                      </span>
                      <span className="text-[9px] sm:text-[10px] font-normal text-[#b7c0af] leading-none">
                        Since 2019
                      </span>
                    </div>
                  </div>
                )}

                {phase === 'flying' && (
                  <p className="text-[48px] sm:text-[66px] lg:text-[78px] font-extrabold tracking-[-0.025em] text-white tabular-nums leading-none drop-shadow-[0_4px_22px_rgba(0,0,0,0.92)]">
                    {multiplier.toFixed(2)}x
                  </p>
                )}

                {phase === 'crashed' && (
                  <div className="space-y-0.5 sm:space-y-1 animate-flew-away-pop">
                    <p className="text-[16px] sm:text-[21px] font-medium uppercase tracking-[0.04em] text-white">
                      FLEW AWAY!
                    </p>
                    <p className="text-[48px] sm:text-[66px] lg:text-[76px] font-extrabold tracking-[-0.025em] text-[#df062c] tabular-nums leading-none drop-shadow-[0_0_22px_rgba(223,6,44,0.48)]">
                      {multiplier.toFixed(2)}x
                    </p>
                  </div>
                )}
              </div>

              {cashoutBanner ? (
                <div
                  role="status"
                  className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 pl-3 pr-1 py-1 rounded-full bg-[#123405]/95 border border-[#427f00] shadow-[0_8px_24px_rgba(0,0,0,0.65)] whitespace-nowrap"
                >
                  <div className="leading-tight text-left">
                    <span className="block text-[9px] text-white/75 font-medium">
                      You have cashed out!
                    </span>
                    <span className="block text-[13px] font-extrabold text-white tabular-nums">
                      {cashoutBanner.multiplier.toFixed(2)}x
                    </span>
                  </div>
                  <div className="px-3 py-1 rounded-full bg-[#4eaf11] text-white text-center leading-tight">
                    <span className="block text-[9px] font-medium text-lime-100">Win</span>
                    <span className="block text-[12px] font-extrabold tabular-nums">
                      {formatEtb(cashoutBanner.win)} ETB
                    </span>
                  </div>
                </div>
              ) : (
                notice && (
                  <div
                    role="alert"
                    className="aviator-alert-toast absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-2 text-[12px] font-medium leading-[14px] shadow-xl whitespace-nowrap max-w-[92%] truncate"
                  >
                    {notice}
                  </div>
                )
              )}

              {/* Bottom-Right Live Players Cluster Pill */}
              <div className="absolute bottom-1.5 right-1.5 z-10 flex items-center gap-1.5 px-1.5 py-0.5 rounded-full bg-black/85 border border-white/15">
                <AvatarCluster seed={roundSeed} size="sm" />
                <span className="text-[11.5px] sm:text-[13px] font-bold text-white tabular-nums pr-0.5 leading-none">
                  {liveWaitingPlayers}
                </span>
              </div>
            </div>

            {/* Dual Independent Real-Style Bet Panels */}
            <div
              className={`grid grid-cols-1 gap-1.5 sm:gap-2 ${
                showSecondPanel ? 'md:grid-cols-2' : 'md:grid-cols-1'
              }`}
            >
              {renderBetPanel(1, panel1)}
              {showSecondPanel && renderBetPanel(2, panel2)}
            </div>
          </main>
        </div>
      </div>

      </div>

      {lowBalanceModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Low balance notice"
          className="fixed inset-0 z-[92] bg-black/55 flex items-center justify-center p-4"
          onClick={() => setLowBalanceModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#28292C] border border-white/15 p-5 sm:p-6 space-y-5 shadow-2xl"
          >
            <p className="text-[14px] sm:text-[15px] leading-relaxed text-white/85">
              Your available balance is below the selected stake. Add play funds or continue watching the live round.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
              {mode === 'demo' && (
                <button
                  type="button"
                  onClick={async () => {
                    await onGrantDemoFunds();
                    setLowBalanceModalOpen(false);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-lg bg-[#46FDAB] hover:brightness-105 text-[#000000] text-[14px] font-bold transition cursor-pointer"
                >
                  Add +1,000 Play ETB
                </button>
              )}
              <button
                type="button"
                onClick={() => setLowBalanceModalOpen(false)}
                className="flex-1 py-2.5 px-4 rounded-lg border border-white/80 text-white text-[14px] font-semibold hover:opacity-75 transition cursor-pointer"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {fairOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Provably Fair Verification"
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setFairOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#16181c] border border-[#2c3138] p-4 sm:p-5 space-y-3 text-xs shadow-2xl max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-white font-extrabold text-sm">
                <ShieldCheck className="w-4 h-4 text-[#28a909]" />
                Provably Fair Verification
              </div>
              <button
                type="button"
                onClick={() => setFairOpen(false)}
                aria-label="Close provably fair modal"
                className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Every round commits its SHA-256 server seed hash before takeoff. After crash, the seed is revealed so you can verify the exact multiplier via HMAC-SHA256.
            </p>
            {fairState && (
              <div className="rounded-xl bg-[#0e1013] border border-[#252a30] p-3 space-y-1.5">
                <p className="font-bold text-slate-200">
                  Current Round #{fairState.roundNumber} ({fairState.phase.toUpperCase()})
                </p>
                <p className="font-mono text-[10px] text-slate-400 break-all">
                  Hash: {fairState.serverSeedHash}
                </p>
                <p className="font-mono text-[10px] text-slate-400 break-all">
                  Client Seed: {fairState.clientSeed} · Nonce: {fairState.nonce}
                </p>
              </div>
            )}
            {verifyResult && (
              <p className="rounded-xl bg-[#123405] border border-[#427f00] px-3 py-2 text-[#a3e635] font-semibold">
                {verifyResult}
              </p>
            )}
            <div className="space-y-2">
              <p className="font-bold text-slate-300">Recent Revealed Rounds</p>
              {(fairState?.history ?? []).slice(0, 5).map((h) => (
                <div
                  key={h.roundId}
                  className="rounded-xl bg-[#0e1013] border border-[#252a30] p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">Round #{h.roundNumber}</span>
                    <span className={`font-black tabular-nums ${getRealMultiplierColor(h.crashPoint)}`}>
                      {h.crashPoint.toFixed(2)}x
                    </span>
                  </div>
                  <p className="font-mono text-[10px] text-slate-500 break-all">
                    seed: {h.serverSeed}
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await apiRequest<{ serverSeedHash: string; crashPoint: number }>(
                          '/api/aviator/verify',
                          {
                            method: 'POST',
                            body: {
                              serverSeed: h.serverSeed,
                              clientSeed: h.clientSeed,
                              nonce: h.nonce,
                            },
                          }
                        );
                        setVerifyResult(
                          `Round #${h.roundNumber} verified: ${res.crashPoint.toFixed(2)}x (hash matches: ${
                            res.serverSeedHash === h.serverSeedHash ? 'YES' : 'NO'
                          })`
                        );
                      } catch {
                        setVerifyResult('Verification failed.');
                      }
                    }}
                    className="mt-1 px-2.5 py-1 rounded-lg bg-[#28a909]/20 hover:bg-[#28a909]/30 text-[#4ade80] font-bold cursor-pointer"
                  >
                    Verify Round
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {renderLuckyJackpotFooter()}
    </div>
  );
}
