import React from 'react';
import { X } from 'lucide-react';
import { formatTimeHours, getTimePresetHours } from '../game/spatialMath';
import type { GameSettings, TimePreset } from '../game/types';

interface SettingsModalProps {
  isOpen: boolean;
  isFromTitle: boolean;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onClose: () => void;
  onReturnToTitle?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  isFromTitle,
  settings,
  onUpdateSettings,
  onClose,
  onReturnToTitle,
}) => {
  if (!isOpen) return null;

  const presets: { id: TimePreset; label: string }[] = [
    { id: 'morning', label: 'Morning' },
    { id: 'afternoon', label: 'Afternoon' },
    { id: 'evening', label: 'Evening' },
    { id: 'night', label: 'Night' },
  ];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(12, 9, 7, 0.72)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        style={{ backgroundColor: '#191410' }}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl border border-amber-200/25 p-6 text-stone-100 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-amber-200/15 pb-3.5">
          <h2 id="settings-modal-title" className="font-display text-xl font-bold text-amber-100">
            {isFromTitle ? 'Settings' : 'Paused · Settings'}
          </h2>
          <button
            type="button"
            aria-label="Close settings"
            onClick={onClose}
            className="p-1.5 rounded-md text-stone-400 hover:text-white hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm">
          {/* Time of Day Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium text-stone-200">Time of Day</span>
              <span className="text-xs font-mono-tabular text-amber-300">
                {formatTimeHours(settings.timeOfDay)}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 p-1 rounded-lg bg-stone-900 border border-stone-800">
              {presets.map((p) => {
                const targetH = getTimePresetHours(p.id);
                const active = Math.abs(settings.timeOfDay - targetH) < 1.3;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, timeOfDay: targetH })
                    }
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500 text-stone-950 font-semibold'
                        : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <input
              type="range"
              aria-label="Time of Day Slider"
              min={0}
              max={23.9}
              step={0.1}
              value={settings.timeOfDay}
              onChange={(e) =>
                onUpdateSettings({ ...settings, timeOfDay: parseFloat(e.target.value) })
              }
              className="mt-2.5 w-full accent-amber-500 cursor-pointer"
            />
          </div>

          {/* Day-Night Cycle Speed */}
          <div className="flex items-center justify-between">
            <span className="font-medium text-stone-200">Day–Night Progression</span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-stone-900 border border-stone-800">
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, dayCycleSpeed: 1 })}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                  settings.dayCycleSpeed > 0 ? 'bg-amber-500 text-stone-950 font-semibold' : 'text-stone-300'
                }`}
              >
                Live
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, dayCycleSpeed: 0 })}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                  settings.dayCycleSpeed === 0 ? 'bg-amber-500 text-stone-950 font-semibold' : 'text-stone-300'
                }`}
              >
                Locked
              </button>
            </div>
          </div>

          {/* Camera Mode */}
          <div className="flex items-center justify-between">
            <span className="font-medium text-stone-200">Camera Mode</span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-stone-900 border border-stone-800">
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, cameraMode: 'third-person' })}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                  settings.cameraMode === 'third-person'
                    ? 'bg-amber-500 text-stone-950 font-semibold'
                    : 'text-stone-300'
                }`}
              >
                Third-Person
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, cameraMode: 'isometric' })}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                  settings.cameraMode === 'isometric'
                    ? 'bg-amber-500 text-stone-950 font-semibold'
                    : 'text-stone-300'
                }`}
              >
                Isometric
              </button>
            </div>
          </div>

          {/* Multi-Channel Audio Mix */}
          <div className="space-y-3 pt-1 border-t border-stone-800/80">
            <div className="flex items-center justify-between">
              <label htmlFor="sound-toggle" className="font-medium text-stone-200">
                Audio
              </label>
              <button
                id="sound-toggle"
                type="button"
                onClick={() =>
                  onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
                }
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                  settings.soundEnabled
                    ? 'bg-amber-500 text-stone-950 font-semibold'
                    : 'bg-stone-800 text-stone-300'
                }`}
              >
                {settings.soundEnabled ? 'On' : 'Muted'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
              <div>
                <div className="flex justify-between text-stone-300 mb-1">
                  <span>Master</span>
                  <span className="font-mono-tabular text-amber-300">
                    {Math.round(settings.soundVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Master Volume"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.soundVolume}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, soundVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-stone-300 mb-1">
                  <span>Ambience</span>
                  <span className="font-mono-tabular text-amber-300">
                    {Math.round(settings.ambienceVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Ambience Volume"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.ambienceVolume}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, ambienceVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-stone-300 mb-1">
                  <span>Dialogue</span>
                  <span className="font-mono-tabular text-amber-300">
                    {Math.round(settings.dialogueVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Dialogue Volume"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.dialogueVolume}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, dialogueVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-stone-300 mb-1">
                  <span>Effects</span>
                  <span className="font-mono-tabular text-amber-300">
                    {Math.round(settings.effectsVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Effects Volume"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.effectsVolume}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, effectsVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Minimap & Touch Controls */}
          <div className="flex items-center justify-between">
            <span className="font-medium text-stone-200">Show Minimap</span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ ...settings, showMinimap: !settings.showMinimap })
              }
              className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                settings.showMinimap
                  ? 'bg-amber-500 text-stone-950 font-semibold'
                  : 'bg-stone-800 text-stone-300'
              }`}
            >
              {settings.showMinimap ? 'Shown' : 'Hidden'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-medium text-stone-200">On-Screen Touch Pad</span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  showTouchControls: !settings.showTouchControls,
                })
              }
              className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                settings.showTouchControls
                  ? 'bg-amber-500 text-stone-950 font-semibold'
                  : 'bg-stone-800 text-stone-300'
              }`}
            >
              {settings.showTouchControls ? 'Shown' : 'Hidden'}
            </button>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-amber-200/15 flex items-center justify-end gap-2.5">
          {!isFromTitle && onReturnToTitle && (
            <button
              type="button"
              onClick={onReturnToTitle}
              className="px-4 py-2 rounded-lg border border-stone-700 hover:bg-stone-800 text-stone-200 text-sm font-medium cursor-pointer"
            >
              Title Screen
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-semibold cursor-pointer"
          >
            {isFromTitle ? 'Done' : 'Resume'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface ControlsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ControlsModal: React.FC<ControlsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const rows: [string, string][] = [
    ['W / A / S / D', 'Walk through streets & plazas'],
    ['Shift (hold)', 'Run'],
    ['Space', 'Jump'],
    ['Mouse Drag', 'Rotate camera around player'],
    ['Scroll Wheel', 'Zoom camera in / out'],
    ['E', 'Talk to NPCs, inspect landmarks, sit on benches'],
    ['Esc', 'Pause & open settings'],
  ];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(12, 9, 7, 0.72)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="controls-modal-title"
        style={{ backgroundColor: '#191410' }}
        className="w-full max-w-md rounded-xl border border-amber-200/25 p-6 text-stone-100 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-amber-200/15 pb-3.5">
          <h2 id="controls-modal-title" className="font-display text-xl font-bold text-amber-100">
            Controls
          </h2>
          <button
            type="button"
            aria-label="Close controls"
            onClick={onClose}
            className="p-1.5 rounded-md text-stone-400 hover:text-white hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 divide-y divide-stone-800">
          {rows.map(([keyLabel, desc]) => (
            <div key={keyLabel} className="py-2.5 flex items-center justify-between gap-4 text-sm">
              <span className="font-mono-tabular text-xs px-2.5 py-1 rounded bg-stone-900 border border-stone-700 text-amber-300 shrink-0">
                {keyLabel}
              </span>
              <span className="text-stone-300 text-right">{desc}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
