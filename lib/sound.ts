// Звуки интерфейса. Создаются программно через Web Audio API —
// встроенный в браузер синтезатор, аудиофайлы не нужны.

import { getSetting } from "./settings";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;

function audio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    // Браузер включает звук только после первого нажатия пользователя
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Общий регулятор громкости: все звуки сайта проходят через него. */
function speaker(ac: AudioContext): GainNode {
  if (!master) {
    master = ac.createGain();
    master.connect(ac.destination);
  }
  // Ухо слышит громкость не по прямой: в квадрате ползунок ощущается ровнее
  const level = Number(getSetting("volume")) / 100;
  master.gain.value = Number.isFinite(level) ? level * level : 1;
  return master;
}

function noiseBuffer(ac: AudioContext): AudioBuffer {
  if (!noise) {
    noise = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noise;
}

// До-мажорная пентатоника по возрастанию: до, ре, ми, соль, ля и дальше вверх
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
const LOW_NOTE = 392; // соль пониже — для обычных кнопок

/** Нота флейты. index — номер ноты по возрастанию; меньше 0 — низкая нота. */
export function playFlute(index: number): void {
  const ac = audio();
  if (!ac) return;
  const freq = index < 0 ? LOW_NOTE : SCALE[index % SCALE.length];
  const now = ac.currentTime;
  const length = index < 0 ? 0.28 : 0.5;

  // Огибающая: мягкое начало и плавное затухание, как у выдоха
  const out = ac.createGain();
  out.gain.setValueAtTime(0, now);
  out.gain.linearRampToValueAtTime(0.16, now + 0.05);
  out.gain.setValueAtTime(0.16, now + length * 0.45);
  out.gain.exponentialRampToValueAtTime(0.0001, now + length);
  out.connect(speaker(ac));

  // Основной тон и два тихих обертона дают «флейтовый» тембр
  const partials: [OscillatorType, number, number][] = [
    ["sine", 1, 1],
    ["triangle", 1, 0.25],
    ["sine", 2, 0.12],
  ];

  // Вибрато: лёгкое дрожание высоты
  const vibrato = ac.createOscillator();
  const vibratoDepth = ac.createGain();
  vibrato.frequency.value = 5.5;
  vibratoDepth.gain.setValueAtTime(0, now);
  vibratoDepth.gain.linearRampToValueAtTime(freq * 0.006, now + 0.2);
  vibrato.connect(vibratoDepth);
  vibrato.start(now);
  vibrato.stop(now + length);

  for (const [type, multiple, level] of partials) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq * multiple;
    gain.gain.value = level;
    vibratoDepth.connect(osc.frequency);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + length);
  }

  // Шум дыхания в начале ноты
  const breath = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const breathGain = ac.createGain();
  breath.buffer = noiseBuffer(ac);
  filter.type = "bandpass";
  filter.frequency.value = freq * 2;
  filter.Q.value = 1.2;
  breathGain.gain.setValueAtTime(0.05, now);
  breathGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  breath.connect(filter).connect(breathGain).connect(speaker(ac));
  breath.start(now);
  breath.stop(now + 0.15);
}

/** Щелчок клавиши. heavy — более низкий звук для пробела и Enter. */
export function playClick(heavy = false): void {
  const ac = audio();
  if (!ac) return;
  const now = ac.currentTime;

  // Короткий отфильтрованный шум — «клац»
  const click = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  click.buffer = noiseBuffer(ac);
  filter.type = "bandpass";
  filter.frequency.value = (heavy ? 1300 : 2400) + Math.random() * 500;
  filter.Q.value = 2.5;
  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
  click.connect(filter).connect(gain).connect(speaker(ac));
  click.start(now, Math.random() * 0.3);
  click.stop(now + 0.04);

  // Глухой удар клавиши о корпус
  const thump = ac.createOscillator();
  const thumpGain = ac.createGain();
  thump.frequency.setValueAtTime(heavy ? 110 : 170, now);
  thump.frequency.exponentialRampToValueAtTime(60, now + 0.05);
  thumpGain.gain.setValueAtTime(0.1, now);
  thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
  thump.connect(thumpGain).connect(speaker(ac));
  thump.start(now);
  thump.stop(now + 0.07);
}

/** Колокольчик: звонкий удар, который долго затухает. */
function bell(ac: AudioContext, freq: number, at: number, level: number, length: number) {
  for (const [multiple, share] of [[1, 1], [2, 0.35], [3.01, 0.12]]) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.frequency.value = freq * multiple;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level * share, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length / multiple);
    osc.connect(gain).connect(speaker(ac));
    osc.start(at);
    osc.stop(at + length);
  }
}

// Пауза, чтобы звук ответа не слился со звуком нажатия на кнопку
const AFTER_CLICK = 0.12;

/** Верный ответ: два колокольчика вверх. streak — сколько верных подряд, с каждым звук выше. */
export function playRight(streak: number): void {
  const ac = audio();
  if (!ac) return;
  const at = ac.currentTime + AFTER_CLICK;
  const step = Math.min(streak, SCALE.length - 3);
  bell(ac, SCALE[step], at, 0.2, 0.5);
  bell(ac, SCALE[step + 2], at + 0.11, 0.22, 0.9);
}

/** Неверный ответ: две мягкие низкие ноты вниз. */
export function playWrong(): void {
  const ac = audio();
  if (!ac) return;
  [233.08, 174.61].forEach((freq, i) => {
    const at = ac.currentTime + AFTER_CLICK + i * 0.16;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.2, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    osc.connect(gain).connect(speaker(ac));
    osc.start(at);
    osc.stop(at + 0.32);
  });
}

/** Тест без единой ошибки: короткая мелодия вверх. */
export function playVictory(): void {
  const ac = audio();
  if (!ac) return;
  [0, 2, 3, 5].forEach((note, i) =>
    bell(ac, SCALE[note], ac.currentTime + AFTER_CLICK + i * 0.13, 0.2, i === 3 ? 1.5 : 0.6),
  );
}

// ───── Ксилофон, ручка, камешек ─────

/** Короткий тон с быстрой атакой и затуханием. */
function strike(ac: AudioContext, type: OscillatorType, freq: number, level: number, length: number, at = ac.currentTime) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(speaker(ac));
  osc.start(at);
  osc.stop(at + length + 0.02);
}

const noteFreq = (index: number) => (index < 0 ? LOW_NOTE : SCALE[index % SCALE.length]);

/** Ксилофон: деревянная пластинка — чистый тон, высокий призвук и стук палочки. */
export function playXylophone(index: number): void {
  const ac = audio();
  if (!ac) return;
  const freq = noteFreq(index);
  strike(ac, "sine", freq, 0.35, 0.35);
  strike(ac, "sine", freq * 3.93, 0.08, 0.08); // у пластинки обертон не кратный, отсюда «дерево»
  const knock = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  knock.buffer = noiseBuffer(ac);
  filter.type = "bandpass";
  filter.frequency.value = freq * 2;
  filter.Q.value = 3;
  gain.gain.setValueAtTime(0.05, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.02);
  knock.connect(filter).connect(gain).connect(speaker(ac));
  knock.start();
  knock.stop(ac.currentTime + 0.03);
}

/** Ручка по бумаге: мягкий шорох росчерка. Чем дальше ссылка, тем выше росчерк. */
export function playPen(index: number): void {
  const ac = audio();
  if (!ac) return;
  const now = ac.currentTime;
  const length = 0.16 + Math.random() * 0.05;
  const scratch = ac.createBufferSource();
  const band = ac.createBiquadFilter();
  const soft = ac.createBiquadFilter();
  const gain = ac.createGain();
  scratch.buffer = noiseBuffer(ac);
  // Шум в средних частотах, без резкого «пш»: верх срезаем
  band.type = "bandpass";
  band.Q.value = 0.9;
  const from = 700 + (index < 0 ? 0 : (index % SCALE.length) * 90);
  band.frequency.setValueAtTime(from, now);
  band.frequency.exponentialRampToValueAtTime(from * 1.6, now + length);
  soft.type = "lowpass";
  soft.frequency.value = 2400;
  // Плавно нарастает и плавно уходит — как нажим ручки
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.11, now + length * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  scratch.connect(band).connect(soft).connect(gain).connect(speaker(ac));
  scratch.start(now, Math.random() * 0.3);
  scratch.stop(now + length + 0.02);
}

/** Один удар камешка: короткий щелчок шума «звенит» на нескольких высоких частотах и сразу глохнет. */
function knock(ac: AudioContext, pitch: number, at: number, level: number) {
  const hit = ac.createBufferSource();
  const hitGain = ac.createGain();
  hit.buffer = noiseBuffer(ac);
  hitGain.gain.setValueAtTime(level, at);
  hitGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.012);
  hit.connect(hitGain);
  // Камень звучит не одной нотой, а несколькими «неровными» призвуками
  for (const [multiple, share] of [[1, 1], [1.73, 0.6], [2.62, 0.35]]) {
    const ring = ac.createBiquadFilter();
    const gain = ac.createGain();
    ring.type = "bandpass";
    ring.frequency.value = pitch * multiple;
    ring.Q.value = 18;
    gain.gain.value = share * 4;
    hitGain.connect(ring).connect(gain).connect(speaker(ac));
  }
  hit.start(at, Math.random() * 0.4);
  hit.stop(at + 0.03);
}

/** Камешек: стук о камень и маленький отскок. Чем дальше ссылка, тем звонче. */
export function playPebble(index: number): void {
  const ac = audio();
  if (!ac) return;
  const pitch = (index < 0 ? 1500 : 1700 + (index % SCALE.length) * 140) * (0.97 + Math.random() * 0.06);
  const now = ac.currentTime;
  knock(ac, pitch, now, 0.5);
  knock(ac, pitch * 1.04, now + 0.07 + Math.random() * 0.02, 0.18); // отскок
}

/** Звук нажатия по выбранной настройке. note — номер ноты, меньше 0 — обычная кнопка. */
export function playTap(mode: string, note: number, heavy = false): void {
  if (mode === "flute") playFlute(note);
  if (mode === "xylophone") playXylophone(note);
  if (mode === "pebble") playPebble(note);
  if (mode === "pen") playPen(note);
  if (mode === "keys") playClick(heavy);
}
