import type { Look } from "./looks.ts";

const coins = [[14, 33], [33, 34], [24, 29], [17, 21], [31, 22], [24, 14]] as const;

export function Icon({ look: [kind, color] }: { look: Look }) {
  const line = { stroke: "#000", strokeWidth: 2.5, strokeLinejoin: "round" } as const;
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      {kind === "plank" ? (
        <>
          <path d="M6 32L34 6l9 8L15 41z" fill={color} {...line} />
          <path d="M12 31L35 11" stroke="#0005" strokeWidth="2" />
        </>
      ) : (
        coins.map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <ellipse cx={x} cy={y} rx="10" ry="6" fill={color} {...line} />
            <ellipse cx={x - 2} cy={y - 1} rx="4" ry="2" fill="#fff8" />
          </g>
        ))
      )}
    </svg>
  );
}
