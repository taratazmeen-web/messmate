
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type AreaId = "mess" | "main_canteen" | "night_canteen";

type Status =
  | "Available"
  | "Unavailable"
  | "Not listed"
  | "Menu not published";

type FoodItem = {
  id: string;
  name: string;
  area_id: string;
};

type AreaResult = {
  areaId: AreaId;
  areaName: string;
  status: Status;
};

type SearchResult = {
  id: string;
  name: string;
  areas: AreaResult[];
};

const areas: { id: AreaId; name: string }[] = [
  { id: "mess", name: "Mess" },
  { id: "main_canteen", name: "Main Canteen" },
  { id: "night_canteen", name: "Night Canteen" },
];

function getTodayDate() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function SearchPage() {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const query = params.get("query") || "";

    if (query) {
      setSearch(query);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function searchFood() {
      const query = search.trim();

      if (query.length < 2) {
        setResults([]);
        setError("");
        setLoading(false);
        setSearched(false);
        return;
      }

      setLoading(true);
      setError("");
      setSearched(true);

      try {
        const { data: foodItems, error: foodError } = await supabase
          .from("food_items")
          .select("id, name, area_id")
          .in("area_id", ["mess", "canteen"])
          .ilike("name", `%${query}%`);

        if (foodError) throw foodError;

        if (!foodItems || foodItems.length === 0) {
          if (!cancelled) {
            setResults([]);
            setLoading(false);
          }
          return;
        }

        const typedFoodItems = foodItems as FoodItem[];
        const foodIds = typedFoodItems.map((item) => item.id);
        const today = getTodayDate();

        const { data: menus, error: menuError } = await supabase
          .from("daily_menus")
          .select("id, area_id")
          .in("area_id", ["mess", "main_canteen", "night_canteen"])
          .eq("menu_date", today)
          .eq("status", "published");

        if (menuError) throw menuError;

        const publishedMenus = menus || [];
        const menuIds = publishedMenus.map((menu) => menu.id);

        const { data: placements, error: placementError } =
          await supabase
            .from("food_item_placements")
            .select("food_item_id, area_id, meal_category")
            .in("food_item_id", foodIds)
            .in("area_id", ["mess", "main_canteen", "night_canteen"]);

        if (placementError) throw placementError;

        let availability: {
          menu_id: string;
          food_item_id: string;
          status: string;
        }[] = [];

        if (menuIds.length > 0) {
          const { data, error: availabilityError } = await supabase
            .from("daily_availability")
            .select("menu_id, food_item_id, status")
            .in("menu_id", menuIds);

          if (availabilityError) throw availabilityError;

          availability = data || [];
        }

        const searchResults: SearchResult[] = typedFoodItems.map(
          (food) => {
            const foodAreas: AreaResult[] = areas.map((area) => {
              const correctCatalogue =
                area.id === "mess"
                  ? food.area_id === "mess"
                  : food.area_id === "canteen";

              const menu = publishedMenus.find(
                (item) => item.area_id === area.id
              );

              // First check whether this food belongs to the area's catalogue.
              if (!correctCatalogue) {
                return {
                  areaId: area.id,
                  areaName: area.name,
                  status: "Not listed",
                };
              }

              // Only then check whether today's menu is published.
              if (!menu) {
                return {
                  areaId: area.id,
                  areaName: area.name,
                  status: "Menu not published",
                };
              }

              const placement = (placements || []).find(
                (item) =>
                  item.food_item_id === food.id &&
                  item.area_id === area.id
              );

              if (!placement) {
                return {
                  areaId: area.id,
                  areaName: area.name,
                  status: "Not listed",
                };
              }

              const itemAvailability = availability.find(
                (item) =>
                  item.menu_id === menu.id &&
                  item.food_item_id === food.id
              );

              return {
                areaId: area.id,
                areaName: area.name,
                status:
                  itemAvailability?.status === "available"
                    ? "Available"
                    : "Unavailable",
              };
            });

            return {
              id: food.id,
              name: food.name,
              areas: foodAreas,
            };
          }
        );

        if (!cancelled) {
          setResults(searchResults);
          setLoading(false);
        }
      } catch (err) {
        console.error("Food search error:", err);

        if (!cancelled) {
          setError("Could not complete your search. Please try again.");
          setLoading(false);
        }
      }
    }

    searchFood();

    return () => {
      cancelled = true;
    };
  }, [search]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = search.trim();

    if (query) {
      router.push(`/search?query=${encodeURIComponent(query)}`);
    }
  }

  function statusStyle(status: Status) {
    if (status === "Available") {
      return "bg-green-100 text-green-800";
    }

    if (status === "Unavailable") {
      return "bg-red-100 text-red-800";
    }

    if (status === "Menu not published") {
      return "bg-yellow-100 text-yellow-800";
    }

    return "bg-gray-100 text-gray-600";
  }

  return (
    <main className="min-h-screen bg-[#f8f8f3] px-5 py-8 text-gray-900 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between gap-4">
          <a href="/" className="text-3xl font-bold">
            MessMate<span className="text-green-700">.</span>
          </a>

          <a href="/" className="text-sm font-semibold text-green-700">
            ← Home
          </a>
        </header>

        <section className="pt-12">
          <h1 className="text-3xl font-bold sm:text-4xl">
            Find your food
          </h1>

          <p className="mt-3 text-gray-500">
            Search across Mess, Main Canteen and Night Canteen.
          </p>

          <form onSubmit={handleSubmit} className="mt-7">
            <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm sm:flex-row">
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search food... e.g. Egg, Idli, Chicken Puff"
                className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm outline-none"
              />

              <button
                type="submit"
                disabled={!search.trim()}
                className="rounded-xl bg-green-700 px-7 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
              >
                Search
              </button>
            </div>
          </form>
        </section>

        <section className="mt-10">
          {loading && (
            <p className="py-8 text-center text-gray-500">
              Searching campus food...
            </p>
          )}

          {error && (
            <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {error}
            </p>
          )}

          {!loading && !error && searched && results.length === 0 && (
            <p className="rounded-xl border bg-white p-6 text-center text-gray-500">
              No matching food items found. Try another search.
            </p>
          )}

          {!loading && !error && results.length > 0 && (
            <>
              <h2 className="mb-5 text-xl font-bold">
                Search results ({results.length})
              </h2>

              <div className="space-y-5">
                {results.map((food) => (
                  <article
                    key={food.id}
                    className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6"
                  >
                    <h3 className="text-xl font-bold">{food.name}</h3>

                    <div className="mt-5 grid gap-3 sm:grid-cols-3">
                      {food.areas.map((area) => (
                        <div
                          key={area.areaId}
                          className="rounded-xl bg-gray-50 p-4"
                        >
                          <p className="text-sm font-semibold">
                            {area.areaName}
                          </p>

                          <span
                            className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(area.status)}`}
                          >
                            {area.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {!loading && !error && !searched && (
            <p className="py-8 text-center text-gray-400">
              Type at least two letters to search for food.
            </p>
          )}
        </section>

        <footer className="mt-16 border-t border-gray-200 py-7 text-sm text-gray-400">
          MessMate · Your campus food companion
        </footer>
      </div>
    </main>
  );
}
