import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { SectionKicker } from "./section-kicker";
import { CONTACT_EMAIL, whatsappUrl } from "./contact";

export function Pricing() {
  return (
    <section
      id="precio"
      className="bg-surface px-4 pt-10 pb-26 sm:px-8 md:px-16"
    >
      <SectionKicker n={7} label="Precio" badgeBg="#ffffff" />
      <div className="my-12 flex flex-wrap items-end justify-between gap-x-10 gap-y-7">
        <h2 className="font-display m-0 ml-0 text-[clamp(38px,5.2vw,76px)] leading-[0.94] font-extrabold tracking-[-0.025em] uppercase md:ml-[clamp(0px,7vw,100px)]">
          Un precio
          <br />
          <span className="text-grass">por organización</span>
        </h2>
        <p className="m-0 flex-[0_1_380px] text-xl text-zinc-700">
          Una sola suscripción por organización: arma todas las ligas y
          torneos que quieras, no se cobra por liga.
        </p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-5">
        <div className="flex flex-col items-start gap-5 rounded-2xl bg-forest p-8 text-zinc-50">
          <strong className="text-[22px]">Liga piloto</strong>
          <span className="font-mono text-[clamp(34px,4.4vw,60px)] leading-none font-semibold tracking-[-0.05em] text-amber">
            $0 MXN
          </span>
          <span className="text-[#d9eadf]">
            Gratis durante el piloto: ligas y torneos sin límite, sin
            tarjeta ni compromiso.
          </span>
          <a
            href="#precio"
            className="cta mt-7 inline-flex min-h-[50px] items-center gap-3 rounded-full bg-amber px-6 font-bold text-amber-ink"
          >
            Apartar mi lugar
            <ArrowRight aria-hidden weight="bold" size={18} />
          </a>
        </div>
        <div className="flex flex-col items-start gap-5 rounded-2xl bg-white p-8">
          <strong className="text-[22px]">Después del piloto</strong>
          <span className="font-mono text-[clamp(34px,4.4vw,60px)] leading-none font-semibold tracking-[-0.05em]">
            $899 MXN + IVA
          </span>
          <span className="text-zinc-700">
            Al mes, por organización — sin importar cuántas ligas o
            torneos tengas.
          </span>
        </div>
      </div>
      <p className="mt-8 max-w-[640px] text-lg text-zinc-700">
        ¿Tu liga necesita algo distinto, o te interesa tener el sistema
        integrado a tu propia página? Lo hacemos a la medida —{" "}
        <a
          href={whatsappUrl("Hola, me interesa personalizar directofut para mi liga.")}
          target="_blank"
          rel="noreferrer"
          className="font-semibold underline underline-offset-4"
        >
          escríbenos por WhatsApp
        </a>{" "}
        o a{" "}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold underline underline-offset-4">
          {CONTACT_EMAIL}
        </a>
        .
      </p>
    </section>
  );
}
