import Image from "next/image";
import { estudio, servicios } from "@/content/site";
import { Clip } from "@/components/Clip";
import { Cinta } from "@/components/Cinta";
import { Palabras, Reveal } from "@/components/Reveal";
import { Sello } from "@/components/Sello";
import { Revuelto } from "@/components/Revuelto";
import { Trabajos } from "@/components/Trabajos";

export default function Home() {
  return (
    <>
      <main>
        {/* Portada */}
        <section className="mx-auto max-w-[1400px] px-4 pt-16 pb-12 md:px-10 md:pt-28">
          <Reveal>
            <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line pb-4 text-xs uppercase tracking-[0.18em] text-muted">
              <span>Portfolio — {estudio.ubicacion}</span>
              <span className="inline-flex items-center gap-2.5">
                <span className="punto-vivo" aria-hidden />
                Disponible para nuevos proyectos
              </span>
            </div>
          </Reveal>
          <Reveal tipo="grupo" delay={80}>
            <h1 className="max-w-[16ch] text-[clamp(2.6rem,7.5vw,7rem)] leading-[0.95] font-medium tracking-[-0.035em] text-balance">
              <Palabras
                partes={[{ t: "Imagen y movimiento para marcas que quieren ser" }, { t: "recordadas.", em: true }]}
              />
            </h1>
          </Reveal>
          <div className="mt-8 flex items-end justify-between gap-6 md:mt-10">
            <Reveal tipo="blur" delay={650}>
              <p className="max-w-[46ch] text-lg leading-relaxed text-muted">{estudio.descripcion}</p>
            </Reveal>
            <Reveal tipo="blur" delay={800} className="w-24 shrink-0 md:w-40">
              <Sello />
            </Reveal>
          </div>
        </section>

        <section aria-label="Showreel" className="mx-auto max-w-[1400px] px-4 md:px-10">
          <div className="grid grid-cols-3 gap-2 md:gap-6">
            {estudio.reel.map((src, i) => (
              <Reveal key={src} media delay={200 + i * 90}>
                <div className="relative aspect-[9/16] overflow-hidden bg-tile">
                  <Clip src={src} poster={src.replace(/\.mp4$/, ".webp")} label={`Fragmento ${i + 1} del showreel`} />
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal media delay={470} className="mt-2 md:mt-6">
            <div className="relative aspect-video overflow-hidden bg-tile">
              <Clip
                src={estudio.reelHorizontal}
                poster={estudio.reelHorizontal.replace(/\.mp4$/, ".webp")}
                label="Fragmento del video para YouTube de Mauro Passarino"
              />
            </div>
          </Reveal>
        </section>

        <Cinta />

        {/* Trabajos */}
        <section id="trabajos" className="mx-auto max-w-[1400px] scroll-mt-20 px-4 md:px-10">
          <div className="mb-8 flex items-end justify-between gap-6">
            <h2 className="text-[clamp(2rem,4.5vw,3.75rem)] leading-none font-medium tracking-[-0.03em]">
              <Revuelto texto="Trabajos" />{" "}
              <em className="font-serif font-normal">
                <Revuelto texto="seleccionados" retraso={120} />
              </em>
            </h2>
          </div>
          <Trabajos />
        </section>

        {/* Servicios */}
        <section id="servicios" className="mx-auto max-w-[1400px] scroll-mt-20 px-4 pt-40 md:px-10">
          <h2 className="mb-12 text-[clamp(2rem,4.5vw,3.75rem)] leading-none font-medium tracking-[-0.03em]">
            <Revuelto texto="Servicios" />
          </h2>
          <ol className="border-t border-line">
            {servicios.map((s, i) => (
              <li key={s.nombre} className="servicio border-b border-line">
                <Reveal tipo="blur" className="grid gap-4 py-8 md:grid-cols-12 md:gap-6 md:py-10">
                  <span className="text-sm text-muted tabular-nums md:col-span-1">0{i + 1}</span>
                  <h3 className="font-sans text-4xl font-bold tracking-[-0.03em] md:col-span-4 md:text-5xl">
                    <span className="servicio-nombre">{s.nombre}</span>
                  </h3>
                  <p className="text-lg leading-relaxed md:col-span-4">{s.detalle}</p>
                  <ul className="text-sm leading-7 text-muted md:col-span-3">
                    {s.incluye.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        {/* Estudio */}
        <section id="estudio" className="mx-auto max-w-[1400px] scroll-mt-20 px-4 pt-40 md:px-10">
          <div className="grid gap-10 md:grid-cols-12">
            <p className="text-xs uppercase tracking-[0.18em] text-muted md:col-span-3">El estudio</p>
            <Reveal tipo="grupo" className="md:col-span-9">
              <p className="text-[clamp(1.6rem,3.2vw,2.75rem)] leading-[1.15] tracking-[-0.02em] text-balance">
                <Palabras
                  partes={[
                    {
                      t: `${estudio.nombre} une diseño, cámara y estrategia en un mismo lugar. Así cada marca recibe una identidad, unas fotos y unos videos que hablan`,
                    },
                    { t: "el mismo idioma.", em: true },
                  ]}
                />
              </p>
            </Reveal>
          </div>
        </section>

        {/* Contacto */}
        <section id="contacto" className="mx-auto max-w-[1400px] scroll-mt-20 px-4 pt-40 pb-16 md:px-10">
          <div className="relative overflow-hidden bg-ink px-6 py-16 text-paper md:px-14 md:py-24">
            {/* El isotipo gira mientras la sección pasa por la pantalla. */}
            <div className="isotipo-giro pointer-events-none absolute -right-10 -bottom-12 w-56 opacity-10 md:right-10 md:bottom-10 md:w-80">
              <Image src="/marca/isotipo-claro.png" alt="" width={900} height={792} className="h-auto w-full" />
            </div>
            <p className="mb-6 text-xs uppercase tracking-[0.18em] text-paper/60">¿Tenés un proyecto?</p>
            <h2 className="max-w-[18ch] text-[clamp(2.2rem,6vw,5.5rem)] leading-[0.95] font-medium tracking-[-0.035em]">
              Hablemos por <em className="font-serif font-normal">Instagram.</em>
            </h2>
            <a
              href={estudio.instagram.url}
              target="_blank"
              rel="noreferrer"
              className="press mt-12 inline-flex items-center gap-3 rounded-full bg-paper px-6 py-3.5 text-ink"
            >
              Enviar mensaje a {estudio.instagram.usuario}
              <span aria-hidden>→</span>
            </a>
          </div>
        </section>
      </main>

    </>
  );
}
