
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Category = "Breakfast" | "Lunch" | "Snacks" | "Dinner";

type FoodItem = {
  id: string;
  name: string;
};

const categories: Category[] = [
  "Breakfast",
  "Lunch",
  "Snacks",
  "Dinner",
];

export default function MessPage() {
  const [selectedCategory, setSelectedCategory] =
    useState<Category | null>(null);

  const [items, setItems] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadMenu() {
      setMenuLoading(true);
      setError("");

      const today = new Date();
      const date = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
      ].join("-");

      const { data, error: menuError } = await supabase
        .from("daily_menus")
        .select("id")
        .eq("area_id", "mess")
        .eq("menu_date", date)
        .eq("status", "published")
        .maybeSingle();

      if (menuError) {
        setError(menuError.message);
        setMenuLoading(false);
        return;
      }

      if (!data) {
        setPublished(false);
        setMenuId(null);
        setMenuLoading(false);
        return;
      }

      setMenuId(data.id);
      setPublished(true);
      setMenuLoading(false);
    }

    loadMenu();
  }, []);

  async function loadCategory(category: Category) {
    if (!menuId) return;

    setSelectedCategory(category);
    setLoading(true);
    setError("");
    setItems([]);
    setLastUpdated(null);

    // Find food items placed in this meal category.
    const { data: placements, error: placementError } =
      await supabase
        .from("food_item_placements")
        .select("food_item_id")
        .eq("area_id", "mess")
        .eq("meal_category", category);

    if (placementError) {
      setError(placementError.message);
      setLoading(false);
      return;
    }

    const placementIds = (placements || []).map(
      (placement) => placement.food_item_id
    );

    if (placementIds.length === 0) {
      setLoading(false);
      return;
    }

    // Fetch today's availability.
    const { data: availability, error: availabilityError } =
      await supabase
        .from("daily_availability")
        .select("food_item_id, status, updated_at")
        .eq("menu_id", menuId);

    if (availabilityError) {
      setError(availabilityError.message);
      setLoading(false);
      return;
    }

    const relevantAvailability = (availability || []).filter(
      (entry) => placementIds.includes(entry.food_item_id)
    );

    // Keep only items marked Available.
    const availableIds = relevantAvailability
      .filter((entry) => entry.status === "available")
      .map((entry) => entry.food_item_id);

    const timestamps = relevantAvailability
      .map((entry) => entry.updated_at)
      .filter(Boolean)
      .sort();

    setLastUpdated(
      timestamps.length > 0
        ? timestamps[timestamps.length - 1]
        : null
    );

    if (availableIds.length === 0) {
      setLoading(false);
      return;
    }

    // Fetch names of available food items.
    const { data: foodItems, error: foodError } = await supabase
      .from("food_items")
      .select("id, name")
      .in("id", availableIds);

    if (foodError) {
      setError(foodError.message);
      setLoading(false);
      return;
    }

    setItems(
      (foodItems || []).sort((a, b) =>
        a.name.localeCompare(b.name)
      )
    );

    setLoading(false);
  }

  return (
    <main className="min-h-screen bg-[#f8f8f3] p-6 text-gray-900">
      <div className="mx-auto max-w-5xl">

        <a
          href="/"
          className="text-sm text-gray-500 hover:text-green-700"
        >
          ← Back to Home
        </a>

        <header className="mt-8">
          <p className="text-sm font-semibold tracking-widest text-green-700">
            MESSMATE / MESS
          </p>

          <h1 className="mt-2 text-4xl font-bold">
            Mess Menu
          </h1>

          <p className="mt-2 text-gray-500">
            Find out what's being served today.
          </p>
        </header>


        {menuLoading ? (
          <p className="mt-8 text-gray-500">
            Checking today's menu...
          </p>
        ) : error && !published ? (
          <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        ) : !published ? (
          <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-8 text-center">
            <h2 className="text-xl font-bold">
              Menu not published yet
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Today's Mess menu will appear here once the admin publishes it.
            </p>
          </div>
        ) : (
          <>
            {!selectedCategory ? (
              <section className="mt-10">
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
                    </button>
                  ))}
                </div>
              </section>
            ) : (
              <section className="mt-10">
                <button
                  onClick={() => {
                    setSelectedCategory(null);
                    setItems([]);
                    setError("");
                  }}
                  className="mb-6 text-sm font-medium text-green-700 hover:underline"
                >
                  ← Back to meal categories
                </button>

                <h2 className="text-2xl font-bold">
                  {selectedCategory}
                </h2>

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
                  <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                    {error}
                  </p>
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
                  </div>
                ) : (
                  <div className="mt-8">
                    <p className="mb-4 text-sm text-gray-500">
                      {items.length} available item(s)
                    </p>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {items.map((item) => (
                        <article
                          key={item.id}
                          className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5"
                        >
                          <h3 className="font-semibold">
                            {item.name}
                          </h3>

                          <span className="shrink-0 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                            Available
                          </span>
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
