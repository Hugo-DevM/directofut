import { CONTACT_EMAIL, CONTACT_PHONE_DISPLAY, whatsappUrl } from "./contact";

const FOOTER_LINKS = [
  { href: "#inicio", label: "Inicio" },
  { href: "#partidos", label: "Partidos" },
  { href: "#jugadores", label: "Jugadores" },
  { href: "#precio", label: "Precio" },
];

export function SiteFooter() {
  return (
    <footer className="px-4 pt-14 pb-8 sm:px-8 md:px-16">
      <div className="flex flex-wrap justify-between gap-x-10 gap-y-3.5 font-bold">
        <div className="flex flex-wrap gap-x-8 gap-y-2">
          {FOOTER_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="inline-flex min-h-11 items-center">
              {link.label}
            </a>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-2">
          <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex min-h-11 items-center">
            {CONTACT_EMAIL}
          </a>
          <a
            href={whatsappUrl("Hola, quiero más información sobre directofut.")}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center"
          >
            WhatsApp {CONTACT_PHONE_DISPLAY}
          </a>
        </div>
      </div>
      <svg
        aria-hidden
        viewBox="0 0 1312 262"
        className="my-12 block w-full"
      >
        <text
          x={-6}
          y={250}
          textLength={1322}
          lengthAdjust="spacingAndGlyphs"
          fontFamily="'Saira Semi Condensed', 'Arial Narrow', sans-serif"
          fontSize={330}
          fontWeight={800}
          fill="#09090b"
        >
          DIRECTO
          <tspan fill="#0f7a3d">FUT</tspan>
        </text>
      </svg>
      <div className="flex flex-wrap justify-between gap-x-8 gap-y-2 text-zinc-600">
        <span>© 2026 directofut</span>
        <span>Puerto Vallarta y Bahía de Banderas</span>
      </div>
    </footer>
  );
}
