const POSITION_COLORS: Record<string, { background: string; color: string }> = {
  Portero: { background: "#ffb224", color: "#2b1800" },
};

const DEFAULT_COLORS = { background: "#0f7a3d", color: "#ffffff" };

function jerseyColors(position: string | null) {
  if (!position) return DEFAULT_COLORS;
  return POSITION_COLORS[position] ?? DEFAULT_COLORS;
}

function lastNameSize(lastName: string) {
  return Math.min(12, 47 / (Math.max(1, lastName.length) * 0.58)).toFixed(1);
}

export function jerseyDisplayName(lastName: string) {
  return lastName.trim().split(" ")[0] || "Apellido";
}

export function Jersey({
  lastName,
  number,
  position,
  className = "",
}: {
  lastName: string;
  number: number | string;
  position: string | null;
  className?: string;
}) {
  const { background, color } = jerseyColors(position);
  const shortName = jerseyDisplayName(lastName);

  return (
    <span
      aria-hidden
      className={`relative mx-auto block w-full max-w-[168px] [container-type:inline-size] ${className}`}
      style={{ color: background }}
    >
      <svg viewBox="0 0 300 278" className="h-auto w-full">
        <path
          d="M98 20L128 8Q150 40 172 8L202 20L286 74L256 132L222 112V270H78V112L44 132L14 74Z"
          fill="currentColor"
        />
      </svg>
      <span
        className="font-display absolute top-[23%] right-[20%] left-[20%] text-center leading-[1.1] whitespace-nowrap uppercase"
        style={{ color, fontSize: `${lastNameSize(shortName)}cqw` }}
      >
        {shortName}
      </span>
      <span
        className="font-display absolute top-[42%] right-0 left-0 text-center leading-none"
        style={{ color, fontSize: "42cqw" }}
      >
        {number}
      </span>
    </span>
  );
}
