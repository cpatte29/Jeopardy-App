class SoundManager {
  private audioContext: AudioContext | null = null;

  private getContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }
    return this.audioContext;
  }

  private playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume = 0.3) {
    const ctx = this.getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  }

  buzz() {
    this.playTone(800, 0.15, 'square', 0.2);
    setTimeout(() => this.playTone(1000, 0.15, 'square', 0.2), 100);
  }

  correct() {
    this.playTone(523, 0.15, 'sine', 0.3);
    setTimeout(() => this.playTone(659, 0.15, 'sine', 0.3), 150);
    setTimeout(() => this.playTone(784, 0.3, 'sine', 0.3), 300);
  }

  incorrect() {
    this.playTone(300, 0.3, 'sawtooth', 0.2);
    setTimeout(() => this.playTone(250, 0.5, 'sawtooth', 0.2), 300);
  }

  dailyDouble() {
    [523, 659, 784, 1047].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.2, 'sine', 0.3), i * 150);
    });
  }

  timerWarning() {
    this.playTone(440, 0.1, 'square', 0.15);
  }

  finalJeopardy() {
    const melody = [392, 392, 392, 392, 349, 392, 440];
    melody.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.4, 'sine', 0.25), i * 450);
    });
  }

  gameOver() {
    [784, 659, 523, 392].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.4, 'sine', 0.3), i * 300);
    });
  }

  victory() {
    [523, 659, 784, 1047, 784, 1047].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.25, 'sine', 0.3), i * 200);
    });
  }
}

export const sounds = new SoundManager();
