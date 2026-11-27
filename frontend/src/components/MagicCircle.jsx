const RUNES = ["✦", "☾", "★", "❀", "✧", "☽", "✶", "❋", "✵", "✷", "❃", "✹"];

function ticks(count, radius, inner, outer) {
  return Array.from({ length: count }, (_, index) => {
    const angle = (Math.PI * 2 * index) / count;
    const long = index % 6 === 0;
    const start = radius - (long ? outer : inner);
    const end = radius;
    return (
      <line
        key={index}
        x1={50 + Math.cos(angle) * start}
        y1={50 + Math.sin(angle) * start}
        x2={50 + Math.cos(angle) * end}
        y2={50 + Math.sin(angle) * end}
        stroke={long ? "url(#sakura-magic)" : "rgba(255,183,213,0.38)"}
        strokeWidth={long ? 1.4 : 0.6}
      />
    );
  });
}

function starPoints(outer, inner, points = 10) {
  return Array.from({ length: points * 2 }, (_, index) => {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = (Math.PI * index) / points - Math.PI / 2;
    return `${50 + Math.cos(angle) * radius},${50 + Math.sin(angle) * radius}`;
  }).join(" ");
}

export default function MagicCircle({
  size = 360,
  className = "",
  spinning = true,
  showRunes = true,
  style,
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={`magic-circle ${spinning ? "is-spinning" : ""} ${className}`}
      style={style}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sakura-magic" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff9dc6" />
          <stop offset="45%" stopColor="#ffd479" />
          <stop offset="100%" stopColor="#74f0ff" />
        </linearGradient>
        <radialGradient id="sakura-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(255,126,182,0.24)" />
          <stop offset="60%" stopColor="rgba(255,126,182,0.06)" />
          <stop offset="100%" stopColor="rgba(255,126,182,0)" />
        </radialGradient>
        <filter id="sakura-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="0.7" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <circle cx="50" cy="50" r="47" fill="url(#sakura-core)" />
      <g filter="url(#sakura-glow)">
        <circle
          cx="50"
          cy="50"
          r="46.5"
          fill="none"
          stroke="url(#sakura-magic)"
          strokeWidth="0.7"
          strokeDasharray="0.4 2.2"
          opacity="0.75"
        />
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="rgba(255,212,121,0.55)"
          strokeWidth="0.45"
        />
        <g className="mc-layer mc-spin-slow">
          {ticks(72, 44, 0.8, 2.1)}
          <circle
            cx="50"
            cy="50"
            r="39.5"
            fill="none"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="0.35"
            strokeDasharray="2 1.4"
          />
        </g>
        <g className="mc-layer mc-spin-reverse">
          <polygon
            points={starPoints(31, 13)}
            fill="none"
            stroke="url(#sakura-magic)"
            strokeWidth="0.55"
            opacity="0.8"
          />
          <polygon
            points={starPoints(22, 9, 5)}
            fill="none"
            stroke="rgba(116,240,255,0.55)"
            strokeWidth="0.45"
          />
        </g>
        <g className="mc-layer mc-spin-medium">
          <circle
            cx="50"
            cy="50"
            r="34"
            fill="none"
            stroke="rgba(255,183,213,0.5)"
            strokeWidth="0.4"
            strokeDasharray="5 3"
          />
          <circle
            cx="50"
            cy="50"
            r="26"
            fill="none"
            stroke="rgba(255,212,121,0.35)"
            strokeWidth="0.35"
          />
        </g>
        {showRunes
          ? RUNES.map((rune, index) => {
              const angle = (Math.PI * 2 * index) / RUNES.length - Math.PI / 2;
              return (
                <text
                  key={rune + index}
                  x={50 + Math.cos(angle) * 36.5}
                  y={50 + Math.sin(angle) * 36.5}
                  fill="rgba(255,214,240,0.78)"
                  fontSize="2.6"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="mc-rune"
                >
                  {rune}
                </text>
              );
            })
          : null}
        <circle
          cx="50"
          cy="50"
          r="3.2"
          fill="none"
          stroke="url(#sakura-magic)"
          strokeWidth="0.8"
        />
        <circle cx="50" cy="50" r="1" fill="#ffe3f0" />
      </g>
    </svg>
  );
}
