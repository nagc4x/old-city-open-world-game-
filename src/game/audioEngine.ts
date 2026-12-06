/**
 * Multi-bus procedural + CC0 local WAV audio engine for Hyderabad Old City.
 * Separate Master, Ambience, Dialogue, and Effects gain buses with
 * location-aware mixing (Laad Bazaar bangles, Nimrah tea clinks,
 * Charminar pigeons, auto/bus/scooter horns, animal sounds, and fountain water).
 */
export interface AudioMixSettings {
  soundEnabled: boolean;
  soundVolume: number; // Master 0..1
  ambienceVolume: number; // 0..1
  dialogueVolume: number; // 0..1
  effectsVolume: number; // 0..1
}

type ClipKey =
  | 'crowd_bazaar'
  | 'traffic_engine'
  | 'horn_auto'
  | 'horn_scooter'
  | 'horn_bus'
  | 'dog_bark'
  | 'pigeon_wings'
  | 'crow_caw'
  | 'cow_moo'
  | 'door_chime'
  | 'chai_pour';

const CLIP_FILES: Record<ClipKey, string> = {
  crowd_bazaar: '/audio/crowd_bazaar.wav',
  traffic_engine: '/audio/traffic_engine.wav',
  horn_auto: '/audio/horn_auto.wav',
  horn_scooter: '/audio/horn_scooter.wav',
  horn_bus: '/audio/horn_bus.wav',
  dog_bark: '/audio/dog_bark.wav',
  pigeon_wings: '/audio/pigeon_wings.wav',
  crow_caw: '/audio/crow_caw.wav',
  cow_moo: '/audio/cow_moo.wav',
  door_chime: '/audio/door_chime.wav',
  chai_pour: '/audio/chai_pour.wav',
};

export class HyderabadAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private dialogueGain: GainNode | null = null;
  private effectsGain: GainNode | null = null;

  private crowdGain: GainNode | null = null;
  private trafficGain: GainNode | null = null;
  private waterGain: GainNode | null = null;

  private buffers = new Map<ClipKey, AudioBuffer>();
  private loadingStarted = false;
  private crowdLoopStarted = false;
  private trafficLoopStarted = false;

  private started = false;
  private settings: AudioMixSettings = {
    soundEnabled: true,
    soundVolume: 0.55,
    ambienceVolume: 0.7,
    dialogueVolume: 0.85,
    effectsVolume: 0.75,
  };

  private nextHornTimer = 1.8;
  private nextBirdTimer = 1.6;
  private nextVendorTimer = 3.8;
  private nextShopClinkTimer = 3.0;
  private stepAccum = 0;

  public getAudioNodes(): { ctx: AudioContext | null; dialogueBus: GainNode | null } {
    return { ctx: this.ctx, dialogueBus: this.dialogueGain };
  }

  public unlockAndStart() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.settings.soundEnabled ? this.settings.soundVolume * 0.55 : 0;
      master.connect(ctx.destination);
      this.masterGain = master;

      const ambienceBus = ctx.createGain();
      ambienceBus.gain.value = this.settings.ambienceVolume;
      ambienceBus.connect(master);
      this.ambienceGain = ambienceBus;

      const dialogueBus = ctx.createGain();
      dialogueBus.gain.value = this.settings.dialogueVolume;
      dialogueBus.connect(master);
      this.dialogueGain = dialogueBus;

      const effectsBus = ctx.createGain();
      effectsBus.gain.value = this.settings.effectsVolume;
      effectsBus.connect(master);
      this.effectsGain = effectsBus;

      // Pink-filtered noise buffer as immediate ambience bed while WAV loops decode
      const bufLen = ctx.sampleRate * 3;
      const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufLen; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = lastOut * 2.4;
      }

      const crowdSrc = ctx.createBufferSource();
      crowdSrc.buffer = noiseBuf;
      crowdSrc.loop = true;
      const crowdFilter = ctx.createBiquadFilter();
      crowdFilter.type = 'bandpass';
      crowdFilter.frequency.value = 460;
      crowdFilter.Q.value = 0.85;
      const crowdGain = ctx.createGain();
      crowdGain.gain.value = 0.14;
      crowdSrc.connect(crowdFilter);
      crowdFilter.connect(crowdGain);
      crowdGain.connect(ambienceBus);
      crowdSrc.start();
      this.crowdGain = crowdGain;

      const trafficSrc = ctx.createBufferSource();
      trafficSrc.buffer = noiseBuf;
      trafficSrc.loop = true;
      const trafficFilter = ctx.createBiquadFilter();
      trafficFilter.type = 'lowpass';
      trafficFilter.frequency.value = 145;
      const trafficGain = ctx.createGain();
      trafficGain.gain.value = 0.16;
      trafficSrc.connect(trafficFilter);
      trafficFilter.connect(trafficGain);
      trafficGain.connect(ambienceBus);
      trafficSrc.start();
      this.trafficGain = trafficGain;

      const waterSrc = ctx.createBufferSource();
      waterSrc.buffer = noiseBuf;
      waterSrc.loop = true;
      const waterFilter = ctx.createBiquadFilter();
      waterFilter.type = 'bandpass';
      waterFilter.frequency.value = 1850;
      waterFilter.Q.value = 0.7;
      const waterGain = ctx.createGain();
      waterGain.gain.value = 0.0;
      waterSrc.connect(waterFilter);
      waterFilter.connect(waterGain);
      waterGain.connect(ambienceBus);
      waterSrc.start();
      this.waterGain = waterGain;

      this.started = true;
      this.preloadLocalClips();
    } catch {
      // Ignore Web Audio failures in restricted environments
    }
  }

  private preloadLocalClips() {
    if (this.loadingStarted || !this.ctx || typeof fetch !== 'function') return;
    this.loadingStarted = true;
    const ctx = this.ctx;

    (Object.keys(CLIP_FILES) as ClipKey[]).forEach((key) => {
      void fetch(CLIP_FILES[key])
        .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error('audio fetch failed'))))
        .then((arr) => ctx.decodeAudioData(arr))
        .then((decoded) => {
          this.buffers.set(key, decoded);
          if (key === 'crowd_bazaar' && !this.crowdLoopStarted && this.crowdGain) {
            this.crowdLoopStarted = true;
            const src = ctx.createBufferSource();
            src.buffer = decoded;
            src.loop = true;
            const g = ctx.createGain();
            g.gain.value = 0.52;
            src.connect(g);
            g.connect(this.crowdGain);
            src.start();
          } else if (key === 'traffic_engine' && !this.trafficLoopStarted && this.trafficGain) {
            this.trafficLoopStarted = true;
            const src = ctx.createBufferSource();
            src.buffer = decoded;
            src.loop = true;
            const g = ctx.createGain();
            g.gain.value = 0.45;
            src.connect(g);
            g.connect(this.trafficGain);
            src.start();
          }
        })
        .catch(() => {
          // Graceful fallback to procedural Web Audio synthesis
        });
    });
  }

  private playBufferClip(
    key: ClipKey,
    bus: GainNode | null,
    volume: number,
    playbackRate = 1.0,
  ): boolean {
    if (!this.ctx || !bus || !this.settings.soundEnabled) return false;
    const buf = this.buffers.get(key);
    if (!buf) return false;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = playbackRate;
      const g = this.ctx.createGain();
      g.gain.value = Math.max(0.01, Math.min(1, volume));
      src.connect(g);
      g.connect(bus);
      src.start();
      return true;
    } catch {
      return false;
    }
  }

  public setSettings(next: AudioMixSettings) {
    this.settings = { ...next };
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        next.soundEnabled ? next.soundVolume * 0.55 : 0,
        now,
        0.08,
      );
    }
    if (this.ambienceGain) this.ambienceGain.gain.setTargetAtTime(next.ambienceVolume, now, 0.08);
    if (this.dialogueGain) this.dialogueGain.gain.setTargetAtTime(next.dialogueVolume, now, 0.08);
    if (this.effectsGain) this.effectsGain.gain.setTargetAtTime(next.effectsVolume, now, 0.08);
  }

  public update(
    dt: number,
    playerSpeed: number,
    crowdDensity: number,
    trafficDensity: number,
    context: {
      isPaused: boolean;
      isNearCafeOrFood?: boolean;
      isInBanglesMarket?: boolean;
      isIndoors?: boolean;
      waterProximity?: number; // 0..1
    },
  ) {
    if (!this.started || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (context.isPaused || !this.settings.soundEnabled) {
      this.masterGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    } else {
      this.masterGain.gain.setTargetAtTime(this.settings.soundVolume * 0.55, now, 0.12);
    }

    const indoorMuffle = context.isIndoors ? 0.35 : 1.0;
    if (this.crowdGain) {
      this.crowdGain.gain.setTargetAtTime((0.05 + crowdDensity * 0.25) * indoorMuffle, now, 0.3);
    }
    if (this.trafficGain) {
      this.trafficGain.gain.setTargetAtTime((0.05 + trafficDensity * 0.28) * indoorMuffle, now, 0.3);
    }
    if (this.waterGain) {
      this.waterGain.gain.setTargetAtTime((context.waterProximity ?? 0) * 0.12 * indoorMuffle, now, 0.35);
    }

    // Footsteps synced to player speed
    if (playerSpeed > 0.6) {
      this.stepAccum += dt * (playerSpeed > 5.5 ? 3.1 : 2.1);
      if (this.stepAccum >= 1) {
        this.stepAccum = 0;
        this.playFootstep();
      }
    } else {
      this.stepAccum = 0.65;
    }

    if (!context.isIndoors) {
      this.nextHornTimer -= dt * (0.5 + trafficDensity * 1.6);
      if (this.nextHornTimer <= 0) {
        this.nextHornTimer = 1.9 + Math.random() * 3.8;
        if (trafficDensity > 0.14) {
          this.playVehicleHorn(trafficDensity);
        }
      }

      this.nextBirdTimer -= dt;
      if (this.nextBirdTimer <= 0) {
        this.nextBirdTimer = 2.2 + Math.random() * 4.0;
        this.playBirdChirp();
      }

      this.nextVendorTimer -= dt * (0.5 + crowdDensity);
      if (this.nextVendorTimer <= 0) {
        this.nextVendorTimer = 4.5 + Math.random() * 5.5;
        if (crowdDensity > 0.32) {
          this.playBazaarBell();
        }
      }
    }

    // Tea-cup clinks near cafes or glass bangle clinks in Laad Bazaar
    this.nextShopClinkTimer -= dt;
    if (this.nextShopClinkTimer <= 0) {
      this.nextShopClinkTimer = 2.8 + Math.random() * 4.2;
      if (context.isNearCafeOrFood) {
        if (Math.random() < 0.35 && this.playBufferClip('chai_pour', this.effectsGain, 0.16)) {
          return;
        }
        this.playCupClink();
      } else if (context.isInBanglesMarket) {
        this.playBangleClink();
      }
    }
  }

  public playFootstep() {
    if (!this.ctx || !this.effectsGain || !this.settings.soundEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const pitch = 95 + (Math.random() - 0.5) * 18;
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.effectsGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playVehicleHorn(intensity = 0.5) {
    if (!this.ctx || !this.effectsGain || !this.settings.soundEnabled) return;
    const r = Math.random();
    const key: ClipKey = r < 0.18 ? 'horn_bus' : r > 0.72 ? 'horn_scooter' : 'horn_auto';
    if (this.playBufferClip(key, this.effectsGain, 0.14 + intensity * 0.14, 0.94 + Math.random() * 0.12)) {
      return;
    }

    const now = this.ctx.currentTime;
    const isBus = key === 'horn_bus';
    const isScooter = key === 'horn_scooter';
    const isDouble = !isBus && Math.random() > 0.38;
    const baseFreq = isBus ? 210 : isScooter ? 640 : 415 + Math.random() * 90;
    const vol = (0.032 + intensity * 0.055) * (isBus ? 1.15 : 1);

    const triggerBeep = (startOffset: number, dur: number) => {
      if (!this.ctx || !this.effectsGain) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = isBus ? 'sawtooth' : isScooter ? 'square' : 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq, now + startOffset);
      filter.type = 'bandpass';
      filter.frequency.value = baseFreq * 1.85;
      filter.Q.value = 2.0;
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.linearRampToValueAtTime(vol, now + startOffset + 0.015);
      gain.gain.setValueAtTime(vol, now + startOffset + dur - 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.effectsGain);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.01);
    };

    triggerBeep(0, isBus ? 0.28 : isScooter ? 0.09 : 0.11);
    if (isDouble) triggerBeep(0.16, 0.13);
  }

  public playAnimalSound(kind: 'dog' | 'puppy' | 'pigeon' | 'crow' | 'cow' | 'sparrow' | 'cat') {
    if (!this.ctx || !this.effectsGain || !this.settings.soundEnabled) return;
    if (kind === 'dog') {
      this.playBufferClip('dog_bark', this.effectsGain, 0.18, 1.0);
    } else if (kind === 'puppy') {
      this.playBufferClip('dog_bark', this.effectsGain, 0.15, 1.48);
    } else if (kind === 'pigeon') {
      this.playPigeonWingFlap();
    } else if (kind === 'crow') {
      this.playBufferClip('crow_caw', this.effectsGain, 0.16, 0.96 + Math.random() * 0.08);
    } else if (kind === 'cow') {
      this.playBufferClip('cow_moo', this.effectsGain, 0.18, 0.95 + Math.random() * 0.1);
    } else if (kind === 'sparrow') {
      this.playBirdChirp();
    }
  }

  public playDoorTransition() {
    if (!this.ctx || !this.effectsGain || !this.settings.soundEnabled) return;
    if (this.playBufferClip('door_chime', this.effectsGain, 0.26, 1.0)) return;
    this.playInteractChime();
  }

  public playBirdChirp() {
    if (!this.ctx || !this.ambienceGain || !this.settings.soundEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const f = 1900 + Math.random() * 900;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.32, now + 0.05);
    osc.frequency.exponentialRampToValueAtTime(f * 0.88, now + 0.11);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.024, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playPigeonWingFlap() {
    if (!this.ctx || !this.effectsGain || !this.settings.soundEnabled) return;
    if (this.playBufferClip('pigeon_wings', this.effectsGain, 0.22, 0.95 + Math.random() * 0.1)) {
      return;
    }
    const now = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.065;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.05);
      g.gain.setValueAtTime(0.035, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(g);
      g.connect(this.effectsGain);
      osc.start(t);
      osc.stop(t + 0.06);
    }
  }

  public playCupClink() {
    if (!this.ctx || !this.effectsGain || !this.settings.soundEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2450 + Math.random() * 350, now);
    g.gain.setValueAtTime(0.022, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.14);
    osc.connect(g);
    g.connect(this.effectsGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playBangleClink() {
    if (!this.ctx || !this.effectsGain || !this.settings.soundEnabled) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.06;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(3200 + Math.random() * 500, t);
      g.gain.setValueAtTime(0.018, t);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.11);
      osc.connect(g);
      g.connect(this.effectsGain);
      osc.start(t);
      osc.stop(t + 0.12);
    }
  }

  public playBazaarBell() {
    if (!this.ctx || !this.ambienceGain || !this.settings.soundEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180 + Math.random() * 200, now);
    gain.gain.setValueAtTime(0.02, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.35);
    osc.connect(gain);
    gain.connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playInteractChime() {
    if (!this.ctx || !this.effectsGain || !this.settings.soundEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.09);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.effectsGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public dispose() {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.started = false;
  }
}
