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
      <span className="text-[var(--foreground)]/80">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        className="rounded-lg border border-black/15 px-3 py-2 outline-none focus-visible:border-[var(--color-grass)]"
      />
    </label>
  );
}
