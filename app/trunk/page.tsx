import type { Metadata } from "next";
import { getAllRaces } from "@/lib/races";
import { buildTrunk, type TrunkInput } from "@/lib/trunk";
import Spiral from "./spiral";

export const metadata: Metadata = {
  title: "Trunk · Hamilton Evans",
};

// The run streak hit day 700 on 2026-11-16 and closed out at 722 days on
// 2026-12-08, so day 1 falls 699 days before day 700.
const STREAK_DAY_700 = Date.UTC(2026, 10, 16);
const DAY = 86_400_000;

// The page is static, so the spiral grows to wherever "today" was at build.
const BUILT_AT = Date.now();

const spans: TrunkInput["spans"] = [
  {
    label: "Run streak · 722 days",
    start: new Date(STREAK_DAY_700 - 699 * DAY).toISOString().slice(0, 10),
    end: "2026-12-08",
  },
];

export default function TrunkPage() {
  const events: TrunkInput["events"] = getAllRaces().map((race) => ({
    label: race.title,
    date: race.date,
    href: race.recap ? `/blog/${race.slug}` : undefined,
  }));

  return (
    <main className="flex flex-1 flex-col items-center px-6 py-24">
      <div className="w-full max-w-lg">
        <h1 className="text-xl font-semibold tracking-tight text-fg">Trunk</h1>
        <p className="mt-3 text-sm text-fg/50">
          One growth line, winding out from the day I was born to today, a ring
          per year of life. Wider rings are years with more races.
        </p>
        <div className="mt-10">
          <Spiral
            g={buildTrunk({ born: "1997-12-17", now: BUILT_AT, events, spans })}
          />
        </div>
      </div>
    </main>
  );
}
