export function ping(ctx: AudioContext) {
  const tone = ctx.createOscillator(),
    gain = ctx.createGain();
  const t = ctx.currentTime;
  tone.type = "sine";
  tone.frequency.setValueAtTime(660, t);
  tone.frequency.setValueAtTime(880, t + 0.12);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  tone.connect(gain).connect(ctx.destination);
  tone.start(t);
  tone.stop(t + 0.32);
  tone.onended = () => {
    tone.disconnect();
    gain.disconnect();
  };
}
