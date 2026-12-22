// Renderiza «Agenda abierta» a MP4 (60 fps, con sonido) y saca la portada en PNG.
// Uso: node animaciones/agenda-abierta/render.mjs [historia|historia-oscuro|posteo|posteo-oscuro]
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"); // Playwright instalado global

const aqui = path.dirname(fileURLToPath(import.meta.url));
const FPS = 60;
const versiones = [
  { nombre: "historia", formato: "historia", tema: "claro" },
  { nombre: "historia-oscuro", formato: "historia", tema: "oscuro" },
  { nombre: "posteo", formato: "posteo", tema: "claro" },
  { nombre: "posteo-oscuro", formato: "posteo", tema: "oscuro" },
];
const solo = process.argv.slice(2);

const navegador = await chromium.launch({ args: ["--allow-file-access-from-files"] });
let sonido = null;
for (const v of versiones) {
  if (solo.length && !solo.includes(v.nombre)) continue;
  const pagina = await navegador.newPage({ viewport: { width: 1080, height: v.formato === "posteo" ? 1350 : 1920 }, deviceScaleFactor: 1 });
  await pagina.goto(pathToFileURL(path.join(aqui, "index.html")).href + `?captura=1&formato=${v.formato}&tema=${v.tema}`);
  await pagina.waitForLoadState("networkidle");
  await pagina.evaluate(() => document.fonts.ready);
  const { duracion, eventos } = await pagina.evaluate(() => ({ duracion: window.DURACION, eventos: window.EVENTOS }));

  // El sonido es el mismo para todas las versiones: se genera una vez desde los eventos de la página.
  if (!sonido) {
    const json = path.join(aqui, "eventos.json");
    writeFileSync(json, JSON.stringify({ duracion, eventos }, null, 1));
    sonido = path.join(aqui, "sonido.wav");
    execFileSync("python3", [path.join(aqui, "../logo-reveal/sonido.py"), "--eventos", json, "--salida", sonido], { stdio: "inherit" });
  }

  const tmp = mkdtempSync(path.join(tmpdir(), "agenda-"));
  const total = Math.round(duracion * FPS);
  for (let i = 0; i < total; i++) {
    await pagina.evaluate((t) => window.dibujar(t), i / FPS);
    await pagina.screenshot({ path: path.join(tmp, `${String(i).padStart(4, "0")}.png`) });
  }
  const salida = path.join(aqui, `rossetti-agenda-abierta-${v.nombre}.mp4`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(tmp, "%04d.png"),
    "-i", sonido, "-c:a", "aac", "-b:a", "192k", "-shortest",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-preset", "slow", "-movflags", "+faststart", salida]);
  // Imagen fija (último cuadro): sirve de placa sola o de portada del reel.
  copyFileSync(path.join(tmp, `${String(total - 1).padStart(4, "0")}.png`), path.join(aqui, `rossetti-agenda-abierta-${v.nombre}.png`));
  rmSync(tmp, { recursive: true });
  console.log("listo:", path.basename(salida));
  await pagina.close();
}
await navegador.close();
