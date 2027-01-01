import type { ReactNode } from "react";

export function Popover({
  align = "left",
  className = "",
  children,
}: {
  align?: "left" | "right";
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`absolute top-[calc(100%+8px)] z-40 min-w-full rounded-[18px] bg-white p-4 shadow-[0_2px_4px_rgba(9,9,11,0.08),0_18px_48px_rgba(9,9,11,0.2)] ${
        align === "right" ? "right-0" : "left-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}
