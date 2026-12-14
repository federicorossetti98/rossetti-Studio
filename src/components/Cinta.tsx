import { servicios } from "@/content/site";

// Franja enorme con los servicios que se desliza de costado mientras se hace
// scroll (animación ligada al scroll en CSS, sin JavaScript: ver .cinta en
// globals.css). Entre palabra y palabra, el punto del logo.
export function Cinta() {
  const items = servicios.map((s) => s.nombre);
  const fila = () => (
    <span className="cinta-fila">
      {items.map((n, i) => (
        <span key={n} className="inline-flex items-center">
          {i % 2 ? (
            <em className="font-serif font-normal tracking-[-0.01em]">{n}</em>
          ) : (
            <span className="font-bold tracking-[-0.04em]">{n}</span>
          )}
          <span className="cinta-punto" />
        </span>
      ))}
    </span>
  );

  return (
    <div aria-hidden className="cinta-marco overflow-hidden py-16 md:py-28">
      <div className="cinta text-[clamp(3.2rem,11vw,10rem)] leading-none whitespace-nowrap">
        {fila()}
        {fila()}
        {fila()}
      </div>
    </div>
  );
}
