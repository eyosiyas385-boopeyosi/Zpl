import { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Wallet,
  Gamepad2,
  Gift,
  BarChart3,
  MessageSquare,
  ScrollText,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Search,
  Download,
  Send,
  RefreshCw,
  Lock,
} from 'lucide-react';
import {
  apiRequest,
  setSessionToken,
  type DepositRecord,
  type PublicUser,
  type WalletTx,
  type WithdrawalRecord,
} from '../lib/api';
import { formatEtb } from '../utils/betting';
import { ZplayLogo } from './ZplayLogo';

interface AdminDashboardViewProps {
  user: PublicUser | null;
  onAuthenticated: (user: PublicUser) => void;
  onRequireLogin: () => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

type AdminTab =
  | 'overview'
  | 'users'
  | 'payments'
  | 'games'
  | 'promotions'
  | 'reports'
  | 'support'
  | 'audit';

interface AdminOverview {
  totalUsers: number;
  activeUsers: number;
  totalDeposits: number;
  pendingDeposits: number;
  totalWithdrawals: number;
  pendingWithdrawals: number;
  totalBets: number;
  recentTransactions: WalletTx[];
}

interface AdminGame {
  id: string;
  title: string;
  provider: string;
  category: string;
  rtp: string;
  enabled: boolean;
  demoMode: boolean;
}

interface AdminPromo {
  id: string;
  title: string;
  promoType: string;
  bonusAmount: number;
  conditions: string;
  active: boolean;
  expiresAt: string;
}

interface AdminReport {
  range: 'daily' | 'weekly' | 'monthly';
  depositsCount: number;
  depositsVolume: number;
  withdrawalsCount: number;
  withdrawalsVolume: number;
  betsCount: number;
  betsVolume: number;
  payoutsVolume: number;
}

interface SupportMsg {
  id: string;
  senderRole: 'user' | 'admin' | 'system';
  senderName: string;
  body: string;
  createdAt: string;
}

interface AdminConversation {
  id: string;
  userId: string;
  userLabel: string;
  subject: string;
  status: string;
  unreadByAdmin: number;
  updatedAt: string;
  messages: SupportMsg[];
}

interface AuditEntry {
  id: string;
  actorId: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  hash: string;
  createdAt: string;
}

const TABS: Array<{ id: AdminTab; label: string; icon: typeof ShieldCheck }> = [
  { id: 'overview', label: 'Overview', icon: ShieldCheck },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'payments', label: 'Payments', icon: Wallet },
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'promotions', label: 'Promos', icon: Gift },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'support', label: 'Support', icon: MessageSquare },
  { id: 'audit', label: 'Audit', icon: ScrollText },
];

export function AdminDashboardView({
  user,
  onAuthenticated,
  onRequireLogin,
  onClose,
  onNotify,
}: AdminDashboardViewProps) {
  const [bootstrapChecked, setBootstrapChecked] = useState(false);
  const [bootstrapRequired, setBootstrapRequired] = useState(false);
  const [bootUsername, setBootUsername] = useState('admin');
  const [bootEmail, setBootEmail] = useState('');
  const [bootPassword, setBootPassword] = useState('');
  const [bootError, setBootError] = useState<string | null>(null);
  const [bootBusy, setBootBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [userQuery, setUserQuery] = useState('');
  const [deposits, setDeposits] = useState<DepositRecord[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRecord[]>([]);
  const [games, setGames] = useState<AdminGame[]>([]);
  const [promos, setPromos] = useState<AdminPromo[]>([]);
  const [promoTitle, setPromoTitle] = useState('');
  const [promoAmount, setPromoAmount] = useState('100');
  const [promoConditions, setPromoConditions] = useState('21+ · Standard wagering rules apply.');
  const [reportRange, setReportRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [report, setReport] = useState<AdminReport | null>(null);
  const [conversations, setConversations] = useState<AdminConversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);

  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';

  useEffect(() => {
    let active = true;
    apiRequest<{ bootstrapRequired: boolean }>('/api/admin/bootstrap-status')
      .then((res) => {
        if (active) {
          setBootstrapRequired(res.bootstrapRequired);
          setBootstrapChecked(true);
        }
      })
      .catch(() => {
        if (active) setBootstrapChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadTabData = useCallback(
    async (target: AdminTab, q = userQuery, range = reportRange) => {
      if (!isAdmin) return;
      setLoading(true);
      try {
        if (target === 'overview') {
          const data = await apiRequest<AdminOverview>('/api/admin/overview');
          setOverview(data);
        } else if (target === 'users') {
          const query = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
          const data = await apiRequest<{ users: PublicUser[] }>(`/api/admin/users${query}`);
          setUsers(data.users);
        } else if (target === 'payments') {
          const [depRes, wdRes] = await Promise.all([
            apiRequest<{ deposits: DepositRecord[] }>('/api/admin/deposits'),
            apiRequest<{ withdrawals: WithdrawalRecord[] }>('/api/admin/withdrawals'),
          ]);
          setDeposits(depRes.deposits);
          setWithdrawals(wdRes.withdrawals);
        } else if (target === 'games') {
          const data = await apiRequest<{ games: AdminGame[] }>('/api/admin/games');
          setGames(data.games);
        } else if (target === 'promotions') {
          const data = await apiRequest<{ promotions: AdminPromo[] }>('/api/admin/promotions');
          setPromos(data.promotions);
        } else if (target === 'reports') {
          const data = await apiRequest<AdminReport>(`/api/admin/reports?range=${range}`);
          setReport(data);
        } else if (target === 'support') {
          const data = await apiRequest<{ conversations: AdminConversation[] }>('/api/admin/support');
          setConversations(data.conversations);
          setSelectedConvId((prev) => prev ?? data.conversations[0]?.id ?? null);
        } else if (target === 'audit') {
          const data = await apiRequest<{ logs: AuditEntry[] }>('/api/admin/audit-logs');
          setAuditLogs(data.logs);
        }
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Could not load admin data.');
      } finally {
        setLoading(false);
      }
    },
    [isAdmin, onNotify, reportRange, userQuery]
  );

  useEffect(() => {
    if (isAdmin) {
      void loadTabData(tab);
    }
  }, [isAdmin, tab, loadTabData]);

  const handleBootstrapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBootError(null);
    if (bootPassword.length < 10) {
      setBootError('Password must be at least 10 characters.');
      return;
    }
    setBootBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: PublicUser }>('/api/admin/bootstrap', {
        method: 'POST',
        body: {
          username: bootUsername.trim(),
          email: bootEmail.trim(),
          password: bootPassword,
        },
      });
      setSessionToken(res.token);
      setBootstrapRequired(false);
      onAuthenticated(res.user);
      onNotify('Administrator account configured and locked.');
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setBootBusy(false);
    }
  };

  const handleVerifyUser = async (id: string, status: 'verified' | 'rejected') => {
    try {
      await apiRequest(`/api/admin/users/${id}/verify`, { method: 'POST', body: { status } });
      onNotify(`User verification updated to ${status}.`);
      void loadTabData('users');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update verification.');
    }
  };

  const handleUserStatus = async (id: string, status: 'active' | 'suspended') => {
    try {
      await apiRequest(`/api/admin/users/${id}/status`, { method: 'POST', body: { status } });
      onNotify(`Account status set to ${status}.`);
      void loadTabData('users');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleWithdrawalDecision = async (id: string, decision: 'approve' | 'reject') => {
    try {
      await apiRequest(`/api/admin/withdrawals/${id}/decision`, {
        method: 'POST',
        body: {
          decision,
          note: decision === 'approve' ? 'Approved via Admin Console' : 'Rejected & refunded via Admin Console',
        },
      });
      onNotify(decision === 'approve' ? 'Withdrawal approved.' : 'Withdrawal rejected & refunded.');
      void loadTabData('payments');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleToggleGame = async (game: AdminGame) => {
    try {
      await apiRequest(`/api/admin/games/${game.id}`, {
        method: 'PATCH',
        body: { enabled: !game.enabled },
      });
      onNotify(`${game.title} ${game.enabled ? 'hidden' : 'enabled'}.`);
      void loadTabData('games');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update game.');
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoTitle.trim()) return;
    try {
      await apiRequest('/api/admin/promotions', {
        method: 'POST',
        body: {
          title: promoTitle.trim(),
          bonusAmount: Number(promoAmount) || 0,
          conditions: promoConditions.trim(),
          promoType: 'deposit_match',
        },
      });
      setPromoTitle('');
      onNotify('Promotion created.');
      void loadTabData('promotions');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not create promotion.');
    }
  };

  const handleTogglePromo = async (p: AdminPromo) => {
    try {
      await apiRequest(`/api/admin/promotions/${p.id}`, {
        method: 'PATCH',
        body: { active: !p.active },
      });
      void loadTabData('promotions');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to toggle promotion.');
    }
  };

  const handleExportReportCsv = () => {
    if (!report) return;
    const csvSafe = (val: string | number) => {
      const s = String(val);
      const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${neutralized.replace(/"/g, '""')}"`;
    };
    const rows = [
      ['Metric', 'Value'],
      ['Range', report.range],
      ['Deposits Count', report.depositsCount],
      ['Deposits Volume (ETB)', report.depositsVolume],
      ['Withdrawals Count', report.withdrawalsCount],
      ['Withdrawals Volume (ETB)', report.withdrawalsVolume],
      ['Bets Count', report.betsCount],
      ['Bets Volume (ETB)', report.betsVolume],
      ['Payouts Volume (ETB)', report.payoutsVolume],
    ]
      .map((r) => r.map(csvSafe).join(','))
      .join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zplay-report-${report.range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConvId || !replyDraft.trim()) return;
    try {
      await apiRequest(`/api/admin/support/${selectedConvId}/reply`, {
        method: 'POST',
        body: { body: replyDraft.trim() },
      });
      setReplyDraft('');
      onNotify('Reply sent to user.');
      void loadTabData('support');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to send reply.');
    }
  };

  const selectedConv = conversations.find((c) => c.id === selectedConvId) ?? null;

  return (
    <div className="fixed inset-0 z-[75] bg-[#080f18] text-slate-100 flex flex-col overflow-hidden">
      <header className="h-14 px-3 sm:px-5 bg-[#0e1724] border-b border-[#203044] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Zplay"
            className="w-9 h-9 rounded-lg bg-[#162335] hover:bg-[#1e3047] flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <ZplayLogo size="sm" />
          <span className="text-xs sm:text-sm font-extrabold text-white truncate">
            Admin Console
          </span>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => void loadTabData(tab)}
            className="h-8 px-3 rounded-lg bg-[#162335] hover:bg-[#1f3148] text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        )}
      </header>

      {!bootstrapChecked ? (
        <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
          Checking administrator configuration...
        </div>
      ) : bootstrapRequired ? (
        <div className="flex-1 overflow-y-auto p-4 flex items-center justify-center">
          <form
            onSubmit={handleBootstrapSubmit}
            className="w-full max-w-md rounded-2xl bg-[#101927] border border-[#24364d] p-5 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#27b952]/15 text-[#27b952] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base font-extrabold text-white">First-Run Admin Setup</h1>
                <p className="text-xs text-slate-400">
                  No default password is hardcoded. Claim the sole superadmin account once to lock setup.
                </p>
              </div>
            </div>

            {bootError && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-200">
                {bootError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label htmlFor="adm-user" className="block text-xs font-semibold text-slate-300 mb-1">
                  Admin Username
                </label>
                <input
                  id="adm-user"
                  type="text"
                  required
                  value={bootUsername}
                  onChange={(e) => setBootUsername(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#0a121d] border border-[#2a3e56] text-sm text-white focus:border-[#27b952] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="adm-email" className="block text-xs font-semibold text-slate-300 mb-1">
                  Admin Email
                </label>
                <input
                  id="adm-email"
                  type="email"
                  required
                  placeholder="you@domain.com"
                  value={bootEmail}
                  onChange={(e) => setBootEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#0a121d] border border-[#2a3e56] text-sm text-white focus:border-[#27b952] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="adm-pass" className="block text-xs font-semibold text-slate-300 mb-1">
                  Password (min 10 characters)
                </label>
                <input
                  id="adm-pass"
                  type="password"
                  required
                  minLength={10}
                  value={bootPassword}
                  onChange={(e) => setBootPassword(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#0a121d] border border-[#2a3e56] text-sm text-white focus:border-[#27b952] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={bootBusy}
              className="w-full h-11 rounded-xl bg-[#27b952] hover:bg-[#22a648] disabled:opacity-60 text-white text-sm font-extrabold cursor-pointer"
            >
              {bootBusy ? 'Creating Admin...' : 'Claim Administrator Account'}
            </button>
          </form>
        </div>
      ) : !isAdmin ? (
        <div className="flex-1 p-4 flex items-center justify-center">
          <div className="w-full max-w-md rounded-2xl bg-[#101927] border border-[#24364d] p-6 text-center space-y-4">
            <ShieldCheck className="w-10 h-10 text-[#6773ff] mx-auto" />
            <h1 className="text-lg font-extrabold text-white">Administrator Sign-In Required</h1>
            <p className="text-xs text-slate-400">
              This console enforces server-side role verification. Sign in with an authorized administrator account to manage users, payouts, games, support tickets, and audit logs.
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={onRequireLogin}
                className="h-10 px-5 rounded-xl bg-[#27b952] hover:bg-[#22a648] text-white text-sm font-bold cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-xl bg-[#172436] hover:bg-[#20324a] text-slate-200 text-sm font-semibold cursor-pointer"
              >
                Return Home
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          <nav className="lg:w-52 bg-[#0c1420] border-b lg:border-b-0 lg:border-r border-[#1f2e42] p-2 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar shrink-0">
            {TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`h-9 lg:h-10 px-3 rounded-xl flex items-center gap-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                    active
                      ? 'bg-[#27b952]/15 text-[#27b952]'
                      : 'text-slate-300 hover:bg-[#162334] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <main className="flex-1 overflow-y-auto z-scroll p-3 sm:p-5 space-y-4">
            {tab === 'overview' && overview && (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Total Users', value: overview.totalUsers, sub: `${overview.activeUsers} active` },
                    { label: 'Verified Deposits', value: `${formatEtb(overview.totalDeposits)} ETB`, sub: `${overview.pendingDeposits} pending` },
                    { label: 'Paid Withdrawals', value: `${formatEtb(overview.totalWithdrawals)} ETB`, sub: `${overview.pendingWithdrawals} pending` },
                    { label: 'Total Bets', value: overview.totalBets, sub: 'Server logged' },
                  ].map((kpi) => (
                    <div key={kpi.label} className="rounded-2xl bg-[#111b29] border border-[#223348] p-3.5">
                      <p className="text-[11px] font-semibold text-slate-400">{kpi.label}</p>
                      <p className="text-lg font-black text-white tabular-nums mt-1">{kpi.value}</p>
                      <p className="text-[11px] text-[#27b952] font-medium mt-0.5">{kpi.sub}</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl bg-[#111b29] border border-[#223348] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#203044] text-sm font-bold text-white">
                    Recent Wallet Ledger Entries
                  </div>
                  {overview.recentTransactions.length === 0 ? (
                    <p className="p-4 text-xs text-slate-400">No ledger transactions yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-[#0d1521] text-slate-400">
                          <tr>
                            <th className="px-3 py-2">Ref</th>
                            <th className="px-3 py-2">Type</th>
                            <th className="px-3 py-2">Amount</th>
                            <th className="px-3 py-2">Description</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1c2b3e]">
                          {overview.recentTransactions.map((tx) => (
                            <tr key={tx.id}>
                              <td className="px-3 py-2 font-mono text-slate-300">{tx.referenceId}</td>
                              <td className="px-3 py-2 text-slate-200">{tx.txType}</td>
                              <td className="px-3 py-2 font-bold tabular-nums text-[#27b952]">
                                {formatEtb(tx.amount)} ETB
                              </td>
                              <td className="px-3 py-2 text-slate-400">{tx.description}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}

            {tab === 'users' && (
              <div className="space-y-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void loadTabData('users', userQuery);
                  }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userQuery}
                      onChange={(e) => setUserQuery(e.target.value)}
                      placeholder="Search username, email, phone, ID..."
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#111b29] border border-[#24374f] text-sm text-white focus:border-[#27b952] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-xl bg-[#27b952] text-white text-xs font-bold cursor-pointer"
                  >
                    Search
                  </button>
                </form>

                <div className="space-y-2">
                  {users.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-2xl bg-[#111b29] border border-[#223348] p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white">
                          {u.username}{' '}
                          <span className="text-xs font-normal text-slate-400">({u.playerId})</span>
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {u.email} · +{u.phone} · Role: {u.role}
                        </p>
                        <p className="text-xs text-slate-300 mt-1 tabular-nums">
                          Balance: {formatEtb(u.wallet.availableBalance)} ETB · KYC: {u.verificationStatus} · Status: {u.status}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleVerifyUser(u.id, 'verified')}
                          className="h-8 px-2.5 rounded-lg bg-[#27b952]/20 hover:bg-[#27b952]/30 text-[#4ade80] text-xs font-bold cursor-pointer"
                        >
                          Verify KYC
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleVerifyUser(u.id, 'rejected')}
                          className="h-8 px-2.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-bold cursor-pointer"
                        >
                          Reject
                        </button>
                        {u.id !== user.id && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleUserStatus(u.id, u.status === 'active' ? 'suspended' : 'active')
                            }
                            className="h-8 px-2.5 rounded-lg bg-[#1c2b3e] hover:bg-[#273a53] text-slate-200 text-xs font-bold cursor-pointer"
                          >
                            {u.status === 'active' ? 'Suspend' : 'Restore'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'payments' && (
              <div className="space-y-4">
                <section className="space-y-2">
                  <h2 className="text-sm font-extrabold text-white">Withdrawal Approval Queue</h2>
                  {withdrawals.length === 0 ? (
                    <p className="text-xs text-slate-400">No withdrawal requests.</p>
                  ) : (
                    withdrawals.map((wd) => (
                      <div
                        key={wd.id}
                        className="rounded-2xl bg-[#111b29] border border-[#223348] p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-white tabular-nums">
                            {wd.referenceId} · {formatEtb(wd.amount)} ETB
                          </p>
                          <p className="text-xs text-slate-400">
                            {wd.paymentMethodName} ({wd.accountDetails}) · Status: {wd.status}
                          </p>
                        </div>
                        {wd.status === 'pending' && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => void handleWithdrawalDecision(wd.id, 'approve')}
                              className="h-8 px-3 rounded-lg bg-[#27b952] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleWithdrawalDecision(wd.id, 'reject')}
                              className="h-8 px-3 rounded-lg bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </section>

                <section className="space-y-2">
                  <h2 className="text-sm font-extrabold text-white">Deposit Requests</h2>
                  {deposits.length === 0 ? (
                    <p className="text-xs text-slate-400">No deposit requests yet.</p>
                  ) : (
                    deposits.map((dep) => (
                      <div
                        key={dep.id}
                        className="rounded-2xl bg-[#111b29] border border-[#223348] p-3.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-white tabular-nums">
                            {dep.referenceId} · {formatEtb(dep.amount)} ETB
                          </p>
                          <p className="text-slate-400">
                            {dep.paymentMethodName} · +{dep.accountPhone}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-[#1a293d] text-slate-200 font-bold uppercase text-[10px]">
                          {dep.status}
                        </span>
                      </div>
                    ))
                  )}
                </section>
              </div>
            )}

            {tab === 'games' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {games.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-2xl bg-[#111b29] border border-[#223348] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{g.title}</p>
                      <p className="text-xs text-slate-400">
                        {g.provider} · {g.demoMode ? 'DEMO' : 'LIVE'} · RTP {g.rtp}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleToggleGame(g)}
                      className={`h-8 px-3 rounded-lg text-xs font-bold cursor-pointer shrink-0 ${
                        g.enabled
                          ? 'bg-[#27b952]/20 text-[#4ade80]'
                          : 'bg-slate-700/60 text-slate-300'
                      }`}
                    >
                      {g.enabled ? 'Enabled' : 'Hidden'}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {tab === 'promotions' && (
              <div className="space-y-4">
                <form
                  onSubmit={handleCreatePromo}
                  className="rounded-2xl bg-[#111b29] border border-[#223348] p-4 grid grid-cols-1 sm:grid-cols-12 gap-2.5"
                >
                  <input
                    type="text"
                    placeholder="Promotion title"
                    value={promoTitle}
                    onChange={(e) => setPromoTitle(e.target.value)}
                    className="sm:col-span-5 h-10 px-3 rounded-xl bg-[#0a121d] border border-[#24374f] text-sm text-white"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Bonus ETB"
                    value={promoAmount}
                    onChange={(e) => setPromoAmount(e.target.value)}
                    className="sm:col-span-2 h-10 px-3 rounded-xl bg-[#0a121d] border border-[#24374f] text-sm text-white tabular-nums"
                  />
                  <input
                    type="text"
                    placeholder="Conditions"
                    value={promoConditions}
                    onChange={(e) => setPromoConditions(e.target.value)}
                    className="sm:col-span-3 h-10 px-3 rounded-xl bg-[#0a121d] border border-[#24374f] text-sm text-white"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 h-10 rounded-xl bg-[#27b952] text-white text-xs font-extrabold cursor-pointer"
                  >
                    Create
                  </button>
                </form>

                <div className="space-y-2">
                  {promos.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl bg-[#111b29] border border-[#223348] p-3.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-white">{p.title}</p>
                        <p className="text-xs text-slate-400">
                          {formatEtb(p.bonusAmount)} ETB · {p.conditions}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleTogglePromo(p)}
                        className={`h-8 px-3 rounded-lg text-xs font-bold cursor-pointer ${
                          p.active ? 'bg-[#27b952]/20 text-[#4ade80]' : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {p.active ? 'Active' : 'Paused'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'reports' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    {(['daily', 'weekly', 'monthly'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setReportRange(r);
                          void loadTabData('reports', userQuery, r);
                        }}
                        className={`h-9 px-3.5 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                          reportRange === r ? 'bg-[#27b952] text-white' : 'bg-[#142031] text-slate-300'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleExportReportCsv}
                    disabled={!report}
                    className="h-9 px-3.5 rounded-xl bg-[#1d2d42] hover:bg-[#253a54] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                </div>

                {report && (
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                    {[
                      { label: 'Deposits', value: `${formatEtb(report.depositsVolume)} ETB`, sub: `${report.depositsCount} requests` },
                      { label: 'Withdrawals', value: `${formatEtb(report.withdrawalsVolume)} ETB`, sub: `${report.withdrawalsCount} requests` },
                      { label: 'Total Bets', value: `${formatEtb(report.betsVolume)} ETB`, sub: `${report.betsCount} wagers` },
                      { label: 'Total Payouts', value: `${formatEtb(report.payoutsVolume)} ETB`, sub: 'Settled returns' },
                      { label: 'Net Hold', value: `${formatEtb(report.betsVolume - report.payoutsVolume)} ETB`, sub: 'Wagers minus payouts' },
                    ].map((card) => (
                      <div key={card.label} className="rounded-2xl bg-[#111b29] border border-[#223348] p-4">
                        <p className="text-xs text-slate-400">{card.label}</p>
                        <p className="text-lg font-black text-white tabular-nums mt-1">{card.value}</p>
                        <p className="text-[11px] text-slate-500">{card.sub}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'support' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[420px]">
                <div className="lg:col-span-4 space-y-2">
                  {conversations.length === 0 ? (
                    <div className="rounded-2xl bg-[#111b29] border border-[#223348] p-4 text-xs text-slate-400">
                      No support tickets yet.
                    </div>
                  ) : (
                    conversations.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedConvId(c.id)}
                        className={`w-full text-left rounded-2xl p-3 border cursor-pointer ${
                          selectedConvId === c.id
                            ? 'bg-[#1a2b40] border-[#27b952]'
                            : 'bg-[#111b29] border-[#223348]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{c.userLabel}</span>
                          {c.unreadByAdmin > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#27b952] text-[#051a0c] text-[10px] font-black">
                              {c.unreadByAdmin}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">{c.subject}</p>
                      </button>
                    ))
                  )}
                </div>

                <div className="lg:col-span-8 rounded-2xl bg-[#111b29] border border-[#223348] flex flex-col overflow-hidden">
                  {!selectedConv ? (
                    <div className="flex-1 flex items-center justify-center text-xs text-slate-500 p-6">
                      Select a ticket to inspect messages and reply.
                    </div>
                  ) : (
                    <>
                      <div className="px-4 py-3 border-b border-[#203044]">
                        <p className="text-sm font-bold text-white">{selectedConv.subject}</p>
                        <p className="text-xs text-slate-400">Player: {selectedConv.userLabel}</p>
                      </div>
                      <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-[340px]">
                        {selectedConv.messages.map((m) => (
                          <div
                            key={m.id}
                            className={`flex flex-col ${m.senderRole === 'admin' ? 'items-end' : 'items-start'}`}
                          >
                            <span className="text-[10px] text-slate-500 mb-0.5">{m.senderName}</span>
                            <div
                              className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs ${
                                m.senderRole === 'admin'
                                  ? 'bg-[#27b952] text-white'
                                  : m.senderRole === 'system'
                                  ? 'bg-[#1f293b] text-slate-300 border border-[#314159]'
                                  : 'bg-[#19283a] text-white'
                              }`}
                            >
                              {m.body}
                            </div>
                          </div>
                        ))}
                      </div>
                      <form onSubmit={handleSendReply} className="p-3 border-t border-[#203044] flex gap-2">
                        <input
                          type="text"
                          value={replyDraft}
                          onChange={(e) => setReplyDraft(e.target.value)}
                          placeholder="Write admin reply..."
                          className="flex-1 h-10 px-3 rounded-xl bg-[#0a121d] border border-[#24374f] text-sm text-white focus:border-[#27b952] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="h-10 px-4 rounded-xl bg-[#27b952] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Send
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </div>
            )}

            {tab === 'audit' && (
              <div className="rounded-2xl bg-[#111b29] border border-[#223348] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#203044] text-sm font-bold text-white">
                  Immutable Hash-Chained Audit Log
                </div>
                <div className="divide-y divide-[#1c2b3e]">
                  {auditLogs.length === 0 ? (
                    <p className="p-4 text-xs text-slate-400">No audit records yet.</p>
                  ) : (
                    auditLogs.map((log) => (
                      <div key={log.id} className="p-3 text-xs flex flex-col gap-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#27b952]">{log.action}</span>
                          <span className="text-[11px] text-slate-500 tabular-nums">
                            {new Date(log.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-slate-200">{log.details}</p>
                        <p className="font-mono text-[10px] text-slate-500 truncate">
                          hash: {log.hash}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
