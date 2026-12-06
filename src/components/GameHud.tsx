import React, { useMemo, useRef } from 'react';
import { Camera, Map as MapIcon, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { LANDMARKS, ROAD_NODES_BY_ID, ROAD_SEGMENTS } from '../game/geoData';
import type { GameSettings, HudSnapshot, InteractionTarget } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  settings: GameSettings;
  activeDialogue: InteractionTarget | null;
  onCloseDialogue: () => void;
  onToggleMinimap: () => void;
  onToggleCameraMode: () => void;
  onToggleSound: () => void;
  onOpenPause: () => void;
  onInteractClick: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchJump: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  settings,
  activeDialogue,
  onCloseDialogue,
  onToggleMinimap,
  onToggleCameraMode,
  onToggleSound,
  onOpenPause,
  onInteractClick,
  onTouchMove,
  onTouchJump,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);

  const roadLines = useMemo(() => {
    return ROAD_SEGMENTS.map((seg) => {
      const a = ROAD_NODES_BY_ID.get(seg.from);
      const b = ROAD_NODES_BY_ID.get(seg.to);
      if (!a || !b) return null;
      return { id: seg.id, x1: a.x, z1: a.z, x2: b.x, z2: b.z, type: seg.type };
    }).filter(Boolean) as { id: string; x1: number; z1: number; x2: number; z2: number; type: string }[];
  }, []);

  const handlePadPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!padRef.current) return;
    const rect = padRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.42;
    const dx = (e.clientX - cx) / maxR;
    const dy = (cy - e.clientY) / maxR; // up = +1
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      onTouchMove(dx / mag, dy / mag);
    } else {
      onTouchMove(dx, dy);
    }
  };

  // Minimap coordinate mapping: 1000m x 1000m (-500..+500) -> 0..160 SVG viewBox centered or player-centered
  const mapViewBox = `${hud.playerX - 240} ${hud.playerZ - 240} 480 480`;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* World-Projected Hyderabadi NPC Speech Bubbles */}
      {hud.speechBubbles.map((b) => (
        <div
          key={b.id}
          style={{
            left: `${b.screenX}px`,
            top: `${b.screenY}px`,
            opacity: b.opacity,
            transform: 'translate(-50%, -100%)',
            backgroundColor: 'rgba(253, 248, 238, 0.95)',
          }}
          className="absolute px-3 py-1.5 rounded-lg border border-amber-900/20 shadow-md text-stone-900 max-w-[210px] text-center"
        >
          <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-800">
            {b.speaker}
          </div>
          <div className="text-xs font-medium leading-snug">{b.text}</div>
        </div>
      ))}

      {/* Top Perimeter Row: Minimal Location + Time (left) & Compact Icon Actions (right) */}
      <div className="flex items-start justify-between p-4 md:p-5">
        <div
          style={{ backgroundColor: 'rgba(20, 16, 13, 0.84)' }}
          className="px-4 py-2.5 rounded-lg border border-amber-200/20"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-50 tracking-wide">
            {hud.currentInteriorName && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[10px] uppercase tracking-wider text-amber-300">
                Inside
              </span>
            )}
            <span>{hud.locationName}</span>
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-stone-300 font-mono-tabular">
            <span>{hud.formattedTime}</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">{hud.timePhaseLabel}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            aria-label={settings.cameraMode === 'third-person' ? 'Switch to Isometric Camera' : 'Switch to Third-Person Camera'}
            title={settings.cameraMode === 'third-person' ? 'Isometric View' : 'Third-Person View'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCameraMode();
            }}
            style={{ backgroundColor: 'rgba(20, 16, 13, 0.84)' }}
            className="w-10 h-10 rounded-lg border border-amber-200/20 hover:border-amber-300/60 flex items-center justify-center text-stone-100 hover:text-amber-300 transition-colors cursor-pointer"
          >
            <Camera className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={settings.showMinimap ? 'Hide Minimap' : 'Show Minimap'}
            title={settings.showMinimap ? 'Hide Minimap' : 'Show Minimap'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMinimap();
            }}
            style={{ backgroundColor: 'rgba(20, 16, 13, 0.84)' }}
            className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              settings.showMinimap
                ? 'border-amber-400/50 text-amber-300'
                : 'border-amber-200/20 text-stone-300 hover:text-amber-300'
            }`}
          >
            <MapIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={settings.soundEnabled ? 'Mute Sound' : 'Unmute Sound'}
            title={settings.soundEnabled ? 'Mute Sound' : 'Unmute Sound'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSound();
            }}
            style={{ backgroundColor: 'rgba(20, 16, 13, 0.84)' }}
            className="w-10 h-10 rounded-lg border border-amber-200/20 hover:border-amber-300/60 flex items-center justify-center text-stone-100 hover:text-amber-300 transition-colors cursor-pointer"
          >
            {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-stone-400" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Open Settings and Pause Menu"
            title="Pause / Settings (Esc)"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPause();
            }}
            style={{ backgroundColor: 'rgba(20, 16, 13, 0.84)' }}
            className="w-10 h-10 rounded-lg border border-amber-200/20 hover:border-amber-300/60 flex items-center justify-center text-stone-100 hover:text-amber-300 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Contextual Interaction Prompt (bottom-center) */}
      {!activeDialogue && (hud.nearbyInteraction || hud.isSitting) && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            type="button"
            onClick={onInteractClick}
            style={{ backgroundColor: 'rgba(20, 16, 13, 0.9)' }}
            className="flex items-center gap-3 px-5 py-2.5 rounded-lg border border-amber-400/45 text-amber-50 text-sm font-medium shadow-lg hover:border-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="px-2 py-0.5 rounded bg-amber-500 text-stone-950 font-bold text-xs">
              E
            </span>
            <span>
              {hud.isSitting && !hud.nearbyInteraction
                ? 'Stand up'
                : hud.nearbyInteraction?.prompt.replace(/^Press E to /i, '')}
            </span>
          </button>
        </div>
      )}

      {/* Active Dialogue or Landmark Heritage Placard */}
      {activeDialogue && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[min(520px,92vw)] pointer-events-auto">
          <div
            style={{ backgroundColor: 'rgba(20, 16, 13, 0.94)' }}
            className="p-5 rounded-xl border border-amber-300/35 shadow-2xl text-stone-100"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-amber-200">
                  {activeDialogue.title}
                </h2>
                {activeDialogue.subtitle && (
                  <div className="mt-0.5 text-xs text-amber-300/80">
                    {activeDialogue.subtitle}
                  </div>
                )}
                {activeDialogue.era && (
                  <div className="mt-1 text-xs text-stone-400 font-mono-tabular">
                    {activeDialogue.era}
                  </div>
                )}
              </div>
              <button
                type="button"
                aria-label="Close dialogue"
                onClick={onCloseDialogue}
                className="p-1.5 rounded-md text-stone-400 hover:text-white hover:bg-stone-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-stone-200">
              {activeDialogue.dialogue ? `“${activeDialogue.dialogue}”` : activeDialogue.description}
            </p>
          </div>
        </div>
      )}

      {/* Toggleable Corner Minimap (bottom-right, outdoor only) */}
      {settings.showMinimap && !hud.currentInteriorName && (
        <div
          style={{ backgroundColor: 'rgba(18, 15, 12, 0.88)' }}
          className="fixed bottom-4 right-4 w-40 h-40 md:w-44 md:h-44 rounded-xl border border-amber-200/25 overflow-hidden shadow-lg"
          aria-label="Old City Minimap"
        >
          <svg viewBox={mapViewBox} className="w-full h-full">
            <rect x="-520" y="-520" width="1040" height="1040" fill="#1b1713" />
            {/* Playable 1km x 1km boundary */}
            <rect
              x="-500"
              y="-500"
              width="1000"
              height="1000"
              fill="none"
              stroke="rgba(245, 158, 11, 0.25)"
              strokeWidth="4"
            />
            {/* Streets */}
            {roadLines.map((r) => (
              <line
                key={r.id}
                x1={r.x1}
                y1={r.z1}
                x2={r.x2}
                y2={r.z2}
                stroke={r.type === 'arterial' ? '#9c8c74' : r.type === 'bazaar' ? '#d97706' : '#574e42'}
                strokeWidth={r.type === 'arterial' ? 11 : 7}
                strokeLinecap="round"
              />
            ))}
            {/* Landmarks */}
            {LANDMARKS.map((lm) => (
              <g key={lm.id}>
                <circle
                  cx={lm.x}
                  cy={lm.z}
                  r={lm.id === 'charminar' ? 14 : 9}
                  fill={lm.id === 'charminar' ? '#f59e0b' : '#fde68a'}
                  opacity={lm.id === 'charminar' ? 1 : 0.78}
                />
                <text
                  x={lm.x}
                  y={lm.z - 14}
                  textAnchor="middle"
                  fill="#fef3c7"
                  fontSize="16"
                  fontWeight="600"
                >
                  {lm.name.split(' ')[0]}
                </text>
              </g>
            ))}
            {/* Player position + heading arrow */}
            <g
              transform={`translate(${hud.playerX}, ${hud.playerZ}) rotate(${
                (-hud.playerYaw * 180) / Math.PI + 180
              })`}
            >
              <polygon points="0,-16 10,12 0,6 -10,12" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="2" />
            </g>
          </svg>
          <div className="absolute top-1.5 left-2 text-[10px] font-mono-tabular text-amber-200/75">
            N ↑
          </div>
        </div>
      )}

      {/* Optional Mobile / Touch Controls */}
      {settings.showTouchControls && (
        <>
          <div
            ref={padRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              handlePadPointer(e);
            }}
            onPointerMove={(e) => {
              if (e.buttons > 0) handlePadPointer(e);
            }}
            onPointerUp={() => onTouchMove(0, 0)}
            onPointerCancel={() => onTouchMove(0, 0)}
            style={{ backgroundColor: 'rgba(20, 16, 13, 0.72)' }}
            className="fixed bottom-6 left-6 w-28 h-28 rounded-full border border-amber-200/30 pointer-events-auto flex items-center justify-center touch-none"
            aria-label="Virtual movement joystick"
          >
            <div className="w-10 h-10 rounded-full bg-amber-400/80" />
          </div>

          <div className="fixed bottom-48 right-5 flex flex-col gap-2.5 pointer-events-auto">
            <button
              type="button"
              onClick={onTouchJump}
              style={{ backgroundColor: 'rgba(20, 16, 13, 0.84)' }}
              className="w-14 h-14 rounded-full border border-amber-200/35 text-xs font-semibold text-amber-100 cursor-pointer"
            >
              Jump
            </button>
            <button
              type="button"
              onClick={onInteractClick}
              style={{ backgroundColor: 'rgba(20, 16, 13, 0.84)' }}
              className="w-14 h-14 rounded-full border border-amber-400/50 text-xs font-semibold text-amber-300 cursor-pointer"
            >
              Interact
            </button>
          </div>
        </>
      )}
    </div>
  );
};
