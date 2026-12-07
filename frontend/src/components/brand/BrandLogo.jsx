import React from 'react';

/**
 * Original BloomRakshak AI botanical emblem combining a 5-petal flower,
 * protective shield leaf, and subtle optical screening ring.
 * The brand name "BloomRakshak AI" stays invariant across every language.
 */
export function BrandLogo({ size = 'md', showTagline = false, tagline = '', light = false }) {
  const iconSize = size === 'sm' ? 32 : size === 'lg' ? 46 : 38;
  const titleClass =
    size === 'sm'
      ? 'text-base font-bold tracking-tight'
      : size === 'lg'
        ? 'text-2xl font-bold tracking-tight'
        : 'text-lg font-bold tracking-tight';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M32 4L55 13V30.5C55 45.8 45.2 56.2 32 60C18.8 56.2 9 45.8 9 30.5V13L32 4Z"
          fill={light ? '#F7F8F2' : '#123D2B'}
          stroke="#D9AE65"
          strokeWidth="2.2"
        />
        <g transform="translate(32 31)">
          <ellipse cx="0" cy="-10" rx="5.2" ry="8.5" fill={light ? '#27865B' : '#F7F8F2'} opacity="0.95" />
          <ellipse
            cx="0"
            cy="-10"
            rx="5.2"
            ry="8.5"
            transform="rotate(72)"
            fill={light ? '#27865B' : '#F7F8F2'}
            opacity="0.95"
          />
          <ellipse
            cx="0"
            cy="-10"
            rx="5.2"
            ry="8.5"
            transform="rotate(144)"
            fill={light ? '#27865B' : '#F7F8F2'}
            opacity="0.95"
          />
          <ellipse
            cx="0"
            cy="-10"
            rx="5.2"
            ry="8.5"
            transform="rotate(216)"
            fill={light ? '#27865B' : '#F7F8F2'}
            opacity="0.95"
          />
          <ellipse
            cx="0"
            cy="-10"
            rx="5.2"
            ry="8.5"
            transform="rotate(288)"
            fill={light ? '#27865B' : '#F7F8F2'}
            opacity="0.95"
          />
          <circle cx="0" cy="0" r="5.5" fill="#D9AE65" />
          <circle cx="0" cy="0" r="2.3" fill="#123D2B" />
        </g>
        <path
          d="M19 16H24M19 16V21M45 16H40M45 16V21"
          stroke="#D9AE65"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>

      <div className="leading-tight">
        <span className={`${titleClass} ${light ? 'text-white' : 'text-[#123D2B]'}`}>
          BloomRakshak <span className="text-[#27865B]">AI</span>
        </span>
        {showTagline && tagline ? (
          <p className={`text-[11px] font-medium ${light ? 'text-white/80' : 'text-[#182521]/70'}`}>
            {tagline}
          </p>
        ) : null}
      </div>
    </div>
  );
}
