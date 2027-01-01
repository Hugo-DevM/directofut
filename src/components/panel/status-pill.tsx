import type { ReactNode } from "react";

const TONES = {
  neutral: { bg: "bg-zinc-200", text: "text-zinc-800", dot: "bg-zinc-500" },
  amber: { bg: "bg-[#ffe3ab]", text: "text-amber-ink", dot: "bg-[#c77700]" },
  forest: { bg: "bg-[#d7efe0]", text: "text-forest", dot: "bg-grass" },
  red: { bg: "bg-[#fbe0dc]", text: "text-[#8f1b12]", dot: "bg-[#b42318]" },
} as const;

export function StatusPill({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  const t = TONES[tone];
  return (
    <span
      className={`inline-flex min-h-8 items-center gap-2 rounded-full px-3.5 text-base font-bold whitespace-nowrap ${t.bg} ${t.text}`}
    >
      <span aria-hidden className={`h-[9px] w-[9px] rounded-full ${t.dot}`} />
      {children}
    </span>
  );
}
