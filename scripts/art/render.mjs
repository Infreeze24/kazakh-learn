// Рисует картинки для app/art: зимний лес, огоньки, бумагу, дерево, след от кружки.
// Запуск:  node scripts/art/render.mjs  → открыть http://localhost:3999 в браузере,
// дождаться «Готово» и остановить сервер (Ctrl+C). Рисует сам браузер, потому что
// canvas есть только в нём; этот файл отдаёт страницу и сохраняет результат.
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "../../app/art");
const PORT = 3999;

const page = `<!doctype html><meta charset="utf-8"><title>art</title><pre id="log">Рисую…</pre>
<script type="module">
import { FOREST_STYLES, paintForest } from "/forest.js";
const log = (t) => { document.querySelector("#log").textContent += "\\n" + t; };
const make = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
async function save(name, canvas, quality) {
  const blob = await new Promise((r) => canvas.toBlob(r, "image/webp", quality));
  const res = await fetch("/save/" + name, { method: "POST", body: blob });
  log(name + " " + Math.round(blob.size / 1024) + " КБ " + (res.ok ? "" : "ОШИБКА"));
}
try {
  for (const [name, style] of Object.entries(FOREST_STYLES)) {
    const set = [0, 1, 2].map(() => make(1920, 1080));
    paintForest(set, style);
    await save("forest-" + name, set[0], 0.82);
    if (name === "day" || name === "real") {
      await save("lights-" + (name === "real" ? "warm" : "color") + "-a", set[1], 0.85);
      await save("lights-" + (name === "real" ? "warm" : "color") + "-b", set[2], 0.85);
    }
    await new Promise((r) => setTimeout(r, 20));
  }
  for (const [name, w, h, base, quality] of [["paper", 320, 320, null, 0.9], ["wood", 900, 600, "#c79a66", 0.82], ["coffee", 210, 210, null, 0.9]]) {
    const img = new Image();
    img.src = "/" + name + ".svg";
    await img.decode();
    const c = make(w, h);
    const g = c.getContext("2d");
    if (base) { g.fillStyle = base; g.fillRect(0, 0, w, h); }
    g.drawImage(img, 0, 0, w, h);
    await save(name, c, quality);
  }
  log("Готово");
} catch (e) { log("ОШИБКА " + e); }
</script>`;

createServer(async (req, res) => {
  const saving = req.method === "POST" && req.url.match(/^\/save\/([a-z-]+)$/);
  const svg = req.url.match(/^\/([a-z]+\.svg)$/);
  if (saving) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    await writeFile(join(out, `${saving[1]}.webp`), Buffer.concat(chunks));
    res.end("ok");
  } else if (req.url === "/forest.js") {
    const source = await readFile(join(here, "forest.ts"), "utf8");
    res.setHeader("content-type", "text/javascript");
    res.end(ts.transpile(source, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }));
  } else if (svg) {
    res.setHeader("content-type", "image/svg+xml");
    res.end(await readFile(join(here, svg[1])));
  } else if (req.url === "/") {
    res.setHeader("content-type", "text/html");
    res.end(page);
  } else {
    res.statusCode = 404;
    res.end();
  }
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}`));
