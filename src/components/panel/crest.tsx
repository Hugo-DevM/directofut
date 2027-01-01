const CREST_CLIP =
  "path('M17 0C12 3 6 4 0 4V20C0 29 7 35 17 38C27 35 34 29 34 20V4C28 4 22 3 17 0Z')";

// El escudo base es una caja de 34x38 con el texto ya afinado a ese tamaño
// (pb-[3px], text-base); los tamaños grandes usan `zoom` (igual que
// `.cr.x{zoom:1.9}` en el diseño original) en vez de escalar ancho/alto/
// tipografía por separado — así las iniciales quedan centradas igual sin
// importar el tamaño, nunca recortadas por el escudo al angostarse abajo.
const CREST_ZOOM = {
  sm: 1,
  lg: 1.9,
  xl: 3,
} as const;

export function TeamCrest({
  initials,
  background,
  color,
  size = "sm",
  logoUrl,
}: {
  initials: string;
  background: string;
  color: string;
  size?: "sm" | "lg" | "xl";
  logoUrl?: string | null;
}) {
  const zoom = CREST_ZOOM[size];

  if (logoUrl) {
    return (
      <span
        aria-hidden
        className="inline-flex h-[38px] w-[34px] shrink-0 items-center justify-center overflow-hidden"
        style={{ clipPath: CREST_CLIP, WebkitClipPath: CREST_CLIP, zoom }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- logo externo sin dominio fijo, sin subida de archivos todavía (sin Storage) */}
        <img src={logoUrl} alt="" className="h-full w-full object-cover" />
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className="inline-flex h-[38px] w-[34px] shrink-0 items-center justify-center pb-[3px] text-base font-extrabold"
      style={{
        background,
        color,
        clipPath: CREST_CLIP,
        WebkitClipPath: CREST_CLIP,
        zoom,
      }}
    >
      {initials}
    </span>
  );
}

export function Avatar({ initials }: { initials: string }) {
  return (
    <span className="inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-forest font-extrabold text-white">
      {initials}
    </span>
  );
}
