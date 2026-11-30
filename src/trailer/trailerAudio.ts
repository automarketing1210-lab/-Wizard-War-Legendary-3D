import { Sound } from '../game/sound';

const NOTE_HZ = {
  D2: 73.42,
  Eb2: 77.78,
  G2: 98.0,
  A2: 110.0,
  C3: 130.81,
  D3: 146.83,
  Eb3: 155.56,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  A5: 880.0
} as const;

let sharedCtx: AudioContext | null = null;

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedCtx && sharedCtx.state !== 'closed') {
    return sharedCtx;
  }
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    sharedCtx = new Ctor();
    return sharedCtx;
  } catch {
    return null;
  }
}

/**
 * Call synchronously inside the user's "New Game" click handler so WebAudio unlocks immediately.
 */
export function prepareTrailerAudioContext(): void {
  if (!Sound.on) return;
  const ctx = getOrCreateAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function createStereoReverbImpulse(ctx: AudioContext, durationSec = 3.4, decay = 2.6): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * durationSec));
  const buffer = ctx.createBuffer(2, length, rate);
  const preDelaySamples = Math.floor(rate * 0.022);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      if (i < preDelaySamples) {
        data[i] = 0;
        continue;
      }
      const n = (i - preDelaySamples) / (length - preDelaySamples);
      const env = Math.pow(1 - n, decay);
      const white = Math.random() * 2 - 1;
      // Gentle high-frequency air damping
      lp = lp * 0.62 + white * 0.38;
      data[i] = lp * env;
    }
  }
  return buffer;
}

function createPinkNoiseBuffer(ctx: AudioContext, durationSec = 4.0): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const out = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const raw = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
    b6 = white * 0.115926;
    // Smooth loop edge crossfade over first/last 512 samples
    const edge = Math.min(1, i / 512, (length - 1 - i) / 512);
    out[i] = Math.max(-1, Math.min(1, raw * edge));
  }
  return buffer;
}

export class TrailerAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private sources: AudioScheduledSourceNode[] = [];
  private nodesToDisconnect: AudioNode[] = [];
  private timers: number[] = [];
  private stopped = false;
  private mutePollId: number | null = null;
  private lastMuted = false;

  public start(): void {
    this.stopped = false;
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    this.ctx = ctx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const t0 = ctx.currentTime + 0.05;

    // Master chain: Dry/Wet Mix -> Reverb -> LowShelf (+2dB @ 120Hz) -> Compressor (-16dB, 4:1) -> MasterGain
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, t0);
    compressor.knee.setValueAtTime(14, t0);
    compressor.ratio.setValueAtTime(4, t0);
    compressor.attack.setValueAtTime(0.01, t0);
    compressor.release.setValueAtTime(0.24, t0);

    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.setValueAtTime(120, t0);
    lowShelf.gain.setValueAtTime(2.0, t0);

    const master = ctx.createGain();
    this.lastMuted = !Sound.on;
    master.gain.setValueAtTime(Sound.on ? 0.0001 : 0.0001, t0);
    if (Sound.on) {
      master.gain.linearRampToValueAtTime(0.88, t0 + 0.45);
    }
    this.masterGain = master;

    const dry = ctx.createGain();
    dry.gain.setValueAtTime(0.82, t0);
    this.dryBus = dry;

    const wet = ctx.createGain();
    wet.gain.setValueAtTime(0.28, t0);
    // Wet reverb swells from airy sky (0.28) to damp cavern dungeon (0.58) in Act IV
    wet.gain.linearRampToValueAtTime(0.32, t0 + 18.0);
    wet.gain.linearRampToValueAtTime(0.58, t0 + 25.5);
    this.wetBus = wet;

    const convolver = ctx.createConvolver();
    convolver.buffer = createStereoReverbImpulse(ctx, 3.5, 2.7);

    dry.connect(lowShelf);
    wet.connect(convolver);
    convolver.connect(lowShelf);
    lowShelf.connect(compressor);
    compressor.connect(master);
    master.connect(ctx.destination);

    this.nodesToDisconnect.push(dry, wet, convolver, lowShelf, compressor, master);

    // Poll global Sound.on during playback so toggling mute takes effect immediately
    this.mutePollId = window.setInterval(() => {
      if (this.stopped || !this.ctx || !this.masterGain) return;
      const muted = !Sound.on;
      if (muted !== this.lastMuted) {
        this.lastMuted = muted;
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(muted ? 0.0001 : 0.88, now + 0.12);
      }
    }, 150);

    // Build all 6 layers across 00:00 -> 00:30
    this.scheduleAltitudeWind(ctx, t0);
    this.scheduleCrystalLuteAndLogo(ctx, t0);
    this.scheduleStringsAndCello(ctx, t0);
    this.scheduleEtherealChoir(ctx, t0);
    this.scheduleTimpaniAndCitadelBell(ctx, t0);
    this.scheduleDungeonSfx(ctx, t0);
  }

  private trackSource(src: AudioScheduledSourceNode): void {
    this.sources.push(src);
  }

  private routeOutput(node: AudioNode, pan = 0, wetMix = 0.45): void {
    if (!this.ctx || !this.dryBus || !this.wetBus) return;
    let output: AudioNode = node;
    if (Math.abs(pan) > 0.01 && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), this.ctx.currentTime);
      node.connect(panner);
      this.nodesToDisconnect.push(panner);
      output = panner;
    }
    output.connect(this.dryBus);
    if (wetMix > 0) {
      const wetGain = this.ctx.createGain();
      wetGain.gain.value = wetMix;
      output.connect(wetGain);
      wetGain.connect(this.wetBus);
      this.nodesToDisconnect.push(wetGain);
    }
  }

  // Layer 1: Altitude Wind (00:00 - 00:26.5)
  private scheduleAltitudeWind(ctx: AudioContext, t0: number): void {
    const noiseBuf = createPinkNoiseBuffer(ctx, 4.0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(280, t0);
    filter.frequency.linearRampToValueAtTime(640, t0 + 9.0);
    filter.frequency.linearRampToValueAtTime(360, t0 + 20.0);
    filter.frequency.linearRampToValueAtTime(190, t0 + 26.2);
    filter.Q.setValueAtTime(1.5, t0);

    // 0.11 Hz LFO gently shifting altitude air currents
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.11, t0);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(140, t0);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(0.17, t0 + 1.4);
    env.gain.setValueAtTime(0.16, t0 + 18.0);
    env.gain.linearRampToValueAtTime(0.05, t0 + 25.0);
    env.gain.linearRampToValueAtTime(0.0001, t0 + 26.6);

    src.connect(filter);
    filter.connect(env);
    this.routeOutput(env, 0, 0.35);

    src.start(t0);
    src.stop(t0 + 26.8);
    lfo.start(t0);
    lfo.stop(t0 + 26.8);

    this.trackSource(src);
    this.trackSource(lfo);
  }

  // Layer 2: Crystal Lute / Gusli + Play Game Free Studio 3-Note Sound Logo (D5 - A5 - E5)
  private scheduleCrystalLuteAndLogo(ctx: AudioContext, t0: number): void {
    const pluckLute = (freq: number, atSec: number, dur: number, vol: number, pan = 0, crystal = false) => {
      const start = t0 + atSec;
      const bodyOsc = ctx.createOscillator();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(freq, start);

      const overOsc = ctx.createOscillator();
      overOsc.type = 'sine';
      overOsc.frequency.setValueAtTime(freq * 2.0, start);

      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(crystal ? 0.34 : 0.2, start);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(crystal ? 4200 : 2650, start);
      lp.frequency.exponentialRampToValueAtTime(480, start + Math.min(dur, 0.72));

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(vol, start + 0.007);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      bodyOsc.connect(lp);
      overOsc.connect(overGain);
      overGain.connect(lp);
      lp.connect(env);

      this.routeOutput(env, pan, crystal ? 0.85 : 0.52);

      bodyOsc.start(start);
      bodyOsc.stop(start + dur + 0.05);
      overOsc.start(start);
      overOsc.stop(start + dur + 0.05);
      this.trackSource(bodyOsc);
      this.trackSource(overOsc);
    };

    // Signature Play Game Free Studio Sound Logo (00:00.7 - 00:03.6): D5 -> A5 -> E5
    pluckLute(NOTE_HZ.D5, 0.72, 2.8, 0.14, -0.22, true);
    pluckLute(NOTE_HZ.A5, 1.24, 2.7, 0.13, 0.22, true);
    pluckLute(NOTE_HZ.E5, 1.82, 3.0, 0.15, 0.0, true);

    // Threshold 5-note Signature Motif (D4 - A4 - F4 - E4 - D4) during Chronicles reveal (00:04.3 - 00:08.5)
    const motif1: Array<[number, number, number]> = [
      [NOTE_HZ.D4, 4.35, 1.4],
      [NOTE_HZ.A4, 5.15, 1.4],
      [NOTE_HZ.F4, 5.95, 1.4],
      [NOTE_HZ.E4, 6.75, 1.4],
      [NOTE_HZ.D4, 7.55, 1.8]
    ];
    motif1.forEach(([f, at, d], idx) => pluckLute(f, at, d, 0.125, idx % 2 === 0 ? -0.18 : 0.18));

    // D Dorian flowing spiral arpeggios (00:08.8 - 00:17.8, ~76 BPM = 0.79s beat)
    const beat = 60 / 76;
    const dorianPattern: Array<[number, number]> = [
      [NOTE_HZ.D4, -0.25], [NOTE_HZ.A4, 0.1], [NOTE_HZ.C5, 0.28], [NOTE_HZ.E4, -0.1],
      [NOTE_HZ.G4, -0.2], [NOTE_HZ.B4, 0.2], [NOTE_HZ.D5, 0.0], [NOTE_HZ.A4, -0.15],
      [NOTE_HZ.A3, -0.22], [NOTE_HZ.E4, 0.15], [NOTE_HZ.G4, 0.25], [NOTE_HZ.C5, 0.0],
      [NOTE_HZ.C4, -0.18], [NOTE_HZ.G4, 0.12], [NOTE_HZ.D5, -0.1], [NOTE_HZ.A4, 0.18]
    ];
    for (let i = 0; i < dorianPattern.length; i++) {
      const at = 8.9 + i * (beat * 0.7);
      if (at >= 17.8) break;
      const [f, p] = dorianPattern[i];
      pluckLute(f, at, 1.35, 0.105, p);
    }

    // D Phrygian tense spire motif (00:18.8 - 00:22.4): Eb4 dissonance -> D4
    const phrygianPhrase: Array<[number, number, number]> = [
      [NOTE_HZ.D4, 18.85, 1.4],
      [NOTE_HZ.A4, 19.65, 1.3],
      [NOTE_HZ.Eb4, 20.45, 1.6],
      [NOTE_HZ.D4, 21.35, 2.0]
    ];
    phrygianPhrase.forEach(([f, at, d]) => pluckLute(f, at, d, 0.11, -0.12));
  }

  // Layer 3: Warm Cellos & Orchestral Strings (00:04.0 - 00:26.2)
  private scheduleStringsAndCello(ctx: AudioContext, t0: number): void {
    const playPadChord = (
      freqs: number[],
      atSec: number,
      durSec: number,
      peakGain: number,
      cutoffStart: number,
      cutoffEnd: number
    ) => {
      const start = t0 + atSec;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(cutoffStart, start);
      lp.frequency.linearRampToValueAtTime(cutoffEnd, start + durSec * 0.72);
      lp.Q.setValueAtTime(0.85, start);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peakGain, start + Math.min(1.5, durSec * 0.32));
      env.gain.setValueAtTime(peakGain * 0.92, start + durSec - 1.1);
      env.gain.linearRampToValueAtTime(0.0001, start + durSec);

      lp.connect(env);
      this.routeOutput(env, 0, 0.48);

      const detunes = [-6, 0, 6];
      for (const freq of freqs) {
        // Detuned saw ensemble per voice
        for (const cents of detunes) {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, start);
          osc.detune.setValueAtTime(cents, start);
          const vGain = ctx.createGain();
          vGain.gain.value = 0.085;
          osc.connect(vGain);
          vGain.connect(lp);
          osc.start(start);
          osc.stop(start + durSec + 0.06);
          this.trackSource(osc);
        }

        // Deep cello sub-sine -1 octave on lowest voices
        if (freq < 200) {
          const sub = ctx.createOscillator();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(freq * 0.5, start);
          const subGain = ctx.createGain();
          subGain.gain.value = 0.24;
          sub.connect(subGain);
          subGain.connect(env);
          sub.start(start);
          sub.stop(start + durSec + 0.06);
          this.trackSource(sub);
        }
      }
    };

    // D Dorian Act I-II progression: Dm9 -> G/D -> Am7 -> C(add9)
    playPadChord([NOTE_HZ.D2, NOTE_HZ.A2, NOTE_HZ.F3, NOTE_HZ.E4], 4.0, 5.2, 0.26, 550, 920);
    playPadChord([NOTE_HZ.D2, NOTE_HZ.G2, NOTE_HZ.B3, NOTE_HZ.D4], 8.6, 5.2, 0.30, 720, 1280);
    playPadChord([NOTE_HZ.A2, NOTE_HZ.E3, NOTE_HZ.C4, NOTE_HZ.G4], 13.2, 5.3, 0.34, 980, 1650);

    // D Phrygian Act III dramatic turn: EbMaj7/D -> A7sus4 -> Low D tremolo sink
    playPadChord([NOTE_HZ.D2, NOTE_HZ.Eb3, NOTE_HZ.G3, NOTE_HZ.D4], 18.0, 4.6, 0.38, 1550, 760);
    playPadChord([NOTE_HZ.D2, NOTE_HZ.A2, NOTE_HZ.E3, NOTE_HZ.D4], 21.8, 4.5, 0.28, 720, 320);
  }

  // Layer 4: Ethereal Formant Choir of Keepers (00:12.0 - 00:25.2)
  private scheduleEtherealChoir(ctx: AudioContext, t0: number): void {
    const singVowel = (freq: number, atSec: number, durSec: number, f1Hz: number, f2Hz: number, gainPeak: number, pan: number) => {
      const start = t0 + atSec;
      const src = ctx.createOscillator();
      src.type = 'sawtooth';
      src.frequency.setValueAtTime(freq, start);

      // Gentle vocal vibrato
      const vib = ctx.createOscillator();
      vib.type = 'sine';
      vib.frequency.setValueAtTime(4.8, start);
      const vibGain = ctx.createGain();
      vibGain.gain.setValueAtTime(3.2, start);
      vib.connect(vibGain);
      vibGain.connect(src.frequency);

      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(f1Hz, start);
      f1.Q.setValueAtTime(5.0, start);

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(f2Hz, start);
      f2.Q.setValueAtTime(7.0, start);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(gainPeak, start + 1.3);
      env.gain.setValueAtTime(gainPeak * 0.9, start + durSec - 1.2);
      env.gain.linearRampToValueAtTime(0.0001, start + durSec);

      src.connect(f1);
      src.connect(f2);
      f1.connect(env);
      f2.connect(env);
      this.routeOutput(env, pan, 0.72);

      src.start(start);
      src.stop(start + durSec + 0.05);
      vib.start(start);
      vib.stop(start + durSec + 0.05);
      this.trackSource(src);
      this.trackSource(vib);
    };

    // Open sacred fifths moving to dark Phrygian descent
    singVowel(NOTE_HZ.D4, 12.0, 6.2, 540, 1080, 0.22, -0.25);
    singVowel(NOTE_HZ.A4, 12.4, 5.8, 690, 1220, 0.19, 0.25);

    singVowel(NOTE_HZ.Eb4, 18.2, 6.4, 520, 1050, 0.22, -0.2);
    singVowel(NOTE_HZ.D4, 19.0, 6.0, 480, 980, 0.20, 0.2);
  }

  // Layer 5: War Timpani (10s..24s) & Citadel Bronze Bell (18.5s)
  private scheduleTimpaniAndCitadelBell(ctx: AudioContext, t0: number): void {
    const hitTimpani = (atSec: number, vol: number) => {
      const start = t0 + atSec;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115, start);
      osc.frequency.exponentialRampToValueAtTime(42, start + 0.34);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(vol, start + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 1.25);

      osc.connect(env);
      this.routeOutput(env, 0, 0.35);

      osc.start(start);
      osc.stop(start + 1.3);
      this.trackSource(osc);
    };

    // Steady ~1.58s slow majestic beats (2 beats at 76 BPM)
    const timpaniTimes = [10.0, 11.58, 13.16, 14.74, 16.32, 17.90, 18.48, 20.06, 21.64, 23.22];
    timpaniTimes.forEach((sec, idx) => {
      const intensity = idx === 6 ? 0.34 : 0.16 + Math.min(0.14, idx * 0.018);
      hitTimpani(sec, intensity);
    });

    // Citadel Bronze Bell Strike synced to Title #4 "БИТВА ЧАРОДЕЕВ" at 18.45s
    // Partials: 1.0 : 2.0 : 2.41 : 3.0 : 4.18 on D3 (146.83 Hz)
    const bellAt = t0 + 18.45;
    const bellPartials: Array<[number, number, number]> = [
      [1.0, 0.22, 6.0],
      [2.0, 0.15, 4.8],
      [2.41, 0.12, 4.0],
      [3.0, 0.08, 3.2],
      [4.18, 0.05, 2.4]
    ];
    for (const [ratio, gainVal, decaySec] of bellPartials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(NOTE_HZ.D3 * ratio, bellAt);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, bellAt);
      env.gain.linearRampToValueAtTime(gainVal, bellAt + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, bellAt + decaySec);

      osc.connect(env);
      this.routeOutput(env, 0.05, 0.72);
      osc.start(bellAt);
      osc.stop(bellAt + decaySec + 0.05);
      this.trackSource(osc);
    }
  }

  // Layer 6: Dungeon Descent SFX (00:25 - 00:30): Stone Rumble + 3 Water Drops + Iron Latch Clang
  private scheduleDungeonSfx(ctx: AudioContext, t0: number): void {
    // Low subterranean stone resonance (38 Hz, 24.8s -> 29.8s)
    const rumbleStart = t0 + 24.8;
    const rumble = ctx.createOscillator();
    rumble.type = 'sine';
    rumble.frequency.setValueAtTime(38, rumbleStart);
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.0001, rumbleStart);
    rumbleGain.gain.linearRampToValueAtTime(0.22, rumbleStart + 1.2);
    rumbleGain.gain.linearRampToValueAtTime(0.0001, t0 + 29.8);
    rumble.connect(rumbleGain);
    this.routeOutput(rumbleGain, 0, 0.5);
    rumble.start(rumbleStart);
    rumble.stop(t0 + 29.9);
    this.trackSource(rumble);

    // 3 stereo water droplets inside cavern damp air
    const drip = (atSec: number, pan: number) => {
      const s = t0 + atSec;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(920, s);
      o.frequency.exponentialRampToValueAtTime(1480, s + 0.085);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.075, s + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.16);

      o.connect(g);
      this.routeOutput(g, pan, 0.85);
      o.start(s);
      o.stop(s + 0.22);
      this.trackSource(o);
    };

    drip(25.8, -0.68);
    drip(27.05, 0.62);
    drip(28.25, -0.35);

    // Heavy iron dungeon bolt clang at 29.35s right before cell cut
    const clangAt = t0 + 29.35;
    const noiseBuf = createPinkNoiseBuffer(ctx, 0.5);
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1350, clangAt);
    bp.Q.setValueAtTime(4.5, clangAt);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, clangAt);
    nGain.gain.linearRampToValueAtTime(0.28, clangAt + 0.006);
    nGain.gain.exponentialRampToValueAtTime(0.0001, clangAt + 0.38);

    noiseSrc.connect(bp);
    bp.connect(nGain);
    this.routeOutput(nGain, 0, 0.72);
    noiseSrc.start(clangAt);
    noiseSrc.stop(clangAt + 0.42);
    this.trackSource(noiseSrc);

    // Metallic ring partials for iron lock
    [412, 684, 1180].forEach((freq, i) => {
      const m = ctx.createOscillator();
      m.type = 'triangle';
      m.frequency.setValueAtTime(freq, clangAt);
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(0.0001, clangAt);
      mg.gain.linearRampToValueAtTime(0.075 / (i + 1), clangAt + 0.005);
      mg.gain.exponentialRampToValueAtTime(0.0001, clangAt + 0.55);
      m.connect(mg);
      this.routeOutput(mg, 0, 0.75);
      m.start(clangAt);
      m.stop(clangAt + 0.6);
      this.trackSource(m);
    });
  }

  public fadeOutAndStop(fadeSec = 0.35): void {
    if (this.stopped) return;
    this.stopped = true;

    if (this.mutePollId !== null) {
      clearInterval(this.mutePollId);
      this.mutePollId = null;
    }
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];

    const ctx = this.ctx;
    const master = this.masterGain;
    if (ctx && master && ctx.state !== 'closed') {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    }

    const cleanupDelayMs = Math.max(50, Math.round((fadeSec + 0.08) * 1000));
    window.setTimeout(() => {
      for (const src of this.sources) {
        try {
          src.stop();
        } catch {}
        try {
          src.disconnect();
        } catch {}
      }
      this.sources = [];
      for (const node of this.nodesToDisconnect) {
        try {
          node.disconnect();
        } catch {}
      }
      this.nodesToDisconnect = [];
      this.masterGain = null;
      this.dryBus = null;
      this.wetBus = null;
    }, cleanupDelayMs);
  }
}
