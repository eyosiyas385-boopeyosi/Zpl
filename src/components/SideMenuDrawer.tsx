import { X, Home, Trophy, Wallet, Crown, Flame, Headphones, Send, ShieldCheck } from 'lucide-react';
import { ZplayLogo } from './ZplayLogo';
import type { NavTab } from './Header';

interface SideMenuDrawerProps {
  activeTab: NavTab;
  isAdmin?: boolean;
  onSelectTab: (tab: NavTab) => void;
  onOpenSupport: () => void;
  onOpenAdmin?: () => void;
  onOpenResponsibleGambling?: () => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

const LINKS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'sports', label: 'Sports', icon: Trophy },
  { id: 'deposit', label: 'Deposit', icon: Wallet },
  { id: 'games', label: 'GAMES', icon: Crown },
  { id: 'popular', label: 'Popular', icon: Flame },
];

export function SideMenuDrawer({
  activeTab,
  isAdmin = false,
  onSelectTab,
  onOpenSupport,
  onOpenAdmin,
  onOpenResponsibleGambling,
  onClose,
  onNotify,
}: SideMenuDrawerProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[280px] max-w-[82vw] h-full bg-[#0e1622] border-r border-[#233346] flex flex-col shadow-2xl"
      >
        <div className="h-14 px-4 border-b border-[#1f2e42] flex items-center justify-between">
          <ZplayLogo size="md" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {LINKS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onClose();
                }}
                className={`w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-bold transition cursor-pointer ${
                  active
                    ? 'bg-[#27b952]/15 text-[#27b952]'
                    : 'text-slate-200 hover:bg-[#172334] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {onOpenResponsibleGambling && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenResponsibleGambling();
              }}
              className="w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold text-slate-300 hover:bg-[#172334] hover:text-white transition cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#27b952]" />
              <span>Responsible Gambling</span>
            </button>
          )}

          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdmin();
              }}
              className="w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-bold text-[#4ade80] bg-[#143728]/70 hover:bg-[#1a4a36] transition cursor-pointer mt-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Console</span>
            </button>
          )}
        </nav>

        <div className="p-3 border-t border-[#1f2e42] space-y-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSupport();
            }}
            className="w-full h-10 px-3 rounded-xl bg-[#27b952] text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Headphones className="w-4 h-4" />
            Help & Support Queue
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onNotify('Configure your official Telegram bot URL in environment settings.');
            }}
            className="w-full h-10 px-3 rounded-xl bg-[#1a8cd8] text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Zplay Telegram Bot
          </button>
        </div>
      </div>
    </div>
  );
}
