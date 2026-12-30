export function TeamCrest({
  letter,
  bg,
  fg,
  size = 52,
}: {
  letter: string;
  bg: string;
  fg: string;
  size?: number;
}) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 44 44"
      className="flex-none"
    >
      <path
        d="M22 2L40 7V23C40 33 32 39 22 42C12 39 4 33 4 23V7Z"
        fill={bg}
      />
      <text
        x={22}
        y={29}
        textAnchor="middle"
        fontFamily="Urbanist, sans-serif"
        fontSize={20}
        fontWeight={800}
        fill={fg}
      >
        {letter}
      </text>
    </svg>
  );
}
