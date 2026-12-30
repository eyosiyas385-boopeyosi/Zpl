import { X, CheckCircle2 } from 'lucide-react';

interface HowToModalProps {
  type: 'deposit' | 'withdraw';
  onClose: () => void;
  onProceed: () => void;
}

export function HowToModal({ type, onClose, onProceed }: HowToModalProps) {
  const steps =
    type === 'deposit'
      ? [
          'Choose Telebirr, CBE Birr, M-Pesa, or Amole from the payment list.',
          'Enter your registered Ethiopian mobile number (+251) and deposit amount (min 10 ETB).',
          'Approve the instant payment prompt on your phone — 0% fee.',
          'Your Zplay balance updates immediately and qualifies for 5% daily cashback.',
        ]
      : [
          'Select your preferred payout method (Telebirr, CBE Birr, or Bank Transfer).',
          'Enter the amount you wish to withdraw (must not exceed available balance).',
          'Verify your account mobile number (+251).',
          'Confirm the request — most mobile money withdrawals arrive within 1–2 minutes.',
        ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`How to ${type}`}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#131d2b] border border-[#24364a] overflow-hidden shadow-2xl"
      >
        <div className="px-4 py-3.5 bg-[#192638] border-b border-[#25364a] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#facc15] text-[#111827] font-black text-xs flex items-center justify-center">
              ?
            </span>
            <h3 className="text-sm font-extrabold text-white capitalize">
              How to {type}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <ol className="space-y-3">
            {steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3 text-xs sm:text-sm text-slate-200 leading-relaxed">
                <span className="w-5 h-5 rounded-full bg-[#27b952]/20 text-[#27b952] text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <div className="rounded-xl bg-[#0e1924] border border-[#213347] p-3 flex items-center gap-2 text-xs text-slate-300">
            <CheckCircle2 className="w-4 h-4 text-[#27b952] shrink-0" />
            <span>Need help? Our 24/7 support team is available in Live Chat.</span>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onProceed();
            }}
            className="w-full h-11 rounded-xl bg-[#27b952] hover:bg-[#22a648] text-white text-sm font-extrabold cursor-pointer capitalize"
          >
            Go to {type}
          </button>
        </div>
      </div>
    </div>
  );
}
