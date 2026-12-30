import {
  Menu,
  UserPlus,
  LogIn,
  Megaphone,
  Phone,
  Mail,
  User,
  ShieldCheck,
} from 'lucide-react';
import { ZplayLogo } from './ZplayLogo';
import { formatEtb, formatGmtPlus3Date } from '../utils/betting';

export type NavTab = 'home' | 'sports' | 'deposit' | 'games' | 'popular';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenMenu: () => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onOpenAccount: () => void;
  onOpenDeposit: () => void;
  onOpenSupport: () => void;
  onOpenMessages: () => void;
  onOpenAdmin?: () => void;
  isAdmin?: boolean;
  isLoggedIn: boolean;
  balance: number;
  hideBalance: boolean;
  unreadCount: number;
}

const DESKTOP_LINKS: { id: NavTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'sports', label: 'Sports' },
  { id: 'deposit', label: 'Deposit' },
  { id: 'games', label: 'GAMES' },
  { id: 'popular', label: 'Popular' },
];

export function Header({
  activeTab,
  onSelectTab,
  onOpenMenu,
  onOpenLogin,
  onOpenRegister,
  onOpenAccount,
  onOpenDeposit,
  onOpenSupport,
  onOpenMessages,
  onOpenAdmin,
  isAdmin = false,
  isLoggedIn,
  balance,
  hideBalance,
  unreadCount,
}: HeaderProps) {
  const dateString = formatGmtPlus3Date();

  return (
    <header className="sticky top-0 z-40 w-full bg-[#09111c]/95 backdrop-blur-md">
      {/* Top 5% daily cashback strip */}
      <div className="h-9 w-full bg-[#131d2a] border-b border-[#1d2b3c] flex items-center justify-center px-3">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-medium text-slate-100 hover:text-[#27b952] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="w-6 h-6 rounded-full bg-[#0b131e] flex items-center justify-center">
            <Megaphone className="w-3.5 h-3.5 text-[#22c55e] -rotate-12" fill="currentColor" />
          </span>
          <span>5% daily cashback</span>
        </button>
      </div>

      {/* Main Header Row */}
      <div className="max-w-7xl mx-auto px-2.5 sm:px-5 h-14 flex items-center justify-between gap-1.5 sm:gap-6 bg-[#09111c]">
        {/* Left: Hamburger + Brand Logo */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            className="w-9 h-9 -ml-1 flex items-center justify-center rounded-lg text-white hover:bg-[#172334] active:scale-95 transition cursor-pointer lg:hidden shrink-0"
          >
            <Menu className="w-6 h-6" strokeWidth={2.1} />
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            aria-label="Zplay Home"
            className="flex items-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#27b952] rounded"
          >
            <ZplayLogo size="md" />
          </button>
        </div>

        {/* Center: Desktop Primary Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1"
        >
          {DESKTOP_LINKS.map((link) => {
            const isActive = activeTab === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onSelectTab(link.id)}
                className={`relative px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#27b952] bg-[#142334]'
                    : 'text-slate-300 hover:text-white hover:bg-[#131d2b]'
                }`}
              >
                {link.label}
                {isActive && (
                  <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[#27b952]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Auth or Logged-in Account Actions */}
        {!isLoggedIn ? (
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenRegister}
              className="h-9 sm:h-10 px-2.5 sm:px-4 rounded-lg bg-[#27b952] hover:bg-[#22a648] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1 sm:gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Register</span>
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="h-9 sm:h-10 px-2.5 sm:px-4 rounded-lg bg-transparent border border-[#27b952] text-[#27b952] hover:bg-[#27b952]/10 active:scale-[0.98] text-xs sm:text-sm font-semibold inline-flex items-center gap-1 sm:gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Login</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {isAdmin && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Open Admin Console"
                title="Admin Console"
                className="w-8 h-9 rounded-lg flex items-center justify-center text-[#4ade80] bg-[#143728]/80 hover:bg-[#194733] transition cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSupport}
              aria-label="Support Center"
              className="hidden min-[380px]:flex w-8 h-9 rounded-lg items-center justify-center text-white hover:bg-[#172334] transition cursor-pointer"
            >
              <Phone className="w-4 h-4 fill-white" />
            </button>
            <button
              type="button"
              onClick={onOpenMessages}
              aria-label="Notifications"
              className="relative w-8 h-9 rounded-lg flex items-center justify-center text-white hover:bg-[#172334] transition cursor-pointer"
            >
              <Mail className="w-4 h-4" strokeWidth={2.2} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1 w-2 h-2 rounded-full bg-[#27b952] ring-2 ring-[#09111c]" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenDeposit}
              aria-label="Quick deposit"
              className="w-8 sm:w-9 h-9 rounded-lg bg-[#143728] border border-[#1d513a] hover:bg-[#184432] flex items-center justify-center text-[#27b952] transition cursor-pointer shrink-0"
            >
              <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="3" fill="currentColor" />
                <rect x="14.5" y="10" width="6.5" height="4" rx="1.2" fill="#143728" />
                <path
                  d="M10.5 8.8v5.2m0 0l-2-2m2 2l2-2"
                  stroke="#143728"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={onOpenAccount}
              aria-label="Open account drawer"
              className="h-9 px-2 sm:px-3 rounded-lg bg-[#15202e] border border-[#233245] hover:border-[#27b952]/60 text-white text-[11px] sm:text-[13px] font-medium inline-flex items-center transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
            >
              <span>{hideBalance ? '••••••' : `${formatEtb(balance)} ETB`}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAccount}
              aria-label="Account profile"
              className="w-8 h-9 rounded-lg flex items-center justify-center text-white hover:bg-[#172334] transition cursor-pointer shrink-0"
            >
              <User className="w-5 h-5 fill-white" />
            </button>
          </div>
        )}
      </div>

      {/* Date / Time Sub-bar */}
      <div className="h-7 w-full bg-[#0c1623] border-t border-b border-[#182536] flex items-center justify-center text-[12px] font-semibold text-white tracking-wide tabular-nums">
        {dateString}
      </div>
    </header>
  );
}
