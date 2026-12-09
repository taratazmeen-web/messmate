
"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import FoodRating from "./FoodRating";

type Category = "Breakfast" | "Lunch" | "Snacks" | "Dinner";

type FoodItem = {
  id: string;
  name: string;
  price: number | null;
};

type Props = {
  areaId: string;
  areaName: string;
  categories: Category[];
};

export default function StudentAreaMenu({
  areaId,
  areaName,
  categories,
}: Props) {
  const [selectedCategory, setSelectedCategory] =
    useState<Category | null>(null);

  const [menuId, setMenuId] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  const [menuLoading, setMenuLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<FoodItem[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [selectedFoodItem, setSelectedFoodItem] =
    useState<FoodItem | null>(null);

  const requestId = useRef(0);

  const supportsRatings =
    areaName === "Main Canteen" ||
    areaName === "Night Canteen";

  useEffect(() => {
    let cancelled = false;

    async function loadMenu() {
      setMenuLoading(true);
      setError("");
      setMenuId(null);
      setPublished(false);
      setSelectedCategory(null);
      setItems([]);
      setLastUpdated(null);
      setLoading(false);

      const today = new Date();
      const date = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
      ].join("-");

      const { data, error: menuError } = await supabase
        .from("daily_menus")
        .select("id")
        .eq("area_id", areaId)
        .eq("menu_date", date)
        .eq("status", "published")
        .maybeSingle();

      if (cancelled) return;

      if (menuError) {
        setError("Could not load today's menu. Please try again.");
        setMenuLoading(false);
        return;
      }

      if (!data) {
        setPublished(false);
        setMenuLoading(false);
        return;
      }

      setMenuId(data.id);
      setPublished(true);
      setMenuLoading(false);
    }

    loadMenu();

    return () => {
      cancelled = true;
      requestId.current += 1;
    };
  }, [areaId]);

  async function loadCategory(category: Category) {
    const currentRequest = ++requestId.current;

    setSelectedCategory(category);
    setItems([]);
    setLastUpdated(null);
    setError("");

    if (!menuId) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const { data: placements, error: placementError } =
        await supabase
          .from("food_item_placements")
          .select("food_item_id")
          .eq("area_id", areaId)
          .eq("meal_category", category);

      if (currentRequest !== requestId.current) return;

      if (placementError) {
        throw placementError;
      }

      const placementIds = (placements || []).map(
        (placement) => placement.food_item_id
      );

      if (placementIds.length === 0) {
        setLoading(false);
        return;
      }

      const { data: availability, error: availabilityError } =
        await supabase
          .from("daily_availability")
          .select("food_item_id, status, updated_at")
          .eq("menu_id", menuId);

      if (currentRequest !== requestId.current) return;

      if (availabilityError) {
        throw availabilityError;
      }

      const relevantAvailability = (availability || []).filter(
        (entry) => placementIds.includes(entry.food_item_id)
      );

      const timestamps = relevantAvailability
        .map((entry) => entry.updated_at)
        .filter(Boolean)
        .sort();

      setLastUpdated(
        timestamps.length > 0
          ? timestamps[timestamps.length - 1]
          : null
      );

      const availableIds = relevantAvailability
        .filter((entry) => entry.status === "available")
        .map((entry) => entry.food_item_id);

      if (availableIds.length === 0) {
        setItems([]);
        setLoading(false);
        return;
      }

      const { data: foodItems, error: foodError } = await supabase
        .from("food_items")
        .select("id, name, price")
        .in("id", availableIds);

      if (currentRequest !== requestId.current) return;

      if (foodError) {
        throw foodError;
      }

      setItems(
        ((foodItems || []) as FoodItem[]).sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      );
    } catch (err) {
      console.error("Student menu loading error:", err);

      if (currentRequest === requestId.current) {
        setError("Could not load food items. Please try again.");
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }

  function goBackToCategories() {
    requestId.current += 1;
    setSelectedCategory(null);
    setItems([]);
    setLastUpdated(null);
    setError("");
    setLoading(false);
  }

  return (
    <main className="min-h-screen bg-[#f8f8f3] p-6 text-gray-900">
      <div className="mx-auto max-w-5xl">
        <a
          href="/"
          className="text-sm text-gray-500 transition hover:text-green-700"
        >
          ← Back to Home
        </a>

        <header className="mt-8">
          <p className="text-sm font-semibold tracking-widest text-green-700">
            MESSMATE / {areaName.toUpperCase()}
          </p>

          <h1 className="mt-2 text-4xl font-bold">
            {areaName}
          </h1>

          <p className="mt-2 text-gray-500">
            Check what's available today.
          </p>
        </header>

        {menuLoading ? (
          <div className="mt-10 rounded-2xl border border-gray-200 bg-white p-8 text-center">
            <p className="text-gray-500">
              Checking today's menu...
            </p>
          </div>
        ) : error && !published ? (
          <div className="mt-8 rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
            {error}
          </div>
        ) : !selectedCategory ? (
          <section className="mt-10">
            {!published && (
              <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <h2 className="font-semibold text-amber-900">
                  Today's menu hasn't been published yet
                </h2>
                <p className="mt-1 text-sm text-amber-800">
                  The {areaName} menu will appear here once an admin publishes it.
                </p>
              </div>
            )}

            <h2 className="mb-2 text-2xl font-bold">
              Choose a meal
            </h2>

            <p className="mb-6 text-sm text-gray-500">
              Select a category to check available food.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => loadCategory(category)}
                  className="rounded-2xl border border-gray-200 bg-white p-7 text-left transition hover:border-green-600 hover:shadow-sm"
                >
                  <h3 className="text-xl font-bold">
                    {category}
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    View available {category.toLowerCase()} items
                  </p>

                  <p className="mt-5 text-sm font-semibold text-green-700">
                    Explore →
                  </p>
                </button>
              ))}
            </div>
          </section>
        ) : !published ? (
          <section className="mt-10">
            <button
              onClick={goBackToCategories}
              className="mb-6 text-sm font-medium text-green-700 hover:underline"
            >
              ← Back to meal categories
            </button>

            <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
              <h2 className="text-xl font-bold">
                {selectedCategory}
              </h2>

              <p className="mt-3 text-gray-500">
                Menu not published yet.
              </p>

              <p className="mt-2 text-sm text-gray-400">
                Today's {areaName} menu will appear here once the admin publishes it.
              </p>
            </div>
          </section>
        ) : (
          <section className="mt-10">
            <button
              onClick={goBackToCategories}
              className="mb-6 text-sm font-medium text-green-700 hover:underline"
            >
              ← Back to meal categories
            </button>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold">
                {selectedCategory}
              </h2>

              <button
                onClick={() => loadCategory(selectedCategory)}
                disabled={loading}
                className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:border-green-600 disabled:opacity-50"
              >
                {loading ? "Refreshing..." : "↻ Refresh"}
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-gray-200 bg-white p-4">
              <p className="text-sm text-gray-500">
                Last updated
              </p>

              <p className="mt-1 font-medium">
                {lastUpdated
                  ? new Date(lastUpdated).toLocaleString()
                  : "Not updated yet"}
              </p>
            </div>

            {error ? (
              <div className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {error}
                <button
                  onClick={() => loadCategory(selectedCategory)}
                  className="ml-2 font-semibold underline"
                >
                  Try again
                </button>
              </div>
            ) : loading ? (
              <p className="mt-8 text-gray-500">
                Loading available food...
              </p>
            ) : items.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-8 text-center">
                <h3 className="text-lg font-bold">
                  No available items right now
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  There are currently no food items marked as available in this category.
                </p>

                <button
                  onClick={() => loadCategory(selectedCategory)}
                  className="mt-5 rounded-lg bg-green-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800"
                >
                  Check again
                </button>
              </div>
            ) : (
              <div className="mt-8">
                <p className="mb-4 text-sm text-gray-500">
                  {items.length} available item(s)
                  {supportsRatings && (
                    <span> · Tap a food item to rate it</span>
                  )}
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  {items.map((item) => (
                    <article
                      key={item.id}
                      onClick={() => {
                        if (supportsRatings) {
                          setSelectedFoodItem(item);
                        }
                      }}
                      onKeyDown={(event) => {
                        if (
                          supportsRatings &&
                          (event.key === "Enter" || event.key === " ")
                        ) {
                          event.preventDefault();
                          setSelectedFoodItem(item);
                        }
                      }}
                      role={supportsRatings ? "button" : undefined}
                      tabIndex={supportsRatings ? 0 : undefined}
                      className={`rounded-xl border border-gray-200 bg-white p-5 transition hover:border-green-300 ${
                        supportsRatings
                          ? "cursor-pointer hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-green-600"
                          : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <h3 className="font-semibold">
                          {item.name}
                        </h3>

                        <div className="flex shrink-0 items-center gap-2">
                          {item.price !== null && item.price !== undefined && (
                            <span className="font-bold text-green-800">
                              ₹{Number(item.price).toFixed(0)}
                            </span>
                          )}

                          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                            Available
                          </span>
                        </div>
                      </div>

                      {supportsRatings && (
                        <p className="mt-3 text-xs font-medium text-green-700">
                          Tap to view and rate →
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {selectedFoodItem && supportsRatings && (
        <FoodRating
          areaId={areaId}
          foodItemId={selectedFoodItem.id}
          foodItemName={selectedFoodItem.name}
          onClose={() => setSelectedFoodItem(null)}
        />
      )}
    </main>
  );
}
