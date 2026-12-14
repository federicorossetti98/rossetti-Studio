"use client";

import { useEffect, useRef } from "react";

// El «.r» gigante del comienzo de la página. El punto y la «r» son dos piezas
// (máscaras sacadas del isotipo original) que se mueven por separado:
// - Al cargar (o al terminar la intro) la «r» sube y el punto cae desde arriba
//   y rebota hasta su lugar.
// - El punto se puede agarrar y lanzar (mouse o dedo): vuela, cae y rebota de
//   vuelta a su lugar. Un toque lo hace saltar. La «r» se inclina hacia el
//   punto y se hunde un poco con cada golpe.
// - Mientras nadie lo toca, el punto da un saltito cada tanto para invitar.
// - Con el scroll, la «r» sube más rápido que el punto y se separan (CSS).

// Física en px y segundos; todo escala con el tamaño del punto.
const GRAVEDAD = 22; // × tamaño del punto, px/s²
const REBOTE = 0.45;
const K_RESORTE = 170;
const C_RESORTE = 11;
const K_LADO = 45; // vuelta horizontal mientras cae
const C_LADO = 6;

type Modo = "quieto" | "caida" | "resorte" | "arrastre";

export function MarcaGrande() {
  const raiz = useRef<HTMLDivElement>(null);
  const punto = useRef<HTMLButtonElement>(null);
  const letra = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = raiz.current;
    const p = punto.current;
    const r = letra.current;
    if (!el || !p || !r) return;
    const html = document.documentElement;
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let x = 0,
      y = 0,
      vx = 0,
      vy = 0;
    let modo: Modo = "quieto";
    let aplaste = 0,
      vAplaste = 0;
    let hundido = 0,
      vHundido = 0;
    let inclina = 0;
    let tam = p.offsetWidth || 100;
    let raf = 0;
    let antes = 0;
    let listo = false;
    let interactuo = false;
    let enPantalla = true;
    const timers: number[] = [];
    let saltito = 0;

    const pintar = () => {
      p.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${1 + aplaste}, ${1 - aplaste})`;
      r.style.transform = `skewX(${inclina}deg) scaleY(${1 - hundido})`;
    };

    const golpe = (v: number) => {
      const n = v / Math.sqrt(2 * GRAVEDAD * tam * tam);
      vAplaste += Math.min(n, 1.4) * 6;
      vHundido += Math.min(n, 1.4) * 1.1;
    };

    const paso = (dt: number) => {
      const g = GRAVEDAD * tam;
      if (modo === "caida") {
        vy += g * dt;
        vx += (-K_LADO * x - C_LADO * vx) * dt;
        x += vx * dt;
        y += vy * dt;
        if (y > 0) {
          y = 0;
          const minimo = Math.sqrt(2 * g * 0.03 * tam);
          if (vy > minimo) {
            golpe(vy);
            vy = -vy * REBOTE;
          } else {
            vy = 0;
            if (Math.abs(x) < 0.5 && Math.abs(vx) < 8) {
              x = 0;
              vx = 0;
              modo = "quieto";
            } else modo = "resorte";
          }
        }
      } else if (modo === "resorte") {
        vx += (-K_RESORTE * x - C_RESORTE * vx) * dt;
        vy += (-K_RESORTE * y - C_RESORTE * vy) * dt;
        x += vx * dt;
        y += vy * dt;
        if (Math.hypot(x, y) < 0.4 && Math.hypot(vx, vy) < 6) {
          x = y = vx = vy = 0;
          modo = "quieto";
        }
      }
      // Aplastamiento del punto y hundimiento de la «r»: resortes propios.
      const objetivo = modo === "arrastre" ? -0.07 : 0;
      vAplaste += (-300 * (aplaste - objetivo) - 16 * vAplaste) * dt;
      aplaste = Math.max(-0.25, Math.min(0.38, aplaste + vAplaste * dt));
      vHundido += (-260 * hundido - 14 * vHundido) * dt;
      hundido = Math.max(-0.05, Math.min(0.12, hundido + vHundido * dt));
      // La «r» se inclina hacia donde está el punto (poco hacia la derecha,
      // para no pisar el título).
      const destino = Math.max(-4, Math.min(10, (-x / tam) * 6));
      inclina += (destino - inclina) * Math.min(1, dt * 10);
    };

    const quieto = () =>
      modo === "quieto" &&
      Math.abs(aplaste) < 0.002 &&
      Math.abs(vAplaste) < 0.01 &&
      Math.abs(hundido) < 0.001 &&
      Math.abs(vHundido) < 0.01 &&
      Math.abs(inclina) < 0.02;

    const cuadro = (ahora: number) => {
      let dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;
      // Subpasos para que los resortes sean estables aunque baje el fps.
      while (dt > 0) {
        const d = Math.min(dt, 1 / 120);
        paso(d);
        dt -= d;
      }
      pintar();
      if (quieto()) {
        aplaste = hundido = inclina = 0;
        pintar();
        raf = 0;
      } else raf = requestAnimationFrame(cuadro);
    };

    const despertar = () => {
      if (raf) return;
      antes = performance.now();
      raf = requestAnimationFrame(cuadro);
    };

    const saltar = (altura: number) => {
      if (modo === "arrastre") return;
      modo = "caida";
      vy = -Math.sqrt(2 * GRAVEDAD * tam * altura * tam);
      despertar();
    };

    const marcar = () => {
      if (interactuo) return;
      interactuo = true;
      el.dataset.interactuo = "true";
      clearTimeout(saltito);
    };

    // Saltitos de invitación mientras nadie lo toca.
    const programarSaltito = () => {
      clearTimeout(saltito);
      if (interactuo || reducir) return;
      saltito = window.setTimeout(() => {
        if (enPantalla && modo === "quieto" && !document.hidden) saltar(0.45);
        programarSaltito();
      }, 4200);
    };

    // ---------- Arrastre ----------
    let agarreX = 0,
      agarreY = 0,
      movido = 0,
      ultimoT = 0,
      inicioX = 0,
      inicioY = 0;

    const bajar = (e: PointerEvent) => {
      if (!listo || reducir) return;
      e.preventDefault();
      p.setPointerCapture(e.pointerId);
      modo = "arrastre";
      agarreX = e.clientX - x;
      agarreY = e.clientY - y;
      inicioX = e.clientX;
      inicioY = e.clientY;
      movido = 0;
      vx = vy = 0;
      ultimoT = performance.now();
      p.dataset.agarrado = "true";
      marcar();
      despertar();
    };
    const mover = (e: PointerEvent) => {
      if (modo !== "arrastre") return;
      const nx = e.clientX - agarreX;
      const ny = e.clientY - agarreY;
      const t = performance.now();
      const d = Math.max(8, t - ultimoT) / 1000;
      vx = vx * 0.5 + ((nx - x) / d) * 0.5;
      vy = vy * 0.5 + ((ny - y) / d) * 0.5;
      movido = Math.max(movido, Math.hypot(e.clientX - inicioX, e.clientY - inicioY));
      x = nx;
      y = ny;
      ultimoT = t;
      despertar();
    };
    const soltar = () => {
      if (modo !== "arrastre") return;
      delete p.dataset.agarrado;
      // Topes para que un lanzamiento fuerte no lo mande demasiado lejos:
      // hacia arriba sube como mucho unas 3 veces su tamaño.
      const tope = tam * 22;
      vx = Math.max(-tope, Math.min(tope, vx));
      vy = Math.max(-tam * 12, Math.min(tope, vy));
      if (movido < 6) {
        modo = "quieto";
        x = y = vx = vy = 0;
        saltar(1.6);
      } else {
        // Si quedó por arriba de su lugar, cae con gravedad y rebota; si
        // quedó por debajo, vuelve con un resorte.
        modo = y <= 0 ? "caida" : "resorte";
      }
      despertar();
    };
    // Con teclado (Enter o espacio), el botón también salta.
    const clic = (e: MouseEvent) => {
      if (e.detail === 0 && listo) {
        marcar();
        saltar(1.6);
      }
    };
    const tocarR = () => {
      if (!listo || reducir) return;
      marcar();
      saltar(1.2);
    };
    const pasar = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && listo && modo === "quieto" && !reducir) saltar(0.25);
    };

    p.addEventListener("pointerdown", bajar);
    p.addEventListener("pointermove", mover);
    p.addEventListener("pointerup", soltar);
    p.addEventListener("pointercancel", soltar);
    p.addEventListener("click", clic);
    p.addEventListener("pointerenter", pasar);
    r.addEventListener("click", tocarR);

    const medir = () => (tam = p.offsetWidth || tam);
    window.addEventListener("resize", medir);
    const io = new IntersectionObserver(([e]) => (enPantalla = e.isIntersecting));
    io.observe(el);

    // ---------- Entrada ----------
    const empezar = () => {
      if (reducir) {
        el.dataset.estado = "listo";
        listo = true;
        return;
      }
      medir();
      y = -(el.offsetHeight * 1.15);
      pintar();
      el.dataset.estado = "entrando";
      timers.push(
        window.setTimeout(() => {
          modo = "caida";
          vy = 0;
          despertar();
        }, 420),
      );
      timers.push(
        window.setTimeout(() => {
          listo = true;
          el.dataset.estado = "listo";
          programarSaltito();
        }, 1700),
      );
    };

    let mo: MutationObserver | null = null;
    if (html.dataset.intro === "on") {
      // Espera a que suba la cortina de la intro.
      mo = new MutationObserver(() => {
        if (html.dataset.intro !== "on") {
          mo?.disconnect();
          timers.push(window.setTimeout(empezar, 200));
        }
      });
      mo.observe(html, { attributes: true, attributeFilter: ["data-intro"] });
    } else {
      timers.push(window.setTimeout(empezar, 120));
    }

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      clearTimeout(saltito);
      mo?.disconnect();
      io.disconnect();
      window.removeEventListener("resize", medir);
      p.removeEventListener("pointerdown", bajar);
      p.removeEventListener("pointermove", mover);
      p.removeEventListener("pointerup", soltar);
      p.removeEventListener("pointercancel", soltar);
      p.removeEventListener("click", clic);
      p.removeEventListener("pointerenter", pasar);
      r.removeEventListener("click", tocarR);
      p.style.transform = "";
      r.style.transform = "";
      delete el.dataset.estado;
    };
  }, []);

  return (
    <div ref={raiz} className="marca relative aspect-[2022/1780] w-full select-none">
      <div className="marca-capa-r absolute top-0 left-[46.736%] h-[98.596%] w-[53.264%]">
        <div className="marca-entrada-r h-full w-full">
          <div ref={letra} aria-hidden className="marca-r h-full w-full" />
        </div>
      </div>
      <div className="marca-capa-punto absolute top-[67.416%] left-0 z-10 h-[32.584%] w-[31.256%]">
        <button
          ref={punto}
          type="button"
          aria-label="El punto del logo: arrastralo o tocalo para que salte"
          className="marca-punto block h-full w-full"
        />
      </div>
      <p className="marca-pista pointer-events-none absolute top-[103%] left-0 flex items-center gap-2 text-[0.7rem] tracking-[0.18em] text-muted uppercase">
        <span aria-hidden>↑</span> Arrastrá o tocá el punto
      </p>
    </div>
  );
}
