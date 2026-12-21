// Renderiza el logo reveal a MP4 cuadro a cuadro (60 fps exactos).
// Uso: node animaciones/logo-reveal/render.mjs   → genera los MP4 en esta carpeta.
// El sonido sale de sonido.py (se regenera solo antes de renderizar).
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // Playwright instalado global
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const FPS = 60;
const versiones = [
  { nombre: "horizontal", w: 1920, h: 1080, tema: "claro" },
  { nombre: "vertical", w: 1080, h: 1920, tema: "claro" },
  { nombre: "cuadrado", w: 1080, h: 1080, tema: "claro" },
  { nombre: "horizontal-oscuro", w: 1920, h: 1080, tema: "oscuro" },
  { nombre: "vertical-oscuro", w: 1080, h: 1920, tema: "oscuro" },
];
const solo = process.argv.slice(2);
execFileSync("python3", [path.join(aqui, "sonido.py")], { stdio: "inherit" });
const sonido = path.join(aqui, "sonido.wav");

const navegador = await chromium.launch({ args: ["--allow-file-access-from-files"] });
for (const v of versiones) {
  if (solo.length && !solo.includes(v.nombre)) continue;
  const pagina = await navegador.newPage({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: 1 });
  const url = pathToFileURL(path.join(aqui, "index.html")).href + `?captura=1&w=${v.w}&h=${v.h}&tema=${v.tema}`;
  await pagina.goto(url);
  await pagina.waitForLoadState("networkidle");
  const duracion = await pagina.evaluate(() => window.DURACION);
  const tmp = mkdtempSync(path.join(tmpdir(), "reveal-"));
  const total = Math.round(duracion * FPS);
  for (let i = 0; i < total; i++) {
    await pagina.evaluate((t) => window.dibujar(t), i / FPS);
    await pagina.screenshot({ path: path.join(tmp, `${String(i).padStart(4, "0")}.png`) });
  }
  const salida = path.join(aqui, `rossetti-logo-reveal-${v.nombre}.mp4`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(tmp, "%04d.png"),
    "-i", sonido, "-c:a", "aac", "-b:a", "192k", "-shortest",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-preset", "slow", "-movflags", "+faststart", salida]);
  rmSync(tmp, { recursive: true });
  console.log("listo:", path.basename(salida));
  await pagina.close();
}
await navegador.close();
