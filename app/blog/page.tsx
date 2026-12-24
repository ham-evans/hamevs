import Link from "next/link";
import { getAllRaces } from "@/lib/races";

export default function Blog() {
  const races = getAllRaces();

  return (
    <main className="flex flex-1 flex-col items-center px-6 py-24">
      <div className="w-full max-w-lg">
        <h1 className="text-xl font-semibold tracking-tight text-fg">Blog</h1>
        <p className="mt-3 text-sm italic text-fg/50">
          These race blogs are loosely inspired by{" "}
          <a
            href="https://www.chasing-trail.com/p/1411"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-fg"
          >
            Caleb Olson&apos;s substack
          </a>{" "}
          after winning Western States 100 in 2025.
        </p>
        <div className="mt-8 flex flex-col gap-5">
          {races.map((race) => (
            <div key={race.slug}>
              <Link
                href={`/blog/${race.slug}`}
                className="group block"
              >
                <p
                  className={`font-medium decoration-fg/25 underline-offset-[3px] group-hover:underline ${
                    race.recap ? "text-fg" : "text-fg/40"
                  }`}
                >
                  {race.title}
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-fg/50">
                  {[
                    race.date,
                    race.distance,
                    race.time,
                    race.elevation && `${race.elevation} gain`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </Link>
              {race.strava && (
                <a
                  href={race.strava}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 inline-block text-sm text-fg/50 underline underline-offset-4 hover:text-fg"
                >
                  strava
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
