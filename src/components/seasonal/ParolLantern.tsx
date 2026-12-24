import { useId } from 'react';

interface ParolLanternProps {
  className?: string;
  cordHeight?: number;
}

/**
 * Handcrafted SVG illustration of a traditional Filipino Capiz Parol star lantern
 * with split gold-and-crimson facets, inner sampaguita rosette, bamboo hoop,
 * and twin hanging paper tails (buntot).
 */
export default function ParolLantern({
  className = 'w-28 h-40',
  cordHeight = 22,
}: ParolLanternProps) {
  const uid = useId().replace(/:/g, '');
  const glowId = `parol-glow-${uid}`;
  const goldGradId = `parol-gold-${uid}`;
  const redGradId = `parol-red-${uid}`;

  // Star center at (60, 62 + cordHeight)
  const cy = 54 + cordHeight;

  return (
    <svg
      viewBox={`0 0 120 ${138 + cordHeight}`}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.52" />
          <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="55%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={redGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F87171" />
          <stop offset="50%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
      </defs>

      {/* Soft ambient Capiz lantern halo */}
      <circle cx="60" cy={cy} r="56" fill={`url(#${glowId})`} />

      {/* Hanging cord & brass ring */}
      <line
        x1="60"
        y1="0"
        x2="60"
        y2={cy - 40}
        stroke="#FDE68A"
        strokeOpacity="0.65"
        strokeWidth="1.5"
      />
      <circle
        cx="60"
        cy={cy - 41}
        r="2.6"
        stroke="#FCD34D"
        strokeWidth="1.4"
        fill="#0A4D32"
      />

      {/* Twin festive paper tails (buntot) */}
      <g opacity="0.92">
        <path
          d={`M43 ${cy + 31} C39 ${cy + 49}, 34 ${cy + 61}, 37 ${cy + 78}`}
          stroke="#FCD34D"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d={`M45.5 ${cy + 33} C42 ${cy + 50}, 38 ${cy + 62}, 40.5 ${cy + 75}`}
          stroke="#EF4444"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <polygon
          points={`37,${cy + 74} 41.5,${cy + 80} 37,${cy + 86} 32.5,${cy + 80}`}
          fill="#FCD34D"
        />

        <path
          d={`M77 ${cy + 31} C81 ${cy + 49}, 86 ${cy + 61}, 83 ${cy + 78}`}
          stroke="#FCD34D"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d={`M74.5 ${cy + 33} C78 ${cy + 50}, 82 ${cy + 62}, 79.5 ${cy + 75}`}
          stroke="#EF4444"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <polygon
          points={`83,${cy + 74} 87.5,${cy + 80} 83,${cy + 86} 78.5,${cy + 80}`}
          fill="#FCD34D"
        />
      </g>

      {/* Outer Capiz bamboo hoop & filigree spokes */}
      <circle
        cx="60"
        cy={cy}
        r="38"
        stroke="#FDE68A"
        strokeOpacity="0.78"
        strokeWidth="1.6"
      />
      <circle
        cx="60"
        cy={cy}
        r="33.5"
        stroke="#FCD34D"
        strokeOpacity="0.38"
        strokeWidth="1"
        strokeDasharray="3 3"
      />

      {/* Five-pointed faceted Parol star (5 x 72deg rotations around (60, cy)) */}
      {[0, 72, 144, 216, 288].map(angle => (
        <g key={angle} transform={`rotate(${angle} 60 ${cy})`}>
          {/* Left facet (warm sunlit Capiz gold) */}
          <polygon
            points={`60,${cy} 60,${cy - 38} 49,${cy - 15}`}
            fill={`url(#${goldGradId})`}
            stroke="#FFFBEB"
            strokeOpacity="0.65"
            strokeWidth="0.7"
          />
          {/* Right facet (rich Pasko crimson) */}
          <polygon
            points={`60,${cy} 60,${cy - 38} 71,${cy - 15}`}
            fill={`url(#${redGradId})`}
            stroke="#FFFBEB"
            strokeOpacity="0.55"
            strokeWidth="0.7"
          />
          {/* Outer tip jewel dot */}
          <circle cx="60" cy={cy - 39.5} r="1.8" fill="#FEF3C7" />
        </g>
      ))}

      {/* Inner evergreen & ivory sampaguita medallion */}
      <circle
        cx="60"
        cy={cy}
        r="12"
        fill="#0E6340"
        stroke="#FDE68A"
        strokeWidth="1.3"
      />
      {[36, 108, 180, 252, 324].map(angle => (
        <ellipse
          key={angle}
          cx="60"
          cy={cy - 5.8}
          rx="2.5"
          ry="4.8"
          fill="#FFFBEB"
          fillOpacity="0.92"
          transform={`rotate(${angle} 60 ${cy})`}
        />
      ))}
      <circle cx="60" cy={cy} r="3.4" fill="#FCD34D" />
    </svg>
  );
}
