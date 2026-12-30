import { SectionKicker } from "./section-kicker";

const FORMATS = [
  "Fut 5",
  "Fut 7",
  "Fut 11",
  "Varonil",
  "Femenil",
  "Infantil",
  "Veteranos",
];

export function Formats() {
  return (
    <section className="px-4 pt-20 pb-24 sm:px-8 md:px-16">
      <SectionKicker n={1} label="Para quién" />
      <h2 className="font-display my-[72px] text-right text-[clamp(38px,5.2vw,76px)] leading-[0.94] font-extrabold tracking-[-0.025em] uppercase">
        Para todo el fut
        <br />
        de la bahía
      </h2>
      <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:flex sm:flex-wrap sm:justify-between sm:gap-y-4">
        {FORMATS.map((f) => (
          <span
            key={f}
            className="font-display text-[clamp(26px,2.6vw,38px)] leading-[1.1] font-extrabold text-zinc-500 uppercase"
          >
            {f}
          </span>
        ))}
      </div>
    </section>
  );
}
