import { useEffect, useState } from 'react';
import {
  X,
  User,
  Copy,
  Eye,
  EyeOff,
  Wallet,
  PlusSquare,
  ChevronDown,
  History,
  Gift,
  Bell,
  Shield,
  Lock,
  HeartHandshake,
  Headphones,
  LogOut,
  Check,
  ShieldAlert,
} from 'lucide-react';
import { formatEtb } from '../utils/betting';
import {
  apiRequest,
  type NotificationItem,
  type PublicUser,
  type ServerBetRecord,
  type WalletTx,
} from '../lib/api';

interface AccountDrawerProps {
  user: PublicUser;
  hideBalance: boolean;
  onToggleHideBalance: () => void;
  onUserUpdated: (user: PublicUser) => void;
  onClose: () => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenSupport: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
  onNotify: (msg: string) => void;
}

type SectionKey =
  | 'profile'
  | 'txhistory'
  | 'bethistory'
  | 'bonuses'
  | 'notifications'
  | 'security'
  | 'responsible'
  | null;

interface BonusItem {
  id: string;
  title: string;
  amount: number;
  status: string;
  createdAt: string;
}

interface SessionItem {
  id: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  current: boolean;
}

export function AccountDrawer({
  user,
  hideBalance,
  onToggleHideBalance,
  onUserUpdated,
  onClose,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenSupport,
  onOpenAdmin,
  onLogout,
  onNotify,
}: AccountDrawerProps) {
  const [openSection, setOpenSection] = useState<SectionKey>('notifications');
  const [copied, setCopied] = useState(false);

  const [txs, setTxs] = useState<WalletTx[]>([]);
  const [bets, setBets] = useState<ServerBetRecord[]>([]);
  const [bonuses, setBonuses] = useState<BonusItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);

  const [fullName, setFullName] = useState(user.fullName);
  const [country, setCountry] = useState(user.country);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [dailyDep, setDailyDep] = useState(user.responsibleGambling.dailyDepositLimit?.toString() ?? '');
  const [weeklyDep, setWeeklyDep] = useState(user.responsibleGambling.weeklyDepositLimit?.toString() ?? '');
  const [monthlyDep, setMonthlyDep] = useState(user.responsibleGambling.monthlyDepositLimit?.toString() ?? '');
  const [dailyBet, setDailyBet] = useState(user.responsibleGambling.dailyBetLimit?.toString() ?? '');
  const [sessionMins, setSessionMins] = useState(user.responsibleGambling.sessionTimeLimitMinutes?.toString() ?? '');

  useEffect(() => {
    void (async () => {
      try {
        const [t, b, bn, n, s] = await Promise.all([
          apiRequest<{ transactions: WalletTx[] }>('/api/wallet/transactions'),
          apiRequest<{ bets: ServerBetRecord[] }>('/api/wallet/bets'),
          apiRequest<{ bonuses: BonusItem[] }>('/api/wallet/bonuses'),
          apiRequest<{ notifications: NotificationItem[] }>('/api/notifications'),
          apiRequest<{ sessions: SessionItem[] }>('/api/auth/sessions'),
        ]);
        setTxs(t.transactions);
        setBets(b.bets);
        setBonuses(bn.bonuses);
        setNotifications(n.notifications);
        setSessions(s.sessions);
      } catch {
        // leave empty on network error
      }
    })();
  }, []);

  const toggle = (key: SectionKey) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(user.playerId);
    } catch {
      // ignore
    }
    setCopied(true);
    onNotify(`Copied Account ID: ${user.playerId}`);
    setTimeout(() => setCopied(false), 1800);
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ user: PublicUser }>('/api/profile', {
        method: 'PATCH',
        body: { fullName, country },
      });
      onUserUpdated(res.user);
      onNotify('Profile saved.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save profile.');
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      onNotify('Password updated securely.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update password.');
    }
  };

  const toggle2Fa = async () => {
    try {
      const res = await apiRequest<{ user: PublicUser }>('/api/auth/toggle-2fa', {
        method: 'POST',
        body: { enabled: !user.twoFactorEnabled },
      });
      onUserUpdated(res.user);
      onNotify(`Two-Factor Authentication ${res.user.twoFactorEnabled ? 'enabled' : 'disabled'}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update 2FA.');
    }
  };

  const revokeSession = async (sessionId: string) => {
    try {
      await apiRequest(`/api/auth/sessions/${sessionId}`, { method: 'DELETE' });
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      onNotify('Session revoked.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to revoke session.');
    }
  };

  const saveRgLimits = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ limits: PublicUser['responsibleGambling'] }>('/api/responsible-gambling', {
        method: 'PUT',
        body: {
          dailyDepositLimit: dailyDep || null,
          weeklyDepositLimit: weeklyDep || null,
          monthlyDepositLimit: monthlyDep || null,
          dailyBetLimit: dailyBet || null,
          sessionTimeLimitMinutes: sessionMins || null,
        },
      });
      onUserUpdated({ ...user, responsibleGambling: res.limits });
      onNotify('Responsible gambling limits saved.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update limits.');
    }
  };

  const activateSelfExclude = async (mode: 'cooling_off' | 'self_exclude', days: number) => {
    try {
      const res = await apiRequest<{ limits: PublicUser['responsibleGambling'] }>(
        '/api/responsible-gambling/self-exclude',
        { method: 'POST', body: { mode, days } }
      );
      onUserUpdated({ ...user, responsibleGambling: res.limits });
      onNotify(mode === 'cooling_off' ? `Cooling-off activated for ${days} day.` : `Self-exclusion activated for ${days} days.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to activate restriction.');
    }
  };

  const claimWelcomeBonus = async () => {
    try {
      const res = await apiRequest<{ user: PublicUser }>('/api/wallet/claim-bonus', {
        method: 'POST',
        body: { promotionId: 'promo-welcome' },
      });
      onUserUpdated(res.user);
      const bn = await apiRequest<{ bonuses: BonusItem[] }>('/api/wallet/bonuses');
      setBonuses(bn.bonuses);
      onNotify('Welcome bonus credited to your Bonus Balance.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to claim bonus.');
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      onUserUpdated({ ...user, stats: { ...user.stats, unreadNotifications: 0 } });
    } catch {
      // ignore
    }
  };

  const verifyBadgeClass =
    user.verificationStatus === 'verified'
      ? 'bg-[#27b952]/20 text-[#27b952] border-[#27b952]/40'
      : user.verificationStatus === 'pending'
      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
      : 'bg-slate-600/25 text-slate-300 border-slate-500/40';

  const rowClass =
    'w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#1a2636] transition cursor-pointer';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Account dashboard"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full bg-[#0f1722] border-l border-[#233246] flex flex-col shadow-2xl overflow-hidden"
      >
        <div className="h-14 px-4 bg-[#192332] border-b border-[#263549] flex items-center justify-between shrink-0">
          <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">Account Dashboard</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account panel"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto z-scroll p-3.5 space-y-3">
          {/* Identity Summary */}
          <div className="rounded-2xl bg-[#16202e] border border-[#243447] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-[#243447] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5 text-slate-200" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white truncate">{user.username}</p>
                  <p className="text-[11px] text-slate-400 truncate tabular-nums">+{user.phone}</p>
                </div>
              </div>
              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase shrink-0 ${verifyBadgeClass}`}>
                {user.verificationStatus}
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#223246] text-xs">
              <span className="text-slate-400">Account ID</span>
              <button
                type="button"
                onClick={copyId}
                className="inline-flex items-center gap-1.5 font-extrabold text-white tabular-nums hover:text-[#27b952] cursor-pointer"
              >
                {user.playerId}
                {copied ? <Check className="w-3.5 h-3.5 text-[#27b952]" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* 4-Bucket Wallet & KPI Summary */}
          <div className="rounded-2xl bg-[#16202e] border border-[#243447] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] text-slate-400">Available Balance</p>
                <p className="text-2xl font-black text-white tabular-nums">
                  {hideBalance ? '••••••' : `${formatEtb(user.wallet.availableBalance)}`}{' '}
                  <span className="text-xs font-semibold text-slate-300">{user.currency}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleHideBalance}
                aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
                className="w-10 h-10 rounded-xl bg-[#202d3e] hover:bg-[#2a3b50] flex items-center justify-center text-slate-200 cursor-pointer"
              >
                {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#101824] border border-[#213044] p-2">
                <p className="text-[10px] text-slate-400">Bonus</p>
                <p className="text-xs font-extrabold text-purple-300 tabular-nums mt-0.5">
                  {hideBalance ? '•••' : formatEtb(user.wallet.bonusBalance, 0)}
                </p>
              </div>
              <div className="rounded-xl bg-[#101824] border border-[#213044] p-2">
                <p className="text-[10px] text-slate-400">Pending WD</p>
                <p className="text-xs font-extrabold text-amber-300 tabular-nums mt-0.5">
                  {hideBalance ? '•••' : formatEtb(user.wallet.pendingWithdrawals, 0)}
                </p>
              </div>
              <div className="rounded-xl bg-[#101824] border border-[#213044] p-2">
                <p className="text-[10px] text-slate-400">Locked Bets</p>
                <p className="text-xs font-extrabold text-sky-300 tabular-nums mt-0.5">
                  {hideBalance ? '•••' : formatEtb(user.wallet.lockedBetFunds, 0)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[10px] text-slate-400 pt-1">
              <span>Deposits: <strong className="text-white tabular-nums">{formatEtb(user.stats.totalDeposits, 0)}</strong></span>
              <span>Withdrawals: <strong className="text-white tabular-nums">{formatEtb(user.stats.totalWithdrawals, 0)}</strong></span>
              <span>Total Bets: <strong className="text-white tabular-nums">{user.stats.totalBets}</strong></span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWithdraw();
                }}
                className="h-10 rounded-xl bg-[#253244] hover:bg-[#2f4056] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Wallet className="w-4 h-4 text-[#27b952]" />
                Withdraw
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDeposit();
                }}
                className="h-10 rounded-xl bg-[#27b952] hover:bg-[#22a648] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <PlusSquare className="w-4 h-4" />
                Deposit
              </button>
            </div>
          </div>

          {/* Admin Console Shortcut (Only visible to verified admin roles) */}
          {(user.role === 'admin' || user.role === 'superadmin') && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdmin();
              }}
              className="w-full h-11 px-4 rounded-2xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-200 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              Open Admin Dashboard
            </button>
          )}

          {/* Working Accordion Sections */}
          <div className="rounded-2xl bg-[#16202e] border border-[#243447] divide-y divide-[#223246] overflow-hidden">
            {/* My Profile */}
            <div>
              <button type="button" onClick={() => toggle('profile')} className={rowClass}>
                <span className="flex items-center gap-3 text-sm font-semibold text-white">
                  <User className="w-4 h-4 text-slate-300" />
                  My Profile
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openSection === 'profile' ? 'rotate-180' : ''}`} />
              </button>
              {openSection === 'profile' && (
                <form onSubmit={saveProfile} className="px-4 pb-4 space-y-2.5 bg-[#121a26] text-xs">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full h-9 px-3 rounded-lg bg-[#1a2535] border border-[#2a3b50] text-white"
                  />
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Country"
                    className="w-full h-9 px-3 rounded-lg bg-[#1a2535] border border-[#2a3b50] text-white"
                  />
                  <p className="text-[11px] text-slate-400">Email: <span className="text-slate-200">{user.email}</span></p>
                  <button type="submit" className="h-9 px-4 rounded-lg bg-[#27b952] text-white font-bold cursor-pointer">
                    Save Profile
                  </button>
                </form>
              )}
            </div>

            {/* Transaction History */}
            <div>
              <button type="button" onClick={() => toggle('txhistory')} className={rowClass}>
                <span className="flex items-center gap-3 text-sm font-semibold text-white">
                  <Wallet className="w-4 h-4 text-slate-300" />
                  Transaction History
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openSection === 'txhistory' ? 'rotate-180' : ''}`} />
              </button>
              {openSection === 'txhistory' && (
                <div className="px-4 pb-3.5 bg-[#121a26] space-y-2 max-h-56 overflow-y-auto z-scroll">
                  {txs.length === 0 ? (
                    <p className="text-xs text-slate-400 py-2">No wallet transactions yet.</p>
                  ) : (
                    txs.map((t) => (
                      <div key={t.id} className="rounded-lg bg-[#192434] p-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">{t.description}</p>
                          <p className="text-[10px] text-slate-400 font-mono truncate">{t.referenceId} · {t.status}</p>
                        </div>
                        <span className={`font-black tabular-nums shrink-0 ${t.amount >= 0 ? 'text-[#27b952]' : 'text-rose-400'}`}>
                          {t.amount >= 0 ? '+' : ''}{formatEtb(t.amount)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Betting History */}
            <div>
              <button type="button" onClick={() => toggle('bethistory')} className={rowClass}>
                <span className="flex items-center gap-3 text-sm font-semibold text-white">
                  <History className="w-4 h-4 text-slate-300" />
                  Betting History
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openSection === 'bethistory' ? 'rotate-180' : ''}`} />
              </button>
              {openSection === 'bethistory' && (
                <div className="px-4 pb-3.5 bg-[#121a26] space-y-2 max-h-56 overflow-y-auto z-scroll">
                  {bets.length === 0 ? (
                    <p className="text-xs text-slate-400 py-2">No bets placed yet.</p>
                  ) : (
                    bets.map((b) => (
                      <div key={b.id} className="rounded-lg bg-[#192434] p-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">{b.title}</p>
                          <p className="text-[10px] text-slate-400 uppercase">{b.category} · {b.status}</p>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <p className="font-bold text-white">{formatEtb(b.stake)} ETB</p>
                          <p className={`text-[10px] font-bold ${b.status === 'won' ? 'text-[#27b952]' : b.status === 'lost' ? 'text-rose-400' : 'text-amber-300'}`}>
                            {b.status === 'won' ? `Won ${formatEtb(b.payout)}` : b.status}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Bonus History */}
            <div>
              <button type="button" onClick={() => toggle('bonuses')} className={rowClass}>
                <span className="flex items-center gap-3 text-sm font-semibold text-white">
                  <Gift className="w-4 h-4 text-slate-300" />
                  Bonus History
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openSection === 'bonuses' ? 'rotate-180' : ''}`} />
              </button>
              {openSection === 'bonuses' && (
                <div className="px-4 pb-3.5 bg-[#121a26] space-y-2 text-xs">
                  <div className="rounded-xl bg-[#182738] border border-purple-500/30 p-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-white">Welcome Bonus Credit</p>
                      <p className="text-[11px] text-slate-400">500 ETB to Bonus Balance</p>
                    </div>
                    <button
                      type="button"
                      onClick={claimWelcomeBonus}
                      className="px-3 py-1.5 rounded-lg bg-[#27b952] text-white font-bold cursor-pointer shrink-0"
                    >
                      Claim
                    </button>
                  </div>
                  {bonuses.map((bn) => (
                    <div key={bn.id} className="rounded-lg bg-[#192434] p-2.5 flex justify-between">
                      <span className="text-slate-200 font-semibold">{bn.title}</span>
                      <span className="text-purple-300 font-bold tabular-nums">+{formatEtb(bn.amount)} ETB</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications */}
            <div>
              <button type="button" onClick={() => toggle('notifications')} className={rowClass}>
                <span className="flex items-center gap-3 text-sm font-semibold text-white">
                  <Bell className="w-4 h-4 text-slate-300" />
                  Notifications
                  {notifications.some((n) => !n.read) && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#27b952] text-[#04180a] text-[10px] font-black">
                      {notifications.filter((n) => !n.read).length}
                    </span>
                  )}
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openSection === 'notifications' ? 'rotate-180' : ''}`} />
              </button>
              {openSection === 'notifications' && (
                <div className="px-4 pb-3.5 bg-[#121a26] space-y-2 max-h-56 overflow-y-auto z-scroll text-xs">
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-[11px] font-bold text-[#27b952] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                  {notifications.length === 0 ? (
                    <p className="text-slate-400 py-2">No notifications yet.</p>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className={`rounded-lg p-2.5 border ${n.read ? 'bg-[#172230] border-transparent' : 'bg-[#1a2b3d] border-[#27b952]/30'}`}>
                        <p className="font-bold text-white">{n.title}</p>
                        <p className="text-slate-300 mt-0.5">{n.body}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Security Settings */}
            <div>
              <button type="button" onClick={() => toggle('security')} className={rowClass}>
                <span className="flex items-center gap-3 text-sm font-semibold text-white">
                  <Shield className="w-4 h-4 text-slate-300" />
                  Security Settings
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openSection === 'security' ? 'rotate-180' : ''}`} />
              </button>
              {openSection === 'security' && (
                <div className="px-4 pb-4 bg-[#121a26] space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-200 font-semibold">Two-Factor Authentication</span>
                    <button
                      type="button"
                      onClick={toggle2Fa}
                      className={`w-10 h-5 rounded-full transition relative cursor-pointer ${
                        user.twoFactorEnabled ? 'bg-[#27b952]' : 'bg-slate-600'
                      }`}
                    >
                      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${user.twoFactorEnabled ? 'left-5' : 'left-0.5'}`} />
                    </button>
                  </div>

                  <form onSubmit={changePassword} className="space-y-2 pt-2 border-t border-[#223246]">
                    <p className="font-bold text-slate-200 flex items-center gap-1.5"><Lock className="w-3.5 h-3.5" /> Change Password</p>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      className="w-full h-9 px-3 rounded-lg bg-[#1a2535] border border-[#2a3b50] text-white"
                    />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (min 8 chars)"
                      className="w-full h-9 px-3 rounded-lg bg-[#1a2535] border border-[#2a3b50] text-white"
                    />
                    <button type="submit" className="h-8 px-3 rounded-lg bg-[#27b952] text-white font-bold cursor-pointer">
                      Update Password
                    </button>
                  </form>

                  <div className="space-y-1.5 pt-2 border-t border-[#223246]">
                    <p className="font-bold text-slate-200">Active Sessions ({sessions.length})</p>
                    {sessions.map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-2 bg-[#1a2535] rounded-lg px-2.5 py-1.5">
                        <span className="truncate text-slate-300">{s.userAgent}</span>
                        {s.current ? (
                          <span className="text-[#27b952] font-bold shrink-0">Current</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => revokeSession(s.id)}
                            className="text-rose-400 font-bold shrink-0 cursor-pointer"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Responsible Gambling */}
            <div>
              <button type="button" onClick={() => toggle('responsible')} className={rowClass}>
                <span className="flex items-center gap-3 text-sm font-semibold text-white">
                  <HeartHandshake className="w-4 h-4 text-slate-300" />
                  Responsible Gambling
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openSection === 'responsible' ? 'rotate-180' : ''}`} />
              </button>
              {openSection === 'responsible' && (
                <form onSubmit={saveRgLimits} className="px-4 pb-4 bg-[#121a26] space-y-2.5 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" value={dailyDep} onChange={(e) => setDailyDep(e.target.value)} placeholder="Daily Deposit ETB" className="h-9 px-2.5 rounded-lg bg-[#1a2535] border border-[#2a3b50] text-white" />
                    <input type="number" value={weeklyDep} onChange={(e) => setWeeklyDep(e.target.value)} placeholder="Weekly Deposit ETB" className="h-9 px-2.5 rounded-lg bg-[#1a2535] border border-[#2a3b50] text-white" />
                    <input type="number" value={monthlyDep} onChange={(e) => setMonthlyDep(e.target.value)} placeholder="Monthly Deposit ETB" className="h-9 px-2.5 rounded-lg bg-[#1a2535] border border-[#2a3b50] text-white" />
                    <input type="number" value={dailyBet} onChange={(e) => setDailyBet(e.target.value)} placeholder="Daily Bet Limit ETB" className="h-9 px-2.5 rounded-lg bg-[#1a2535] border border-[#2a3b50] text-white" />
                  </div>
                  <input type="number" value={sessionMins} onChange={(e) => setSessionMins(e.target.value)} placeholder="Session time limit (minutes)" className="w-full h-9 px-2.5 rounded-lg bg-[#1a2535] border border-[#2a3b50] text-white" />
                  <button type="submit" className="h-9 px-4 rounded-lg bg-[#27b952] text-white font-bold cursor-pointer">
                    Save Limits
                  </button>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#223246]">
                    <button
                      type="button"
                      onClick={() => activateSelfExclude('cooling_off', 1)}
                      className="h-9 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-200 font-bold cursor-pointer"
                    >
                      24h Cool-Off
                    </button>
                    <button
                      type="button"
                      onClick={() => activateSelfExclude('self_exclude', 30)}
                      className="h-9 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-200 font-bold cursor-pointer"
                    >
                      30d Self-Exclude
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Help & Support */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSupport();
              }}
              className={rowClass}
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-white">
                <Headphones className="w-4 h-4 text-slate-300" />
                Help & Support
              </span>
            </button>

            {/* Logout */}
            <button
              type="button"
              onClick={onLogout}
              className={`${rowClass} text-rose-400 hover:bg-rose-500/10`}
            >
              <span className="flex items-center gap-3 text-sm font-bold">
                <LogOut className="w-4 h-4" />
                Logout
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
