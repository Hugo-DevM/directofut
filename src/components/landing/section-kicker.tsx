export function SectionKicker({
  n,
  label,
  tone = "light",
  badgeBg,
}: {
  n: number;
  label: string;
  tone?: "light" | "dark";
  badgeBg?: string;
}) {
  const dark = tone === "dark";
  return (
    <div className="flex items-center gap-4">
      <span
        className={`rounded-full px-4.5 py-1.5 text-base font-bold ${
          dark ? "bg-zinc-800 text-zinc-50" : "bg-surface text-zinc-950"
        }`}
        style={badgeBg ? { background: badgeBg } : undefined}
      >
        <span className="font-mono mr-2.5 font-semibold">{n}</span>
        {label}
      </span>
      <span
        aria-hidden
        className={`h-[7px] w-[7px] rounded-full ${dark ? "bg-zinc-50" : "bg-zinc-950"}`}
      />
      <span
        aria-hidden
        className={`h-px flex-1 ${dark ? "bg-zinc-700" : "bg-zinc-300"}`}
      />
      <span
        aria-hidden
        className={`h-[7px] w-[7px] rounded-full ${dark ? "bg-zinc-50" : "bg-zinc-950"}`}
      />
    </div>
  );
}
