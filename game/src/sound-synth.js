// All sound is synthesized with WebAudio: card snaps, bond chimes,
// clash crashes, and win or loss flourishes. No audio files.
let audioContext = null;
let muted = false;
export function setMuted(value) { muted = Boolean(value); }
export function isMuted() { return muted; }
function ensureContext() {
if (!audioContext) {
const AudioCtor = window.AudioContext || window.webkitAudioContext;
if (!AudioCtor) return null;
audioContext = new AudioCtor();
}
if (audioContext.state === "suspended") audioContext.resume();
return audioContext;
}
function tone(frequency, startDelay, duration, type, volume) {
if (muted) return;
const ctx = ensureContext();
if (!ctx) return;
const oscillator = ctx.createOscillator();
const gain = ctx.createGain();
const start = ctx.currentTime + startDelay;
oscillator.type = type;
oscillator.frequency.setValueAtTime(frequency, start);
gain.gain.setValueAtTime(volume, start);
gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
oscillator.connect(gain).connect(ctx.destination);
oscillator.start(start);
oscillator.stop(start + duration + 0.02);
}
function noiseBurst(startDelay, duration, volume) {
const ctx = ensureContext();
if (!ctx) return;
const frames = Math.floor(ctx.sampleRate * duration);
const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
const data = buffer.getChannelData(0);
for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
const source = ctx.createBufferSource();
source.buffer = buffer;
const gain = ctx.createGain();
gain.gain.value = volume;
const filter = ctx.createBiquadFilter();
filter.type = "highpass";
filter.frequency.value = 900;
source.connect(filter).connect(gain).connect(ctx.destination);
source.start(ctx.currentTime + startDelay);
}
export const sounds = {
deal() { noiseBurst(0, 0.09, 0.10); tone(520, 0, 0.08, "triangle", 0.05); },
select() { tone(760, 0, 0.07, "sine", 0.07); },
play() { noiseBurst(0, 0.12, 0.16); tone(330, 0, 0.14, "triangle", 0.12); tone(495, 0.05, 0.12, "triangle", 0.08); },
rivalPlay() { noiseBurst(0, 0.12, 0.13); tone(262, 0, 0.15, "triangle", 0.11); },
bond() { [659, 880, 1319].forEach((f, i) => tone(f, i * 0.07, 0.34, "sine", 0.11)); },
clash() { noiseBurst(0, 0.32, 0.24); tone(140, 0, 0.3, "sawtooth", 0.10); tone(98, 0.04, 0.36, "square", 0.06); },
bannerBreak() { [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.4, "triangle", 0.13)); },
hurt() { tone(196, 0, 0.28, "sawtooth", 0.09); tone(147, 0.1, 0.34, "sawtooth", 0.08); },
win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.55, "triangle", 0.14)); },
loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.5, "triangle", 0.12)); },
};
