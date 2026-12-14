export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.musicTimer = null;
    this.stepTimer = 0;
    this.noteIdx = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this._startMusicLoop();
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.init();
    return this.enabled;
  }

  _playTone(freq, duration, type = 'sine', gainVal = 0.06, delay = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  _startMusicLoop() {
    if (this.musicTimer) return;
    // Gentle slice-of-life anime chord & melody notes (C Maj7 - F Maj7 - Am7 - G6)
    const melody = [523.25, 659.25, 783.99, 987.77, 698.46, 880.0, 783.99, 659.25];
    const bass = [261.63, 261.63, 174.61, 174.61, 220.0, 220.0, 196.0, 196.0];

    this.musicTimer = setInterval(() => {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const i = this.noteIdx % melody.length;
      this._playTone(melody[i], 1.15, 'triangle', 0.028);
      if (i % 2 === 0) {
        this._playTone(bass[i], 1.8, 'sine', 0.032);
      }
      this.noteIdx++;
    }, 850);
  }

  playFootstep(running = false) {
    if (!this.ctx || !this.enabled) return;
    this._playTone(running ? 150 : 120, 0.07, 'triangle', 0.035);
  }

  playClick() {
    this.init();
    this._playTone(720, 0.09, 'sine', 0.04);
  }

  playChime() {
    this.init();
    this._playTone(659.25, 0.35, 'sine', 0.05, 0);
    this._playTone(880.0, 0.5, 'sine', 0.05, 0.12);
  }

  updateFootsteps(dt, isMoving, isRunning) {
    if (!isMoving) {
      this.stepTimer = 0;
      return;
    }
    this.stepTimer -= dt;
    if (this.stepTimer <= 0) {
      this.playFootstep(isRunning);
      this.stepTimer = isRunning ? 0.28 : 0.44;
    }
  }
}
