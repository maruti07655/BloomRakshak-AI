import React from 'react';
import { motion } from 'framer-motion';

/**
 * Consistent friendly botanical AI mascot representing the BloomRakshak agricultural assistant.
 * Visual character remains invariant regardless of active UI language; surrounding messages translate.
 */
export function BotanicalMascot({ size = 56, mood = 'calm', className = '', animate = true }) {
  const eyeScaleY = mood === 'thinking' ? 0.45 : 1;

  return (
    <motion.div
      className={`inline-flex items-center justify-center shrink-0 ${className}`}
      animate={animate ? { y: [0, -3, 0] } : undefined}
      transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Soft botanical halo */}
        <circle cx="48" cy="50" r="42" fill="#27865B" fillOpacity="0.10" />
        {/* Sprouting leaf crown */}
        <path
          d="M48 22C48 12 37 7 29 12C33 20 41 24 48 22Z"
          fill="#27865B"
        />
        <path
          d="M48 22C48 12 59 7 67 12C63 20 55 24 48 22Z"
          fill="#123D2B"
        />
        {/* Petal collar */}
        <circle cx="32" cy="40" r="11" fill="#F7F8F2" stroke="#D9AE65" strokeWidth="2" />
        <circle cx="64" cy="40" r="11" fill="#F7F8F2" stroke="#D9AE65" strokeWidth="2" />
        <circle cx="36" cy="64" r="11" fill="#F7F8F2" stroke="#D9AE65" strokeWidth="2" />
        <circle cx="60" cy="64" r="11" fill="#F7F8F2" stroke="#D9AE65" strokeWidth="2" />
        {/* Friendly seed-shield face */}
        <circle cx="48" cy="51" r="21" fill="#123D2B" stroke="#D9AE65" strokeWidth="2.4" />
        {/* Optical leaf-scanner crest */}
        <path
          d="M39 36C44 33 52 33 57 36"
          stroke="#D9AE65"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Eyes */}
        <ellipse cx="41" cy="50" rx="2.6" ry={3.2 * eyeScaleY} fill="#F7F8F2" />
        <ellipse cx="55" cy="50" rx="2.6" ry={3.2 * eyeScaleY} fill="#F7F8F2" />
        <circle cx="41.8" cy="49" r="0.9" fill="#D9AE65" />
        <circle cx="55.8" cy="49" r="0.9" fill="#D9AE65" />
        {/* Calm smile */}
        <path
          d={mood === 'alert' ? 'M43 59C46 57.5 50 57.5 53 59' : 'M42 57.5C45.5 61 50.5 61 54 57.5'}
          stroke="#D9AE65"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Dew accent */}
        <circle cx="69" cy="28" r="3" fill="#D9AE65" fillOpacity="0.85" />
      </svg>
    </motion.div>
  );
}
