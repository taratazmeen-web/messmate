
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const areas = [
  {
    name: "Mess",
    description: "Explore breakfast, lunch, snacks and dinner.",
    href: "/mess",
    icon: "🍽️",
  },
  {
    name: "Main Canteen",
    description: "Find food available at the main canteen.",
    href: "/canteen/main",
    icon: "☕",
  },
  {
    name: "Night Canteen",
    description: "Check evening snacks and dinner.",
    href: "/canteen/night",
    icon: "🌙",
  },
];

const thoughts = [
  {
    quote: "Good food. Good company. A better campus day.",
    author: "A little MessMate reminder",
  },
  {
    quote: "Take a break. You've earned a good meal.",
    author: "A little MessMate reminder",
  },
  {
    quote: "Big goals need good meals and proper breaks.",
    author: "A little MessMate reminder",
  },
  {
    quote: "One meal at a time. One step closer to your goals.",
    author: "A little MessMate reminder",
  },
  {
    quote: "Make time to eat. Your future self will thank you.",
    author: "A little MessMate reminder",
  },
  {
    quote: "Some of the best campus memories happen over food.",
    author: "A little MessMate reminder",
  },
  {
    quote: "You've got things to do. Let's make finding food easier.",
    author: "A little MessMate reminder",
  },
];

export default function Home() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [thought, setThought] = useState(thoughts[0]);

  useEffect(() => {
    const today = new Date();

    const dayNumber = Math.floor(
      Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
      ) / 86400000
    );

    const thoughtIndex = dayNumber % thoughts.length;

    setThought(thoughts[thoughtIndex]);
  }, []);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = search.trim();

    if (query) {
      router.push(`/search?query=${encodeURIComponent(query)}`);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f8f3] px-5 py-8 text-gray-900 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <a href="/" className="text-3xl font-bold">
            MessMate<span className="text-green-700">.</span>
          </a>

          <a
            href="/admin"
            className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold transition hover:border-green-600 hover:text-green-700"
          >
            Admin Login →
          </a>
        </header>

        <section className="mt-10 rounded-3xl border border-green-100 bg-[#edf3e9] p-7 sm:mt-14 sm:p-10">
          <p className="text-xs font-bold tracking-[0.2em] text-green-800">
            A LITTLE THOUGHT FOR TODAY
          </p>

          <div className="mt-5 max-w-3xl">
            <span className="text-4xl">💭</span>

            <h2 className="mt-4 text-2xl font-bold leading-snug sm:text-4xl">
              "{thought.quote}"
            </h2>

            <p className="mt-4 text-sm text-gray-500">
              — {thought.author}
            </p>
          </div>
        </section>

        <section className="pt-14 sm:pt-16">
          <p className="text-sm font-semibold tracking-[0.2em] text-green-700">
            CAMPUS FOOD, SIMPLIFIED
          </p>

          <h1 className="mt-4 text-4xl font-bold sm:text-6xl">
            Hungry?
            <br />
            Find it before you walk.
          </h1>

          <p className="mt-5 max-w-xl leading-7 text-gray-500">
            Check what's available across your campus. Search for your
            favourite food or explore the different food areas.
          </p>
        </section>

        <section className="mt-10">
          <form onSubmit={handleSearch}>
            <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm sm:flex-row">
              <div className="flex flex-1 items-center gap-3 px-3">
                <span className="text-xl">🔍</span>

                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search food... e.g. Chicken Puff, Idli, Coffee"
                  className="w-full bg-transparent py-3 text-sm outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={!search.trim()}
                className="rounded-xl bg-green-700 px-7 py-3 font-semibold text-white transition hover:bg-green-800 disabled:opacity-50"
              >
                Search food
              </button>
            </div>
          </form>

          <p className="mt-3 text-xs text-gray-400">
            Search across Mess, Main Canteen and Night Canteen.
          </p>
        </section>

        <section className="mt-16">
          <p className="text-sm font-semibold text-green-700">
            EXPLORE CAMPUS
          </p>

          <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
            Choose your food area
          </h2>

          <div className="mt-7 grid gap-5 md:grid-cols-3">
            {areas.map((area) => (
              <a
                key={area.name}
                href={area.href}
                className="group rounded-2xl border border-gray-200 bg-white p-7 transition hover:-translate-y-1 hover:border-green-600 hover:shadow-md"
              >
                <span className="text-4xl">{area.icon}</span>

                <h3 className="mt-6 text-xl font-bold transition group-hover:text-green-700">
                  {area.name}
                </h3>

                <p className="mt-3 text-sm leading-6 text-gray-500">
                  {area.description}
                </p>

                <p className="mt-6 text-sm font-semibold text-green-700">
                  Explore area →
                </p>
              </a>
            ))}
          </div>
        </section>

        <footer className="mt-16 border-t border-gray-200 py-7 text-sm text-gray-400">
          MessMate · Your campus food companion
        </footer>
      </div>
    </main>
  );
}
