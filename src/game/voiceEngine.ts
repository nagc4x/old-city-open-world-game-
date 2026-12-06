import type { CharacterDemographic, Gender, NPCLanguage, NPCRole } from './types';

export interface VoiceProfile {
  pitch: number;
  rate: number;
  baseFormantHz: number;
}

const VOICE_CLIPS: Record<Gender, Record<NPCLanguage, string[]>> = {
  male: {
    'hi-IN': ['/audio/voice_m_hi_0.wav', '/audio/voice_m_hi_1.wav', '/audio/voice_m_hi_2.wav'],
    'te-IN': ['/audio/voice_m_te_0.wav', '/audio/voice_m_te_1.wav'],
  },
  female: {
    'hi-IN': ['/audio/voice_f_hi_0.wav', '/audio/voice_f_hi_1.wav', '/audio/voice_f_hi_2.wav'],
    'te-IN': ['/audio/voice_f_te_0.wav', '/audio/voice_f_te_1.wav'],
  },
};

export function computeVoiceAttenuation(distance: number, maxDistance = 18): number {
  if (distance <= 2.5) return 1;
  if (distance >= maxDistance) return 0;
  const t = 1 - (distance - 2.5) / (maxDistance - 2.5);
  return t * t;
}

export function getDemographicVoiceProfile(
  demographic: CharacterDemographic,
  role: NPCRole,
): VoiceProfile {
  let pitch = 1.0;
  let rate = 1.0;
  let baseFormantHz = 145;

  switch (demographic) {
    case 'male_young':
      pitch = 0.96;
      rate = 1.04;
      baseFormantHz = 128;
      break;
    case 'male_middle':
      pitch = 0.86;
      rate = 0.98;
      baseFormantHz = 114;
      break;
    case 'male_elder':
      pitch = 0.76;
      rate = 0.88;
      baseFormantHz = 102;
      break;
    case 'female_young':
      pitch = 1.24;
      rate = 1.04;
      baseFormantHz = 220;
      break;
    case 'female_middle':
      pitch = 1.14;
      rate = 0.98;
      baseFormantHz = 200;
      break;
    case 'female_elder':
      pitch = 1.05;
      rate = 0.89;
      baseFormantHz = 182;
      break;
    case 'child_boy':
      pitch = 1.38;
      rate = 1.12;
      baseFormantHz = 260;
      break;
    case 'child_girl':
      pitch = 1.48;
      rate = 1.12;
      baseFormantHz = 285;
      break;
  }

  if (role === 'shopkeeper' || role === 'vendor' || role === 'autodriver') {
    rate += 0.05;
  }
  return { pitch, rate, baseFormantHz };
}

export class HyderabadVoiceEngine {
  private voices: SpeechSynthesisVoice[] = [];
  private voicesLoaded = false;
  private lastGlobalAmbientMs = 0;
  private npcLastSpokeMs = new Map<string, number>();
  private enabled = true;
  private masterVolume = 0.55;
  private dialogueVolume = 0.85;
  private audioCtx: AudioContext | null = null;
  private dialogueBus: GainNode | null = null;
  private voiceBuffers = new Map<string, AudioBuffer>();
  private preloadStarted = false;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', this.refreshVoices);
    }
  }

  private refreshVoices = () => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      this.voices = window.speechSynthesis.getVoices();
      this.voicesLoaded = this.voices.length > 0;
    } catch {
      this.voices = [];
      this.voicesLoaded = false;
    }
  };

  public attachAudioBus(ctx: AudioContext | null, dialogueBus: GainNode | null) {
    this.audioCtx = ctx;
    this.dialogueBus = dialogueBus;
    this.preloadVoiceClips();
  }

  private preloadVoiceClips() {
    if (this.preloadStarted || !this.audioCtx || typeof fetch !== 'function') return;
    this.preloadStarted = true;
    const ctx = this.audioCtx;
    const paths = [
      ...VOICE_CLIPS.male['hi-IN'],
      ...VOICE_CLIPS.male['te-IN'],
      ...VOICE_CLIPS.female['hi-IN'],
      ...VOICE_CLIPS.female['te-IN'],
    ];
    for (const url of paths) {
      void fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error('voice clip fetch failed'))))
        .then((arr) => ctx.decodeAudioData(arr))
        .then((buf) => {
          this.voiceBuffers.set(url, buf);
        })
        .catch(() => {
          // Graceful fallback to formant synthesis
        });
    }
  }

  public setSettings(enabled: boolean, masterVolume: number, dialogueVolume: number) {
    this.enabled = enabled;
    this.masterVolume = masterVolume;
    this.dialogueVolume = dialogueVolume;
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore in headless environments
      }
    }
  }

  private pickVoice(lang: NPCLanguage, gender: Gender): SpeechSynthesisVoice | null {
    if (!this.voices.length) return null;
    const isFemale = gender === 'female';
    const langPrefix = lang.split('-')[0].toLowerCase();

    const exact = this.voices.filter((v) => v.lang.toLowerCase() === lang.toLowerCase());
    const prefix =
      exact.length > 0
        ? exact
        : this.voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
    if (prefix.length === 0) return null;

    const gendered = prefix.find((v) =>
      isFemale
        ? /female|woman|lekha|heera|kalpana|swara|shruti|neerja|vani|madhur/i.test(v.name)
        : /male|man|rishi|prabhat|hemant|mohan|madhav|arjun|vikram/i.test(v.name),
    );
    return gendered ?? prefix[0] ?? null;
  }

  /**
   * Speaks an NPC dialogue line strictly in Hyderabadi Hindi ('hi-IN') or Telugu ('te-IN'),
   * using gender-matched OS voices when available or local CC0 gendered voice cadence clips.
   */
  public speakLine(params: {
    npcId: string;
    text: string;
    lang: NPCLanguage;
    gender?: Gender;
    demographic: CharacterDemographic;
    role: NPCRole;
    distance: number;
    pan: number; // -1 left .. +1 right
    priority: 'ambient' | 'interact';
  }): boolean {
    if (!this.enabled || this.masterVolume <= 0.01 || this.dialogueVolume <= 0.01) {
      return false;
    }

    const now = performance.now();
    const att = params.priority === 'interact' ? 1 : computeVoiceAttenuation(params.distance, 18);
    if (att <= 0.05) return false;

    if (params.priority === 'ambient') {
      if (now - this.lastGlobalAmbientMs < 5200) return false;
      const lastNpc = this.npcLastSpokeMs.get(params.npcId) ?? 0;
      if (now - lastNpc < 15000) return false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
        return false;
      }
      this.lastGlobalAmbientMs = now;
    }

    this.npcLastSpokeMs.set(params.npcId, now);
    const gender: Gender =
      params.gender ??
      (params.demographic.startsWith('female') || params.demographic === 'child_girl'
        ? 'female'
        : 'male');
    const vol = Math.min(1, att * this.masterVolume * this.dialogueVolume);
    const profile = getDemographicVoiceProfile(params.demographic, params.role);

    let usedNativeSpeech = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (!this.voicesLoaded) this.refreshVoices();
        const voice = this.pickVoice(params.lang, gender);
        if (voice) {
          if (params.priority === 'interact') {
            window.speechSynthesis.cancel();
          }
          const utt = new SpeechSynthesisUtterance(params.text);
          utt.lang = params.lang;
          utt.voice = voice;
          utt.pitch = profile.pitch;
          utt.rate = profile.rate;
          utt.volume = vol;
          window.speechSynthesis.speak(utt);
          usedNativeSpeech = true;
        }
      } catch {
        usedNativeSpeech = false;
      }
    }

    if (!usedNativeSpeech) {
      const playedWav = this.playGenderedVoiceClip(
        gender,
        params.lang,
        params.demographic,
        params.pan,
        vol,
      );
      if (!playedWav) {
        this.playSpatialFormantCadence(
          profile.baseFormantHz,
          params.pan,
          vol,
          params.priority === 'interact' ? 4 : 2,
        );
      }
    }

    return true;
  }

  private playGenderedVoiceClip(
    gender: Gender,
    lang: NPCLanguage,
    demographic: CharacterDemographic,
    pan: number,
    vol: number,
  ): boolean {
    if (!this.audioCtx || !this.dialogueBus || this.audioCtx.state !== 'running') return false;
    const pool = VOICE_CLIPS[gender][lang] ?? VOICE_CLIPS[gender]['hi-IN'];
    const url = pool[Math.floor(Math.random() * pool.length)];
    const buf = this.voiceBuffers.get(url);
    if (!buf) return false;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const rateJitter =
      demographic === 'male_elder' || demographic === 'female_elder'
        ? 0.9
        : demographic.startsWith('child')
          ? 1.18
          : 0.97 + Math.random() * 0.08;
    src.playbackRate.value = rateJitter;

    const gain = ctx.createGain();
    gain.gain.value = Math.min(0.65, vol * 0.55);

    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      src.connect(gain);
      gain.connect(panner);
      panner.connect(this.dialogueBus);
    } else {
      src.connect(gain);
      gain.connect(this.dialogueBus);
    }

    src.start(now);
    return true;
  }

  private playSpatialFormantCadence(
    baseHz: number,
    pan: number,
    vol: number,
    syllables: number,
  ) {
    if (!this.audioCtx || !this.dialogueBus || this.audioCtx.state !== 'running') return;
    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      panner.connect(this.dialogueBus);
    }
    const dest: AudioNode = panner ?? this.dialogueBus;

    for (let i = 0; i < syllables; i++) {
      const t0 = now + i * 0.14;
      const dur = 0.11;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = 'triangle';
      const f = baseHz * (i % 2 === 0 ? 1.0 : 1.12);
      osc.frequency.setValueAtTime(f, t0);
      osc.frequency.exponentialRampToValueAtTime(f * 0.92, t0 + dur);

      filter.type = 'bandpass';
      filter.frequency.value = f * 3.1;
      filter.Q.value = 2.4;

      const peak = Math.min(0.14, vol * 0.12);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }
  }

  public dispose() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.removeEventListener?.('voiceschanged', this.refreshVoices);
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }
}
