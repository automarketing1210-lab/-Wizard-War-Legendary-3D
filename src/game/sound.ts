class SoundManager {
  private ac: AudioContext | null = null;
  public on: boolean = true;
  private listenerX = -20;
  private listenerZ = 0;
  private fwdX = 0;
  private fwdZ = 1;
  private rightX = -1;
  private rightZ = 0;

  public updateListener(x: number, z: number, fwdX: number, fwdZ: number, rightX: number, rightZ: number) {
    this.listenerX = x;
    this.listenerZ = z;
    this.fwdX = fwdX;
    this.fwdZ = fwdZ;
    this.rightX = rightX;
    this.rightZ = rightZ;
  }

  public computeSpatial(srcX?: number, srcZ?: number, maxDist = 48): { pan: number; vol: number } {
    if (srcX === undefined || srcZ === undefined) {
      return { pan: 0, vol: 1 };
    }
    const dx = srcX - this.listenerX;
    const dz = srcZ - this.listenerZ;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.35) {
      return { pan: 0, vol: 1 };
    }
    const dotRight = (dx * this.rightX + dz * this.rightZ) / dist;
    const pan = Math.max(-0.92, Math.min(0.92, dotRight));
    const distAtten = Math.max(0.06, Math.pow(Math.max(0, 1 - dist / maxDist), 1.35));
    return { pan, vol: dist > maxDist ? 0 : distAtten };
  }

  public init() {
    if (this.ac) {
      if (this.ac.state === 'suspended') {
        this.ac.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ac = new AudioCtx();
        if (this.ac.state === 'suspended') {
          this.ac.resume().catch(() => {});
        }
      }
    } catch {
      this.on = false;
    }
  }

  public tone(f: number, d: number, type: OscillatorType = 'sine', vol = 0.15, when = 0, pan = 0, endFreq?: number) {
    if (!this.on || !this.ac || this.ac.state === 'suspended' || vol <= 0.002) return;
    try {
      const t = this.ac.currentTime + (when || 0);
      const o = this.ac.createOscillator();
      const g = this.ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(20, f), t);
      if (endFreq !== undefined) {
        o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + d);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, d * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g);
      if (Math.abs(pan) > 0.02 && typeof this.ac.createStereoPanner === 'function') {
        const panner = this.ac.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), t);
        g.connect(panner);
        panner.connect(this.ac.destination);
      } else {
        g.connect(this.ac.destination);
      }
      o.start(t);
      o.stop(t + d + 0.03);
    } catch {}
  }

  private noiseBurst(dur: number, filterType: BiquadFilterType, freq: number, vol: number, pan = 0, q = 1.2, when = 0) {
    if (!this.on || !this.ac || this.ac.state === 'suspended' || vol <= 0.002) return;
    try {
      const now = this.ac.currentTime + when;
      const bufSize = Math.max(1, Math.floor(this.ac.sampleRate * dur));
      const buffer = this.ac.createBuffer(1, bufSize, this.ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      }
      const src = this.ac.createBufferSource();
      src.buffer = buffer;

      const filter = this.ac.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freq, now);
      filter.Q.setValueAtTime(q, now);

      const gain = this.ac.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      if (Math.abs(pan) > 0.02 && typeof this.ac.createStereoPanner === 'function') {
        const panner = this.ac.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
        gain.connect(panner);
        panner.connect(this.ac.destination);
      } else {
        gain.connect(this.ac.destination);
      }
      src.start(now);
    } catch {}
  }

  public chord(freqs: number[], dur: number, type: OscillatorType = 'sine', vol = 0.1, pan = 0) {
    freqs.forEach((f, i) => this.tone(f, dur, type, vol, i * 0.05, pan));
  }

  public cast(el: string, volScale = 1, srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 52);
    const finalVol = volScale * sp.vol;
    if (finalVol <= 0.02) return;
    const tones: Record<string, number[]> = {
      fire: [220, 330, 440],
      ice: [880, 1320, 1760],
      lightning: [1200, 1600, 2100],
      wind: [400, 600, 800],
      poison: [180, 140, 120],
      arcane: [660, 990, 1320]
    };
    this.chord(tones[el] || [440, 660], 0.1, 'triangle', 0.09 * Math.min(1, finalVol), sp.pan);
  }

  public hit(volScale = 1, srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 44);
    const v = Math.min(1, volScale * sp.vol);
    if (v <= 0.02) return;
    this.tone(180, 0.14, 'sawtooth', 0.14 * v, 0, sp.pan, 75);
    this.tone(90, 0.2, 'sine', 0.1 * v, 0, sp.pan, 48);
    this.noiseBurst(0.08, 'bandpass', 720, 0.08 * v, sp.pan, 1.5);
  }

  public fireballImpact(volScale = 1, srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 50);
    const v = Math.min(1, volScale * sp.vol);
    if (v <= 0.02) return;
    this.tone(240, 0.14, 'triangle', 0.13 * v, 0, sp.pan, 85);
    this.tone(130, 0.22, 'sawtooth', 0.09 * v, 0.02, sp.pan, 52);
    this.noiseBurst(0.16, 'lowpass', 580, 0.11 * v, sp.pan, 1.1);
  }

  public fireballWhoosh(srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 44);
    if (sp.vol <= 0.03) return;
    this.noiseBurst(0.18, 'bandpass', 460, 0.075 * sp.vol, sp.pan, 1.8);
    this.tone(260, 0.15, 'triangle', 0.04 * sp.vol, 0, sp.pan, 120);
  }

  public swordSwing(volScale = 1, srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 34);
    const v = Math.min(1, volScale * sp.vol);
    if (v <= 0.02) return;
    this.noiseBurst(0.11, 'bandpass', 1250, 0.085 * v, sp.pan, 2.2);
    this.tone(330, 0.07, 'triangle', 0.065 * v, 0, sp.pan, 140);
  }

  public steelOnShield(isParry = false, srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 40);
    const v = Math.min(1, sp.vol);
    if (v <= 0.02) return;
    const base = isParry ? 1320 : 1080;
    this.tone(base, 0.18, 'triangle', (isParry ? 0.18 : 0.14) * v, 0, sp.pan, base * 0.92);
    this.tone(base * 1.54, 0.22, 'sine', (isParry ? 0.16 : 0.11) * v, 0.008, sp.pan);
    this.tone(base * 2.27, 0.25, 'sine', (isParry ? 0.12 : 0.08) * v, 0.015, sp.pan);
    this.tone(145, 0.12, 'sawtooth', 0.12 * v, 0, sp.pan, 68);
    this.noiseBurst(0.07, 'highpass', 2200, (isParry ? 0.14 : 0.1) * v, sp.pan, 1.6);
  }

  public meleeBashImpact(isBash = false, srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 38);
    const v = Math.min(1, sp.vol);
    if (v <= 0.02) return;
    this.tone(isBash ? 125 : 160, 0.16, 'triangle', 0.18 * v, 0, sp.pan, 48);
    this.tone(isBash ? 88 : 115, 0.22, 'sine', 0.16 * v, 0.01, sp.pan, 40);
    this.noiseBurst(0.1, 'bandpass', isBash ? 520 : 880, 0.14 * v, sp.pan, 1.3);
    if (isBash) {
      this.tone(740, 0.12, 'triangle', 0.09 * v, 0.015, sp.pan, 520);
    }
  }

  public footstepStone(isHeavy = false, srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 36);
    if (sp.vol <= 0.03) return;
    const jitter = 0.9 + Math.random() * 0.2;
    const baseFreq = (isHeavy ? 88 : 112) * jitter;
    const v = (isHeavy ? 0.095 : 0.072) * sp.vol;
    this.noiseBurst(0.055, 'lowpass', isHeavy ? 620 : 780, v * 0.9, sp.pan, 1.1);
    this.tone(baseFreq, 0.07, 'sine', v, 0, sp.pan, baseFreq * 0.55);
    if (isHeavy && Math.random() < 0.65) {
      this.tone(1640 * jitter, 0.045, 'triangle', 0.018 * sp.vol, 0.01, sp.pan);
    }
  }

  public staminaExhausted() {
    this.tone(165, 0.18, 'triangle', 0.11, 0, 0, 92);
    this.noiseBurst(0.2, 'bandpass', 420, 0.06, 0, 1.4);
  }

  public crit() {
    this.chord([523, 784, 1047], 0.12, 'square', 0.11);
  }

  public block() {
    this.tone(1500, 0.06, 'square', 0.1);
    this.tone(900, 0.12, 'sine', 0.08, 0.04);
  }

  public coin() {
    this.tone(1200, 0.08, 'sine', 0.12);
    this.tone(1800, 0.14, 'sine', 0.09, 0.05);
  }

  public power() {
    this.chord([523, 659, 784], 0.12, 'sine', 0.11);
  }

  public chest() {
    [523, 659, 784].forEach((f, i) => this.tone(f, 0.1, 'triangle', 0.11, i * 0.06));
  }

  public level() {
    [523, 784].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.16, i * 0.12));
  }

  public counter() {
    [880, 1320, 1760, 2200].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.18, i * 0.05));
  }

  public levelUp() {
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.2, i * 0.1));
  }

  public enlightenmentLevelUp() {
    this.tone(110, 0.9, 'sine', 0.22);
    [440, 554.37, 659.25, 880, 1108.73, 1318.51, 1760].forEach((f, i) => {
      this.tone(f, 0.55, i % 2 === 0 ? 'triangle' : 'sine', 0.16, i * 0.065);
    });
    this.tone(2200, 0.75, 'sine', 0.08, 0.35);
  }

  public npcGreet() {
    this.tone(392, 0.14, 'triangle', 0.11, 0);
    this.tone(587.33, 0.2, 'sine', 0.09, 0.07);
  }

  public secretWall(srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 48);
    const v = Math.max(0.35, sp.vol);
    this.tone(74, 0.55, 'sawtooth', 0.14 * v, 0, sp.pan, 48);
    this.tone(112, 0.48, 'triangle', 0.12 * v, 0.04, sp.pan, 68);
    this.noiseBurst(0.55, 'lowpass', 360, 0.16 * v, sp.pan, 1.4, 0.02);
    this.tone(330, 0.18, 'sine', 0.09 * v, 0.35, sp.pan, 495);
  }

  public crystalChime(isVarla = false, srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 44);
    const v = Math.max(0.4, sp.vol);
    const freqs = isVarla ? [587.33, 880, 1174.66, 1760] : [523.25, 783.99, 1046.5, 1567.98];
    freqs.forEach((f, i) => {
      this.tone(f, 0.38, 'sine', 0.12 * v, i * 0.055, sp.pan);
    });
  }

  public trapBlade(srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 34);
    if (sp.vol <= 0.05) return;
    this.noiseBurst(0.18, 'bandpass', 920, 0.09 * sp.vol, sp.pan, 2.0);
    this.tone(240, 0.12, 'triangle', 0.05 * sp.vol, 0, sp.pan, 110);
  }

  public skyrimSkillUp() {
    this.tone(70, 0.8, 'sine', 0.28);
    [220, 277.18, 329.63, 440].forEach((f, i) => this.tone(f, 0.9, 'triangle', 0.16, i * 0.08));
    setTimeout(() => {
      [880, 1320, 1760].forEach((f, i) => this.tone(f, 0.6, 'sine', 0.18, i * 0.06));
    }, 260);
  }

  public perkSelect() {
    this.tone(440, 0.08, 'triangle', 0.15);
    this.tone(880, 0.25, 'sine', 0.2, 0.06);
    this.tone(1320, 0.35, 'sine', 0.16, 0.12);
  }

  public rage() {
    [220, 180, 150, 110].forEach((f, i) => this.tone(f, 0.3, 'sawtooth', 0.2, i * 0.14));
  }

  public evolve() {
    [523, 784, 1047, 1568].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.17, i * 0.11));
  }

  public victory() {
    [523, 784, 1047].forEach((f, i) => this.tone(f, 0.32, 'sine', 0.18, i * 0.15));
  }

  public gateOpen() {
    [95, 142, 190].forEach((f, i) => this.tone(f, 0.5, 'sawtooth', 0.15, i * 0.1));
    setTimeout(() => {
      [190, 285, 380].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.12, i * 0.08));
    }, 240);
  }

  public portalEnter() {
    [260, 390, 520, 780].forEach((f, i) => this.tone(f, 0.45, 'sine', 0.16, i * 0.07));
  }

  public defeat() {
    [392, 311, 220].forEach((f, i) => this.tone(f, 0.32, 'sine', 0.14, i * 0.16));
  }

  public merge() {
    [523, 784, 1047, 1568].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.14, i * 0.06));
  }

  public pet() {
    this.tone(700, 0.06, 'sine', 0.09);
  }

  public jump() {
    this.tone(400, 0.07, 'sine', 0.09);
    this.tone(700, 0.1, 'sine', 0.07, 0.03);
  }

  public land() {
    this.tone(150, 0.1, 'sine', 0.12);
    this.tone(80, 0.15, 'sine', 0.09, 0.04);
  }

  public boss() {
    [110, 110, 82].forEach((f, i) => this.tone(f, 0.4, 'sawtooth', 0.2, i * 0.28));
  }

  public boneShatter() {
    this.tone(110, 0.16, 'triangle', 0.16);
    this.tone(420, 0.05, 'square', 0.09, 0.02);
    this.tone(310, 0.06, 'triangle', 0.10, 0.07);
    this.tone(240, 0.07, 'square', 0.08, 0.13);
    this.tone(185, 0.08, 'triangle', 0.07, 0.21);
  }

  public mageExplode() {
    this.tone(68, 0.65, 'sawtooth', 0.24);
    this.tone(115, 0.48, 'triangle', 0.20, 0.04);
    [520, 390, 260, 145].forEach((f, i) => this.tone(f, 0.28, 'sawtooth', 0.12, 0.05 + i * 0.06));
  }

  public barrelExplode() {
    this.tone(55, 0.72, 'sawtooth', 0.28);
    this.tone(92, 0.55, 'triangle', 0.22, 0.02);
    this.tone(140, 0.35, 'square', 0.15, 0.04);
    [420, 280, 160, 88].forEach((f, i) => this.tone(f, 0.22, 'sawtooth', 0.12, 0.03 + i * 0.05));
  }

  public trapArm() {
    this.tone(240, 0.08, 'square', 0.08);
    this.tone(360, 0.14, 'triangle', 0.09, 0.05);
  }

  public trapFire() {
    this.tone(120, 0.36, 'sawtooth', 0.18);
    this.tone(480, 0.14, 'square', 0.10, 0.02);
    this.tone(180, 0.28, 'triangle', 0.14, 0.06);
  }

  public portalFlare() {
    [190, 285, 380, 570].forEach((f, i) => this.tone(f, 0.32, 'sine', 0.09, i * 0.06));
  }

  public stoneImpact() {
    this.tone(160, 0.07, 'triangle', 0.09);
    this.tone(95, 0.10, 'sine', 0.07, 0.02);
  }

  public tombAwaken() {
    this.tone(72, 0.45, 'triangle', 0.14);
    this.tone(112, 0.36, 'sawtooth', 0.07, 0.05);
    this.tone(58, 0.55, 'sine', 0.14, 0.12);
  }

  public rubbleCrumble() {
    this.tone(98, 0.24, 'triangle', 0.12);
    this.tone(145, 0.14, 'square', 0.06, 0.05);
    this.tone(82, 0.30, 'triangle', 0.10, 0.14);
    this.tone(190, 0.10, 'triangle', 0.06, 0.22);
  }

  public combo() {
    this.tone(880, 0.08, 'triangle', 0.1);
    this.tone(1320, 0.12, 'triangle', 0.09, 0.04);
  }

  public tome() {
    [330, 440, 660, 880].forEach((f, i) => this.tone(f, 0.25, 'sine', 0.12, i * 0.08));
  }

  public grimoireClaim() {
    this.tone(196, 0.55, 'triangle', 0.18);
    [293.66, 369.99, 440, 587.33, 739.99, 880].forEach((f, i) =>
      this.tone(f, 0.35, 'sine', 0.13, 0.04 + i * 0.07)
    );
  }

  public bookOpen() {
    this.tone(140, 0.18, 'triangle', 0.14);
    this.tone(320, 0.14, 'sine', 0.09, 0.04);
    this.tone(520, 0.22, 'sine', 0.08, 0.09);
  }

  public pageTurn() {
    this.tone(380, 0.06, 'triangle', 0.08);
    this.tone(620, 0.09, 'sine', 0.07, 0.03);
  }

  public scrollCast(type: 'fire' | 'lightning' | 'necromancy') {
    if (type === 'fire') {
      this.tone(120, 0.45, 'sawtooth', 0.2);
      [260, 390, 520].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.14, 0.04 + i * 0.05));
    } else if (type === 'lightning') {
      this.tone(95, 0.45, 'sawtooth', 0.22);
      [980, 1480, 2100].forEach((f, i) => this.tone(f, 0.18, 'square', 0.11, i * 0.04));
    } else {
      this.tone(110, 0.65, 'sawtooth', 0.18);
      [220, 261.63, 329.63, 196].forEach((f, i) => this.tone(f, 0.38, 'triangle', 0.12, i * 0.07));
    }
  }

  public thunder() {
    this.tone(60, 0.6, 'sawtooth', 0.25);
    this.tone(45, 0.8, 'triangle', 0.2, 0.1);
  }

  public howl() {
    this.tone(280, 0.5, 'sine', 0.08);
    this.tone(360, 0.8, 'sine', 0.09, 0.2);
    this.tone(310, 0.6, 'sine', 0.06, 0.7);
  }

  public parry() {
    this.tone(1400, 0.08, 'sine', 0.25);
    this.tone(2200, 0.25, 'triangle', 0.2, 0.02);
    this.tone(3300, 0.35, 'sine', 0.15, 0.05);
  }

  public ultimate() {
    this.tone(70, 0.8, 'sawtooth', 0.25);
    this.tone(110, 0.6, 'triangle', 0.2, 0.1);
    [440, 660, 880, 1320, 1760].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.14, 0.15 + i * 0.08));
  }

  public reaction() {
    this.tone(300, 0.12, 'sawtooth', 0.18);
    this.tone(600, 0.18, 'triangle', 0.15, 0.04);
    this.tone(1200, 0.25, 'sine', 0.12, 0.08);
  }

  // ----------------------------------------------------
  // Procedural Dark Medieval Battle Orchestra & Heavy War Drums (Matching The Rogue)
  // ----------------------------------------------------
  private musicActive = false;
  private musicTimer: number | null = null;
  private musicBeat = 0;
  private ambientMasterGain: GainNode | null = null;
  private ambientDelayGain: GainNode | null = null;
  private choirNodes: { osc: OscillatorNode; filter: BiquadFilterNode; gain: GainNode }[] = [];
  private celloNodes: { osc: OscillatorNode; filter: BiquadFilterNode; gain: GainNode }[] = [];
  private subPulseOsc: OscillatorNode | null = null;
  private subPulseGain: GainNode | null = null;
  private ambientChordIndex = 0;

  // Dark Medieval Chord Matrix (D minor modal progression)
  private readonly AMBIENT_CHORDS = [
    { name: 'Dm', roots: [73.42, 110.0], voices: [220.0, 261.63, 329.63] },    // D2, A2 | A3, C4, E4
    { name: 'Bb', roots: [58.27, 116.54], voices: [174.61, 233.08, 293.66] },   // Bb1, Bb2 | F3, Bb3, D4
    { name: 'Gm', roots: [49.00, 98.00], voices: [196.00, 246.94, 293.66] },    // G1, G2 | G3, B3, D4
    { name: 'A',  roots: [55.00, 110.0], voices: [220.0, 277.18, 329.63] }      // A1, A2 | A3, C#4, E4
  ];

  private dripTimer: number | null = null;
  private drumTimer: number | null = null;
  private chainTimer: number | null = null;

  private playDungeonDrop() {
    if (!this.musicActive || !this.on || !this.ac) return;
    try {
      const now = this.ac.currentTime;
      const osc = this.ac.createOscillator();
      const gain = this.ac.createGain();
      const baseF = 1500 + Math.random() * 900;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseF, now);
      osc.frequency.exponentialRampToValueAtTime(baseF * 0.42, now + 0.12);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(gain);
      if (this.ambientMasterGain) {
        gain.connect(this.ambientMasterGain);
      } else {
        gain.connect(this.ac.destination);
      }
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {}
  }

  private playWarDrum() {
    if (!this.musicActive || !this.on || !this.ac) return;
    try {
      const now = this.ac.currentTime;
      const osc = this.ac.createOscillator();
      const gain = this.ac.createGain();
      const filter = this.ac.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(68, now);
      osc.frequency.exponentialRampToValueAtTime(26, now + 0.85);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(130, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ac.destination);
      osc.start(now);
      osc.stop(now + 0.95);
    } catch {}
  }

  private playChainRattle() {
    if (!this.musicActive || !this.on || !this.ac) return;
    try {
      const clinks = [1180 + Math.random() * 250, 1620 + Math.random() * 300, 920 + Math.random() * 200];
      clinks.forEach((f, idx) => {
        this.tone(f, 0.06, 'triangle', 0.045, idx * 0.07);
      });
    } catch {}
  }

  public startBattleMusic() {
    if (this.musicActive) return;
    this.init();
    if (!this.ac) return;

    if (this.ac.state === 'suspended') {
      this.ac.resume().catch(() => {});
    }

    this.musicActive = true;
    this.ambientChordIndex = 0;
    const now = this.ac.currentTime;

    try {
      // 1. Master Ambient & Cavernous Delay Network
      this.ambientMasterGain = this.ac.createGain();
      this.ambientMasterGain.gain.setValueAtTime(0.001, now);
      this.ambientMasterGain.gain.linearRampToValueAtTime(0.38, now + 2.5);

      // Subterranean Stone Delay (Catacomb reflection simulation)
      const delay = this.ac.createDelay();
      delay.delayTime.setValueAtTime(0.42, now);
      const delayFeedback = this.ac.createGain();
      delayFeedback.gain.setValueAtTime(0.35, now);
      const delayFilter = this.ac.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.setValueAtTime(520, now);

      this.ambientMasterGain.connect(this.ac.destination);
      this.ambientMasterGain.connect(delay);
      delay.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delay);
      delayFilter.connect(this.ac.destination);

      // 2. Deep Cello Resonant String Section (2 Oscillators with slow vibrato)
      this.celloNodes = [];
      const chord = this.AMBIENT_CHORDS[0];

      chord.roots.forEach((rootFreq) => {
        const osc = this.ac!.createOscillator();
        const filter = this.ac!.createBiquadFilter();
        const gain = this.ac!.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(rootFreq, now);

        // Lowpass cello body resonance
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(220, now);
        filter.Q.setValueAtTime(3.2, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 3.0);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ambientMasterGain!);

        osc.start(now);
        this.celloNodes.push({ osc, filter, gain });
      });

      // 3. Ethereal Vocal Formant Choir Pad (3 voices with vowel resonance)
      this.choirNodes = [];
      chord.voices.forEach((voiceFreq, vIdx) => {
        const osc = this.ac!.createOscillator();
        const filter = this.ac!.createBiquadFilter();
        const gain = this.ac!.createGain();

        // Warm triangle/sine blend
        osc.type = vIdx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(voiceFreq, now);

        // Formant bandpass filter mimics cathedral choir vowel "O/U"
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(voiceFreq * 1.45, now);
        filter.Q.setValueAtTime(2.8, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.14, now + 4.0);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ambientMasterGain!);

        osc.start(now);
        this.choirNodes.push({ osc, filter, gain });
      });

      // 4. Catacomb Sub-Bass Heartbeat Pulse (52Hz deep breath)
      this.subPulseOsc = this.ac.createOscillator();
      this.subPulseGain = this.ac.createGain();
      this.subPulseOsc.type = 'sine';
      this.subPulseOsc.frequency.setValueAtTime(52.0, now);

      this.subPulseGain.gain.setValueAtTime(0.001, now);
      this.subPulseGain.gain.linearRampToValueAtTime(0.22, now + 2.0);

      this.subPulseOsc.connect(this.subPulseGain);
      this.subPulseGain.connect(this.ambientMasterGain);
      this.subPulseOsc.start(now);

    } catch (err) {
      console.warn('Ambient battle music init error:', err);
    }

    // Modal Progression Sequencer: smoothly transitions chord voicing every 7.5 seconds
    this.musicTimer = window.setInterval(() => {
      if (!this.musicActive || !this.on || !this.ac) return;
      this.ambientChordIndex = (this.ambientChordIndex + 1) % this.AMBIENT_CHORDS.length;
      const nextChord = this.AMBIENT_CHORDS[this.ambientChordIndex];
      const curT = this.ac.currentTime;

      // Smoothly cross-fade roots
      this.celloNodes.forEach((node, idx) => {
        const targetRoot = nextChord.roots[idx] || nextChord.roots[0];
        node.osc.frequency.setTargetAtTime(targetRoot, curT, 1.8);
      });

      // Smoothly cross-fade choir voices
      this.choirNodes.forEach((node, idx) => {
        const targetVoice = nextChord.voices[idx] || nextChord.voices[0];
        node.osc.frequency.setTargetAtTime(targetVoice, curT, 1.8);
        node.filter.frequency.setTargetAtTime(targetVoice * 1.45, curT, 1.8);
      });

      // Gentle sub-bass swell on chord change
      if (this.subPulseGain) {
        this.subPulseGain.gain.setTargetAtTime(0.28, curT, 0.4);
        this.subPulseGain.gain.setTargetAtTime(0.16, curT + 1.2, 1.2);
      }
    }, 7500);

    // Procedural Ambient Drips: occasional water drop echoes in stone catacombs
    this.dripTimer = window.setInterval(() => {
      if (Math.random() < 0.65) {
        this.playDungeonDrop();
      }
    }, 2400);

    // Procedural Dungeon War Drums: deep reverberating strikes every 5.2s
    this.drumTimer = window.setInterval(() => {
      this.playWarDrum();
    }, 5200);

    // Procedural Clinking Chains: echoing iron links on dungeon breeze
    this.chainTimer = window.setInterval(() => {
      if (Math.random() < 0.5) {
        this.playChainRattle();
      }
    }, 7800);
  }

  public stopBattleMusic() {
    this.musicActive = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.dripTimer !== null) {
      clearInterval(this.dripTimer);
      this.dripTimer = null;
    }
    if (this.drumTimer !== null) {
      clearInterval(this.drumTimer);
      this.drumTimer = null;
    }
    if (this.chainTimer !== null) {
      clearInterval(this.chainTimer);
      this.chainTimer = null;
    }

    if (this.ac && this.ambientMasterGain) {
      try {
        const t = this.ac.currentTime;
        this.ambientMasterGain.gain.setTargetAtTime(0.0001, t, 0.6);

        setTimeout(() => {
          this.celloNodes.forEach((n) => {
            try { n.osc.stop(); n.osc.disconnect(); n.filter.disconnect(); n.gain.disconnect(); } catch {}
          });
          this.choirNodes.forEach((n) => {
            try { n.osc.stop(); n.osc.disconnect(); n.filter.disconnect(); n.gain.disconnect(); } catch {}
          });
          if (this.subPulseOsc) {
            try { this.subPulseOsc.stop(); this.subPulseOsc.disconnect(); this.subPulseGain?.disconnect(); } catch {}
          }
          this.celloNodes = [];
          this.choirNodes = [];
          this.subPulseOsc = null;
          this.subPulseGain = null;
          this.ambientMasterGain?.disconnect();
          this.ambientMasterGain = null;
        }, 1200);
      } catch {}
    }
  }

  public weaponDraw(toSword: boolean) {
    if (toSword) {
      this.noiseBurst(0.16, 'bandpass', 2400, 0.14, 0, 2.2);
      this.tone(1120, 0.18, 'triangle', 0.08, 0, 0, 1780);
      this.tone(1980, 0.24, 'sine', 0.05, 0.04, 0, 1460);
    } else {
      this.noiseBurst(0.14, 'lowpass', 700, 0.11, 0, 0.9);
      this.tone(260, 0.16, 'sine', 0.09, 0, 0, 440);
      this.tone(540, 0.18, 'triangle', 0.05, 0.04, 0, 620);
    }
  }

  public riposteParry() {
    this.noiseBurst(0.14, 'bandpass', 2800, 0.22, 0, 2.0);
    this.tone(1320, 0.28, 'triangle', 0.14, 0, 0, 960);
    this.tone(1860, 0.34, 'sine', 0.11, 0.02, 0, 2240);
    this.tone(210, 0.16, 'sawtooth', 0.12, 0, 0, 95);
  }

  public wallSlam(srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 50);
    if (sp.vol <= 0.02) return;
    this.noiseBurst(0.24, 'lowpass', 420, 0.32 * sp.vol, sp.pan, 0.9);
    this.tone(92, 0.22, 'sawtooth', 0.22 * sp.vol, 0, sp.pan, 36);
    this.tone(145, 0.14, 'triangle', 0.16 * sp.vol, 0.01, sp.pan, 58);
  }

  public woodBreak(srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 44);
    if (sp.vol <= 0.02) return;
    this.noiseBurst(0.14, 'bandpass', 920, 0.22 * sp.vol, sp.pan, 1.3);
    this.noiseBurst(0.11, 'bandpass', 1750, 0.14 * sp.vol, sp.pan, 1.6, 0.04);
    this.tone(185, 0.12, 'square', 0.11 * sp.vol, 0, sp.pan, 78);
  }

  public potteryBreak(srcX?: number, srcZ?: number) {
    const sp = this.computeSpatial(srcX, srcZ, 44);
    if (sp.vol <= 0.02) return;
    this.noiseBurst(0.13, 'bandpass', 2400, 0.20 * sp.vol, sp.pan, 2.4);
    this.noiseBurst(0.11, 'highpass', 3200, 0.14 * sp.vol, sp.pan, 1.2, 0.03);
    this.tone(1420, 0.07, 'triangle', 0.08 * sp.vol, 0, sp.pan, 820);
    this.tone(2180, 0.06, 'sine', 0.06 * sp.vol, 0.03, sp.pan, 1340);
  }

  public lootPickup() {
    this.noiseBurst(0.09, 'bandpass', 1400, 0.08, 0, 1.1);
    this.tone(660, 0.11, 'sine', 0.10, 0);
    this.tone(880, 0.12, 'triangle', 0.10, 0.06);
    this.tone(1180, 0.18, 'sine', 0.08, 0.12);
  }

  public fireCrackle(srcX?: number, srcZ?: number, volScale = 1) {
    const sp = this.computeSpatial(srcX, srcZ, 30);
    const v = sp.vol * volScale;
    if (v <= 0.03) return;
    const freq = 1750 + Math.random() * 1450;
    this.noiseBurst(0.026, 'bandpass', freq, 0.042 * v, sp.pan, 3.2);
    if (Math.random() < 0.45) {
      this.noiseBurst(0.055, 'lowpass', 480, 0.026 * v, sp.pan, 0.9, 0.02);
    }
  }

  public torchToggle(lit: boolean) {
    if (!this.on || !this.ac || this.ac.state === 'suspended') return;
    try {
      const now = this.ac.currentTime;
      const dur = lit ? 0.22 : 0.16;
      const bufSize = Math.max(1, Math.floor(this.ac.sampleRate * dur));
      const buffer = this.ac.createBuffer(1, bufSize, this.ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      }
      const src = this.ac.createBufferSource();
      src.buffer = buffer;

      const filter = this.ac.createBiquadFilter();
      filter.type = lit ? 'bandpass' : 'lowpass';
      filter.frequency.setValueAtTime(lit ? 680 : 380, now);

      const gain = this.ac.createGain();
      gain.gain.setValueAtTime(lit ? 0.16 : 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ac.destination);
      src.start(now);

      if (lit) {
        this.tone(190, 0.1, 'triangle', 0.1);
        this.tone(420, 0.14, 'sine', 0.08, 0.05);
      } else {
        this.tone(240, 0.09, 'sine', 0.07);
        this.tone(110, 0.12, 'sine', 0.06, 0.04);
      }
    } catch {}
  }

  public keyPickup() {
    this.tone(987.77, 0.12, 'triangle', 0.15, 0);
    this.tone(1318.51, 0.15, 'sine', 0.14, 0.07);
    this.tone(1975.53, 0.28, 'sine', 0.12, 0.14);
  }

  public gateSlamImpact() {
    this.noiseBurst(0.32, 'lowpass', 260, 0.34, 0, 0.9);
    this.noiseBurst(0.18, 'bandpass', 540, 0.22, 0, 1.4, 0.04);
    this.tone(72, 0.38, 'sawtooth', 0.26, 0, 0, 28);
    this.tone(118, 0.26, 'triangle', 0.2, 0.02, 0, 42);
    this.tone(390, 0.16, 'square', 0.08, 0.01, 0, 180);
  }

  public gateWinchLift() {
    const chainTimings = [0, 0.24, 0.48, 0.72, 0.98, 1.24, 1.52];
    chainTimings.forEach((delay, idx) => {
      this.tone(86 + idx * 5, 0.22, 'sawtooth', 0.11, delay, 0, 74 + idx * 4);
      this.noiseBurst(0.11, 'bandpass', 1420 + (idx % 3) * 260, 0.09, 0, 2.4, delay + 0.04);
      this.tone(980 + (idx % 2) * 240, 0.07, 'triangle', 0.045, delay + 0.06);
    });
    this.tone(140, 0.75, 'triangle', 0.13, 1.55, 0, 220);
  }

  public tombLidSlide() {
    this.noiseBurst(0.85, 'lowpass', 360, 0.24, 0, 1.2);
    this.tone(84, 0.85, 'sawtooth', 0.16, 0, 0, 56);
    this.tone(132, 0.65, 'triangle', 0.12, 0.05, 0, 92);
    this.chord([523.25, 659.25, 783.99, 1046.5], 0.45, 'sine', 0.12);
  }

  public stopMageVoice() {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {}
  }

  public speakMageVoice(text: string, npcKey: string, lang: 'ru' | 'en' | 'zh' = 'ru') {
    this.npcGreet();
    if (!this.on || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-CN' : 'ru-RU';
      const pitchMap: Record<string, number> = {
        pyrokar: 0.88,
        saturas: 0.94,
        aerion: 1.08,
        torgalor: 0.82,
        xardas: 0.74
      };
      const rateMap: Record<string, number> = {
        pyrokar: 0.96,
        saturas: 0.98,
        aerion: 1.05,
        torgalor: 0.94,
        xardas: 0.9
      };
      utter.pitch = pitchMap[npcKey] ?? 0.95;
      utter.rate = rateMap[npcKey] ?? 0.98;
      utter.volume = 0.82;
      const voices = window.speechSynthesis.getVoices();
      const prefix = utter.lang.slice(0, 2).toLowerCase();
      const matched = voices.find(v => v.lang.toLowerCase().startsWith(prefix));
      if (matched) utter.voice = matched;
      window.speechSynthesis.speak(utter);
    } catch {}
  }
}

export const Sound = new SoundManager();
