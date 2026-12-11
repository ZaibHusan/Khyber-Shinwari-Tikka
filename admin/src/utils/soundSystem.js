import successSoundUrl from '../assets/sounds/arcade-success.wav';

// Complete A-to-Z Admin Sound System (Web Audio API + Browser Speech Synthesis)
// Generated success audio is bundled locally; other effects use Web Audio synthesis.

const STORAGE_KEY = 'kst_admin_sound_prefs_v1';

export const SOUND_EVENT_META = [
  {
    key: 'newWebOrder',
    label: 'New Website Order',
    description: 'Plays when a customer places a new online order',
    defaultVoice: 'New online order',
    styles: [
      { id: 'bell', label: 'Signature Doorbell' },
      { id: 'chime', label: 'Crystal Cascade' },
      { id: 'urgent', label: 'Attention Pulse' },
    ],
  },
  {
    key: 'localAddItem',
    label: 'Local: Add Dish / Item',
    description: 'Plays when tapping a dish or adding a custom item',
    defaultVoice: '',
    styles: [
      { id: 'pop', label: 'Tactile Click' },
      { id: 'tick', label: 'Mechanical Snap' },
      { id: 'blip', label: 'Arcade Click' },
    ],
  },
  {
    key: 'localQtyChange',
    label: 'Local: Quantity + / - & Remove',
    description: 'Plays when increasing, decreasing, or removing an item',
    defaultVoice: '',
    styles: [
      { id: 'tick', label: 'Precision Click' },
      { id: 'pop', label: 'Tactile Click' },
      { id: 'drop', label: 'Release Click' },
    ],
  },
  {
    key: 'localOrderPlaced',
    label: 'Local: Order Placed / Updated',
    description: 'Plays when a counter/table order is saved',
    defaultVoice: 'Order placed',
    styles: [
      { id: 'success', label: 'Arcade Victory' },
      { id: 'bell', label: 'Signature Ding' },
    ],
  },
  {
    key: 'localPaymentConfirmed',
    label: 'Local: Payment Confirmed',
    description: 'Plays when collecting payment & freeing a table',
    defaultVoice: 'Payment confirmed',
    styles: [
      { id: 'cash', label: 'Coin Sparkle' },
      { id: 'success', label: 'Arcade Victory' },
    ],
  },
];

export const DEFAULT_SOUND_PREFS = {
  masterEnabled: true,
  voiceEnabled: true,
  volume: 1.0,
  events: {
    newWebOrder: { enabled: true, style: 'urgent' },
    localAddItem: { enabled: true, style: 'pop' },
    localQtyChange: { enabled: true, style: 'tick' },
    localOrderPlaced: { enabled: true, style: 'success' },
    localPaymentConfirmed: { enabled: true, style: 'cash' },
  },
};

export function getSoundPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SOUND_PREFS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SOUND_PREFS,
      ...parsed,
      events: {
        ...DEFAULT_SOUND_PREFS.events,
        ...(parsed.events || {}),
      },
    };
  } catch {
    return DEFAULT_SOUND_PREFS;
  }
}

export function saveSoundPrefs(nextPrefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPrefs));
  } catch {
    // ignore storage errors
  }
  return nextPrefs;
}

let audioCtx = null;
let soundOutput = null;
let lastTapAt = 0;
let clickBuffer = null;
let voiceTimer = null;
const successBuffers = new WeakMap();

function loadSuccessSound(ctx) {
  if (!successBuffers.has(ctx)) {
    const loading = fetch(successSoundUrl)
      .then((response) => {
        if (!response.ok) throw new Error('Success sound unavailable');
        return response.arrayBuffer();
      })
      .then((bytes) => ctx.decodeAudioData(bytes))
      .catch(() => { successBuffers.delete(ctx); return null; });
    successBuffers.set(ctx, loading);
  }
  return successBuffers.get(ctx);
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new Ctx();
    clickBuffer = null;
    // Loudness maximizer + clean limiter so counter alerts cut through a noisy restaurant.
    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.value = -4;
    compressor.knee.value = 8;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.002;
    compressor.release.value = 0.12;
    soundOutput = audioCtx.createGain();
    soundOutput.gain.value = 2.6;
    soundOutput.connect(compressor);
    compressor.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio() {
  const ctx = getAudioContext();
  if (ctx) void loadSuccessSound(ctx);
}

function playTone(ctx, { freq = 520, endFreq = null, duration = 0.08, type = 'sine', gain = 0.2, delay = 0, attack = 0.004 }) {
  if (gain <= 0) return;
  const start = ctx.currentTime + 0.01 + delay;
  // Each sound is tuned explicitly, with a bright attack and a warmer body.
  const pitch = 1;
  const frequencyLimit = Math.min(6500, ctx.sampleRate * 0.45);
  const brightFreq = Math.min(freq * pitch, frequencyLimit);
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(brightFreq, start);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.min(endFreq * pitch, frequencyLimit), start + duration);
  }

  amp.gain.setValueAtTime(0, start);
  amp.gain.linearRampToValueAtTime(gain, start + attack);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.000001, gain * 0.001), start + duration);
  amp.gain.linearRampToValueAtTime(0, start + duration + 0.015);

  osc.connect(amp);
  amp.connect(soundOutput);

  // A quiet, faster-decaying overtone gives sustained notes a glassy bell finish.
  if (!endFreq && duration >= 0.11) {
    const overtone = ctx.createOscillator();
    const shimmer = ctx.createGain();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(Math.min(brightFreq * 2.01, frequencyLimit), start);
    shimmer.gain.setValueAtTime(0, start);
    shimmer.gain.linearRampToValueAtTime(gain * 0.12, start + 0.004);
    shimmer.gain.exponentialRampToValueAtTime(Math.max(0.000001, gain * 0.0001), start + duration * 0.65);
    shimmer.gain.linearRampToValueAtTime(0, start + duration);
    overtone.connect(shimmer);
    shimmer.connect(soundOutput);
    overtone.onended = () => { overtone.disconnect(); shimmer.disconnect(); };
    overtone.start(start);
    overtone.stop(start + duration + 0.02);
  }

  osc.onended = () => { osc.disconnect(); amp.disconnect(); };
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

const FEMALE_VOICE_HINTS = [
  'zira',
  'aria',
  'jenny',
  'eva',
  'emma',
  'samantha',
  'victoria',
  'karen',
  'moira',
  'tessa',
  'female',
  'google uk english female',
  'google us english',
];

function pickFemaleVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (voices.length === 0) return null;

  const englishVoices = voices.filter((v) => /^en/i.test(v.lang));
  const pool = englishVoices.length > 0 ? englishVoices : voices;

  for (const hint of FEMALE_VOICE_HINTS) {
    const match = pool.find((v) => v.name.toLowerCase().includes(hint));
    if (match) return match;
  }
  return pool[0];
}

// Warm up voices list in Chrome/Edge
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
}

function speakText(text, volume = 0.8) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const femaleVoice = pickFemaleVoice();
    if (femaleVoice) {
      utter.voice = femaleVoice;
    }
    utter.rate = 1.03;
    utter.pitch = 1.12;
    utter.volume = Math.min(1, Math.max(0, volume));
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors
  }
}

// A tiny filtered noise burst supplies the physical snap of a button switch.
function playClick(ctx, volume, { delay = 0, frequency = 2600, body = 620 } = {}) {
  if (volume <= 0) return;
  if (!clickBuffer) {
    clickBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.035), ctx.sampleRate);
    const samples = clickBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
  }
  const start = ctx.currentTime + 0.01 + delay;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  source.buffer = clickBuffer;
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = 0.7;
  amp.gain.setValueAtTime(0, start);
  amp.gain.linearRampToValueAtTime(0.65 * volume, start + 0.0015);
  amp.gain.exponentialRampToValueAtTime(0.00001, start + 0.028);
  amp.gain.linearRampToValueAtTime(0, start + 0.032);
  source.connect(filter);
  filter.connect(amp);
  amp.connect(soundOutput);
  source.onended = () => { source.disconnect(); filter.disconnect(); amp.disconnect(); };
  source.start(start);
  source.stop(start + 0.035);
  playTone(ctx, { freq: body, endFreq: body * 0.48, duration: 0.045,
    gain: 0.38 * volume, delay, attack: 0.002 });
}

// Existing style IDs remain valid for saved preferences; every recipe is new.
function playSynthesizedStyle(ctx, style, volume, isRemove = false) {
  const v = Math.min(1, Math.max(0, volume));
  const note = (freq, delay, duration, gain = 0.32, type = 'sine') =>
    playTone(ctx, { freq, delay, duration, gain: gain * v, type });
  const click = (options = {}, strength = 1) => playClick(ctx, v * strength, options);

  switch (style) {
    case 'pop':
      click({ body: isRemove ? 420 : 880, frequency: 3400 }, 1.1);
      playTone(ctx, { freq: isRemove ? 180 : 240, endFreq: 70, duration: 0.08, type: 'triangle', gain: 0.55 * v });
      playTone(ctx, { freq: isRemove ? 1100 : 1850, endFreq: isRemove ? 650 : 1150,
        duration: 0.075, gain: 0.42 * v, delay: 0.006, attack: 0.002 });
      return 0.1;
    case 'tick':
      click({ body: isRemove ? 480 : 960, frequency: isRemove ? 2400 : 4000 }, 1.1);
      playTone(ctx, { freq: isRemove ? 210 : 320, endFreq: 95, duration: 0.055, type: 'triangle', gain: 0.45 * v });
      return 0.09;
    case 'blip':
      click({ body: 760, frequency: 3600 }, 0.95);
      note(1318.51, 0.006, 0.07, 0.48, 'triangle');
      note(1975.53, 0.045, 0.1, 0.42);
      return 0.18;
    case 'drop':
      click({ body: 520, frequency: 2200 }, 1.0);
      playTone(ctx, { freq: 1480, endFreq: 380, duration: 0.11, gain: 0.52 * v });
      return 0.14;
    case 'bell':
      click({ body: 660 }, 0.8);
      playTone(ctx, { freq: 160, endFreq: 55, duration: 0.14, type: 'sine', gain: 0.5 * v });
      note(1318.51, 0, 0.36, 0.62, 'triangle');
      note(659.25, 0, 0.25, 0.35);
      note(1760, 0.15, 0.52, 0.65, 'triangle');
      note(2217.46, 0.15, 0.38, 0.32);
      note(880, 0.15, 0.32, 0.35);
      return 0.72;
    case 'chime':
      playTone(ctx, { freq: 180, endFreq: 60, duration: 0.15, type: 'sine', gain: 0.48 * v });
      [1046.5, 1567.98, 2093, 2637.02].forEach((freq, i) => {
        note(freq, i * 0.08, 0.35, 0.55 - i * 0.04, 'triangle');
        note(freq / 2, i * 0.08, 0.24, 0.28);
      });
      return 0.66;
    case 'urgent':
      [0, 0.16, 0.32].forEach((delay, i) => {
        click({ delay, body: 820, frequency: 3400 }, 0.9);
        playTone(ctx, { freq: 190, endFreq: 65, duration: 0.1, type: 'sine', gain: 0.5 * v, delay });
        note(i === 2 ? 2093 : 1567.98, delay, 0.15, 0.68, 'sawtooth');
        note(i === 2 ? 1046.5 : 783.99, delay, 0.14, 0.42, 'triangle');
      });
      return 0.56;
    case 'success':
      click({ body: 780 }, 0.85);
      playTone(ctx, { freq: 165, endFreq: 52, duration: 0.16, type: 'sine', gain: 0.55 * v });
      [783.99, 1046.5, 1318.51].forEach((freq, i) => note(freq, i * 0.07, 0.22, 0.55, 'triangle'));
      [1046.5, 1318.51, 1567.98, 2093].forEach((freq, i) =>
        note(freq, 0.22, 0.45, i === 3 ? 0.28 : 0.42));
      return 0.72;
    case 'cash':
      click({ body: 950, frequency: 4400 }, 1.1);
      click({ delay: 0.05, body: 1250, frequency: 4800 }, 0.9);
      playTone(ctx, { freq: 180, endFreq: 55, duration: 0.15, type: 'sine', gain: 0.55 * v });
      note(2093, 0.06, 0.18, 0.6, 'triangle');
      note(2637.02, 0.13, 0.42, 0.62, 'triangle');
      note(1318.51, 0.13, 0.32, 0.45);
      note(3135.96, 0.2, 0.34, 0.35);
      return 0.6;
    default:
      click({}, 1.1);
      return 0.09;
  }
}

export async function playSoundEvent(eventKey, { isRemove = false, voiceOverride = null, force = false } = {}) {
  const prefs = getSoundPrefs();
  if (!force && !prefs.masterEnabled) return;
  const volume = Number.isFinite(prefs.volume) ? Math.min(1, Math.max(0, prefs.volume)) : 0.75;
  if (volume === 0) return;

  const eventCfg = prefs.events?.[eventKey];
  if (!force && (!eventCfg || !eventCfg.enabled)) return;

  // Throttle rapid tap sounds so fast multi-taps never distort
  if (!force && (eventKey === 'localAddItem' || eventKey === 'localQtyChange')) {
    const now = Date.now();
    if (now - lastTapAt < 45) return;
    lastTapAt = now;
  }

  const ctx = getAudioContext();
  const style = eventCfg?.style || 'pop';
  let soundDuration = 0;
  const buffer = ctx && style === 'success' ? await loadSuccessSound(ctx) : null;
  // Loading may finish after the user changes their sound preferences.
  const currentPrefs = getSoundPrefs();
  if (!force && (!currentPrefs.masterEnabled || !currentPrefs.events?.[eventKey]?.enabled)) return;
  const currentVolume = Number.isFinite(currentPrefs.volume)
    ? Math.min(1, Math.max(0, currentPrefs.volume)) : volume;
  if (currentVolume === 0) return;
  if (buffer && ctx.state !== 'closed') {
    const source = ctx.createBufferSource();
    const amp = ctx.createGain();
    source.buffer = buffer;
    amp.gain.value = currentVolume * 0.8;
    source.connect(amp);
    amp.connect(soundOutput);
    source.onended = () => { source.disconnect(); amp.disconnect(); };
    source.start();
    soundDuration = buffer.duration;
  } else if (ctx && ctx.state !== 'closed') {
    soundDuration = playSynthesizedStyle(ctx, style, currentVolume, isRemove);
  }

  const meta = SOUND_EVENT_META.find((m) => m.key === eventKey);
  const phrase = voiceOverride !== null ? voiceOverride : meta?.defaultVoice || '';
  if (phrase && (force || prefs.voiceEnabled)) {
    // Let the complete sound finish before the announcement; previews replace pending speech.
    clearTimeout(voiceTimer);
    voiceTimer = setTimeout(() => {
      const current = getSoundPrefs();
      if (force || (current.masterEnabled && current.voiceEnabled)) {
        speakText(phrase, volume);
      }
    }, soundDuration * 1000 + 60);
  }
}
