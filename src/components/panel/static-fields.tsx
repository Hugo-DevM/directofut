import { CaretDown } from "@phosphor-icons/react/dist/ssr";

/**
 * Versiones sin JavaScript de Segmented/Chips/Select (mismo aspecto, CSS
 * `peer-checked` o un `<select>` nativo) para formularios GET del
 * directorio público — el filtro se envía con la navegación normal del
 * navegador, sin cliente.
 */
export function SegmentedRadioGroup({
  name,
  label,
  options,
  defaultValue = "",
}: {
  name: string;
  label?: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
}) {
  return (
    <div className="flex flex-col gap-[7px]">
      {label ? <span className="text-base font-extrabold">{label}</span> : null}
      <div className="flex flex-wrap gap-1 rounded-[14px] bg-zinc-200 p-1">
        {options.map((o) => (
          <label key={o.value} className="group relative flex-1">
            <input
              type="radio"
              name={name}
              value={o.value}
              defaultChecked={defaultValue === o.value}
              className="peer sr-only"
            />
            <span className="flex min-h-[46px] cursor-pointer items-center justify-center rounded-[11px] px-3.5 py-1 text-center font-bold whitespace-nowrap peer-checked:bg-white peer-checked:shadow-sm hover:bg-zinc-100 peer-checked:hover:bg-white">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function StaticSelect({
  name,
  label,
  options,
  defaultValue = "",
}: {
  name: string;
  label?: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
}) {
  const id = `select-${name}`;
  return (
    <div className="flex flex-col gap-[7px]">
      {label ? (
        <label htmlFor={id} className="text-base font-extrabold">
          {label}
        </label>
      ) : null}
      <div className="relative">
        <select
          id={id}
          name={name}
          defaultValue={defaultValue}
          className="min-h-[54px] w-full appearance-none rounded-[14px] border-2 border-zinc-300 bg-white px-4 pr-11 font-bold outline-none transition-colors hover:border-zinc-400 focus:border-grass focus:ring-4 focus:ring-grass/15"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <CaretDown
          aria-hidden
          size={16}
          weight="bold"
          className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-zinc-600"
        />
      </div>
    </div>
  );
}

export function ChipCheckboxGroup({
  name,
  label,
  options,
  defaultValues = [],
}: {
  name: string;
  label?: string;
  options: { value: string; label: string }[];
  defaultValues?: string[];
}) {
  return (
    <div className="flex flex-col gap-[7px]">
      {label ? <span className="text-base font-extrabold">{label}</span> : null}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="cursor-pointer">
            <input
              type="checkbox"
              name={name}
              value={o.value}
              defaultChecked={defaultValues.includes(o.value)}
              className="peer sr-only"
            />
            <span className="inline-flex min-h-[46px] items-center rounded-full border-2 border-zinc-300 bg-white px-[17px] font-bold peer-checked:border-forest peer-checked:bg-forest peer-checked:text-white hover:peer-checked:border-forest hover:border-zinc-500">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
