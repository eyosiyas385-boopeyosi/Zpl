import type { NavTab } from './Header';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

function HomeSolidIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <path
        d="M3.5 10.6L12 3.5l8.5 7.1V20a1.5 1.5 0 0 1-1.5 1.5h-4.5v-6h-5v6H5A1.5 1.5 0 0 1 3.5 20v-9.4Z"
        fill={active ? '#27b952' : 'currentColor'}
      />
    </svg>
  );
}

function SportsBallIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" fill={active ? '#27b952' : 'currentColor'} />
      <polygon points="12,7.8 15.2,10.1 14,13.9 10,13.9 8.8,10.1" fill="#0a111b" />
      <path
        d="M12 3v4.8M15.2 10.1l4.8-1.4M14 13.9l2.9 4.5M10 13.9L7.1 18.4M8.8 10.1L4 8.7"
        stroke="#0a111b"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function DepositWalletIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <rect
        x="3.5"
        y="5.5"
        width="17"
        height="13"
        rx="3"
        fill={active ? '#27b952' : 'currentColor'}
      />
      <rect x="14" y="10" width="7" height="4" rx="1.5" fill="#0a111b" />
      <path
        d="M10.5 9v5m0 0l-2-2m2 2l2-2"
        stroke="#0a111b"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

function GamesMachineIcon({ active }: { active: boolean }) {
  const c = active ? '#27b952' : 'currentColor';
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke={c} strokeWidth="1.8" aria-hidden="true">
      <rect x="4" y="8" width="16" height="10" rx="2.5" fill={c} fillOpacity="0.16" />
      <line x1="9.3" y1="8" x2="9.3" y2="18" />
      <line x1="14.7" y1="8" x2="14.7" y2="18" />
      <path d="M7.5 4.8h9l1 3.2H6.5l1-3.2Z" />
      <circle cx="6.7" cy="13" r="0.8" fill={c} />
      <circle cx="12" cy="13" r="0.8" fill={c} />
      <circle cx="17.3" cy="13" r="0.8" fill={c} />
      <line x1="4" y1="20.5" x2="20" y2="20.5" strokeLinecap="round" />
    </svg>
  );
}

function Popular777Icon({ active }: { active: boolean }) {
  const c = active ? '#27b952' : 'currentColor';
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2.8" fill={c} />
      <text
        x="12"
        y="14.6"
        textAnchor="middle"
        fill="#0a111b"
        fontSize="7.4"
        fontWeight="900"
        fontStyle="italic"
        fontFamily="sans-serif"
      >
        777
      </text>
    </svg>
  );
}

const ITEMS: {
  id: NavTab;
  label: string;
  renderIcon: (active: boolean) => React.ReactNode;
}[] = [
  { id: 'home', label: 'Home', renderIcon: (a) => <HomeSolidIcon active={a} /> },
  { id: 'sports', label: 'Sports', renderIcon: (a) => <SportsBallIcon active={a} /> },
  { id: 'deposit', label: 'Deposit', renderIcon: (a) => <DepositWalletIcon active={a} /> },
  { id: 'games', label: 'GAMES', renderIcon: (a) => <GamesMachineIcon active={a} /> },
  { id: 'popular', label: 'Popular', renderIcon: (a) => <Popular777Icon active={a} /> },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-[#0a111b]/95 backdrop-blur-md border-t border-[#1c2a3c] pb-safe"
    >
      <div className="grid grid-cols-5 h-15">
        {ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer min-h-[44px] ${
                isActive ? 'text-[#27b952]' : 'text-slate-100 hover:text-white'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 left-0 right-0 h-[2px] bg-[#27b952]" />
              )}
              {item.renderIcon(isActive)}
              <span className="text-[11px] font-medium leading-none tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
