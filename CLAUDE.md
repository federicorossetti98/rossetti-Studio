# Rossetti Studio

Portfolio web de Rossetti Studio (Diseño, Audiovisual, Fotografía, Publicidad), en Resistencia, Chaco, Argentina.

## Idioma

- Responder **siempre en español**, también en mensajes cortos, avisos y explicaciones técnicas.
- Los textos de la web van en español rioplatense (voseo: "escribinos", "¿tenés un proyecto?").
- Mensajes de commit y comentarios en el código, también en español.

## Proyecto

- Next.js (App Router) + Tailwind CSS. Antes de escribir código, leer `AGENTS.md`.
- Todo el contenido (textos, proyectos, redes) está en `src/content/site.ts`.
- Logos en `public/marca/`. Estilo: editorial minimalista.
- Skills de diseño de Emil Kowalski en `.claude/skills/`. No borrarlas.

@AGENTS.md

## Cómo trabajamos

- Publicar = subir a `main`. Vercel (equipo y proyecto `rossetti-studio`) despliega solo en https://rossetti-studio.vercel.app.
- Fotos y videos nuevos: se procesan con `scripts/procesar-medios.py` (WebP de 1600 px, clips MP4 de 6 s sin sonido) y quedan listados en `src/content/piezas.json`. La primera pieza de cada proyecto es la portada.
- Las carpetas compartidas de Google Drive se pueden listar con `https://drive.google.com/embeddedfolderview?id=<ID>` y bajar con `https://drive.usercontent.google.com/download?id=<ID>&export=download`.
- Imagen para compartir: `src/app/opengraph-image.jpg` y `twitter-image.jpg` (1200×630). Si se conecta un dominio propio, cambiar `metadataBase` en `src/app/layout.tsx`.
- Títulos de servicios en Inter Tight Bold; los acentos en cursiva (`<em>`) usan Instrument Serif.
- Antes de subir a `main`, preguntar a Federico: una aprobación anterior no vale para el siguiente cambio. Si dice que "no ve cambios", primero confirmar que lo que mira ya está publicado.
- Git no tiene autor configurado en esta PC: commitear con `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit ...`. La carpeta `LOGOTIPOS/` no se versiona.
- Antes de subir, hacer `git fetch`: otras sesiones también suben a `main`.

## Gustos de diseño (lo que Federico pidió)

- Busca **dinamismo**: movimiento que acompañe el scroll y el contenido, no efectos que persigan al cursor (la burbuja «Ver» que seguía al mouse no le gustó y se quitó).
- **Blur solo en entradas**: nada queda desenfocado en reposo (se notaba mucho en el celular) y no usar `backdrop-blur`; el encabezado y las etiquetas tienen fondo sólido. Sí se usa como transición: textos que entran de borroso a nítido (`Reveal tipo="blur"`, `<Palabras>`) y la intro.
- Las portadas con video se reproducen solas en la grilla (no solo al pasar el mouse).
- Velocidades que le gustaron: título que se arma en 1,8 s; entrada de portadas 0,85 s, escalonadas cada 80 ms; paralaje y lente suaves; fundido a video lento.

## Animaciones del logo

- Gesto de marca: el «.r» (15,2 % izquierdo del logotipo) se despliega hasta «.rossetti Studio» con `clip-path`. Se usa en la intro (`Intro.tsx`), en el encabezado (se pliega al bajar, `LogoEncabezado.tsx`) y en el logo gigante del pie.
- Intro: una vez por visita (`sessionStorage` `rs-intro`); la decide un script en el `<head>` de `layout.tsx` con `data-intro="on"` en `<html>`, que también deja escondida la portada hasta que sube la cortina.
- `MarcaGrande.tsx`: el «.r» gigante al comienzo de la portada. Punto y «r» son máscaras separadas (`public/marca/isotipo-punto.png` e `isotipo-r.png`, sacadas de `LOGOTIPOS/PNG/...-01.png` en 4500 px). El punto cae y rebota al entrar, se arrastra y se lanza (física propia, sin librerías), salta al tocarlo; la «r» se inclina y se hunde con los golpes. Con el scroll se separan (CSS).
- `Sello.tsx`: isotipo con texto girando alrededor, en la sección «El estudio»; gira solo y el scroll lo empuja.
- Cinta de servicios, isotipo de Contacto y logo del pie usan animaciones CSS ligadas al scroll (`animation-timeline`): fluidas en el celular; en navegadores sin soporte quedan quietas.

## Grilla de trabajos (WebGL)

- `src/components/TrabajosGL.tsx`: un canvas fijo (Three.js 0.160) dibuja cada portada encima de su caja HTML. Hace: entrada de abajo hacia arriba, paralaje, zoom en el hover, video en bucle mientras la portada está en pantalla y una lente con separación de colores en los bordes (la de arriba empieza bajo el encabezado).
- **En pantallas táctiles no se usa WebGL** (`(hover: none), (pointer: coarse)`): el canvas seguía al scroll del celular con atraso y se veía borroso. Ahí se ven las imágenes/clips HTML (`Clip` con `soloSinGL`) dentro de `Reveal`.
- Con WebGL activo se pone `data-gl="on"` en `<html>`: oculta el respaldo HTML (`.gl-respaldo`) y activa la entrada de etiquetas y textos (`.entrada` en `globals.css`).
- Trampas ya resueltas: la cámara tiene el eje y invertido (los materiales necesitan `DoubleSide`); el canvas se crea dentro del efecto en cada montaje (React monta dos veces en desarrollo); medir la capa y no `window.innerWidth` (barra de scroll).
- `src/components/Revuelto.tsx`: el título «Trabajos seleccionados» se arma a partir de signos.
- Todo respeta «reducir movimiento».
- Para verificar WebGL: el navegador integrado de Claude no tiene GPU; usar Chrome headless con `--use-angle=swiftshader --enable-unsafe-swiftshader` (o el Chrome de Federico) y sacar capturas.
