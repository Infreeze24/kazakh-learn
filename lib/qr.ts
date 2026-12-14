// QR-код без сторонних библиотек: байтовый режим, уровень коррекции L, версии 1–10
// (до 271 знака — для ссылки приложению-аутентификатору хватает с запасом).

// Для версий 1–10 (нулевая не используется)
const EC_PER_BLOCK = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18];
const BLOCKS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4];
const ALIGN = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
/** Сколько всего байтов (данные + коррекция) помещается в версию. */
const CODEWORDS = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];

const dataSize = (v: number) => CODEWORDS[v] - EC_PER_BLOCK[v] * BLOCKS[v];
const bit = (value: number, i: number) => ((value >>> i) & 1) !== 0;

/** Умножение в поле Галуа GF(2^8) — на нём построена коррекция ошибок. */
function mul(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function correction(data: number[], degree: number): number[] {
  const divisor = Array<number>(degree).fill(0);
  divisor[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      divisor[j] = mul(divisor[j], root);
      if (j + 1 < degree) divisor[j] ^= divisor[j + 1];
    }
    root = mul(root, 2);
  }
  const rest = Array<number>(degree).fill(0);
  for (const byte of data) {
    const factor = byte ^ rest.shift()!;
    rest.push(0);
    divisor.forEach((d, i) => (rest[i] ^= mul(d, factor)));
  }
  return rest;
}

/** Данные с коррекцией, перемешанные по блокам. */
function codewords(bytes: Uint8Array, v: number): number[] {
  const bits: number[] = [];
  const put = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  put(4, 4); // байтовый режим
  put(bytes.length, v < 10 ? 8 : 16);
  bytes.forEach((b) => put(b, 8));
  const capacity = dataSize(v) * 8;
  put(0, Math.min(4, capacity - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) put(pad, 8);

  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));

  const count = BLOCKS[v];
  const short = Math.floor(data.length / count);
  const longFrom = count - (data.length % count); // последние блоки на байт длиннее
  const blocks: number[][] = [];
  for (let i = 0, at = 0; i < count; i++) {
    const size = short + (i >= longFrom ? 1 : 0);
    blocks.push(data.slice(at, at + size));
    at += size;
  }
  const ec = blocks.map((block) => correction(block, EC_PER_BLOCK[v]));
  const out: number[] = [];
  for (let i = 0; i <= short; i++) blocks.forEach((b) => i < b.length && out.push(b[i]));
  for (let i = 0; i < EC_PER_BLOCK[v]; i++) ec.forEach((b) => out.push(b[i]));
  return out;
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** Чем меньше «пятен» и длинных полос, тем легче камере. */
function penalty(m: boolean[][]): number {
  const n = m.length;
  let score = 0;
  for (const at of [(a: number, b: number) => m[a][b], (a: number, b: number) => m[b][a]]) {
    for (let a = 0; a < n; a++) {
      for (let b = 1, run = 1; b <= n; b++) {
        if (b < n && at(a, b) === at(a, b - 1)) {
          run++;
        } else {
          if (run >= 5) score += run - 2;
          run = 1;
        }
      }
    }
  }
  for (let y = 1; y < n; y++) {
    for (let x = 1; x < n; x++) {
      if (m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) score += 3;
    }
  }
  const dark = m.flat().filter(Boolean).length / (n * n);
  return score + Math.floor(Math.abs(dark - 0.5) * 20) * 10;
}

export function qrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const v = BLOCKS.findIndex(
    (_, i) => i > 0 && dataSize(i) * 8 >= 4 + (i < 10 ? 8 : 16) + bytes.length * 8,
  );
  if (v < 0) throw new Error("Слишком длинный текст для QR-кода");
  const n = v * 4 + 17;
  const m = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const fixed = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const set = (x: number, y: number, dark: boolean) => {
    m[y][x] = dark;
    fixed[y][x] = true;
  };

  for (let i = 0; i < n; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  // Три больших квадрата по углам
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const [x, y, d] = [cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy))];
        if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4);
      }
    }
  }
  // Маленькие квадраты для выравнивания
  const align = ALIGN[v];
  const last = align.length - 1;
  align.forEach((cx, i) =>
    align.forEach((cy, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }),
  );
  const format = (mask: number) => {
    const data = (1 << 3) | mask; // 1 — уровень коррекции L
    let rest = data;
    for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
    const bits = ((data << 10) | rest) ^ 0x5412;
    for (let i = 0; i <= 5; i++) set(8, i, bit(bits, i));
    set(8, 7, bit(bits, 6));
    set(8, 8, bit(bits, 7));
    set(7, 8, bit(bits, 8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(bits, i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(bits, i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(bits, i));
    set(8, n - 8, true);
  };
  format(0); // занимаем место, настоящее значение впишем после выбора маски
  if (v >= 7) {
    let rest = v;
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const bits = (v << 12) | rest;
    for (let i = 0; i < 18; i++) {
      const [a, b] = [n - 11 + (i % 3), Math.floor(i / 3)];
      set(a, b, bit(bits, i));
      set(b, a, bit(bits, i));
    }
  }

  // Данные идут змейкой справа налево, по два столбца
  const data = codewords(bytes, v);
  let at = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < n; step++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? n - 1 - step : step;
        if (!fixed[y][x] && at < data.length * 8) {
          m[y][x] = bit(data[at >>> 3], 7 - (at & 7));
          at++;
        }
      }
    }
  }

  const flip = (mask: number) => {
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) if (!fixed[y][x] && MASKS[mask](x, y)) m[y][x] = !m[y][x];
    }
  };
  let best = 0;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    flip(mask);
    format(mask);
    const score = penalty(m);
    if (score < bestScore) [best, bestScore] = [mask, score];
    flip(mask); // второй раз — вернуть как было
  }
  flip(best);
  format(best);
  return m;
}

/** Рисунок для <svg><path d=…>: каждая клетка — квадрат 1×1. */
export function qrPath(text: string): { size: number; path: string } {
  const m = qrMatrix(text);
  const path = m.flatMap((row, y) => row.flatMap((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : []))).join("");
  return { size: m.length, path };
}
