import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { ControlsModal, SettingsModal } from './components/Modals';
import { TitleScreen } from './components/TitleScreen';
import type { GamePhase, GameSettings, HudSnapshot, InteractionTarget } from './game/types';
import { HyderabadWorldEngine } from './game/worldEngine';

const DEFAULT_HUD: HudSnapshot = {
  locationName: 'Charminar Plaza',
  timeHours: 9.25,
  timePhaseLabel: 'Morning',
  formattedTime: '09:15 AM',
  playerX: 0,
  playerZ: 72,
  playerYaw: Math.PI,
  isSitting: false,
  currentInteriorName: null,
  nearbyInteraction: null,
  speechBubbles: [],
};

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HyderabadWorldEngine | null>(null);

  const initialAutoStart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [phase, setPhase] = useState<GamePhase>(initialAutoStart ? 'playing' : 'title');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [activeDialogue, setActiveDialogue] = useState<InteractionTarget | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(DEFAULT_HUD);
  const [settings, setSettings] = useState<GameSettings>(() => ({
    cameraMode: 'third-person',
    showMinimap: true,
    soundEnabled: true,
    soundVolume: 0.55,
    ambienceVolume: 0.7,
    dialogueVolume: 0.85,
    effectsVolume: 0.75,
    timeOfDay: 9.25, // Golden morning sunlight over Charminar
    dayCycleSpeed: 1,
    showTouchControls: detectTouchDevice(),
  }));

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const activeDialogueRef = useRef(activeDialogue);
  activeDialogueRef.current = activeDialogue;

  // Keep body data-state synchronized for state-machine clarity & verification
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  const handlePauseToggle = useCallback(() => {
    if (activeDialogueRef.current) {
      setActiveDialogue(null);
      return;
    }
    if (phaseRef.current === 'playing') {
      setPhase('paused');
      setSettingsOpen(true);
    } else if (phaseRef.current === 'paused') {
      setSettingsOpen(false);
      setPhase('playing');
    }
  }, []);

  const handleInteractTrigger = useCallback((target: InteractionTarget) => {
    setActiveDialogue((prev) => (prev ? null : target));
  }, []);

  // Mount Three.js World Engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new HyderabadWorldEngine(mount, settings, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onInteractTrigger: (target) => handleInteractTrigger(target),
      onPauseTrigger: () => handlePauseToggle(),
    });
    engine.setPhase(phaseRef.current);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync phase to engine
  useEffect(() => {
    engineRef.current?.setPhase(phase);
  }, [phase]);

  // Sync settings to engine
  useEffect(() => {
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  const handleStart = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    engineRef.current?.unlockAudio();
    setSettingsOpen(false);
    setControlsOpen(false);
    setActiveDialogue(null);
    document.body.dataset.state = 'playing';
    setPhase('playing');
  }, []);

  // Enter / Space starts from Title screen when no modal is open
  useEffect(() => {
    if (phase !== 'title' || settingsOpen || controlsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, settingsOpen, controlsOpen, handleStart]);

  // Close active dialogue on Escape or E
  useEffect(() => {
    if (!activeDialogue) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' && !e.repeat) {
        setActiveDialogue(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDialogue]);

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#14110f]">
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        data-testid="world-canvas-container"
        className="fixed inset-0 w-full h-full"
      />

      {/* Title Screen */}
      {phase === 'title' && (
        <TitleScreen
          onStart={handleStart}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenControls={() => setControlsOpen(true)}
        />
      )}

      {/* Minimal In-Game HUD */}
      {phase === 'playing' && (
        <GameHud
          hud={hud}
          settings={settings}
          activeDialogue={activeDialogue}
          onCloseDialogue={() => setActiveDialogue(null)}
          onToggleMinimap={() =>
            setSettings((s) => ({ ...s, showMinimap: !s.showMinimap }))
          }
          onToggleCameraMode={() =>
            setSettings((s) => ({
              ...s,
              cameraMode: s.cameraMode === 'third-person' ? 'isometric' : 'third-person',
            }))
          }
          onToggleSound={() =>
            setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
          }
          onOpenPause={() => {
            setPhase('paused');
            setSettingsOpen(true);
          }}
          onInteractClick={() => engineRef.current?.triggerInteract()}
          onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onTouchJump={() => engineRef.current?.triggerJump()}
        />
      )}

      {/* Settings / Pause Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        isFromTitle={phase === 'title'}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onClose={() => {
          setSettingsOpen(false);
          if (phase === 'paused') setPhase('playing');
        }}
        onReturnToTitle={() => {
          setSettingsOpen(false);
          setActiveDialogue(null);
          setPhase('title');
        }}
      />

      {/* Controls Guide Modal */}
      <ControlsModal
        isOpen={controlsOpen}
        onClose={() => setControlsOpen(false)}
      />
    </main>
  );
}
