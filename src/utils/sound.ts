// Web Audio API Synthesizer for Arena RPG Sound Effects & Dynamic Background Music Loops
export type SfxId =
  | 'click'
  | 'hit'
  | 'crit'
  | 'dodge'
  | 'block'
  | 'skill'
  | 'coins'
  | 'forge'
  | 'win'
  | 'death'
  | 'levelup';

export type BgmTrack = 'camp' | 'battle' | 'boss';

// Musical frequencies (Hz) in D Minor / D Phrygian Dark-Fantasy Scale
const CAMP_ARPEGGIO = [
  293.66, // D4
  349.23, // F4
  440.0,  // A4
  523.25, // C5
  440.0,  // A4
  392.0,  // G4
  349.23, // F4
  329.63, // E4
  293.66, // D4
  220.0,  // A3
  261.63, // C4
  293.66, // D4
  349.23, // F4
  392.0,  // G4
  349.23, // F4
  261.63, // C4
];

const CAMP_BASS = [
  73.42, // D2
  73.42, // D2
  58.27, // Bb1
  65.41, // C2
];

const BATTLE_OSTINATO = [
  146.83, // D3
  146.83, // D3
  174.61, // F3
  146.83, // D3
  196.0,  // G3
  174.61, // F3
  155.56, // Eb3
  138.59, // C#3
  146.83, // D3
  220.0,  // A3
  233.08, // Bb3
  220.0,  // A3
  196.0,  // G3
  174.61, // F3
  155.56, // Eb3
  164.81, // E3
];

// Epic Boss Raid & Colosseum Phrygian Dominant Brass/Choir Theme
const BOSS_CHOIR_LEAD = [
  293.66, // D4
  311.13, // Eb4
  369.99, // F#4
  440.0,  // A4
  466.16, // Bb4
  440.0,  // A4
  369.99, // F#4
  311.13, // Eb4
  293.66, // D4
  440.0,  // A4
  587.33, // D5
  523.25, // C5
  466.16, // Bb4
  440.0,  // A4
  369.99, // F#4
  329.63, // E4
];

const BOSS_PEDAL = [
  73.42, // D2
  77.78, // Eb2
  65.41, // C2
  69.3,  // C#2
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted: boolean = false;
  private currentTrack: BgmTrack = 'camp';
  private bgmRunning: boolean = false;
  private bgmTimer: number | null = null;
  private stepIndex: number = 0;

  // Persistent ambient drone nodes for smooth crossfading
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private unlockBound: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.bindAutoplayUnlock();
    }
  }

  private bindAutoplayUnlock() {
    if (this.unlockBound) return;
    this.unlockBound = true;
    const unlock = () => {
      if (!this.muted) {
        this.ensureBgmStarted();
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (mute) {
      this.stopBgmLoop();
    } else {
      this.ensureBgmStarted();
    }
  }

  public getTrack(): BgmTrack {
    return this.currentTrack;
  }

  public setBgmTrack(track: BgmTrack) {
    const changed = this.currentTrack !== track;
    this.currentTrack = track;

    if (this.muted) return;

    if (!this.bgmRunning) {
      this.ensureBgmStarted();
      return;
    }

    if (changed) {
      this.stepIndex = 0;
      this.updateDroneForTrack(track);
      this.scheduleLoopTimer();
    }
  }

  public ensureBgmStarted() {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    if (!this.droneGain) {
      try {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(73.42, ctx.currentTime); // D2
        osc2.frequency.setValueAtTime(110.0, ctx.currentTime); // A2

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(220, ctx.currentTime);
        filter.Q.setValueAtTime(2.0, ctx.currentTime);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc1.start();
        osc2.start();

        this.droneOsc1 = osc1;
        this.droneOsc2 = osc2;
        this.droneFilter = filter;
        this.droneGain = gain;
      } catch {
        // Ignore if AudioContext is still blocked
      }
    }

    this.bgmRunning = true;
    this.updateDroneForTrack(this.currentTrack);
    this.scheduleLoopTimer();
  }

  private updateDroneForTrack(track: BgmTrack) {
    if (!this.ctx || !this.droneGain || !this.droneFilter || !this.droneOsc1 || !this.droneOsc2) {
      return;
    }
    const now = this.ctx.currentTime;
    try {
      if (track === 'camp') {
        // Warm, low torchlit dungeon pad
        this.droneOsc1.frequency.setTargetAtTime(73.42, now, 0.35); // D2
        this.droneOsc2.frequency.setTargetAtTime(110.0, now, 0.35); // A2
        this.droneFilter.frequency.setTargetAtTime(210, now, 0.4);
        this.droneGain.gain.setTargetAtTime(0.028, now, 0.4);
      } else if (track === 'boss') {
        // Deep cathedral organ & choir fifths for Boss Raids & Colosseum
        this.droneOsc1.frequency.setTargetAtTime(73.42, now, 0.18); // D2
        this.droneOsc2.frequency.setTargetAtTime(220.0, now, 0.18); // A3 fifth
        this.droneFilter.frequency.setTargetAtTime(420, now, 0.22);
        this.droneGain.gain.setTargetAtTime(0.044, now, 0.22);
      } else {
        // Intense, darker resonant combat tension pad
        this.droneOsc1.frequency.setTargetAtTime(73.42, now, 0.2); // D2
        this.droneOsc2.frequency.setTargetAtTime(146.83, now, 0.2); // D3 octave
        this.droneFilter.frequency.setTargetAtTime(340, now, 0.25);
        this.droneGain.gain.setTargetAtTime(0.038, now, 0.25);
      }
    } catch {
      // Ignore transition errors
    }
  }

  private stopBgmLoop() {
    this.bgmRunning = false;
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.ctx && this.droneGain) {
      try {
        this.droneGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15);
      } catch {
        // Ignore
      }
    }
  }

  private scheduleLoopTimer() {
    if (typeof window === 'undefined') return;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    // Camp: relaxed 540ms medieval lute/harp; Battle: 210ms war-drum ostinato; Boss: 175ms epic cathedral surge
    const intervalMs =
      this.currentTrack === 'camp' ? 540 : this.currentTrack === 'boss' ? 175 : 210;
    this.bgmTimer = window.setInterval(() => {
      this.tickBgmStep();
    }, intervalMs);
  }

  private tickBgmStep() {
    if (this.muted || !this.bgmRunning) return;
    const ctx = this.getContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const step = this.stepIndex++;

    try {
      if (this.currentTrack === 'camp') {
        // 1. Soft lute/harp pluck arpeggio
        const noteFreq = CAMP_ARPEGGIO[step % CAMP_ARPEGGIO.length];
        const pluck = ctx.createOscillator();
        const pluckFilter = ctx.createBiquadFilter();
        const pluckGain = ctx.createGain();

        pluck.type = 'triangle';
        pluck.frequency.setValueAtTime(noteFreq, now);

        pluckFilter.type = 'lowpass';
        pluckFilter.frequency.setValueAtTime(1100, now);
        pluckFilter.frequency.exponentialRampToValueAtTime(280, now + 0.48);

        pluckGain.gain.setValueAtTime(0.001, now);
        pluckGain.gain.linearRampToValueAtTime(0.036, now + 0.02);
        pluckGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.52);

        pluck.connect(pluckFilter);
        pluckFilter.connect(pluckGain);
        pluckGain.connect(ctx.destination);

        pluck.start(now);
        pluck.stop(now + 0.54);

        // 2. Deep warm bass note every 4 steps
        if (step % 4 === 0) {
          const bassFreq = CAMP_BASS[Math.floor(step / 4) % CAMP_BASS.length];
          const bass = ctx.createOscillator();
          const bassGain = ctx.createGain();

          bass.type = 'sine';
          bass.frequency.setValueAtTime(bassFreq, now);

          bassGain.gain.setValueAtTime(0.001, now);
          bassGain.gain.linearRampToValueAtTime(0.048, now + 0.08);
          bassGain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

          bass.connect(bassGain);
          bassGain.connect(ctx.destination);

          bass.start(now);
          bass.stop(now + 1.85);
        }

        // 3. Ethereal high harp harmonic shimmer every 8 steps
        if (step % 8 === 4) {
          const chime = ctx.createOscillator();
          const chimeGain = ctx.createGain();
          chime.type = 'sine';
          chime.frequency.setValueAtTime(noteFreq * 2, now);
          chimeGain.gain.setValueAtTime(0.001, now);
          chimeGain.gain.linearRampToValueAtTime(0.015, now + 0.04);
          chimeGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.9);
          chime.connect(chimeGain);
          chimeGain.connect(ctx.destination);
          chime.start(now);
          chime.stop(now + 0.95);
        }
      } else if (this.currentTrack === 'boss') {
        // BOSS & COLOSSEUM TRACK: Dark Cathedral Organ/Brass Choir + Double War-Drums
        const choirFreq = BOSS_CHOIR_LEAD[step % BOSS_CHOIR_LEAD.length];
        const isDownbeat = step % 4 === 0;
        const isSyncopated = step % 4 === 2 || step % 8 === 7;

        const brass = ctx.createOscillator();
        const subFifth = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        brass.type = 'sawtooth';
        subFifth.type = 'triangle';
        brass.frequency.setValueAtTime(choirFreq, now);
        subFifth.frequency.setValueAtTime(choirFreq * 0.5, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(isDownbeat ? 1250 : 780, now);
        filter.frequency.exponentialRampToValueAtTime(240, now + 0.16);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(isDownbeat ? 0.048 : 0.028, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.17);

        brass.connect(filter);
        subFifth.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        brass.start(now);
        subFifth.start(now);
        brass.stop(now + 0.18);
        subFifth.stop(now + 0.18);

        if (isDownbeat) {
          const pedalFreq = BOSS_PEDAL[Math.floor(step / 4) % BOSS_PEDAL.length];
          const pedal = ctx.createOscillator();
          const pedalGain = ctx.createGain();
          pedal.type = 'sawtooth';
          pedal.frequency.setValueAtTime(pedalFreq, now);
          pedalGain.gain.setValueAtTime(0.036, now);
          pedalGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
          pedal.connect(pedalGain);
          pedalGain.connect(ctx.destination);
          pedal.start(now);
          pedal.stop(now + 0.58);
        }

        if (isDownbeat || isSyncopated) {
          const drum = ctx.createOscillator();
          const drumGain = ctx.createGain();
          drum.type = 'sine';
          drum.frequency.setValueAtTime(isDownbeat ? 128 : 94, now);
          drum.frequency.exponentialRampToValueAtTime(32, now + 0.15);
          drumGain.gain.setValueAtTime(isDownbeat ? 0.095 : 0.06, now);
          drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          drum.connect(drumGain);
          drumGain.connect(ctx.destination);
          drum.start(now);
          drum.stop(now + 0.17);
        }
      } else {
        // BATTLE TRACK: Driving Dark-Fantasy Combat Ostinato + War Drum
        const ostFreq = BATTLE_OSTINATO[step % BATTLE_OSTINATO.length];
        const isAccent = step % 4 === 0;
        const isOffAccent = step % 4 === 2;

        // 1. Staccato dark brass/string synth
        const lead = ctx.createOscillator();
        const leadFilter = ctx.createBiquadFilter();
        const leadGain = ctx.createGain();

        lead.type = isAccent ? 'sawtooth' : 'triangle';
        lead.frequency.setValueAtTime(ostFreq, now);

        leadFilter.type = 'lowpass';
        leadFilter.frequency.setValueAtTime(isAccent ? 950 : 620, now);
        leadFilter.frequency.exponentialRampToValueAtTime(180, now + 0.18);

        const peakGain = isAccent ? 0.045 : 0.026;
        leadGain.gain.setValueAtTime(0.001, now);
        leadGain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
        leadGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);

        lead.connect(leadFilter);
        leadFilter.connect(leadGain);
        leadGain.connect(ctx.destination);

        lead.start(now);
        lead.stop(now + 0.2);

        // 2. Cinematic War-Drum thump on downbeats & syncopated beats
        if (isAccent || (isOffAccent && step % 8 === 6)) {
          const drum = ctx.createOscillator();
          const drumGain = ctx.createGain();

          drum.type = 'sine';
          drum.frequency.setValueAtTime(isAccent ? 115 : 88, now);
          drum.frequency.exponentialRampToValueAtTime(34, now + 0.16);

          drumGain.gain.setValueAtTime(isAccent ? 0.085 : 0.055, now);
          drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

          drum.connect(drumGain);
          drumGain.connect(ctx.destination);

          drum.start(now);
          drum.stop(now + 0.18);
        }
      }
    } catch {
      // Ignore transient Web Audio errors
    }
  }

  public play(id: SfxId) {
    const ctx = this.getContext();
    if (!ctx) return;
    if (!this.bgmRunning && !this.muted) {
      this.ensureBgmStarted();
    }
    const now = ctx.currentTime;

    try {
      switch (id) {
        case 'click': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.exponentialRampToValueAtTime(180, now + 0.045);
          gain.gain.setValueAtTime(0.15, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.05);
          break;
        }
        case 'hit': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(170, now);
          osc.frequency.exponentialRampToValueAtTime(45, now + 0.14);
          gain.gain.setValueAtTime(0.3, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.15);
          break;
        }
        case 'crit': {
          [220, 330, 440].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq * 1.5, now + idx * 0.03);
            osc.frequency.exponentialRampToValueAtTime(60, now + 0.24);
            gain.gain.setValueAtTime(0.25, now + idx * 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.03);
            osc.stop(now + 0.26);
          });
          break;
        }
        case 'block': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(640, now);
          osc.frequency.exponentialRampToValueAtTime(320, now + 0.12);
          gain.gain.setValueAtTime(0.22, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.14);
          break;
        }
        case 'dodge': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(280, now);
          osc.frequency.exponentialRampToValueAtTime(720, now + 0.14);
          gain.gain.setValueAtTime(0.18, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.16);
          break;
        }
        case 'skill': {
          [392, 523.25, 659.25, 783.99].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + i * 0.045);
            gain.gain.setValueAtTime(0.2, now + i * 0.045);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.2);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + i * 0.045);
            osc.stop(now + i * 0.045 + 0.21);
          });
          break;
        }
        case 'coins': {
          [987.77, 1318.51].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.07);
            gain.gain.setValueAtTime(0.18, now + i * 0.07);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.18);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + i * 0.07);
            osc.stop(now + i * 0.07 + 0.2);
          });
          break;
        }
        case 'forge': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.exponentialRampToValueAtTime(220, now + 0.22);
          gain.gain.setValueAtTime(0.28, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.25);
          break;
        }
        case 'win': {
          [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + i * 0.09);
            gain.gain.setValueAtTime(0.22, now + i * 0.09);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.28);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + i * 0.09);
            osc.stop(now + i * 0.09 + 0.3);
          });
          break;
        }
        case 'death': {
          [240, 180, 110].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now + i * 0.14);
            gain.gain.setValueAtTime(0.24, now + i * 0.14);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.28);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + i * 0.14);
            osc.stop(now + i * 0.14 + 0.3);
          });
          break;
        }
        case 'levelup': {
          [293.66, 369.99, 440.0, 587.33, 880.0].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + i * 0.075);
            gain.gain.setValueAtTime(0.22, now + i * 0.075);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.38);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + i * 0.075);
            osc.stop(now + i * 0.075 + 0.4);
          });
          break;
        }
      }
    } catch {
      // Ignore audio errors on locked autoplay
    }
  }
}

export const soundEngine = new SoundEngine();
