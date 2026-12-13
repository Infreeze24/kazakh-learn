"use client";

import { useEffect, useRef } from "react";
import { useSetting } from "@/lib/settings";

// 30 кадров в секунду хватает для плавного снега, а работы вдвое меньше, чем при 60
const FRAME_MS = 1000 / 30;

type Flake = { x: number; y: number; size: number; speed: number; sway: number; phase: number };

// Снежинка-заготовка: белое пятно с синеватым ореолом, чтобы снег был виден
// и на светлом фоне. Рисуем один раз и потом только копируем.
function flakeSprite(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d");
  if (!g) return c;
  const halo = g.createRadialGradient(16, 16, 5, 16, 16, 16);
  halo.addColorStop(0, "rgba(86,124,160,0.55)");
  halo.addColorStop(1, "rgba(86,124,160,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, 32, 32);
  const core = g.createRadialGradient(16, 16, 0, 16, 16, 10);
  core.addColorStop(0, "rgba(255,255,255,1)");
  core.addColorStop(0.65, "rgba(255,255,255,0.95)");
  core.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = core;
  g.fillRect(0, 0, 32, 32);
  return c;
}

// Снег — отдельный слой между фоном и тетрадью: фон можно менять, снег остаётся.
// Показывать ли его, решает настройка «зима» (и месяц, см. lib/settings-options.ts).
export function Snow() {
  const winter = useSetting("winter");
  const motion = useSetting("motion");
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    const season = document.documentElement.dataset.season;
    const active = winter === "on" || (winter === "auto" && season === "winter");
    if (!canvas || !g || !active) return;

    const still =
      motion === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sprite = flakeSprite();
    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let frame = 0;
    let last = 0;

    const draw = (time: number) => {
      g.clearRect(0, 0, width, height);
      for (const f of flakes) {
        const x = f.x + Math.sin(time / 1000 * f.sway + f.phase) * 18;
        g.drawImage(sprite, x - f.size, f.y - f.size, f.size * 2, f.size * 2);
      }
    };

    const resize = () => {
      // Снежинки мягкие, повышенная чёткость экрана им не нужна
      width = canvas.width = innerWidth;
      height = canvas.height = innerHeight;
      const count = Math.round(Math.min(90, Math.max(35, (width * height) / 13000)));
      flakes = Array.from({ length: count }, () => {
        const depth = Math.random(); // 0 — далеко (мелкая и медленная), 1 — близко
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          size: 2.5 + depth * depth * 6,
          speed: 18 + depth * 42,
          sway: 0.3 + Math.random() * 0.6,
          phase: Math.random() * Math.PI * 2,
        };
      });
      draw(0);
    };

    const tick = (time: number) => {
      frame = requestAnimationFrame(tick); // в неактивной вкладке браузер сам ставит на паузу
      if (time - last < FRAME_MS - 4) return;
      const dt = Math.min(0.05, (time - last) / 1000); // после паузы — без рывка
      last = time;
      for (const f of flakes) {
        f.y += f.speed * dt;
        if (f.y > height + 12) {
          f.y = -12;
          f.x = Math.random() * width;
        }
      }
      draw(time);
    };

    resize();
    if (!still) frame = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      g.clearRect(0, 0, width, height);
    };
  }, [winter, motion]);

  return <canvas ref={ref} className="snow" aria-hidden="true" />;
}
