"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { estudio } from "@/content/site";

// Logo del encabezado: arriba de todo se ve «.rossetti Studio»; al bajar se
// pliega hasta quedar solo el «.r» del isotipo, y se vuelve a desplegar al
// subir o al pasar el mouse. Es el mismo gesto de la intro, al revés.
export function LogoEncabezado() {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let plegado = false;
    const revisar = () => {
      const p = window.scrollY > 140;
      if (p !== plegado) {
        plegado = p;
        el.dataset.plegado = String(p);
      }
    };
    revisar();
    window.addEventListener("scroll", revisar, { passive: true });
    return () => window.removeEventListener("scroll", revisar);
  }, []);

  return (
    <Link ref={ref} href="/" aria-label="Inicio" className="logo-encabezado block">
      <Image src={estudio.logo} alt={estudio.nombre} width={1582} height={384} className="h-9 w-auto" priority />
    </Link>
  );
}
