export function Jersey({
  shirt,
  ink,
  number,
}: {
  shirt: string;
  ink: string;
  number: number | string;
}) {
  return (
    <svg aria-hidden viewBox="0 0 300 270" className="block w-full">
      <path
        d="M98 20L128 8Q150 40 172 8L202 20L286 74L256 132L222 112V270H78V112L44 132L14 74Z"
        fill={shirt}
      />
      <path d="M128 8Q150 40 172 8" stroke={ink} strokeWidth={7} fill="none" />
      <path d="M28 84L55 124M272 84L245 124" stroke={ink} strokeWidth={6} />
      <text
        x={150}
        y={205}
        textAnchor="middle"
        fontFamily="'Saira Semi Condensed', 'Arial Narrow', sans-serif"
        fontSize={128}
        fontWeight={800}
        letterSpacing={-5}
        fill={ink}
      >
        {number}
      </text>
    </svg>
  );
}
