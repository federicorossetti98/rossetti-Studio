"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

// Intro al abrir la web (una vez por visita): sobre fondo tinta aparece el
// «.r» del isotipo, se despliega hasta «.rossetti Studio» y la cortina sube
// para mostrar la página. El script del <head> (layout.tsx) decide si se
// muestra, antes de pintar, para que no se vea la página un instante antes.
// Un clic, una tecla o la rueda la saltean.
const FASE_B = 650; // empieza a desplegarse el logo
const SALIDA = 1950; // sube la cortina
const CORTINA = 1000;

export function Intro() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const el = ref.current;
    if (!el || html.dataset.intro !== "on") return;
    try {
      sessionStorage.setItem("rs-intro", "1");
    } catch {}

    el.dataset.activa = "true";
    const timers: number[] = [];
    let saliendo = false;

    const salir = () => {
      if (saliendo) return;
      saliendo = true;
      el.dataset.fase = "salida";
      // La página empieza a animarse mientras sube la cortina.
      timers.push(window.setTimeout(() => html.removeAttribute("data-intro"), 180));
      timers.push(
        window.setTimeout(() => {
          el.dataset.activa = "false";
        }, CORTINA + 80),
      );
    };

    const raf = requestAnimationFrame(() => {
      el.dataset.fase = "a";
      timers.push(window.setTimeout(() => (el.dataset.fase = "b"), FASE_B));
      timers.push(window.setTimeout(salir, SALIDA));
    });

    window.addEventListener("keydown", salir, { once: true });
    window.addEventListener("wheel", salir, { once: true, passive: true });
    el.addEventListener("pointerdown", salir, { once: true });

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", salir);
      window.removeEventListener("wheel", salir);
      el.removeEventListener("pointerdown", salir);
      // No se tocan los atributos: en desarrollo React monta dos veces y la
      // segunda vuelta tiene que poder retomar la intro.
      delete el.dataset.fase;
    };
  }, []);

  return (
    <div ref={ref} className="intro" aria-hidden>
      <div className="intro-logo">
        <Image src="/marca/logotipo-claro.png" alt="" width={1582} height={384} priority className="h-auto w-full" />
      </div>
      <p className="intro-pie">
        <span>Diseño · Audiovisual · Fotografía · Publicidad</span>
        <span>Resistencia, Chaco</span>
      </p>
      <span className="intro-barra" />
    </div>
  );
}
