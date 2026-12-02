import { useBudgetStore } from '../store/useBudgetStore';

interface CornerFiligreeProps {
  tone?: 'teal' | 'gold' | 'slate';
}

export function BanknoteCornerFiligree({ tone = 'teal' }: CornerFiligreeProps) {
  const strokeClass =
    tone === 'gold'
      ? 'text-amber-300/65'
      : tone === 'slate'
        ? 'text-stone-300 dark:text-stone-600'
        : 'text-blue-700/35 dark:text-blue-400/35';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-3 ${strokeClass}`}
    >
      {/* Top-left bracket */}
      <svg className="absolute top-0 left-0 h-3.5 w-3.5" viewBox="0 0 16 16" fill="none">
        <path d="M1 12V3.5C1 2.12 2.12 1 3.5 1H12" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        <circle cx="4.5" cy="4.5" r="1" fill="currentColor" />
      </svg>
      {/* Top-right bracket */}
      <svg className="absolute top-0 right-0 h-3.5 w-3.5" viewBox="0 0 16 16" fill="none">
        <path d="M15 12V3.5C15 2.12 13.88 1 12.5 1H4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        <circle cx="11.5" cy="4.5" r="1" fill="currentColor" />
      </svg>
      {/* Bottom-left bracket */}
      <svg className="absolute bottom-0 left-0 h-3.5 w-3.5" viewBox="0 0 16 16" fill="none">
        <path d="M1 4V12.5C1 13.88 2.12 15 3.5 15H12" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        <circle cx="4.5" cy="11.5" r="1" fill="currentColor" />
      </svg>
      {/* Bottom-right bracket */}
      <svg className="absolute bottom-0 right-0 h-3.5 w-3.5" viewBox="0 0 16 16" fill="none">
        <path d="M15 4V12.5C15 13.88 13.88 15 12.5 15H4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        <circle cx="11.5" cy="11.5" r="1" fill="currentColor" />
      </svg>
    </div>
  );
}

export function GuillocheWavePattern() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.15] text-blue-200"
      preserveAspectRatio="none"
      viewBox="0 0 800 220"
      fill="none"
    >
      <path
        d="M-40 160 C 90 90, 210 210, 340 130 C 470 50, 610 190, 840 95"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M-40 176 C 95 106, 215 226, 345 146 C 475 66, 615 206, 840 111"
        stroke="currentColor"
        strokeWidth="0.9"
      />
      <path
        d="M-40 192 C 100 122, 220 242, 350 162 C 480 82, 620 222, 840 127"
        stroke="currentColor"
        strokeWidth="0.8"
      />
      <path
        d="M-40 70 C 120 140, 260 15, 410 95 C 560 175, 690 35, 840 75"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeDasharray="3 4"
      />
      <circle cx="715" cy="110" r="64" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 3" />
      <circle cx="715" cy="110" r="46" stroke="currentColor" strokeWidth="0.8" />
    </svg>
  );
}

interface RupeeMintSealProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'gold' | 'teal';
  currencySymbol?: string;
  className?: string;
}

export function RupeeMintSeal({
  size = 'md',
  tone = 'teal',
  currencySymbol,
  className = '',
}: RupeeMintSealProps) {
  const storeSymbol = useBudgetStore((s) => s.settings.currencySymbol);
  const symbol = currencySymbol ?? storeSymbol ?? '₹';
  const dims =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-10 w-10';
  const colors =
    tone === 'gold'
      ? 'text-amber-300 bg-gradient-to-br from-amber-300/20 to-amber-500/10 border-amber-300/40 shadow-[inset_0_1px_0_rgba(253,230,138,0.25)]'
      : 'text-blue-800 bg-gradient-to-br from-blue-50 to-indigo-100/80 border-blue-200/90 dark:text-blue-300 dark:from-blue-950/90 dark:to-slate-900 dark:border-blue-700/60';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-full border shadow-xs shrink-0 ${dims} ${colors} ${className}`}
    >
      <svg className="h-[68%] w-[68%]" viewBox="0 0 32 32" fill="none">
        <circle
          cx="16"
          cy="16"
          r="13.5"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeDasharray="2 2.2"
        />
        <circle cx="16" cy="16" r="10.25" stroke="currentColor" strokeWidth="1" opacity="0.65" />
        {symbol === '₹' ? (
          <path
            d="M11.5 10.5H20.5M11.5 14H20.5M15.2 10.5C17.4 10.5 18.8 11.7 18.8 13.7C18.8 15.8 17.3 17.1 14.8 17.1H12.2L18.4 22.5"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <text
            x="16"
            y="16.5"
            textAnchor="middle"
            dominantBaseline="central"
            fill="currentColor"
            fontSize="14.5"
            fontWeight="800"
            fontFamily="Sora, Manrope, system-ui, sans-serif"
          >
            {symbol}
          </text>
        )}
      </svg>
    </span>
  );
}

export function CoinStackIllustration({
  currencySymbol,
  className = '',
}: {
  currencySymbol?: string;
  className?: string;
}) {
  const storeSymbol = useBudgetStore((s) => s.settings.currencySymbol);
  const symbol = currencySymbol ?? storeSymbol ?? '₹';

  return (
    <svg
      aria-hidden="true"
      className={`h-11 w-11 text-blue-700 dark:text-blue-400 ${className}`}
      viewBox="0 0 48 48"
      fill="none"
    >
      {/* Back banknote sheet */}
      <rect
        x="7"
        y="10"
        width="26"
        height="17"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.5"
        className="fill-blue-50/80 dark:fill-blue-950/60"
      />
      <rect
        x="10"
        y="13"
        width="20"
        height="11"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="2 2"
        opacity="0.7"
      />
      {/* Front currency coin */}
      <circle
        cx="31"
        cy="29"
        r="11"
        stroke="currentColor"
        strokeWidth="1.6"
        className="fill-amber-50 dark:fill-[#111724]"
      />
      <circle cx="31" cy="29" r="8" stroke="currentColor" strokeWidth="1" opacity="0.55" />
      {symbol === '₹' ? (
        <path
          d="M27.8 25.2H34.2M27.8 27.9H34.2M30.5 25.2C32 25.2 33 26.1 33 27.6C33 29.2 31.9 30.1 30.1 30.1H28.4L32.8 34"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <text
          x="31"
          y="29.5"
          textAnchor="middle"
          dominantBaseline="central"
          fill="currentColor"
          fontSize="11.5"
          fontWeight="800"
          fontFamily="Sora, Manrope, system-ui, sans-serif"
        >
          {symbol}
        </text>
      )}
    </svg>
  );
}
