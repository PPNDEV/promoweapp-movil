/**
 * El escudo aparece en la cabecera, el pie y la pantalla de carga, siempre a
 * 46 px (móvil) o 78 px (escritorio). Servirlo como el PNG de 176 px costaba
 * 15,6 KB por dibujar 46: WebP y la variante de 128 px lo dejan en 9,4 KB.
 *
 * El PNG sigue existiendo para el favicon del HTML y para el PDF de encuestas,
 * que usa jsPDF y no acepta WebP.
 */
const base = import.meta.env.BASE_URL;

const CREST_SRCSET = `${base}escudo-128.webp 128w, ${base}escudo-vector-02-247x300.webp 176w`;
const CREST_SIZES = "(max-width: 900px) 46px, 78px";
const CREST_FALLBACK = `${base}escudo-vector-02-247x300.png`;

export default function SiteCrest({
  alt,
  className = "logo-image",
  eager = false,
  width,
  height,
}) {
  return (
    <img
      src={CREST_FALLBACK}
      srcSet={CREST_SRCSET}
      sizes={CREST_SIZES}
      alt={alt}
      className={className}
      width={width}
      height={height}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
    />
  );
}
