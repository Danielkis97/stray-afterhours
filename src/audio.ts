export class Sound {
  private ctx: AudioContext | null = null;
  enabled = true;
  unlock() {
    try {
      this.ctx ??= new AudioContext();
      void this.ctx.resume().catch(() => {});
    } catch {
      /* Audio is optional; the run can always continue silently. */
    }
  }
  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.unlock();
    return this.enabled;
  }
  play(kind: "shot" | "hit" | "dash" | "pickup" | "upgrade" | "nova" | "end") {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
    const c = this.ctx,
      osc = c.createOscillator(),
      gain = c.createGain(),
      t = c.currentTime;
    const tones = {
      shot: [510, 190, 0.045, 0.018],
      hit: [130, 40, 0.09, 0.065],
      dash: [110, 700, 0.13, 0.035],
      pickup: [880, 1180, 0.07, 0.025],
      upgrade: [392, 784, 0.3, 0.075],
      nova: [90, 28, 0.4, 0.12],
      end: [330, 82, 0.6, 0.08],
    };
    const [a, b, duration, volume] = tones[kind];
    osc.type = kind === "pickup" || kind === "upgrade" ? "sine" : "triangle";
    osc.frequency.setValueAtTime(a, t);
    osc.frequency.exponentialRampToValueAtTime(b, t + duration);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + duration);
  }
}
