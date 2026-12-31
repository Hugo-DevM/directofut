export function FormField({
  name,
  label,
  type = "text",
  autoComplete,
  required = true,
  defaultValue,
}: {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  defaultValue?: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
        {label}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus-visible:border-grass"
      />
    </label>
  );
}
