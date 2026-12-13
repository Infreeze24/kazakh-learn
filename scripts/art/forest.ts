// Зимний лес для фона «Ұлпа». Ёлки не нарисованы заранее, а «вырастают» из веток:
// ствол → ярусы веток → веточки → хвоинки → снег. У каждой свои параметры и своё
// начальное число (seed), поэтому двух одинаковых нет, но при каждом
// запуске лес один и тот же. Файл не попадает на сайт: им пользуется только
// scripts/art/render.mjs, чтобы заранее нарисовать картинки в app/art.

type Rgb = [number, number, number];

export type ForestStyle = {
  needles: Rgb[]; // от тени к свету
  bark: Rgb;
  barkLight: Rgb;
  snow: string;
  snowShade: string;
  hills: [string, string][]; // верх и низ каждого холма, от дальнего к ближнему
  far: string[]; // силуэты дальнего леса
  shadow: string; // тень ёлки на снегу
  haze: Rgb; // цвет воздуха: чем дальше ёлка, тем сильнее он её скрывает
  fine: number; // тонкость хвои: 1 — рисунок, больше — мельче и гуще
  disc: string; // луна или солнце
  discGlow: string;
  real: boolean; // true — фотореализм, false — силуэты в дымке
  sky: [string, string];
};

export const FOREST_STYLES: Record<"day" | "night" | "steppe" | "real", ForestStyle> = {
  day: {
    needles: [[30, 78, 88], [36, 88, 97], [43, 99, 107], [56, 114, 120]],
    bark: [34, 70, 80],
    barkLight: [48, 92, 100],
    snow: "#e4f0f7",
    snowShade: "#8fb6c8",
    hills: [["#d6e5f0", "#c6d9e7"], ["#e8f1f8", "#d3e2ee"], ["#fbfdff", "#e0ebf4"]],
    far: ["#b9d0de", "#a3c0d1"],
    shadow: "rgba(70,110,150,0.2)",
    haze: [196, 217, 230],
    fine: 1.5,
    disc: "#fffdf2",
    discGlow: "rgba(255,250,225,0.75)",
    real: false,
    sky: ["#c9dcec", "#f6e6e4"],
  },
  night: {
    needles: [[7, 22, 36], [9, 27, 42], [13, 34, 51], [20, 45, 64]],
    bark: [8, 22, 34],
    barkLight: [18, 40, 56],
    snow: "#7f9fbe",
    snowShade: "#33506e",
    hills: [["#22374f", "#1a2c42"], ["#2d455d", "#20364d"], ["#415974", "#2c435c"]],
    far: ["#1d3249", "#172a40"],
    shadow: "rgba(4,12,24,0.4)",
    haze: [34, 58, 84],
    fine: 1.5,
    disc: "#f5eec9",
    discGlow: "rgba(245,238,201,0.35)",
    real: false,
    sky: ["#07101f", "#1d3350"],
  },
  steppe: {
    needles: [[92, 74, 56], [102, 83, 62], [114, 94, 71], [131, 110, 84]],
    bark: [84, 64, 46],
    barkLight: [112, 90, 66],
    snow: "#fbf1de",
    snowShade: "#c9b08c",
    hills: [["#eadcc2", "#ddccae"], ["#f3e8d3", "#e4d5b9"], ["#fdf7ea", "#ebdec5"]],
    far: ["#d6c2a0", "#c4ad89"],
    shadow: "rgba(120,86,48,0.2)",
    haze: [222, 205, 176],
    fine: 1.5,
    disc: "#fffaf0",
    discGlow: "rgba(255,238,200,0.8)",
    real: false,
    sky: ["#ecd9b8", "#f8ead6"],
  },
  real: {
    needles: [[20, 33, 26], [36, 54, 40], [58, 78, 56], [98, 114, 82]],
    bark: [58, 46, 38],
    barkLight: [118, 99, 84],
    snow: "#f7f9fb",
    snowShade: "#a9b9ca",
    hills: [["#d4dbe2", "#c3ccd6"], ["#e4e8ec", "#cbd3dc"], ["#f3f5f6", "#cfd6de"]],
    far: ["#aeb9c2", "#8d9ba5"],
    shadow: "rgba(62,82,108,0.26)",
    haze: [200, 208, 215],
    fine: 1.75,
    disc: "#fffaf0",
    discGlow: "rgba(255,240,214,0.85)",
    real: true,
    sky: ["#aebcc9", "#e9e2d8"],
  },
};

type Tree = {
  x: number; // место в условном кадре 1600×900
  y: number;
  height: number;
  spread: number; // половина ширины относительно высоты
  levels: number; // сколько ярусов веток
  droop: number; // насколько ветки провисают
  lean: number; // наклон ствола
  snow: number; // сколько снега, 0…1
  ragged: number; // неровность: 0 — стройная, 1 — растрёпанная
  seed: number;
  distance: number; // 0 — рядом, 1 — далеко
  decorated?: boolean;
};

// Порядок важен: сначала дальние, потом ближние
const TREES: Tree[] = [
  { x: 372, y: 628, height: 205, spread: 0.2, levels: 20, droop: 0.34, lean: 0.01, snow: 0.6, ragged: 0.5, seed: 11, distance: 0.6 },
  { x: 1236, y: 622, height: 236, spread: 0.17, levels: 22, droop: 0.42, lean: -0.012, snow: 0.5, ragged: 0.35, seed: 23, distance: 0.6 },
  { x: 1290, y: 640, height: 150, spread: 0.27, levels: 15, droop: 0.22, lean: 0.02, snow: 0.8, ragged: 0.6, seed: 37, distance: 0.52 },
  { x: 60, y: 668, height: 300, spread: 0.2, levels: 25, droop: 0.4, lean: 0.015, snow: 0.55, ragged: 0.75, seed: 41, distance: 0.38 },
  { x: 1575, y: 672, height: 345, spread: 0.19, levels: 28, droop: 0.44, lean: -0.01, snow: 0.5, ragged: 0.45, seed: 59, distance: 0.36 },
  { x: 290, y: 752, height: 262, spread: 0.33, levels: 21, droop: 0.2, lean: -0.018, snow: 0.85, ragged: 0.4, seed: 67, distance: 0.12, decorated: true },
  { x: 1338, y: 748, height: 318, spread: 0.25, levels: 25, droop: 0.36, lean: 0.014, snow: 0.6, ragged: 0.8, seed: 73, distance: 0.12 },
  { x: 128, y: 806, height: 455, spread: 0.27, levels: 31, droop: 0.33, lean: 0.008, snow: 0.7, ragged: 0.55, seed: 89, distance: 0, decorated: true },
  { x: 1478, y: 812, height: 412, spread: 0.31, levels: 29, droop: 0.26, lean: -0.012, snow: 0.75, ragged: 0.35, seed: 101, distance: 0, decorated: true },
  { x: 1392, y: 838, height: 96, spread: 0.36, levels: 11, droop: 0.12, lean: 0.04, snow: 0.9, ragged: 0.7, seed: 113, distance: 0 },
  { x: 232, y: 846, height: 74, spread: 0.4, levels: 9, droop: 0.1, lean: -0.05, snow: 0.95, ragged: 0.8, seed: 127, distance: 0 },
];

const LIGHTS = ["#ff5a4f", "#ffc93c", "#4fc46a", "#5aa9f0", "#ff9a3c"];

/** Случайные числа, которые при одном seed всегда одинаковы. */
function random(seed: number) {
  let a = seed * 2654435761;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mix = (a: Rgb, b: Rgb, k: number) =>
  `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;

type Ctx = CanvasRenderingContext2D;

function drawTrunk(g: Ctx, tree: Tree, style: ForestStyle, s: number, axis: (t: number) => [number, number]) {
  const rnd = random(tree.seed + 500);
  const base = tree.height * s * 0.026;
  const edge = (t: number, side: number): [number, number] => {
    const [x, y] = axis(t);
    const flare = t < 0.04 ? 1 + (0.04 - t) * 12 : 1; // у корней ствол шире
    return [x + side * base * flare * (1 - t) ** 0.9, y];
  };
  const steps = 14;
  g.beginPath();
  for (let i = 0; i <= steps; i++) g.lineTo(...edge(i / steps, -1));
  for (let i = steps; i >= 0; i--) g.lineTo(...edge(i / steps, 1));
  g.closePath();
  const [x0] = axis(0);
  const shade = g.createLinearGradient(x0 - base, 0, x0 + base, 0);
  shade.addColorStop(0, mix(style.bark, [0, 0, 0], 0.35));
  shade.addColorStop(0.65, mix(style.bark, style.haze, tree.distance * 0.6));
  shade.addColorStop(1, mix(style.barkLight, style.haze, tree.distance * 0.6));
  g.fillStyle = shade;
  g.fill();
  // трещины коры — видны только внизу
  g.strokeStyle = mix(style.bark, [0, 0, 0], 0.55);
  g.lineWidth = Math.max(0.5, base * 0.09);
  g.beginPath();
  for (let i = 0; i < 26; i++) {
    const t = rnd() * 0.16;
    const side = rnd() * 1.7 - 0.85;
    g.moveTo(...edge(t, side));
    g.lineTo(...edge(t + 0.008 + rnd() * 0.014, side + (rnd() - 0.5) * 0.2));
  }
  g.stroke();
}

/** Одна ёлка. Возвращает точки на концах веток — туда вешаем огоньки. */
function drawSpruce(g: Ctx, tree: Tree, style: ForestStyle, s: number, ox: number, oy: number) {
  const rnd = random(tree.seed);
  const H = tree.height * s;
  const W = H * tree.spread;
  const x0 = ox + tree.x * s;
  const y0 = oy + tree.y * s;
  const wave = rnd() * 6;
  const axis = (t: number): [number, number] => [
    x0 + tree.lean * H * t + Math.sin(t * 3.2 + wave) * H * 0.007,
    y0 - H * t,
  ];
  const haze = tree.distance * 0.62;
  const colors = style.needles.map((c) => mix(c, style.haze, haze));
  const tips: [number, number][] = [];

  // Тень на снегу: свет справа, тень уходит влево
  g.save();
  g.translate(x0 - W * 0.55, y0);
  g.scale(1, 0.13);
  const shadow = g.createRadialGradient(0, 0, 0, 0, 0, W * 1.7);
  shadow.addColorStop(0, style.shadow);
  shadow.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = shadow;
  g.fillRect(-W * 1.8, -W * 1.8, W * 3.6, W * 3.6);
  g.restore();

  drawTrunk(g, tree, style, s, axis);
  g.lineCap = "round";

  // Плавно меняющаяся длина веток слева и справа: силуэт живой, а не треугольник
  const bumps = [0, 1].map(() => [rnd() * 6, 5 + rnd() * 5, rnd() * 6, 13 + rnd() * 8]);
  const outline = (t: number, side: number) => {
    const [p1, f1, p2, f2] = bumps[side > 0 ? 1 : 0];
    return 1 + tree.ragged * (0.17 * Math.sin(p1 + t * f1) + 0.12 * Math.sin(p2 + t * f2));
  };

  const needle = Math.max(1.6, (H * 0.0165) / Math.sqrt(style.fine));
  const gap = Math.max(1.3, (H * 0.0085) / style.fine);

  for (let level = 0; level <= tree.levels; level++) {
    const t = 0.1 + (level / tree.levels) ** 0.92 * 0.875;
    const reach = W * (1 - t) ** 0.78 + H * 0.008;
    const count = Math.max(4, Math.round(5 + 4 * (1 - t) + rnd() * 2));
    const branches = Array.from({ length: count }, (_, i) => {
      const cos = Math.max(-1, Math.min(1, (i / (count - 1)) * 2 - 1 + (rnd() - 0.5) * 0.34));
      return { cos, depth: Math.sqrt(1 - cos * cos) };
    }).sort((a, b) => a.depth - b.depth); // сначала боковые, потом смотрящие на нас

    for (const { cos, depth } of branches) {
      if (rnd() < tree.ragged * 0.1) continue; // кое-где ветка обломана
      const [bx, by] = axis(Math.min(0.985, Math.max(0.05, t + (rnd() - 0.5) * 0.03)));
      const len = reach * outline(t, cos) * (0.78 + rnd() * 0.4);
      const dx = cos * len;
      // нижние ветки ложатся на снег, а не уходят под него
      const sag = Math.min(
        len * (tree.droop * (1 - t * 0.75) + depth * 0.34) * (0.8 + rnd() * 0.4),
        Math.max(0, y0 - by - H * (0.02 + rnd() * 0.02)),
      );
      const lift = len * (0.1 + rnd() * 0.1); // кончик ветки чуть поднимается
      // точка на ветке: u = 0 у ствола, 1 на кончике
      const at = (u: number): [number, number] => [
        bx + dx * u,
        by + sag * u * (1.25 - 0.25 * u) - lift * u ** 3,
      ];
      const real = Math.hypot(dx, sag);
      const paths = colors.map(() => new Path2D());
      const light = 0.5 + cos * 0.35; // справа светлее

      // Тёмная масса под веткой даёт объём
      g.beginPath();
      g.moveTo(bx, by - needle * 0.4);
      for (let k = 1; k <= 6; k++) g.lineTo(...at(k / 6.4));
      for (let k = 6; k >= 0; k--) {
        const [px, py] = at(k / 7);
        g.lineTo(px, py + needle * (0.9 + rnd() * 1.3) * (1.15 - k / 7));
      }
      g.closePath();
      g.fillStyle = colors[0];
      g.fill();

      const twigs = Math.max(3, Math.ceil(real / (gap * 2.6)));
      for (let j = 0; j <= twigs; j++) {
        const u = Math.min(1, (j + rnd() * 0.6) / twigs);
        const [px, py] = at(u);
        const [qx, qy] = at(Math.min(1.02, u + 0.04));
        const along = Math.atan2(qy - py, qx - px || (cos < 0 ? -0.01 : 0.01));
        for (const side of [-1, 1]) {
          const twig = (needle * 1.1 + real * 0.17 * (1 - u * 0.6)) * (0.6 + rnd() * 0.6);
          const bend = along + side * (0.5 + rnd() * 0.45);
          const steps = Math.max(2, Math.ceil(twig / gap));
          for (let k = 0; k < steps; k++) {
            const d = (k / steps) * twig;
            const nx = px + Math.cos(bend) * d;
            const ny = py + Math.sin(bend) * d * 0.8 + d * 0.22; // веточки свисают
            const dir = bend + (k % 2 ? 0.62 : -0.62) + (rnd() - 0.5) * 0.35;
            const size = needle * (0.65 + rnd() * 0.5) * (1 - (k / steps) * 0.35);
            const up = Math.sin(dir) < 0.1 ? 0.18 : -0.12; // сверху хвоя светлее
            const tone = light * 0.5 + u * 0.28 + up + (rnd() - 0.5) * 0.34;
            const path = paths[Math.max(0, Math.min(3, Math.floor(tone * 4)))];
            path.moveTo(nx, ny);
            path.lineTo(nx + Math.cos(dir) * size, ny + Math.sin(dir) * size + size * 0.12);
          }
        }
      }
      g.lineWidth = Math.max(0.55, (H * 0.0034) / Math.sqrt(style.fine));
      paths.forEach((path, i) => {
        g.strokeStyle = colors[i];
        g.stroke(path);
      });

      // Снег лежит сверху неровными комками, местами осыпался
      if (rnd() < tree.snow * (style.real ? 1 : 0.45)) {
        const from = 0.15 + rnd() * 0.3;
        const to = 0.72 + rnd() * 0.3;
        const lumps: [number, number, number][] = [];
        const size = H * 0.0088 * (0.7 + tree.snow * 0.6);
        for (let u = from; u < to; u += (size * 0.75) / Math.max(real, 1)) {
          if (rnd() < 0.14) continue;
          const [px, py] = at(u);
          const k = Math.sin(((u - from) / (to - from)) * Math.PI) * 0.75 + 0.35;
          lumps.push([px + (rnd() - 0.5) * size, py - size * 0.45 + (rnd() - 0.5) * size * 0.7, size * k * (0.6 + rnd() * 0.7)]);
        }
        for (const [color, down, grow] of [
          [style.snowShade, 0.42, 1.06],
          [style.snow, -0.1, 0.88],
        ] as const) {
          g.beginPath();
          for (const [lx, ly, r] of lumps) {
            g.moveTo(lx + r * 1.3 * grow, ly + r * down);
            g.ellipse(lx, ly + r * down, r * 1.3 * grow, r * 0.78 * grow, cos * 0.3, 0, Math.PI * 2);
          }
          g.globalAlpha = (1 - haze * 0.5) * (style.real ? 1 : 0.6);
          g.fillStyle = color;
          g.fill();
          g.globalAlpha = 1;
        }
      }
      if (level > 1 && t < 0.93) tips.push(at(0.82 + rnd() * 0.16));
    }
  }

  // Верхушка: тонкий прямой побег
  const [tx, ty] = axis(1);
  const [ax, ay] = axis(0.93);
  g.strokeStyle = colors[2];
  g.lineWidth = Math.max(0.8, H * 0.006);
  g.beginPath();
  g.moveTo(ax, ay);
  g.lineTo(tx, ty);
  for (let k = 0; k < 16; k++) {
    const u = k / 16;
    const px = ax + (tx - ax) * u;
    const py = ay + (ty - ay) * u;
    const side = k % 2 ? 1 : -1;
    g.moveTo(px, py);
    g.lineTo(px + side * needle * (1.1 - u * 0.6), py - needle * 0.6);
  }
  g.stroke();

  // Сугроб у корней: мягко сливается со снегом вокруг
  const ground = style.hills[tree.distance > 0.5 ? 0 : tree.y < 770 ? 1 : 2][0];
  g.save();
  g.translate(x0, y0 + H * 0.012);
  g.scale(1, 0.24);
  const mound = g.createRadialGradient(0, 0, H * 0.035, 0, 0, H * 0.11);
  mound.addColorStop(0, ground);
  mound.addColorStop(1, `${ground}00`);
  g.fillStyle = mound;
  g.fillRect(-H * 0.11, -H * 0.11, H * 0.22, H * 0.22);
  g.restore();

  return { tips, top: [tx, ty] as [number, number], H };
}

/** Шары, звезда и огоньки. Огоньки — на трёх отдельных слоях, чтобы мигали вразнобой. */
function decorate(g: Ctx, lights: Ctx[], tree: Tree, spot: ReturnType<typeof drawSpruce>, style: ForestStyle) {
  const rnd = random(tree.seed + 900);
  const { tips, top, H } = spot;
  const placed: [number, number][] = [];
  const free = (x: number, y: number, d: number) =>
    placed.every(([px, py]) => Math.hypot(px - x, py - y) > d);

  for (const [x, y] of [...tips].sort(() => rnd() - 0.5)) {
    if (placed.length > 46 || !free(x, y, H * 0.05)) continue;
    placed.push([x, y]);
    const color = LIGHTS[Math.floor(rnd() * LIGHTS.length)];
    if (!style.real && placed.length % 2) continue; // силуэтам хватит немногих огней
    if (style.real && placed.length % 4 === 0) {
      const r = H * 0.0125 * (0.85 + rnd() * 0.4);
      const ball = g.createRadialGradient(x + r * 0.35, y + r * 0.6, r * 0.1, x, y + r, r);
      ball.addColorStop(0, "#ffffff");
      ball.addColorStop(0.25, color);
      ball.addColorStop(1, "#3a1414");
      g.fillStyle = "#c9a24a";
      g.fillRect(x - r * 0.2, y - r * 0.25, r * 0.4, r * 0.35);
      g.fillStyle = ball;
      g.beginPath();
      g.arc(x, y + r, r, 0, Math.PI * 2);
      g.fill();
      continue;
    }
    const l = lights[Math.floor(rnd() * lights.length)];
    const tone = style.real ? ["#ffd08a", "#ffe2b0", "#ffbf6b"][Math.floor(rnd() * 3)] : color;
    const r = H * (style.real ? 0.026 : 0.03);
    const glow = l.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, "#ffffff");
    glow.addColorStop(0.16, tone);
    glow.addColorStop(0.3, `${tone}88`);
    glow.addColorStop(1, `${tone}00`);
    l.fillStyle = glow;
    l.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Звезда с гранями: половина каждого луча светлая, половина тёмная
  const [x, y] = top;
  const R = H * 0.042;
  const point = (i: number): [number, number] => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? R * 0.42 : R;
    return [x + Math.cos(a) * r, y - R * 0.35 + Math.sin(a) * r];
  };
  for (let i = 0; i < 10; i++) {
    g.beginPath();
    g.moveTo(x, y - R * 0.35);
    g.lineTo(...point(i));
    g.lineTo(...point(i + 1));
    g.closePath();
    g.fillStyle = i % 2 ? "#ffe08a" : "#c98a12";
    g.fill();
  }
}

/** Полоса дальнего леса: много маленьких разных ёлок, слитых дымкой. */
function drawFarForest(g: Ctx, color: string, style: ForestStyle, s: number, ox: number, oy: number, y: (x: number) => number, size: number, seed: number) {
  const rnd = random(seed);
  const tone = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as Rgb;
  const flat: ForestStyle = {
    ...style,
    needles: [0.9, 0.95, 1, 1.06].map((k) => tone.map((v) => Math.min(255, v * k)) as Rgb),
    bark: tone,
    barkLight: tone,
    shadow: "rgba(0,0,0,0)",
    fine: 0.8,
  };
  for (let x = -40; x < 1640; x += size * (0.14 + rnd() * 0.34)) {
    const tree: Tree = {
      x, y: y(x) + 10, height: size * (0.5 + rnd() * 0.8), spread: 0.15 + rnd() * 0.12,
      levels: 13 + Math.floor(rnd() * 7), droop: 0.15 + rnd() * 0.4, lean: (rnd() - 0.5) * 0.05,
      snow: 0, ragged: 0.3 + rnd() * 0.7, seed: seed * 1000 + Math.round(x), distance: 0,
    };
    drawSpruce(g, tree, flat, s, ox, oy);
  }
}

const HILLS: ((x: number) => number)[] = [
  (x) => 605 + Math.sin(x / 260 + 1) * 22 + Math.sin(x / 97) * 5,
  (x) => 700 + Math.sin(x / 330 + 3.4) * 26 + Math.sin(x / 120 + 1) * 6,
  (x) => 800 + Math.sin(x / 290 + 0.4) * 20 + Math.sin(x / 80) * 4,
];

function drawHill(g: Ctx, index: number, style: ForestStyle, s: number, ox: number, oy: number, w: number, h: number) {
  const y = HILLS[index];
  const [top, bottom] = style.hills[index];
  const fill = g.createLinearGradient(0, oy + (y(800) - 25) * s, 0, oy + (y(800) + 170) * s);
  fill.addColorStop(0, top);
  fill.addColorStop(1, bottom);
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(0, h);
  for (let px = 0; px <= w + 8; px += 8) g.lineTo(px, oy + y((px - ox) / s) * s);
  g.lineTo(w, h);
  g.closePath();
  g.fill();

  // Неровности наста: мягкие тени и редкие искры
  const rnd = random(index + 300);
  for (let i = 0; i < 26; i++) {
    const px = rnd() * w;
    const py = oy + (y((px - ox) / s) + 14 + rnd() * 90) * s;
    g.save();
    g.translate(px, py);
    g.scale(1, 0.1);
    const r = (60 + rnd() * 140) * s;
    const dent = g.createRadialGradient(0, 0, 0, 0, 0, r);
    dent.addColorStop(0, style.shadow.replace(/[\d.]+\)$/, "0.1)"));
    dent.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = dent;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }
  g.fillStyle = style.snow;
  for (let i = 0; i < 90; i++) {
    const px = rnd() * w;
    g.globalAlpha = 0.4 + rnd() * 0.6;
    g.fillRect(px, oy + (y((px - ox) / s) + 4 + rnd() * 130) * s, 1.2, 1.2);
  }
  g.globalAlpha = 1;
}

/** Рисует весь лес. canvases[0] — сам лес с небом, остальные — слои огоньков. */
export function paintForest(canvases: HTMLCanvasElement[], style: ForestStyle): void {
  const [g, ...lights] = canvases.map((canvas) => canvas.getContext("2d")!);
  const { width: w, height: h } = canvases[0];
  const s = w / 1600;
  const tree = (t: Tree) => {
    const spot = drawSpruce(g, t, style, s, 0, 0);
    if (t.decorated) decorate(g, lights, t, spot, style);
  };
  const hill = (i: number) => drawHill(g, i, style, s, 0, 0, w, h);

  const sky = g.createLinearGradient(0, 0, 0, h * 0.7);
  sky.addColorStop(0, style.sky[0]);
  sky.addColorStop(1, style.sky[1]);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);

  const [dx, dy] = [1330 * s, 190 * s];
  const glow = g.createRadialGradient(dx, dy, 0, dx, dy, 230 * s);
  glow.addColorStop(0, style.discGlow);
  glow.addColorStop(1, style.discGlow.replace(/[\d.]+\)$/, "0)"));
  g.fillStyle = glow;
  g.fillRect(dx - 230 * s, dy - 230 * s, 460 * s, 460 * s);
  g.fillStyle = style.disc;
  g.beginPath();
  g.arc(dx, dy, (style.real ? 34 : 52) * s, 0, Math.PI * 2);
  g.fill();

  drawFarForest(g, style.far[0], style, s, 0, 0, (x) => HILLS[0](x) - 14, 130, 5);
  drawFarForest(g, style.far[1], style, s, 0, 0, HILLS[0], 96, 6);
  hill(0);
  TREES.filter((t) => t.distance > 0.5).forEach(tree);
  hill(1);
  TREES.filter((t) => t.distance <= 0.5 && t.y < 770).forEach(tree);
  hill(2);
  TREES.filter((t) => t.y >= 770).forEach(tree);
}
