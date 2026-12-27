import React from 'react';
import { Keyword, PlayerMark } from '../game/types';

/**
 * Noun-style monochrome emblem icons matching Brian Train's print-and-play PDFs.
 * 100% inline SVG — works completely offline in Termux.
 */
export function KeywordIcon({
  keyword,
  className = 'w-3.5 h-3.5',
}: {
  keyword: Keyword;
  className?: string;
}) {
  switch (keyword) {
    case 'Armed':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
          <path d="M14.5 3.5L20.5 9.5L9 21L3 21L3 15L14.5 3.5Z" />
          <path d="M12 6L18 12" />
        </svg>
      );
    case 'Business':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <path d="M12 2v20M17 6.5c0-2-2.2-3.5-5-3.5S7 4.5 7 6.5s2 3 5 3.5 5 1.5 5 4-2.2 3.5-5 3.5-5-1.5-5-3.5" />
        </svg>
      );
    case 'Criminal':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M4 15c0-1.5 2-2.5 8-2.5s8 1 8 2.5v1.5c0 .8-1 1.5-2.5 1.5h-11C5 18 4 17.3 4 16.5V15zm3-3.5l1.3-5.8A1.5 1.5 0 0 1 9.8 4.5h4.4a1.5 1.5 0 0 1 1.5 1.2l1.3 5.8H7z" />
        </svg>
      );
    case 'Government':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
          <path d="M3 10h18M4 10l8-6 8 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 19h18" />
        </svg>
      );
    case 'Media':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
          <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
        </svg>
      );
    case 'Social':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
          <circle cx="9" cy="8" r="3" />
          <circle cx="16.5" cy="9.5" r="2.2" />
          <path d="M3 19c0-3 2.7-5 6-5s6 2 6 5" />
          <path d="M16 14.5c2.6.2 5 1.8 5 4.5" />
        </svg>
      );
  }
}

export function ChronicIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
      <path d="M3 12a9 9 0 0 1 15.3-6.4L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-15.3 6.4L3 16" />
      <path d="M3 21v-5h5" />
    </svg>
  );
}

export function CoupIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2l2.6 5.4L20.5 8l-4.3 4.1 1 5.9L12 15.2 6.8 18l1-5.9L3.5 8l5.9-.6L12 2z" />
    </svg>
  );
}

export function PresidentePodiumIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <path d="M5 9h14l-1.5 11h-11L5 9z" />
      <path d="M12 3a2.2 2.2 0 1 0 0 4.4A2.2 2.2 0 0 0 12 3z" />
      <path d="M8 9l4-2 4 2" />
    </svg>
  );
}

/**
 * Player Token Mark matching chair-ctrs-13-nov-22.pdf:
 * Green Flower, Rose Star, Yellow Sun, Grey Bird, Blue Spearhead.
 */
export function PlayerMarkIcon({
  mark,
  className = 'w-4 h-4',
}: {
  mark: PlayerMark;
  className?: string;
}) {
  switch (mark) {
    case 'flower':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <circle cx="12" cy="6.2" r="3.4" />
          <circle cx="17.5" cy="10.2" r="3.4" />
          <circle cx="15.4" cy="16.8" r="3.4" />
          <circle cx="8.6" cy="16.8" r="3.4" />
          <circle cx="6.5" cy="10.2" r="3.4" />
          <circle cx="12" cy="12" r="2.6" fill="#f7f3e9" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2.2l2.9 6.1 6.7.8-4.9 4.6 1.2 6.7L12 17.2l-5.9 3.2 1.2-6.7-4.9-4.6 6.7-.8L12 2.2z" />
        </svg>
      );
    case 'sun':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="5.2" />
          <path
            d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M19.4 4.6l-2.1 2.1M6.7 17.3l-2.1 2.1"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'bird':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M21 8c-2 0-3.8.8-5.2 2.2L12 7 9.5 4c-.3 2.1.1 4.2 1.2 6L4 12l4.5 2.5L6 19l5.5-2.5c3.8-.5 6.8-3.4 7.5-7l2-1.5z" />
        </svg>
      );
    case 'spearhead':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2L20 20l-8-4.5L4 20L12 2z" />
        </svg>
      );
  }
}

export function PlayerTokenBadge({
  mark,
  color,
  size = 'sm',
  label,
}: {
  mark: PlayerMark;
  color: string;
  size?: 'xs' | 'sm' | 'md';
  label?: string;
}) {
  const dims =
    size === 'xs'
      ? 'w-5 h-5'
      : size === 'md'
        ? 'w-8 h-8'
        : 'w-6 h-6';
  const iconDims =
    size === 'xs'
      ? 'w-3 h-3'
      : size === 'md'
        ? 'w-5 h-5'
        : 'w-3.5 h-3.5';

  return (
    <span
      className={`${dims} rounded-[4px] inline-flex items-center justify-center shrink-0 border border-black/30 shadow-sm text-[#f7f3e9]`}
      style={{ backgroundColor: color }}
      title={label}
      aria-label={label}
    >
      <PlayerMarkIcon mark={mark} className={iconDims} />
    </span>
  );
}
