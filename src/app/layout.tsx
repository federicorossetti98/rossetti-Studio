import type { Metadata, Viewport } from "next";
import { Inter_Tight, Instrument_Serif } from "next/font/google";
import { estudio } from "@/content/site";
import { Encabezado, Pie } from "@/components/Encabezado";
import { Intro } from "@/components/Intro";
import "./globals.css";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  // Dirección pública de la web. Si se conecta un dominio propio, cambiarla acá.
  metadataBase: new URL("https://rossetti-studio.vercel.app"),
  title: `${estudio.nombre} — Diseño, Audiovisual, Fotografía y Publicidad`,
  description: estudio.descripcion,
  openGraph: {
    title: estudio.nombre,
    description: estudio.lema,
    type: "website",
    locale: "es_AR",
  },
};

export const viewport: Viewport = {
  themeColor: "#f4f2ee",
};

const scriptIntro = `try{if(!sessionStorage.getItem("rs-intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var h=document.documentElement;h.dataset.intro="on";setTimeout(function(){h.removeAttribute("data-intro")},6000)}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${interTight.variable} ${instrumentSerif.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Decide antes de pintar si se muestra la intro (una vez por visita y
            nunca con «reducir movimiento»). Si algo falla, se quita sola a los 6 s. */}
        <script dangerouslySetInnerHTML={{ __html: scriptIntro }} />
      </head>
      <body className="min-h-dvh bg-paper font-sans text-ink">
        <Intro />
        <Encabezado />
        {children}
        <Pie />
      </body>
    </html>
  );
}
