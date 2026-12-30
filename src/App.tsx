import { useEffect, useState } from 'react';
import { Header, type NavTab } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { SportsView } from './components/SportsView';
import { GamesView } from './components/GamesView';
import { PopularView } from './components/PopularView';
import { DepositView } from './components/DepositView';
import { AuthModal } from './components/AuthModal';
import { AccountDrawer } from './components/AccountDrawer';
import { GameModal } from './components/GameModal';
import { GamePreviewModal } from './components/GamePreviewModal';
import { AviatorGameView } from './components/AviatorGameView';
import { SupportChatModal } from './components/SupportChatModal';
import { SideMenuDrawer } from './components/SideMenuDrawer';
import { HowToModal } from './components/HowToModal';
import { AdminDashboardView } from './components/AdminDashboardView';
import {
  apiRequest,
  makeIdempotencyKey,
  setSessionToken,
  type PublicUser,
  type ServerHealthModes,
} from './lib/api';
import {
  formatEtb,
  toggleSelection,
  type BetSelection,
  type GameItem,
} from './utils/betting';

interface UiPrefs {
  hideBalance: boolean;
  favorites: string[];
  favoriteMatches: string[];
}

const PREFS_KEY = 'zplay_ui_prefs_v1';

const DEFAULT_PREFS: UiPrefs = {
  hideBalance: false,
  favorites: ['jetx', 'aviator', 'multi-hot-5'],
  favoriteMatches: ['hull-liverpool'],
};

const DEFAULT_MODES: ServerHealthModes = {
  demoMode: true,
  payments: 'sandbox',
  aviator: 'demo',
  sports: 'demo',
  database: 'memory_session',
  adminBootstrapRequired: true,
};

function loadUiPrefs(): UiPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw) {
      return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<UiPrefs>) };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PREFS;
}

export default function App() {
  const [prefs, setPrefs] = useState<UiPrefs>(loadUiPrefs);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [healthModes, setHealthModes] = useState<ServerHealthModes>(DEFAULT_MODES);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [sportsMode, setSportsMode] = useState<'Home' | 'Live' | 'Sports'>('Home');
  const [sportsFilter, setSportsFilter] = useState<string>('Football');
  const [depositMode, setDepositMode] = useState<'deposit' | 'withdraw'>('deposit');

  const [betSlip, setBetSlip] = useState<BetSelection[]>([]);
  const [authModal, setAuthModal] = useState<'login' | 'register' | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(() =>
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('admin') === '1' : false
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [howToMode, setHowToMode] = useState<'deposit' | 'withdraw' | null>(null);
  const [previewGame, setPreviewGame] = useState<GameItem | null>(null);
  const [activeCrashGame, setActiveCrashGame] = useState<GameItem | null>(null);
  const [activeGame, setActiveGame] = useState<GameItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore quota errors
    }
  }, [prefs]);

  useEffect(() => {
    apiRequest<{ modes: ServerHealthModes }>('/api/health')
      .then((res) => setHealthModes(res.modes))
      .catch(() => {});
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(id);
  }, [toast]);

  const selectTab = (tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDeposit = () => {
    setDepositMode('deposit');
    selectTab('deposit');
  };

  const openWithdraw = () => {
    setDepositMode('withdraw');
    selectTab('deposit');
  };

  const handleSelectSportsFilter = (mode: 'Home' | 'Live' | 'Sports', sport = 'Football') => {
    setSportsMode(mode);
    setSportsFilter(sport);
    selectTab('sports');
  };

  const handleAuthenticated = (nextUser: PublicUser) => {
    setUser(nextUser);
    setAuthModal(null);
    notify(`Signed in as ${nextUser.username}`);
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    }
    setSessionToken(null);
    setUser(null);
    setAccountOpen(false);
    setAdminOpen(false);
    notify('You have been logged out securely.');
  };

  const handleToggleFavoriteGame = (gameId: string) => {
    setPrefs((prev) => {
      const exists = prev.favorites.includes(gameId);
      const favorites = exists
        ? prev.favorites.filter((id) => id !== gameId)
        : [gameId, ...prev.favorites];
      return { ...prev, favorites };
    });
  };

  const handleToggleFavoriteMatch = (matchId: string) => {
    setPrefs((prev) => {
      const exists = prev.favoriteMatches.includes(matchId);
      const favoriteMatches = exists
        ? prev.favoriteMatches.filter((id) => id !== matchId)
        : [matchId, ...prev.favoriteMatches];
      return { ...prev, favoriteMatches };
    });
  };

  const handleTogglePick = (pick: BetSelection) => {
    setBetSlip((prev) => toggleSelection(prev, pick));
  };

  const handlePlaceBet = async (stake: number): Promise<boolean> => {
    if (!user) {
      setAuthModal('login');
      notify('Please sign in to place your bet.');
      return false;
    }
    if (stake < 10) {
      notify('Minimum bet stake is 10 ETB.');
      return false;
    }
    try {
      const res = await apiRequest<{
        bet: { odds: number; payout: number };
        user: PublicUser;
      }>('/api/sports/bets', {
        method: 'POST',
        idempotencyKey: makeIdempotencyKey('sp'),
        body: {
          stake,
          selections: betSlip.map((sel) => ({
            matchId: sel.matchId,
            matchTitle: sel.matchTitle,
            pick: sel.pick,
            odds: sel.odds,
          })),
        },
      });
      setUser(res.user);
      setBetSlip([]);
      notify(`Bet accepted @ ${res.bet.odds.toFixed(2)}x! Potential win: ${formatEtb(res.bet.payout)} ETB`);
      return true;
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Bet rejected by server.');
      return false;
    }
  };

  const handleGrantDemoFunds = async () => {
    if (!user) {
      setAuthModal('login');
      notify('Sign in first to add demo play credit.');
      return;
    }
    try {
      const res = await apiRequest<{ user: PublicUser }>('/api/wallet/demo-faucet', {
        method: 'POST',
        body: { amount: 1000 },
      });
      setUser(res.user);
      notify('+1,000.00 ETB DEMO credit added to your wallet.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add demo credits.');
    }
  };

  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';
  const balance = user?.wallet.availableBalance ?? 0;

  return (
    <div className="min-h-screen bg-[#0b121c] text-slate-100 flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={selectTab}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenLogin={() => setAuthModal('login')}
        onOpenRegister={() => setAuthModal('register')}
        onOpenAccount={() => setAccountOpen(true)}
        onOpenDeposit={openDeposit}
        onOpenSupport={() => setSupportOpen(true)}
        onOpenMessages={() => setAccountOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        isAdmin={isAdmin}
        isLoggedIn={Boolean(user)}
        balance={balance}
        hideBalance={prefs.hideBalance}
        unreadCount={user?.stats.unreadNotifications ?? 0}
      />

      <main className="flex-1">
        {activeTab === 'home' && (
          <HomeView
            onSelectTab={selectTab}
            onSelectSportsFilter={handleSelectSportsFilter}
            onLaunchGame={(game) => {
              if (game.id === 'aviator') {
                setActiveCrashGame(game);
              } else {
                setPreviewGame(game);
              }
            }}
            onOpenDeposit={openDeposit}
            onOpenWithdraw={openWithdraw}
            onOpenHowTo={(type) => setHowToMode(type)}
            onOpenSupport={() => setSupportOpen(true)}
            onNotify={notify}
          />
        )}

        {activeTab === 'sports' && (
          <SportsView
            initialMode={sportsMode}
            initialSport={sportsFilter}
            feedMode={healthModes.sports}
            betSlip={betSlip}
            onTogglePick={handleTogglePick}
            onReplaceSlip={setBetSlip}
            onClearSlip={() => setBetSlip([])}
            onPlaceBet={handlePlaceBet}
            favoriteMatches={prefs.favoriteMatches}
            onToggleFavoriteMatch={handleToggleFavoriteMatch}
            onOpenDeposit={openDeposit}
            onOpenWithdraw={openWithdraw}
            onOpenHowTo={(type) => setHowToMode(type)}
            onOpenSupport={() => setSupportOpen(true)}
            onNotify={notify}
          />
        )}

        {activeTab === 'deposit' && (
          <DepositView
            initialMode={depositMode}
            user={user}
            paymentsMode={healthModes.payments}
            onUserUpdated={setUser}
            onRequireLogin={() => setAuthModal('login')}
            onOpenHowTo={(type) => setHowToMode(type)}
            onOpenSupport={() => setSupportOpen(true)}
            onNotify={notify}
          />
        )}

        {activeTab === 'games' && (
          <GamesView
            favorites={prefs.favorites}
            onToggleFavorite={handleToggleFavoriteGame}
            onLaunchGame={(game) => {
              if (game.id === 'aviator') {
                setActiveCrashGame(game);
              } else {
                setPreviewGame(game);
              }
            }}
            onOpenDeposit={openDeposit}
            onOpenWithdraw={openWithdraw}
            onOpenHowTo={(type) => setHowToMode(type)}
            onOpenSupport={() => setSupportOpen(true)}
            onNotify={notify}
          />
        )}

        {activeTab === 'popular' && (
          <PopularView
            favorites={prefs.favorites}
            onToggleFavorite={handleToggleFavoriteGame}
            onLaunchGame={(game) => {
              if (game.id === 'aviator') {
                setActiveCrashGame(game);
              } else {
                setPreviewGame(game);
              }
            }}
            onOpenDeposit={openDeposit}
            onOpenWithdraw={openWithdraw}
            onOpenHowTo={(type) => setHowToMode(type)}
            onOpenSupport={() => setSupportOpen(true)}
            onNotify={notify}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={selectTab} />

      <button
        type="button"
        onClick={() => setSupportOpen(true)}
        aria-label="Open support center"
        className="fixed bottom-[72px] lg:bottom-6 right-3.5 lg:right-6 z-40 w-[52px] h-[52px] sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#58a8ff] via-[#5d84ff] to-[#6d74ff] ring-4 ring-[#5c95ff]/25 shadow-[0_6px_22px_rgba(88,136,255,0.5)] flex items-center justify-center text-white hover:scale-105 active:scale-95 transition animate-float-chat cursor-pointer"
      >
        <svg viewBox="0 0 28 28" className="w-8 h-8" aria-hidden="true">
          <path
            d="M14 4.5c-5.5 0-9.8 3.8-9.8 8.6 0 2.5 1.2 4.8 3.2 6.4l-.8 3.4 3.5-1.7c1.2.4 2.5.6 3.9.6 5.5 0 9.8-3.8 9.8-8.7 0-4.8-4.3-8.6-9.8-8.6Z"
            fill="#ffffff"
            stroke="#111827"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="10.2" cy="13.1" r="1.15" fill="#111827" />
          <circle cx="14" cy="13.1" r="1.15" fill="#111827" />
          <circle cx="17.8" cy="13.1" r="1.15" fill="#111827" />
        </svg>
      </button>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-24 left-1/2 -translate-x-1/2 z-[95] max-w-[92vw] sm:max-w-md px-4 py-2.5 rounded-xl bg-[#16283a] border border-[#27b952]/70 text-white text-xs sm:text-sm font-semibold shadow-2xl text-center"
        >
          {toast}
        </div>
      )}

      {authModal && (
        <AuthModal
          mode={authModal}
          onSwitchMode={setAuthModal}
          onClose={() => setAuthModal(null)}
          onAuthenticated={handleAuthenticated}
          onNotify={notify}
        />
      )}

      {accountOpen && user && (
        <AccountDrawer
          user={user}
          hideBalance={prefs.hideBalance}
          onToggleHideBalance={() =>
            setPrefs((prev) => ({ ...prev, hideBalance: !prev.hideBalance }))
          }
          onUserUpdated={setUser}
          onClose={() => setAccountOpen(false)}
          onOpenDeposit={() => {
            setAccountOpen(false);
            openDeposit();
          }}
          onOpenWithdraw={() => {
            setAccountOpen(false);
            openWithdraw();
          }}
          onOpenSupport={() => {
            setAccountOpen(false);
            setSupportOpen(true);
          }}
          onOpenAdmin={() => {
            setAccountOpen(false);
            setAdminOpen(true);
          }}
          onLogout={() => void handleLogout()}
          onNotify={notify}
        />
      )}

      {menuOpen && (
        <SideMenuDrawer
          activeTab={activeTab}
          isAdmin={isAdmin}
          onSelectTab={selectTab}
          onOpenSupport={() => setSupportOpen(true)}
          onOpenAdmin={() => setAdminOpen(true)}
          onOpenResponsibleGambling={() => {
            if (user) {
              setAccountOpen(true);
            } else {
              setAuthModal('login');
            }
          }}
          onClose={() => setMenuOpen(false)}
          onNotify={notify}
        />
      )}

      {supportOpen && (
        <SupportChatModal
          user={user}
          onRequireLogin={() => {
            setSupportOpen(false);
            setAuthModal('login');
          }}
          onClose={() => setSupportOpen(false)}
        />
      )}

      {adminOpen && (
        <AdminDashboardView
          user={user}
          onAuthenticated={handleAuthenticated}
          onRequireLogin={() => setAuthModal('login')}
          onClose={() => setAdminOpen(false)}
          onNotify={notify}
        />
      )}

      {howToMode && (
        <HowToModal
          type={howToMode}
          onClose={() => setHowToMode(null)}
          onProceed={howToMode === 'deposit' ? openDeposit : openWithdraw}
        />
      )}

      {previewGame && (
        <GamePreviewModal
          game={previewGame}
          isFavorite={prefs.favorites.includes(previewGame.id)}
          onToggleFavorite={handleToggleFavoriteGame}
          onClose={() => setPreviewGame(null)}
          onPlayNow={(game) => {
            setPreviewGame(null);
            if (game.isCrash) {
              setActiveCrashGame(game);
            } else {
              setActiveGame(game);
            }
          }}
        />
      )}

      {activeCrashGame && (
        <AviatorGameView
          game={activeCrashGame}
          balance={balance}
          isLoggedIn={Boolean(user)}
          mode={healthModes.aviator}
          onClose={() => setActiveCrashGame(null)}
          onUserUpdated={setUser}
          onRequireLogin={() => setAuthModal('login')}
          onGrantDemoFunds={handleGrantDemoFunds}
          onOpenChat={() => setSupportOpen(true)}
        />
      )}

      {activeGame && (
        <GameModal
          game={activeGame}
          balance={balance}
          isLoggedIn={Boolean(user)}
          onClose={() => setActiveGame(null)}
          onUserUpdated={setUser}
          onRequireLogin={() => {
            setActiveGame(null);
            setAuthModal('login');
          }}
        />
      )}
    </div>
  );
}
