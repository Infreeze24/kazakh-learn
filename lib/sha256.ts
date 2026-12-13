// SHA-256 на обычном JavaScript. Нужен для проверки «Я не робот»: встроенный в
// браузер crypto.subtle слишком медленный для тысяч коротких вычислений и не
// работает, когда сайт открыт по домашней сети без HTTPS.
const K = new Uint32Array(64);
const START = new Uint32Array(8);
{
  // Константы алгоритма — дробные части корней простых чисел
  let count = 0;
  for (let n = 2; count < 64; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false;
    if (!prime) continue;
    if (count < 8) START[count] = (Math.sqrt(n) % 1) * 2 ** 32;
    K[count++] = (Math.cbrt(n) % 1) * 2 ** 32;
  }
}

const W = new Uint32Array(64);
const rotate = (x: number, n: number) => (x >>> n) | (x << (32 - n));

/** Первые 32 бита SHA-256 от короткой строки из латинских букв и цифр. */
export function sha256Head(text: string): number {
  const blocks = ((text.length + 8) >> 6) + 1;
  const words = new Uint32Array(blocks * 16);
  for (let i = 0; i < text.length; i++) words[i >> 2] |= text.charCodeAt(i) << (24 - (i % 4) * 8);
  words[text.length >> 2] |= 0x80 << (24 - (text.length % 4) * 8);
  words[words.length - 1] = text.length * 8;

  const h = START.slice();
  for (let offset = 0; offset < words.length; offset += 16) {
    let [a, b, c, d, e, f, g, p] = h;
    for (let i = 0; i < 64; i++) {
      if (i < 16) W[i] = words[offset + i];
      else {
        const x = W[i - 15];
        const y = W[i - 2];
        W[i] =
          W[i - 16] + (rotate(x, 7) ^ rotate(x, 18) ^ (x >>> 3)) +
          W[i - 7] + (rotate(y, 17) ^ rotate(y, 19) ^ (y >>> 10));
      }
      const t1 = (p + (rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
      const t2 = ((rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      p = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d;
    h[4] += e; h[5] += f; h[6] += g; h[7] += p;
  }
  return h[0];
}
