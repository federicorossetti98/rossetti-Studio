"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

const TEXTO = "Rossetti Studio · Diseño · Audiovisual · Fotografía · Publicidad · ";

// Sello circular con el isotipo «.r» al centro y el texto girando alrededor.
// Gira solo, despacio, y el scroll lo empuja (para un lado al bajar, para el
// otro al subir). Al pasar el mouse acelera. Flota con un vaivén suave.
export function Sello({ href = "#trabajos", etiqueta = "Ver trabajos" }: { href?: string; etiqueta?: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const giro = useRef<SVGGElement>(null);

  useEffect(() => {
    const el = ref.current;
    const g = giro.current;
    if (!el || !g) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let angulo = 0;
    let empuje = 0; // grados extra que deja el scroll y se van gastando
    let rapidez = 1;
    let objetivo = 1;
    let ultimoY = window.scrollY;
    let antes = performance.now();
    let raf = 0;
    let enPantalla = true;

    const cuadro = (ahora: number) => {
      const dt = Math.min(64, ahora - antes);
      antes = ahora;
      rapidez += (objetivo - rapidez) * 0.06;
      const paso = empuje * 0.12;
      empuje -= paso;
      angulo = (angulo + dt * 0.014 * rapidez + paso) % 360;
      g.style.transform = `rotate(${angulo}deg)`;
      raf = enPantalla ? requestAnimationFrame(cuadro) : 0;
    };

    const alScroll = () => {
      const y = window.scrollY;
      empuje += (y - ultimoY) * 0.35;
      ultimoY = y;
    };
    const entrar = () => (objetivo = 5);
    const salir = () => (objetivo = 1);

    const io = new IntersectionObserver(([e]) => {
      enPantalla = e.isIntersecting;
      if (enPantalla && !raf) {
        antes = performance.now();
        raf = requestAnimationFrame(cuadro);
      }
    });
    io.observe(el);
    raf = requestAnimationFrame(cuadro);
    window.addEventListener("scroll", alScroll, { passive: true });
    el.addEventListener("pointerenter", entrar);
    el.addEventListener("pointerleave", salir);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", alScroll);
      el.removeEventListener("pointerenter", entrar);
      el.removeEventListener("pointerleave", salir);
    };
  }, []);

  return (
    <a ref={ref} href={href} aria-label={etiqueta} className="sello group relative block aspect-square">
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <defs>
          <path id="sello-circulo" d="M100,100 m-82,0 a82,82 0 1,1 164,0 a82,82 0 1,1 -164,0" />
        </defs>
        <g ref={giro} style={{ transformOrigin: "100px 100px" }}>
          <text className="fill-ink text-[12.5px] font-semibold uppercase" textLength={512} lengthAdjust="spacing">
            <textPath href="#sello-circulo">{TEXTO}</textPath>
          </text>
        </g>
        <circle cx="100" cy="100" r="62" className="fill-none stroke-line" strokeWidth="1" />
      </svg>
      <span className="sello-centro absolute inset-[31%] flex items-center justify-center">
        <Image src="/marca/isotipo.png" alt="" width={900} height={792} className="h-auto w-full" />
      </span>
    </a>
  );
}
