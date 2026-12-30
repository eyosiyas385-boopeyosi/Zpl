export function ZplayLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const heightClass = size === 'sm' ? 'h-6' : size === 'lg' ? 'h-11' : 'h-8';

  return (
    <span className={`inline-flex items-center select-none shrink-0 ${heightClass}`}>
      <img
        src="/assets/zplay/zplay_logo.png"
        alt="ZPLAY"
        draggable={false}
        className="h-full w-auto object-contain block"
      />
    </span>
  );
}

export function EthiopiaFlag({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={`${className} rounded-full shrink-0`} aria-label="Ethiopia flag">
      <clipPath id="etCircle">
        <circle cx="18" cy="18" r="18" />
      </clipPath>
      <g clipPath="url(#etCircle)">
        <rect width="36" height="12" y="0" fill="#078930" />
        <rect width="36" height="12" y="12" fill="#fcdd09" />
        <rect width="36" height="12" y="24" fill="#da121a" />
        <circle cx="18" cy="18" r="7.2" fill="#0f47af" />
        <path
          d="M18 12.2l1.3 4h4.2l-3.4 2.4 1.3 4-3.4-2.5-3.4 2.5 1.3-4-3.4-2.4h4.2z"
          fill="none"
          stroke="#fcdd09"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
