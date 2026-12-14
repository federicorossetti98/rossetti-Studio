"use client";

import { useEffect, useRef, useState, type ElementType, type ReactNode, type CSSProperties } from "react";

type Props = {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  delay?: number;
  media?: boolean;
  // texto: sube y aparece. blur: además pasa de desenfocado a nítido.
  // grupo: no se anima solo; anima a sus hijos (por ejemplo, <Palabras>).
  tipo?: "texto" | "blur" | "grupo";
};

const CLASES = { texto: "reveal", blur: "reveal reveal-blur", grupo: "reveal-grupo" };

// Muestra el contenido una sola vez cuando entra en pantalla.
export function Reveal({ children, as: Tag = "div", className = "", delay = 0, media = false, tipo = "texto" }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -80px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      data-visible={visible}
      className={`${media ? "reveal-media" : CLASES[tipo]} ${className}`}
      style={{ "--delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

// Parte un texto en palabras que entran una tras otra, de desenfocadas a
// nítidas. Va dentro de un <Reveal tipo="grupo">. Las partes con em: true
// salen en cursiva serif (Instrument Serif), como los acentos del resto de la web.
export function Palabras({ partes }: { partes: { t: string; em?: boolean }[] }) {
  let i = 0;
  return (
    <>
      {partes.map((p, k) => {
        const palabras = p.t.split(" ").filter(Boolean);
        const spans = palabras.map((w, j) => (
          <span key={j}>
            <span className="palabra" style={{ "--i": i++ } as CSSProperties}>
              {w}
            </span>
            {j < palabras.length - 1 || k < partes.length - 1 ? " " : ""}
          </span>
        ));
        return p.em ? (
          <em key={k} className="font-serif font-normal tracking-[-0.01em]">
            {spans}
          </em>
        ) : (
          <span key={k}>{spans}</span>
        );
      })}
    </>
  );
}
