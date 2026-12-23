/**
 * All sound is synthesised in the browser, so there are no audio files to
 * download or license. The lo-fi track is generated live and never loops exactly.
 */
export type Sound = 'click' | 'wrong' | 'found' | 'lost' | 'tick' | 'go' | 'birds' | 'balloons' | 'band'
  | 'wave' | 'train' | 'chariots' | 'blackout' | 'confetti' | 'cheer' | 'crash' | 'rumble' | 'chime' | 'boom' | 'moo' | 'float' | 'swing' | 'arcade';

const TEMPO = 74;
const STEP = 60 / TEMPO / 4;
const SWING = STEP * 0.3;

// Dm9, G13, Cmaj9, Am9, then Fmaj9, Em7, Dm9, G7sus4 as MIDI notes, bass first.
const CHORDS = [
  [38, 53, 57, 60, 64], [43, 53, 57, 59, 64], [36, 52, 55, 59, 62], [45, 52, 55, 60, 59],
  [41, 52, 55, 57, 60], [40, 50, 55, 59, 62], [38, 53, 57, 60, 64], [43, 53, 55, 60, 62],
];
const MELODY = [72, 74, 76, 79, 81, 84];
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

const load = (key: string) => { try { return localStorage.getItem(key) !== 'off'; } catch { return true; } };
const save = (key: string, on: boolean) => { try { localStorage.setItem(key, on ? 'on' : 'off'); } catch { /* storage blocked */ } };

/** Half a second of silence, for phones without the audio session setting. */
function silentWav() {
  const samples = 4000, bytes = new Uint8Array(44 + samples).fill(128), v = new DataView(bytes.buffer);
  const text = (at: number, s: string) => { for (let i = 0; i < s.length; i++) bytes[at + i] = s.charCodeAt(i); };
  text(0, 'RIFF'); v.setUint32(4, 36 + samples, true); text(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  text(36, 'data'); v.setUint32(40, samples, true);
  return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
}

const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
/** iPads say they are Macs, so look for a touch screen too. */
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export class GameAudio {
  musicOn = load('fb-music');
  soundOn = load('fb-sound');
  private ctx: AudioContext | null = null;
  private silence: HTMLAudioElement | null = null;
  private music!: GainNode;
  private tone!: BiquadFilterNode;
  private sfx!: GainNode;
  private noise!: AudioBuffer;
  private step = 0;
  private nextTime = 0;
  private ducked = false;

  /** Browsers only allow sound after a tap, so call this from a tap handler. */
  unlock() {
    this.claimSpeaker();
    if (!this.ctx) this.build();
    if (this.ctx!.state !== 'running') this.ctx!.resume().catch(() => { /* the next tap tries again */ });
  }

  /**
   * An iPhone on silent mutes generated sound unless the page says that it plays media. Older versions
   * have no setting for that, but playing an audio file, even a silent one, does the same.
   */
  private claimSpeaker() {
    const wanted = this.musicOn || this.soundOn;
    if (session) { session.type = wanted ? 'playback' : 'ambient'; return; }
    if (!isApple) return;
    if (!wanted) { this.silence?.pause(); return; }
    if (!this.silence) {
      this.silence = new Audio(silentWav());
      this.silence.loop = true;
    }
    if (this.silence.paused) this.silence.play().catch(() => { /* the next tap tries again */ });
  }

  suspend() { this.silence?.pause(); this.ctx?.suspend().catch(() => {}); }
  /** Coming back to the page may not count as a tap. If this fails, the next tap calls `unlock`. */
  resume() { if (this.ctx) this.unlock(); }

  toggleMusic() { this.musicOn = !this.musicOn; save('fb-music', this.musicOn); this.claimSpeaker(); this.applyMusic(); }
  toggleSound() { this.soundOn = !this.soundOn; save('fb-sound', this.soundOn); this.claimSpeaker(); }

  duck(on: boolean) { this.ducked = on; this.applyMusic(); }

  private applyMusic() {
    if (!this.ctx) return;
    this.music.gain.setTargetAtTime(this.musicOn ? (this.ducked ? 0.4 : 1) : 0, this.ctx.currentTime, 0.12);
  }

  private build() {
    const ctx = this.ctx = new AudioContext();
    const out = ctx.createDynamicsCompressor();
    out.connect(ctx.destination);
    this.music = ctx.createGain();
    this.music.gain.value = 0;
    this.music.connect(out);
    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 2600;
    this.tone.connect(this.music);
    this.sfx = ctx.createGain();
    this.sfx.gain.value = 0.7;
    this.sfx.connect(out);

    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;

    // Vinyl: faint hiss with sparse clicks.
    const vinyl = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
    const v = vinyl.getChannelData(0);
    for (let i = 0; i < v.length; i++) v[i] = (Math.random() * 2 - 1) * 0.012 + (Math.random() < 0.00008 ? (Math.random() * 2 - 1) * 0.35 : 0);
    const src = ctx.createBufferSource();
    src.buffer = vinyl; src.loop = true;
    const vg = ctx.createGain(); vg.gain.value = 0.18;
    src.connect(vg).connect(this.tone);
    src.start();

    this.nextTime = ctx.currentTime + 0.1;
    this.applyMusic();
    setInterval(() => this.schedule(), 60);
  }

  private schedule() {
    const ctx = this.ctx!;
    if (ctx.state !== 'running') return;
    if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.25) {
      if (this.musicOn) this.playStep(this.step, this.nextTime + (this.step % 2 ? SWING : 0));
      this.step = (this.step + 1) % (16 * CHORDS.length);
      this.nextTime += STEP;
    }
  }

  private playStep(step: number, t: number) {
    const s = step % 16;
    const bar = Math.floor(step / 16);
    const chord = CHORDS[bar];
    if (s === 0 || (s === 10 && Math.random() < 0.6)) {
      chord.slice(1).forEach((m, i) => this.keys(m, t + i * 0.018, s === 0 ? 2.6 : 1.1, s === 0 ? 0.13 : 0.08));
    }
    if (s === 0 || s === 7 || (s === 11 && bar % 2)) this.voice('triangle', hz(chord[0]), t, s === 0 ? 0.75 : 0.35, 0.2);
    // Phone speakers can't play the bass note, so its octaves carry the line.
    if (s === 0 || s === 7) this.voice('triangle', hz(chord[0] + 24), t, 0.4, 0.07);
    if (s === 0 || s === 9 || (s === 6 && bar % 4 === 3)) this.kick(t);
    if (s === 4 || s === 12) this.hit(t, 1700, 0.13, 0.2);
    if (s % 2 === 0) this.hit(t, 7000, 0.035, s % 4 === 2 ? 0.1 : 0.06);
    if (bar % 4 !== 0 && s % 2 === 0 && Math.random() < 0.16) this.keys(MELODY[Math.floor(Math.random() * MELODY.length)], t, 0.9, 0.1);
  }

  private voice(type: OscillatorType, freq: number, t: number, len: number, vol: number, out: AudioNode = this.tone) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(out);
    o.start(t); o.stop(t + len + 0.02);
    return o;
  }

  /** Soft electric piano, slightly out of tune like worn tape. */
  private keys(midi: number, t: number, len: number, vol: number) {
    const drift = Math.sin(t * 0.9) * 7 + (Math.random() - 0.5) * 5;
    this.voice('sine', hz(midi), t, len, vol).detune.value = drift;
    this.voice('triangle', hz(midi), t, len * 0.7, vol * 0.4).detune.value = drift + 5;
    this.voice('sine', hz(midi + 24), t, 0.22, vol * 0.18).detune.value = drift;
  }

  private kick(t: number) {
    const o = this.voice('sine', 110, t, 0.26, 0.4);
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
  }

  private hit(t: number, freq: number, len: number, vol: number, out: AudioNode = this.tone) {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.noise;
    f.type = freq > 5000 ? 'highpass' : 'bandpass';
    f.frequency.value = freq > 5000 ? 2200 : freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random() * 0.7, len + 0.05);
  }

  play(name: Sound) {
    if (!this.ctx || !this.soundOn) return;
    const t = this.ctx.currentTime + 0.005, out = this.sfx;
    const notes = (list: number[], gap: number, len: number, type: OscillatorType = 'triangle') =>
      list.forEach((m, i) => this.voice(type, hz(m), t + i * gap, len, 0.4, out));
    switch (name) {
      case 'click': notes([79], 0, 0.08); break;
      case 'go': notes([67, 74], 0.09, 0.2); break;
      case 'tick': notes([88], 0, 0.05, 'sine'); break;
      case 'wrong': notes([50, 45], 0.1, 0.22); break;
      case 'found': notes([72, 76, 79, 84, 88], 0.085, 0.42); break;
      case 'lost': notes([64, 60, 57, 52], 0.17, 0.4); break;
      case 'balloons': notes([67, 71, 74, 78, 81], 0.12, 0.3, 'sine'); break;
      case 'band':
        for (let i = 0; i < 16; i++) this.hit(t + i * 0.14, 1700, 0.08, i % 4 === 0 ? 0.6 : 0.3, out);
        notes([72, 72, 76, 79, 76, 79, 84], 0.28, 0.24);
        break;
      case 'wave': for (let i = 0; i < 9; i++) this.hit(t + i * 0.13, 500 + 160 * Math.sin(i / 8 * Math.PI) * 3, 0.5, 0.12 + 0.3 * Math.sin((i + 1) / 10 * Math.PI), out); break;
      case 'train':
        for (const m of [63, 67, 70]) { this.voice('triangle', hz(m), t, 0.3, 0.22, out); this.voice('triangle', hz(m), t + 0.36, 0.6, 0.22, out); }
        for (let i = 0; i < 10; i++) this.hit(t + 0.5 + i * (0.12 + i * 0.012), 900, 0.07, 0.3, out);
        break;
      case 'chariots':
        for (let i = 0; i < 24; i++) this.hit(t + Math.floor(i / 3) * 0.3 + (i % 3) * 0.075, 700 + (i % 3) * 120, 0.06, 0.4, out);
        notes([60, 64, 67, 67], 0.16, 0.3);
        break;
      case 'blackout': notes([57, 50, 43], 0.12, 0.35, 'sine'); for (let i = 0; i < 14; i++) this.hit(t + 0.3 + i * 0.07, 1500 + Math.random() * 700, 0.3, 0.12, out); break;
      case 'confetti': this.hit(t, 1700, 0.12, 0.8, out); notes([72, 76, 79, 84], 0.07, 0.25); for (let i = 0; i < 12; i++) this.hit(t + 0.2 + i * 0.09, 2000 + Math.random() * 1200, 0.1, 0.12, out); break;
      case 'cheer': for (let i = 0; i < 18; i++) this.hit(t + i * 0.08, 900 + Math.random() * 900, 0.35, 0.16, out); notes([67, 71, 74, 79], 0.1, 0.4); break;
      case 'crash': for (let i = 0; i < 14; i++) this.hit(t + i * 0.055 + Math.random() * 0.03, 1400 + Math.random() * 2400, 0.09, 0.45 * (1 - i / 18), out); break;
      case 'rumble': for (let i = 0; i < 16; i++) this.hit(t + i * 0.13, 130 + Math.random() * 60, 0.3, 0.9, out); break;
      case 'chime': notes([79, 76, 72, 76], 0.24, 0.6, 'sine'); break;
      case 'boom': this.hit(t, 120, 0.8, 1.4, out); this.hit(t, 700, 0.25, 0.5, out); notes([36, 31], 0.06, 0.5, 'sine'); break;
      case 'moo': for (const [at, m] of [[0, 45], [0.55, 43], [1.2, 47]]) { const o = this.voice('sawtooth', hz(m), t + at, 0.6, 0.12, out); o.frequency.linearRampToValueAtTime(hz(m - 3), t + at + 0.55); } for (let i = 0; i < 18; i++) this.hit(t + i * 0.12, 260, 0.08, 0.5, out); break;
      case 'float': notes([60, 64, 67, 71, 74, 79, 83], 0.16, 0.7, 'sine'); break;
      case 'swing': notes([65, 68, 72, 70, 68, 72, 77], 0.15, 0.22); for (let i = 0; i < 8; i++) this.hit(t + i * 0.3 + (i % 2) * 0.06, 7000, 0.05, 0.4, out); break;
      case 'arcade': notes([72, 84, 79, 91, 76, 88, 84, 96], 0.07, 0.08); break;
      case 'birds': for (let i = 0; i < 12; i++) this.hit(t + i * 0.09, 1200 + Math.random() * 900, 0.07, 0.3, out); break;
    }
  }
}
