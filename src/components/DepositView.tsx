import { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  FlaskConical,
} from 'lucide-react';
import { formatEtb } from '../utils/betting';
import { FooterSupport } from './FooterSupport';
import {
  apiRequest,
  makeIdempotencyKey,
  type DepositRecord,
  type PublicUser,
  type ServerPaymentMethod,
  type WithdrawalRecord,
} from '../lib/api';

interface DepositViewProps {
  initialMode?: 'deposit' | 'withdraw';
  user: PublicUser | null;
  paymentsMode: 'live' | 'sandbox';
  onUserUpdated: (user: PublicUser) => void;
  onRequireLogin: () => void;
  onOpenHowTo: (type: 'deposit' | 'withdraw') => void;
  onOpenSupport: () => void;
  onNotify: (msg: string) => void;
}

const PRESETS = [100, 500, 1000, 2500, 5000, 10000];

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  successful: 'bg-[#27b952]/15 text-[#27b952] border-[#27b952]/40',
  approved: 'bg-[#27b952]/15 text-[#27b952] border-[#27b952]/40',
  paid: 'bg-[#27b952]/15 text-[#27b952] border-[#27b952]/40',
  failed: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  cancelled: 'bg-slate-600/20 text-slate-300 border-slate-500/40',
};

export function DepositView({
  initialMode = 'deposit',
  user,
  paymentsMode,
  onUserUpdated,
  onRequireLogin,
  onOpenHowTo,
  onOpenSupport,
  onNotify,
}: DepositViewProps) {
  const [mode, setMode] = useState<'deposit' | 'withdraw'>(initialMode);
  const [methods, setMethods] = useState<ServerPaymentMethod[]>([]);
  const [methodId, setMethodId] = useState('telebirr');
  const [amount, setAmount] = useState('500');
  const [account, setAccount] = useState('912345678');
  const [deposits, setDeposits] = useState<DepositRecord[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRecord[]>([]);
  const [pendingInstruction, setPendingInstruction] = useState<{
    referenceId: string;
    instructions: string;
    amount: number;
    methodName: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const loadData = async () => {
    try {
      const m = await apiRequest<{ methods: ServerPaymentMethod[] }>('/api/payment-methods');
      setMethods(m.methods);
      if (m.methods.length > 0 && !m.methods.some((x) => x.id === methodId)) {
        setMethodId(m.methods[0].id);
      }
      if (user) {
        const [d, w] = await Promise.all([
          apiRequest<{ deposits: DepositRecord[] }>('/api/wallet/deposits'),
          apiRequest<{ withdrawals: WithdrawalRecord[] }>('/api/wallet/withdrawals'),
        ]);
        setDeposits(d.deposits);
        setWithdrawals(w.withdrawals);
      }
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const selectedMethod = methods.find((m) => m.id === methodId) ?? methods[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPendingInstruction(null);
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!selectedMethod) return;

    const num = parseFloat(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Enter a valid amount.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'deposit') {
        const res = await apiRequest<{
          deposit: DepositRecord;
          instructions: string;
          user: PublicUser;
        }>('/api/wallet/deposits', {
          method: 'POST',
          idempotencyKey: makeIdempotencyKey('dep'),
          body: {
            paymentMethodId: selectedMethod.id,
            amount: num,
            accountPhone: account,
          },
        });
        onUserUpdated(res.user);
        setPendingInstruction({
          referenceId: res.deposit.referenceId,
          instructions: res.instructions,
          amount: res.deposit.amount,
          methodName: res.deposit.paymentMethodName,
        });
        setDeposits((prev) => [res.deposit, ...prev]);
        onNotify(`Deposit request ${res.deposit.referenceId} created (Pending verification).`);
      } else {
        const res = await apiRequest<{
          withdrawal: WithdrawalRecord;
          user: PublicUser;
        }>('/api/wallet/withdrawals', {
          method: 'POST',
          idempotencyKey: makeIdempotencyKey('wd'),
          body: {
            paymentMethodId: selectedMethod.id,
            amount: num,
            accountDetails: account,
          },
        });
        onUserUpdated(res.user);
        setWithdrawals((prev) => [res.withdrawal, ...prev]);
        onNotify(`Withdrawal ${res.withdrawal.referenceId} submitted and reserved for review.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancelDeposit = async (id: string) => {
    try {
      const res = await apiRequest<{ deposit: DepositRecord }>(`/api/wallet/deposits/${id}/cancel`, {
        method: 'POST',
      });
      setDeposits((prev) => prev.map((d) => (d.id === id ? res.deposit : d)));
      onNotify(`Deposit ${res.deposit.referenceId} cancelled.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Cannot cancel deposit.');
    }
  };

  const handleAddDemoCredit = async () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    try {
      const res = await apiRequest<{ user: PublicUser }>('/api/wallet/demo-faucet', {
        method: 'POST',
        body: { amount: 1000 },
      });
      onUserUpdated(res.user);
      onNotify('Added 1,000 ETB clearly labeled DEMO play credit.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Demo credit unavailable.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 pb-24 lg:pb-10 pt-3 space-y-5">
      {/* Wallet Summary */}
      <div className="rounded-2xl bg-gradient-to-r from-[#27b952] via-[#22a648] to-[#1a8a3b] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <p className="text-[11px] font-bold text-[#05230e] uppercase tracking-wider">Available Balance</p>
          <p className="text-2xl sm:text-3xl font-black text-[#04180a] tabular-nums mt-0.5">
            {formatEtb(user?.wallet.availableBalance ?? 0)}{' '}
            <span className="text-base">{user?.currency ?? 'ETB'}</span>
          </p>
          <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-[#0c2d17] mt-1 tabular-nums">
            <span>Bonus: {formatEtb(user?.wallet.bonusBalance ?? 0)} ETB</span>
            <span>Pending Withdrawals: {formatEtb(user?.wallet.pendingWithdrawals ?? 0)} ETB</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {paymentsMode === 'sandbox' && (
            <button
              type="button"
              onClick={handleAddDemoCredit}
              className="h-9 px-3 rounded-full bg-[#0b121c] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#38bdf8]" />
              +1,000 Demo ETB
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenHowTo(mode)}
            className="h-9 px-3.5 rounded-full bg-[#facc15] hover:bg-[#fde047] text-[#111827] text-xs font-extrabold inline-flex items-center gap-1.5 shadow cursor-pointer"
          >
            How to {mode}
          </button>
        </div>
      </div>

      {/* Honest Gateway Mode Notice */}
      {paymentsMode === 'sandbox' && (
        <div className="rounded-xl bg-sky-500/10 border border-sky-400/30 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-sky-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-sky-300" />
          <p>
            <strong>Sandbox Payment Mode:</strong> No live Telebirr/Chapa API keys are configured yet. Deposit requests stay <strong>Pending</strong> until confirmed by a verified server-to-server webhook callback. Use <em>+1,000 Demo ETB</em> above to test games & bet slips.
          </p>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 p-1 rounded-xl bg-[#131d2b] border border-[#223347]">
        <button
          type="button"
          onClick={() => {
            setMode('deposit');
            setError('');
          }}
          className={`h-11 rounded-lg text-sm font-extrabold inline-flex items-center justify-center gap-2 transition cursor-pointer ${
            mode === 'deposit' ? 'bg-[#27b952] text-white' : 'text-slate-300 hover:text-white'
          }`}
        >
          <ArrowDownToLine className="w-4 h-4" />
          Deposit
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('withdraw');
            setError('');
          }}
          className={`h-11 rounded-lg text-sm font-extrabold inline-flex items-center justify-center gap-2 transition cursor-pointer ${
            mode === 'withdraw' ? 'bg-white text-[#0b121c]' : 'text-slate-300 hover:text-white'
          }`}
        >
          <ArrowUpFromLine className="w-4 h-4" />
          Withdraw
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Payment Methods */}
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-sm font-extrabold text-white uppercase tracking-wide">
            Select Payment Method
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            {methods.map((pm) => {
              const active = pm.id === methodId;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => {
                    setMethodId(pm.id);
                    setError('');
                  }}
                  className={`relative rounded-xl p-3 text-left border transition cursor-pointer ${
                    active
                      ? 'bg-[#17283b] border-[#27b952] ring-1 ring-[#27b952]/50'
                      : 'bg-[#131d2b] border-[#223347] hover:border-slate-500'
                  }`}
                >
                  {active && <CheckCircle2 className="w-4 h-4 text-[#27b952] absolute top-2.5 right-2.5" />}
                  <span
                    className="w-9 h-9 rounded-lg text-white text-[11px] font-black flex items-center justify-center mb-2"
                    style={{ backgroundColor: pm.accent }}
                  >
                    {pm.badge}
                  </span>
                  <p className="text-sm font-extrabold text-white truncate">{pm.name}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                    {mode === 'deposit'
                      ? `${pm.minDeposit}–${pm.maxDeposit.toLocaleString()} ETB`
                      : `${pm.minWithdrawal}–${pm.maxWithdrawal.toLocaleString()} ETB`}
                  </p>
                  <p className="text-[10px] font-bold text-[#27b952] mt-1 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {pm.speed} · {pm.fee}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-[#14202e] border border-[#233449] p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-white">
              {mode === 'deposit' ? 'Create Deposit Request' : 'Request Withdrawal'}
            </h3>
            <span className="text-xs font-bold text-[#27b952]">{selectedMethod?.name}</span>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tx-account" className="text-xs font-semibold text-slate-300">
              {mode === 'deposit' ? `${selectedMethod?.name ?? 'Payment'} Phone Number` : 'Verified Account Details'}
            </label>
            <input
              id="tx-account"
              type="text"
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              placeholder={mode === 'deposit' ? '912345678' : 'Account number or phone'}
              className="w-full h-11 px-3.5 rounded-xl bg-[#0b121c] border border-[#263a52] focus:border-[#27b952] focus:outline-none text-sm text-white font-semibold tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tx-amount" className="text-xs font-semibold text-slate-300">
              Amount (ETB)
            </label>
            <input
              id="tx-amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#0b121c] border border-[#263a52] focus:border-[#27b952] focus:outline-none text-base font-black text-white tabular-nums"
            />
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAmount(String(p))}
                  className={`h-8 rounded-lg text-xs font-bold tabular-nums transition cursor-pointer ${
                    Number(amount) === p
                      ? 'bg-[#27b952] text-[#051a0c]'
                      : 'bg-[#1c2b3e] text-slate-200 hover:bg-[#24374f]'
                  }`}
                >
                  {p.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-300">
              {error}
            </p>
          )}

          {pendingInstruction && (
            <div className="rounded-xl bg-[#101c2a] border border-amber-500/40 p-3 text-xs space-y-1">
              <p className="font-bold text-amber-300">Pending Payment Verification</p>
              <p className="text-slate-200 font-mono">Ref: {pendingInstruction.referenceId}</p>
              <p className="text-slate-400 leading-relaxed">{pendingInstruction.instructions}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full h-12 rounded-xl bg-[#27b952] hover:bg-[#21a347] disabled:opacity-60 text-white text-sm font-extrabold transition cursor-pointer"
          >
            {!user
              ? 'Login to Continue'
              : busy
              ? 'Submitting...'
              : `${mode === 'deposit' ? 'Create Deposit' : 'Request Withdrawal'} ${formatEtb(parseFloat(amount) || 0, 0)} ETB`}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-[#27b952] shrink-0" />
            Server-validated atomic wallet · idempotent requests
          </p>
        </form>
      </div>

      {/* Deposits History */}
      {user && deposits.length > 0 && (
        <section className="rounded-2xl bg-[#131d2b] border border-[#223347] p-4 space-y-2.5">
          <h3 className="text-sm font-extrabold text-white">Deposit Requests</h3>
          <div className="divide-y divide-[#1f2f42]">
            {deposits.map((d) => (
              <div key={d.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-white">{d.paymentMethodName} · {formatEtb(d.amount)} ETB</p>
                  <p className="text-[10px] text-slate-400 font-mono truncate">{d.referenceId}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${STATUS_BADGE[d.status]}`}>
                    {d.status}
                  </span>
                  {d.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleCancelDeposit(d.id)}
                      className="text-[11px] font-bold text-rose-400 hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Withdrawals History */}
      {user && withdrawals.length > 0 && (
        <section className="rounded-2xl bg-[#131d2b] border border-[#223347] p-4 space-y-2.5">
          <h3 className="text-sm font-extrabold text-white">Withdrawal Requests</h3>
          <div className="divide-y divide-[#1f2f42]">
            {withdrawals.map((w) => (
              <div key={w.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-white">{w.paymentMethodName} · {formatEtb(w.amount)} ETB</p>
                  <p className="text-[10px] text-slate-400 font-mono truncate">{w.referenceId} · {w.accountDetails}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${STATUS_BADGE[w.status]}`}>
                  {w.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <FooterSupport
        onOpenSupport={onOpenSupport}
        onOpenDeposit={() => setMode('deposit')}
        onOpenWithdraw={() => setMode('withdraw')}
        onOpenHowTo={onOpenHowTo}
        onNotify={onNotify}
      />
    </div>
  );
}
