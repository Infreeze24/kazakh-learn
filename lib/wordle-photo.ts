// Картинка с результатом вордла. Рисует браузер, на сервер ничего не уходит.
import type { QuizEntry } from "./quiz";
import { ATTEMPTS, markGuess, type Mark } from "./wordle";

const WIDTH = 800;
const PAD = 70;
const INK = "#16202a";
const MUTED = "#586470";
const COLORS: Record<Mark, { back: string; text: string }> = {
  right: { back: "#23794c", text: "#ffffff" },
  near: { back: "#ffd166", text: INK },
  none: { back: "#d5dbe0", text: INK },
};

/** Настоящие названия шрифтов сайта: Next.js прячет их в переменные CSS. */
function siteFonts() {
  const css = getComputedStyle(document.body);
  const name = (variable: string, spare: string) => `${css.getPropertyValue(variable) || spare}, ${spare}`;
  return {
    serif: name("--font-lora", "serif"),
    sans: name("--font-inter", "sans-serif"),
    hand: name("--font-caveat", "cursive"),
  };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxLines: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const longer = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(longer).width > WIDTH - PAD * 2) {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] += "…";
  }
  return lines;
}

export async function drawResult(guesses: string[], entry: QuizEntry): Promise<Blob | null> {
  const word = entry.key;
  const fonts = siteFonts();
  const FONT = {
    logo: `700 40px ${fonts.serif}`,
    score: `700 58px ${fonts.hand}`,
    word: `700 68px ${fonts.serif}`,
    text: `500 34px ${fonts.sans}`,
    example: `400 27px ${fonts.sans}`,
  };
  const example = [entry.example, entry.exampleTranslation].filter(Boolean).join(" — ");
  const everything = `kazakh·learn Вордл ${word.toUpperCase()} ${entry.translations.join()} ${example} 0123456789/`;
  // Без этого первый рисунок вышел бы запасным шрифтом
  await Promise.all(Object.values(FONT).map((font) => document.fonts.load(font, everything)));

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.font = FONT.text;
  const translation = wrap(ctx, entry.translations.join(", "), 2);
  ctx.font = FONT.example;
  const exampleLines = example ? wrap(ctx, example, 3) : [];

  const gap = 10;
  const tile = Math.min(92, (WIDTH - PAD * 2 - gap * (word.length - 1)) / word.length);
  const gridTop = 170;
  const gridBottom = gridTop + guesses.length * (tile + gap);
  const height =
    gridBottom + 120 + translation.length * 46 + (exampleLines.length ? 20 + exampleLines.length * 38 : 0) + 50;
  canvas.width = WIDTH;
  canvas.height = height;

  // Лист в клетку с рамкой
  ctx.fillStyle = "#fdfdfa";
  ctx.fillRect(0, 0, WIDTH, height);
  ctx.strokeStyle = "#e6ecf1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 40; x < WIDTH; x += 40) ctx.rect(x, 0, 0, height);
  for (let y = 40; y < height; y += 40) ctx.rect(0, y, WIDTH, 0);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, WIDTH - 10, height - 10);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = INK;
  ctx.font = FONT.logo;
  ctx.textAlign = "left";
  ctx.fillText("kazakh·learn", PAD, 110);
  ctx.fillStyle = "#1c6f8c";
  ctx.font = FONT.score;
  ctx.textAlign = "right";
  ctx.fillText(`Вордл ${guesses.length}/${ATTEMPTS}`, WIDTH - PAD, 112);

  const left = (WIDTH - word.length * tile - (word.length - 1) * gap) / 2;
  ctx.textAlign = "center";
  ctx.font = `700 ${Math.round(tile * 0.52)}px ${fonts.serif}`;
  guesses.forEach((guess, row) => {
    markGuess(guess, word).forEach((mark, i) => {
      const x = left + i * (tile + gap);
      const y = gridTop + row * (tile + gap);
      ctx.fillStyle = COLORS[mark].back;
      ctx.beginPath();
      ctx.roundRect(x, y, tile, tile, 10);
      ctx.fill();
      ctx.fillStyle = COLORS[mark].text;
      ctx.fillText(guess[i].toUpperCase(), x + tile / 2, y + tile * 0.68);
    });
  });

  let y = gridBottom + 75;
  ctx.fillStyle = INK;
  ctx.font = FONT.word;
  ctx.fillText(word, WIDTH / 2, y);
  y += 12;
  ctx.font = FONT.text;
  for (const line of translation) ctx.fillText(line, WIDTH / 2, (y += 46));
  y += 20;
  ctx.fillStyle = MUTED;
  ctx.font = FONT.example;
  for (const line of exampleLines) ctx.fillText(line, WIDTH / 2, (y += 38));

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
