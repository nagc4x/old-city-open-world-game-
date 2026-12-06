import React from 'react';
import { Compass, SlidersHorizontal, Keyboard } from 'lucide-react';

interface TitleScreenProps {
  onStart: () => void;
  onOpenSettings: () => void;
  onOpenControls: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  onOpenSettings,
  onOpenControls,
}) => {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-12 pointer-events-none"
      style={{
        background:
          'linear-gradient(90deg, rgba(18, 14, 11, 0.84) 0%, rgba(18, 14, 11, 0.42) 48%, rgba(18, 14, 11, 0.12) 100%)',
      }}
    >
      {/* Top quiet geographical mark */}
      <div className="flex items-center gap-3 text-xs tracking-widest text-amber-200/80 font-mono-tabular">
        <span>17.3616° N</span>
        <span aria-hidden="true">·</span>
        <span>78.4747° E</span>
      </div>

      {/* Left-third hero title lockup & primary CTA */}
      <div className="max-w-lg my-auto pointer-events-auto">
        {/* Custom inline SVG Charminar architectural crest */}
        <svg
          viewBox="0 0 120 72"
          className="w-24 h-14 mb-5 text-amber-300"
          fill="none"
          aria-hidden="true"
        >
          {/* 4 Minarets */}
          <path d="M18 66V20L22 10L26 20V66" stroke="currentColor" strokeWidth="2.2" />
          <path d="M36 66V24L40 14L44 24V66" stroke="currentColor" strokeWidth="2.2" />
          <path d="M76 66V24L80 14L84 24V66" stroke="currentColor" strokeWidth="2.2" />
          <path d="M94 66V20L98 10L102 20V66" stroke="currentColor" strokeWidth="2.2" />
          {/* Central Arch */}
          <path d="M26 36H94" stroke="currentColor" strokeWidth="2" />
          <path d="M44 66V48C44 39 54 33 60 30C66 33 76 39 76 48V66" stroke="currentColor" strokeWidth="2.2" />
          {/* Plinth */}
          <path d="M10 66H110" stroke="currentColor" strokeWidth="2.5" />
        </svg>

        <h1 className="font-display text-5xl md:text-6xl font-bold tracking-wider text-amber-50 leading-none">
          HYDERABAD
        </h1>
        <p className="mt-2.5 text-sm md:text-base tracking-[0.28em] uppercase text-amber-300 font-medium">
          THE OLD CITY
        </p>

        <p className="mt-5 text-sm md:text-base text-stone-200/90 leading-relaxed max-w-md">
          Walk the living streets around Charminar, Laad Bazaar, Mecca Masjid, and Gulzar Houz at your own pace.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-stone-950 font-semibold text-sm tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Compass className="w-4 h-4" />
            <span>Play</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-amber-200/25 bg-stone-950/75 hover:bg-stone-900/90 text-stone-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4 text-amber-300" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={onOpenControls}
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-amber-200/25 bg-stone-950/75 hover:bg-stone-900/90 text-stone-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Keyboard className="w-4 h-4 text-amber-300" />
            <span>Controls</span>
          </button>
        </div>
      </div>

      {/* Bottom single-line borderless control hint */}
      <div className="text-xs text-stone-300/80 tracking-wide">
        <span>WASD Move</span>
        <span className="mx-2 text-amber-300/60" aria-hidden="true">·</span>
        <span>Shift Run</span>
        <span className="mx-2 text-amber-300/60" aria-hidden="true">·</span>
        <span>Space Jump</span>
        <span className="mx-2 text-amber-300/60" aria-hidden="true">·</span>
        <span>Drag Look</span>
        <span className="mx-2 text-amber-300/60" aria-hidden="true">·</span>
        <span>E Interact</span>
        <span className="mx-2 text-amber-300/60" aria-hidden="true">·</span>
        <span>Esc Pause</span>
      </div>
    </div>
  );
};
