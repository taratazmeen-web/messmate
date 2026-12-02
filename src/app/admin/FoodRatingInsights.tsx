
"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Area = "Main Canteen" | "Night Canteen";

type RatingRow = {
  food_item_id: string;
  average_rating: number;
  total_ratings: number;
};

type FoodInsight = {
  id: string;
  name: string;
  average: number | null;
  total: number;
};

const MIN_RATINGS_FOR_RANKING = 5;

const areaDetails: Record<Area, { id: string; catalogue: string }> = {
  "Main Canteen": {
    id: "main_canteen",
    catalogue: "canteen",
  },
  "Night Canteen": {
    id: "night_canteen",
    catalogue: "canteen",
  },
};

export default function FoodRatingInsights() {
  const [activeArea, setActiveArea] = useState<Area>("Main Canteen");
  const [items, setItems] = useState<FoodInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const loadInsights = useCallback(async () => {
    setError("");
    setLoading(true);

    try {
      const area = areaDetails[activeArea];

      const { data: placements, error: placementError } = await supabase
        .from("food_item_placements")
        .select("food_item_id")
        .eq("area_id", area.id);

      if (placementError) throw placementError;

      const itemIds = [
        ...new Set((placements || []).map((item) => item.food_item_id)),
      ];

      if (itemIds.length === 0) {
        setItems([]);
        return;
      }

      const { data: foodItems, error: foodError } = await supabase
        .from("food_items")
        .select("id, name")
        .eq("area_id", area.catalogue)
        .in("id", itemIds)
        .order("name");

      if (foodError) throw foodError;

      const { data: summaries, error: summaryError } = await supabase.rpc(
        "get_food_rating_summaries",
        {
          p_area_id: area.id,
          p_food_item_ids: itemIds,
        }
      );

      if (summaryError) throw summaryError;

      const ratingMap = new Map(
        ((summaries || []) as RatingRow[]).map((rating) => [
          rating.food_item_id,
          {
            average: Number(rating.average_rating),
            total: Number(rating.total_ratings),
          },
        ])
      );

      setItems(
        (foodItems || []).map((food) => {
          const rating = ratingMap.get(food.id);

          return {
            id: food.id,
            name: food.name,
            average: rating?.average ?? null,
            total: rating?.total ?? 0,
          };
        })
      );
    } catch (err) {
      console.error("Could not load food rating insights:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Could not load food rating insights."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeArea]);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  const rankedItems = items.filter(
    (item) => item.total >= MIN_RATINGS_FOR_RANKING
  );

  const highestRated = [...rankedItems].sort(
    (a, b) => (b.average ?? 0) - (a.average ?? 0)
  )[0];

  const lowestRated = [...rankedItems].sort(
    (a, b) => (a.average ?? 0) - (b.average ?? 0)
  )[0];

  return (
    <section className="mt-8 rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-green-700">
            Student feedback
          </p>
          <h2 className="mt-2 text-2xl font-bold text-gray-900">
            Food Rating Insights
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Understand which foods students rate highly and which may need
            attention.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setRefreshing(true);
            loadInsights();
          }}
          disabled={loading}
          className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
        >
          {refreshing ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1">
        {(["Main Canteen", "Night Canteen"] as Area[]).map((area) => (
          <button
            key={area}
            type="button"
            onClick={() => setActiveArea(area)}
            className={`rounded-lg px-3 py-3 text-sm font-semibold transition ${
              activeArea === area
                ? "bg-white text-green-800 shadow-sm"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            {area}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button
            type="button"
            onClick={loadInsights}
            className="ml-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <p className="py-12 text-center text-sm text-gray-500">
          Loading rating insights...
        </p>
      ) : !error ? (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-green-100 bg-green-50/60 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-green-700">
                Highest rated
              </p>
              {highestRated ? (
                <>
                  <h3 className="mt-3 text-lg font-bold text-gray-900">
                    {highestRated.name}
                  </h3>
                  <p className="mt-1 text-sm text-gray-600">
                    ★ {highestRated.average?.toFixed(1)} / 5 ·{" "}
                    {highestRated.total} ratings
                  </p>
                </>
              ) : (
                <p className="mt-3 text-sm text-gray-600">
                  Not enough ratings yet.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Lowest rated
              </p>
              {lowestRated ? (
                <>
                  <h3 className="mt-3 text-lg font-bold text-gray-900">
                    {lowestRated.name}
                  </h3>
                  <p className="mt-1 text-sm text-gray-600">
                    ★ {lowestRated.average?.toFixed(1)} / 5 ·{" "}
                    {lowestRated.total} ratings
                  </p>
                </>
              ) : (
                <p className="mt-3 text-sm text-gray-600">
                  Not enough ratings yet.
                </p>
              )}
            </div>
          </div>

          <div className="mt-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-gray-900">
                All food ratings
              </h3>
              <span className="text-xs text-gray-500">
                {items.length} food items
              </span>
            </div>

            {items.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">
                No food items found for this canteen.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-gray-100">
                {items
                  .slice()
                  .sort((a, b) => {
                    if (a.total !== b.total) return b.total - a.total;
                    return a.name.localeCompare(b.name);
                  })
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900">
                          {item.name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {item.total}{" "}
                          {item.total === 1 ? "rating" : "ratings"}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-bold text-gray-900">
                          {item.average === null
                            ? "—"
                            : `★ ${item.average.toFixed(1)} / 5`}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {item.total >= MIN_RATINGS_FOR_RANKING
                            ? "Eligible for ranking"
                            : `${MIN_RATINGS_FOR_RANKING - item.total} more needed for ranking`}
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <p className="mt-5 rounded-xl bg-gray-50 p-3 text-xs leading-5 text-gray-500">
            Highest and lowest rankings require at least{" "}
            {MIN_RATINGS_FOR_RANKING} ratings per food item. These ratings
            measure student feedback, not actual sales or quantities sold.
          </p>
        </>
      ) : null}
    </section>
  );
}
