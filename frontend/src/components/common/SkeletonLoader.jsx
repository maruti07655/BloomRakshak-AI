import React from 'react';

export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-[#123D2B]/10 bg-white p-5 space-y-3 animate-pulse ${className}`}
      aria-hidden="true"
    >
      <div className="h-4 w-1/3 rounded bg-[#123D2B]/10" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-3 rounded bg-[#123D2B]/10 ${idx === lines - 1 ? 'w-2/3' : 'w-full'}`}
        />
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#123D2B]/20 bg-white/75 p-8 text-center space-y-3">
      {Icon ? (
        <div className="mx-auto w-12 h-12 rounded-2xl bg-[#27865B]/10 text-[#123D2B] flex items-center justify-center">
          <Icon className="w-6 h-6" />
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-[#123D2B]">{title}</h3>
      {description ? (
        <p className="text-sm text-[#182521]/70 max-w-md mx-auto">{description}</p>
      ) : null}
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
