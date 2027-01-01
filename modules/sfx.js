// modules/sfx.js

import { audio, play_sound } from "./app.js";
import { gain_from_digits  } from "./helpers.js";
import { get, set          } from "./state.js";

get("bop_gain", "1000");
get("thud_gain", "1000");

export function play_bop() {
  const gain = gain_from_digits(get("bop_gain"));
  play_sound(bop_buffer, gain); 
}

export function play_thud() {
  const gain = gain_from_digits(get("thud_gain"));
  play_sound(thud_buffer, gain); 
}

function bop() {
  play_bop(gain_from_digits(get("bop_gain")));
}

function thud() {
  play_thud(gain_from_digits(get("thud_gain")));
}

const bop_buffer = ((audioCtx) => {
  const duration = 0.095; // 95ms keeps it snappy and buoyant
  const sampleRate = audioCtx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const buffer = audioCtx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let phase = 0;
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const progress = i / length;
    // 1. Upward bubble sweep: rises smoothly from 340Hz up to ~780Hz
    // Using progress^1.6 makes the pitch bend accelerate right at the "pop"
    const freq = 340 + 440 * Math.pow(progress, 1.6);
    phase += (2 * Math.PI * freq) / sampleRate;
    // 2. Round, buoyant envelope: gentle 6ms swell and a crisp tail release
    const attack = Math.min(1, t / 0.006);
    const release = Math.pow(1 - progress, 1.4);
    const envelope = attack * release;
    // Pure sine wave keeps the bubble tone glassy and bright without harsh grit
    data[i] = Math.sin(phase) * envelope * 0.85;
  }
  return buffer;
})(audio);

const thud_buffer = ((audioCtx) => {
    const duration = 0.28; // seconds
    const sampleRate = audio.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = audio.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // Pitch sweep parameters (Hz) for the low-end body
    const startFreq = 135;
    const endFreq = 32;
    let phase = 0;
    // Simple one-pole low-pass filter state for the impact transient
    let filteredNoise = 0;
    const filterAlpha = 0.18;
    for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        // 1. Low-end body: Exponential pitch drop
        const currentFreq = endFreq + (startFreq - endFreq) * Math.exp(-t * 32);
        phase += (2 * Math.PI * currentFreq) / sampleRate;
        // Quick 3ms fade-in to prevent an initial click, followed by exponential decay
        const attack = Math.min(1, t / 0.003);
        const bodyEnv = attack * Math.exp(-t * 14);
        const body = Math.sin(phase) * bodyEnv;
        // 2. Impact transient: Very brief muffled noise burst
        const whiteNoise = Math.random() * 2 - 1;
        filteredNoise += filterAlpha * (whiteNoise - filteredNoise);
        const impactEnv = Math.exp(-t * 75);
        const impact = filteredNoise * impactEnv * 0.45;
        // Combine and apply subtle soft-clipping for extra weight
        const sample = (body + impact) * 1.15;
        data[i] = Math.tanh(sample);
    }
    return buffer;
})(audio);
