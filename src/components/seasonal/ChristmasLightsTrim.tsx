/**
 * Subtle evergreen-wire Capiz string lights trim along the bottom edge of Navbar.
 * Marked no-print and aria-hidden so it never interferes with screen readers or printing.
 */
export default function ChristmasLightsTrim() {
  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none w-full overflow-hidden leading-none select-none bg-gradient-to-r from-[#0a4d32] via-[#991b22] to-[#0a4d32] h-[3px] relative"
    >
      <span className="sr-only" />
    </div>
  );
}

/**
 * Hanging festive string lights garland rendered beneath the sticky navbar bar.
 */
export function HangingStringLights() {
  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none absolute inset-x-0 top-full overflow-hidden h-3.5 select-none z-40"
    >
      <svg
        className="w-full h-3.5"
        preserveAspectRatio="none"
        viewBox="0 0 1200 16"
        fill="none"
      >
        <defs>
          <pattern
            id="pasko-string-lights"
            x="0"
            y="0"
            width="160"
            height="16"
            patternUnits="userSpaceOnUse"
          >
            {/* Scalloped evergreen cord */}
            <path
              d="M0 1 C20 8, 20 8, 40 1 C60 8, 60 8, 80 1 C100 8, 100 8, 120 1 C140 8, 140 8, 160 1"
              stroke="#0a4d32"
              strokeOpacity="0.55"
              strokeWidth="1.2"
              fill="none"
            />
            {/* Bulb 1 — Capiz Gold */}
            <g className="pasko-bulb-a">
              <rect
                x="18.8"
                y="5"
                width="2.4"
                height="2"
                rx="0.5"
                fill="#073824"
              />
              <circle
                cx="20"
                cy="9.5"
                r="4.5"
                fill="#FCD34D"
                fillOpacity="0.28"
              />
              <ellipse cx="20" cy="9.5" rx="2.1" ry="2.8" fill="#FBBF24" />
            </g>
            {/* Bulb 2 — Pasko Crimson */}
            <g className="pasko-bulb-b">
              <rect
                x="58.8"
                y="5"
                width="2.4"
                height="2"
                rx="0.5"
                fill="#073824"
              />
              <circle
                cx="60"
                cy="9.5"
                r="4.5"
                fill="#EF4444"
                fillOpacity="0.24"
              />
              <ellipse cx="60" cy="9.5" rx="2.1" ry="2.8" fill="#DC2626" />
            </g>
            {/* Bulb 3 — Emerald Pine */}
            <g className="pasko-bulb-a">
              <rect
                x="98.8"
                y="5"
                width="2.4"
                height="2"
                rx="0.5"
                fill="#073824"
              />
              <circle
                cx="100"
                cy="9.5"
                r="4.5"
                fill="#10B981"
                fillOpacity="0.25"
              />
              <ellipse cx="100" cy="9.5" rx="2.1" ry="2.8" fill="#15803D" />
            </g>
            {/* Bulb 4 — Warm Capiz Ivory-Amber */}
            <g className="pasko-bulb-b">
              <rect
                x="138.8"
                y="5"
                width="2.4"
                height="2"
                rx="0.5"
                fill="#073824"
              />
              <circle
                cx="140"
                cy="9.5"
                r="4.5"
                fill="#FDE68A"
                fillOpacity="0.3"
              />
              <ellipse cx="140" cy="9.5" rx="2.1" ry="2.8" fill="#F59E0B" />
            </g>
          </pattern>
        </defs>
        <rect width="1200" height="16" fill="url(#pasko-string-lights)" />
      </svg>
    </div>
  );
}
