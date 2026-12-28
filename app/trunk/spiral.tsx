"use client";

import { useState } from "react";
import Link from "next/link";
import type { TrunkGeometry } from "@/lib/trunk";

export default function Spiral({ g }: { g: TrunkGeometry }) {
  const [active, setActive] = useState<{ label: string; sub: string } | null>(
    null,
  );
  const show = (label: string, sub: string) => () => setActive({ label, sub });
  const hide = () => setActive(null);
  const [nowX, nowY] = g.now;

  return (
    <figure className="not-prose m-0">
      <svg
        viewBox={g.viewBox}
        className="text-fg"
        role="img"
        aria-label="A hand-drawn spiral like tree rings, one loop per year of life"
      >
        <path
          d={g.growth}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.1}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="opacity-45"
        />

        {g.spans.map((s) => (
          <path
            key={s.label}
            d={s.d}
            fill="none"
            stroke="currentColor"
            strokeWidth={3.5}
            strokeLinecap="round"
            className="opacity-20 transition-opacity hover:opacity-40"
            onMouseEnter={show(s.label, s.sub)}
            onMouseLeave={hide}
          />
        ))}

        {g.years.map((y) => (
          <text
            key={y.label}
            x={y.x + 3}
            y={y.y}
            dominantBaseline="central"
            className="fill-current text-[8px] opacity-35"
          >
            {y.label}
          </text>
        ))}

        {g.knots.map((k) => {
          const dot = (
            <g
              onMouseEnter={show(k.label, k.sub)}
              onMouseLeave={hide}
              onFocus={show(k.label, k.sub)}
              onBlur={hide}
            >
              <circle cx={k.x} cy={k.y} r={10} fill="transparent" />
              <circle
                cx={k.x}
                cy={k.y}
                r={k.rx}
                className={`fill-current ${k.href ? "" : "opacity-35"}`}
              />
            </g>
          );
          return k.href ? (
            <Link key={k.sub + k.label} href={k.href} aria-label={k.label}>
              {dot}
            </Link>
          ) : (
            <g key={k.sub + k.label}>{dot}</g>
          );
        })}

        <circle
          cx={nowX}
          cy={nowY}
          r={2.5}
          className="fill-bg"
          stroke="currentColor"
          strokeWidth={1.2}
        />
      </svg>
      <figcaption className="mt-4 h-10 text-center">
        {active ? (
          <>
            <p className="text-sm font-medium text-fg">{active.label}</p>
            <p className="text-xs text-fg/50">{active.sub}</p>
          </>
        ) : (
          <p className="text-xs text-fg/40">
            Each dot is a race. Solid dots link to a recap.
          </p>
        )}
      </figcaption>
    </figure>
  );
}
