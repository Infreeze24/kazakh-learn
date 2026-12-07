// Звуки интерфейса. Создаются программно через Web Audio API —
// встроенный в браузер синтезатор, аудиофайлы не нужны.

let ctx: AudioContext | null = null;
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
  out.connect(ac.destination);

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
  breath.connect(filter).connect(breathGain).connect(ac.destination);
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
  click.connect(filter).connect(gain).connect(ac.destination);
  click.start(now, Math.random() * 0.3);
  click.stop(now + 0.04);

  // Глухой удар клавиши о корпус
  const thump = ac.createOscillator();
  const thumpGain = ac.createGain();
  thump.frequency.setValueAtTime(heavy ? 110 : 170, now);
  thump.frequency.exponentialRampToValueAtTime(60, now + 0.05);
  thumpGain.gain.setValueAtTime(0.1, now);
  thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
  thump.connect(thumpGain).connect(ac.destination);
  thump.start(now);
  thump.stop(now + 0.07);
}
