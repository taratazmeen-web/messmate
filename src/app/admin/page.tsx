
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import FoodRatingInsights from "./FoodRatingInsights";

type Area = "Mess" | "Main Canteen" | "Night Canteen";
type Category = "Breakfast" | "Lunch" | "Snacks" | "Dinner";
type Status = "available" | "unavailable";

type FoodItem = {
  id: string;
  name: string;
  status: Status;
};

const areas: Area[] = ["Mess", "Main Canteen", "Night Canteen"];

const categories: Record<Area, Category[]> = {
  Mess: ["Breakfast", "Lunch", "Snacks", "Dinner"],
  "Main Canteen": ["Breakfast", "Lunch", "Snacks", "Dinner"],
  "Night Canteen": ["Snacks", "Dinner"],
};

const adminThoughts = [
  {
    title: "Good food. Better days.",
    message:
      "Every meal matters. Every little update makes someone's day easier.",
  },
  {
    title: "Today's special ingredient? Care.",
    message:
      "Behind every good meal is someone making things happen.",
  },
  {
    title: "Keep the campus hungry for good things!",
    message:
      "Fresh updates, happy students, and one less unanswered food question.",
  },
  {
    title: "Small updates. Big difference.",
    message:
      "A simple availability update can save someone an unnecessary walk.",
  },
  {
    title: "Serving more than just food.",
    message:
      "You're helping make campus life a little easier, one meal at a time.",
  },
  {
    title: "Good things are cooking!",
    message:
      "A little effort behind the scenes makes campus life better for everyone.",
  },
];

function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getAreaId(area: Area) {
  if (area === "Mess") return "mess";
  if (area === "Main Canteen") return "main_canteen";
  return "night_canteen";
}

function getCatalogueArea(area: Area) {
  return area === "Mess" ? "mess" : "canteen";
}

export default function AdminPage() {
  const router = useRouter();

  const [activeArea, setActiveArea] = useState<Area | null>(null);
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);

  const [items, setItems] = useState<FoodItem[]>([]);
  const [newItem, setNewItem] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const [loading, setLoading] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyItem, setBusyItem] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [menuId, setMenuId] = useState<string | null>(null);
  const [published, setPublished] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteError, setInviteError] = useState("");

  const [thought, setThought] = useState(adminThoughts[0]);

  useEffect(() => {
    const today = new Date();
    const dayNumber = Math.floor(
      Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
      ) / 86400000
    );

    setThought(adminThoughts[dayNumber % adminThoughts.length]);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function checkAccess() {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          router.replace("/admin/login");
          return;
        }

        const { data: admin, error: adminError } = await supabase
          .from("admin_users")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (adminError || !admin) {
          await supabase.auth.signOut();
          router.replace("/admin/login");
          return;
        }

        if (!cancelled) {
          setCheckingAccess(false);
        }
      } catch (err) {
        console.error("Admin access check failed:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not verify admin access."
          );
          setCheckingAccess(false);
        }
      }
    }

    checkAccess();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const ensureMenu = useCallback(async (areaId: string) => {
    const today = getToday();

    const { data: existing, error: findError } = await supabase
      .from("daily_menus")
      .select("*")
      .eq("area_id", areaId)
      .eq("menu_date", today)
      .maybeSingle();

    if (findError) throw findError;

    if (existing) return existing;

    const { data: created, error: createError } = await supabase
      .from("daily_menus")
      .insert({
        area_id: areaId,
        menu_date: today,
        status: "draft",
      })
      .select("*")
      .single();

    if (createError) throw createError;

    return created;
  }, []);

  const loadItems = useCallback(async () => {
    if (!activeArea || !activeCategory) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const areaId = getAreaId(activeArea);
      const catalogueArea = getCatalogueArea(activeArea);

      const menu = await ensureMenu(areaId);

      setMenuId(menu.id);
      setPublished(menu.status === "published");

      const { data: placements, error: placementError } = await supabase
        .from("food_item_placements")
        .select("food_item_id")
        .eq("area_id", areaId)
        .eq("meal_category", activeCategory);

      if (placementError) throw placementError;

      const itemIds = (placements || []).map(
        (placement) => placement.food_item_id
      );

      if (itemIds.length === 0) {
        setItems([]);
        return;
      }

      const { data: foodItems, error: foodError } = await supabase
        .from("food_items")
        .select("id, name")
        .eq("area_id", catalogueArea)
        .in("id", itemIds)
        .order("name");

      if (foodError) throw foodError;

      const { data: availability, error: availabilityError } =
        await supabase
          .from("daily_availability")
          .select("food_item_id, status")
          .eq("menu_id", menu.id)
          .in("food_item_id", itemIds);

      if (availabilityError) throw availabilityError;

      const availabilityMap = new Map(
        (availability || []).map((entry) => [
          entry.food_item_id,
          entry.status,
        ])
      );

      const missingItems = (foodItems || []).filter(
        (item) => !availabilityMap.has(item.id)
      );

      if (missingItems.length > 0) {
        const { error: insertError } = await supabase
          .from("daily_availability")
          .upsert(
            missingItems.map((item) => ({
              menu_id: menu.id,
              food_item_id: item.id,
              status: "unavailable",
            })),
            { onConflict: "menu_id,food_item_id" }
          );

        if (insertError) throw insertError;
      }

      setItems(
        (foodItems || []).map((item) => ({
          id: item.id,
          name: item.name,
          status:
            availabilityMap.get(item.id) === "available"
              ? "available"
              : "unavailable",
        }))
      );
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Could not load food items."
      );
    } finally {
      setLoading(false);
    }
  }, [activeArea, activeCategory, ensureMenu]);

  useEffect(() => {
    if (!checkingAccess && activeArea && activeCategory) {
      loadItems();
    }
  }, [checkingAccess, activeArea, activeCategory, loadItems]);

  async function handleInviteAdmin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const email = inviteEmail.trim();

    if (!email) {
      setInviteError("Please enter an email address.");
      return;
    }

    setInviting(true);
    setInviteError("");
    setInviteMessage("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch("/api/admin/invite", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ email }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not invite this admin.");
      }

      setInviteEmail("");
      setInviteMessage(
        `Invitation sent to ${email}. They can join MessMate using the invitation email.`
      );
    } catch (err) {
      console.error("Admin invitation failed:", err);
      setInviteError(
        err instanceof Error ? err.message : "Could not send invitation."
      );
    } finally {
      setInviting(false);
    }
  }

  async function updateAvailability(itemId: string, status: Status) {
    if (!menuId || !activeArea) return;

    setBusyItem(itemId);
    setError("");
    setMessage("");

    const now = new Date().toISOString();

    const { error: updateError } = await supabase
      .from("daily_availability")
      .upsert(
        {
          menu_id: menuId,
          food_item_id: itemId,
          status,
          updated_at: now,
        },
        { onConflict: "menu_id,food_item_id" }
      );

    if (updateError) {
      setError(updateError.message);
    } else {
      setItems((previous) =>
        previous.map((item) =>
          item.id === itemId ? { ...item, status } : item
        )
      );

      const { error: menuUpdateError } = await supabase
        .from("daily_menus")
        .update({ updated_at: now })
        .eq("id", menuId);

      if (menuUpdateError) {
        setError(menuUpdateError.message);
      } else {
        setMessage("Availability updated.");
      }
    }

    setBusyItem(null);
  }

  async function handleAddItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!activeArea || !activeCategory) return;

    const name = newItem.trim();
    if (!name) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const areaId = getAreaId(activeArea);
      const catalogueArea = getCatalogueArea(activeArea);

      let foodItem: { id: string; name: string } | null = null;

      const { data: existingItem, error: findError } = await supabase
        .from("food_items")
        .select("id, name")
        .eq("area_id", catalogueArea)
        .ilike("name", name)
        .maybeSingle();

      if (findError) throw findError;

      if (existingItem) {
        foodItem = existingItem;
      } else {
        const { data: createdItem, error: createError } = await supabase
          .from("food_items")
          .insert({
            area_id: catalogueArea,
            name,
          })
          .select("id, name")
          .single();

        if (createError) throw createError;

        foodItem = createdItem;
      }

      if (!foodItem) throw new Error("Could not find or create food item.");

      const { error: placementError } = await supabase
        .from("food_item_placements")
        .upsert(
          {
            food_item_id: foodItem.id,
            area_id: areaId,
            meal_category: activeCategory,
          },
          { onConflict: "food_item_id,area_id,meal_category" }
        );

      if (placementError) throw placementError;

      const menu = await ensureMenu(areaId);

      const { data: existingAvailability, error: checkError } =
        await supabase
          .from("daily_availability")
          .select("id")
          .eq("menu_id", menu.id)
          .eq("food_item_id", foodItem.id)
          .maybeSingle();

      if (checkError) throw checkError;

      if (!existingAvailability) {
        const { error: availabilityError } = await supabase
          .from("daily_availability")
          .insert({
            menu_id: menu.id,
            food_item_id: foodItem.id,
            status: "unavailable",
          });

        if (availabilityError) throw availabilityError;
      }

      setNewItem("");
      setMessage("Food item added. Its availability is OFF.");
      await loadItems();
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Could not add the food item."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleEditItem(itemId: string) {
    const name = editingName.trim();

    if (!name) {
      setError("Food name cannot be empty.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    const { error: updateError } = await supabase
      .from("food_items")
      .update({ name })
      .eq("id", itemId);

    if (updateError) {
      setError(updateError.message);
    } else {
      setItems((previous) =>
        previous.map((item) =>
          item.id === itemId ? { ...item, name } : item
        )
      );

      setEditingId(null);
      setEditingName("");
      setMessage("Food item updated in the catalogue.");
    }

    setSaving(false);
  }

  async function handleDeleteItem(item: FoodItem) {
    const warning =
      activeArea === "Mess"
        ? `Delete "${item.name}" from the Mess catalogue?`
        : `Delete "${item.name}" from the shared canteen catalogue? This removes it from both canteens.`;

    if (!window.confirm(warning)) return;

    setError("");
    setMessage("");

    const { error: deleteError } = await supabase
      .from("food_items")
      .delete()
      .eq("id", item.id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setItems((previous) =>
        previous.filter((food) => food.id !== item.id)
      );
      setMessage("Food item deleted.");
    }
  }

  async function handlePublish() {
    if (!menuId || !activeArea) return;

    if (!window.confirm(`Publish today's ${activeArea} menu?`)) return;

    setSaving(true);
    setError("");
    setMessage("");

    const { error: publishError } = await supabase
      .from("daily_menus")
      .update({
        status: "published",
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", menuId);

    if (publishError) {
      setError(publishError.message);
    } else {
      setPublished(true);
      setMessage("Today's menu has been published!");
    }

    setSaving(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/admin/login");
  }

  if (checkingAccess) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f8f3] text-gray-700">
        Checking admin access...
      </main>
    );
  }

  if (error && !activeArea && !checkingAccess) {
    // Access-check errors are shown with a way back to login.
    // Food-management errors are shown inside the selected category.
  }

  return (
    <main className="min-h-screen bg-[#f8f8f3] p-5 text-gray-900 sm:p-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold tracking-widest text-green-700">
              MESSMATE
            </p>
            <h1 className="mt-2 text-3xl font-bold">Admin Dashboard</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage all campus food menus.
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm hover:bg-gray-50"
          >
            Sign out
          </button>
        </header>

        {/* Thought of the day */}
        <section className="relative mt-8 overflow-hidden rounded-3xl border border-green-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="pointer-events-none absolute -right-8 -top-12 h-40 w-40 rounded-full bg-green-50" />
          <div className="pointer-events-none absolute -bottom-16 right-24 h-32 w-32 rounded-full bg-amber-50" />

          <div className="relative">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-50 text-lg">
                ✨
              </span>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-green-700">
                A little thought for today
              </p>
            </div>

            <h2 className="mt-5 max-w-2xl text-2xl font-bold leading-tight text-green-900 sm:text-3xl">
              {thought.title}
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-600 sm:text-base">
              {thought.message}
            </p>

            <div className="mt-6 flex items-center gap-2">
              <span className="h-1 w-8 rounded-full bg-green-700" />
              <span className="h-1 w-2 rounded-full bg-green-200" />
              <span className="h-1 w-2 rounded-full bg-green-200" />
              <p className="ml-2 text-xs font-semibold tracking-wide text-gray-400">
                MESSMATE · MADE FOR OUR CAMPUS
              </p>
            </div>
          </div>
        </section>

        {/* Food rating insights */}
        <FoodRatingInsights />

        {/* Admin invitations */}
        <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-green-700">
              Team access
            </p>
            <h2 className="mt-2 text-xl font-bold">Invite an admin</h2>
            <p className="mt-1 text-sm leading-6 text-gray-500">
              Add another trusted person to help manage MessMate. Every admin
              gets access to all three campus food areas.
            </p>
          </div>

          <form
            onSubmit={handleInviteAdmin}
            className="mt-5 flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="Enter their email address"
              className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-100"
            />

            <button
              type="submit"
              disabled={inviting || !inviteEmail.trim()}
              className="rounded-xl bg-green-700 px-5 py-3 font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {inviting ? "Sending invitation..." : "Invite Admin"}
            </button>
          </form>

          {inviteError && (
            <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {inviteError}
            </p>
          )}

          {inviteMessage && (
            <p className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">
              {inviteMessage}
            </p>
          )}

          <p className="mt-3 text-xs text-gray-400">
            Only existing admins can send invitations. There is no public
            admin signup.
          </p>
        </section>

        {!activeArea ? (
          <section className="mt-10">
            <h2 className="text-xl font-bold">Choose an area</h2>
            <p className="mt-1 text-sm text-gray-500">
              Select the area whose menu you want to manage.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {areas.map((area) => (
                <button
                  key={area}
                  onClick={() => {
                    setActiveArea(area);
                    setActiveCategory(null);
                    setItems([]);
                    setError("");
                    setMessage("");
                  }}
                  className="rounded-2xl border border-gray-200 bg-white p-8 text-left shadow-sm transition hover:-translate-y-1 hover:border-green-600 hover:shadow-md"
                >
                  <span className="text-2xl">
                    {area === "Mess"
                      ? "🍽️"
                      : area === "Main Canteen"
                        ? "🏪"
                        : "🌙"}
                  </span>
                  <h3 className="mt-4 text-lg font-bold">{area}</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Manage menu and availability
                  </p>
                  <p className="mt-5 text-sm font-semibold text-green-700">
                    Open area →
                  </p>
                </button>
              ))}
            </div>
          </section>
        ) : !activeCategory ? (
          <section className="mt-10">
            <button
              onClick={() => setActiveArea(null)}
              className="text-sm font-semibold text-green-700 hover:underline"
            >
              ← All areas
            </button>

            <h2 className="mt-5 text-2xl font-bold">{activeArea}</h2>
            <p className="mt-1 text-sm text-gray-500">
              Choose a meal category.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {categories[activeArea].map((category) => (
                <button
                  key={category}
                  onClick={() => {
                    setActiveCategory(category);
                    setError("");
                    setMessage("");
                  }}
                  className="rounded-2xl border border-gray-200 bg-white p-6 text-left shadow-sm transition hover:border-green-600 hover:shadow-md"
                >
                  <h3 className="text-lg font-bold">{category}</h3>
                  <p className="mt-2 text-sm text-gray-500">
                    View and manage {category.toLowerCase()} items
                  </p>
                  <p className="mt-4 text-sm font-semibold text-green-700">
                    Open category →
                  </p>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <button
              onClick={() => {
                setActiveCategory(null);
                setItems([]);
                setError("");
                setMessage("");
              }}
              className="text-sm font-semibold text-green-700 hover:underline"
            >
              ← {activeArea} categories
            </button>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">{activeCategory}</h2>
                <p className="mt-1 text-sm text-gray-500">
                  {activeArea} · Today's availability
                </p>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  published
                    ? "bg-green-100 text-green-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {published ? "Published" : "Draft"}
              </span>
            </div>

            {error && (
              <div className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {message && (
              <div className="mt-5 rounded-xl bg-green-50 p-3 text-sm text-green-800">
                {message}
              </div>
            )}

            <form
              onSubmit={handleAddItem}
              className="mt-6 flex flex-col gap-3 sm:flex-row"
            >
              <input
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                placeholder="Enter a food item"
                className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-green-700"
              />

              <button
                type="submit"
                disabled={saving || !newItem.trim()}
                className="rounded-xl bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
              >
                {saving ? "Saving..." : "+ Add Food"}
              </button>
            </form>

            <div className="mt-7 flex items-center justify-between">
              <h3 className="font-bold">Food items</h3>
              <span className="text-sm text-gray-500">
                {items.length} items
              </span>
            </div>

            {loading ? (
              <p className="py-10 text-center text-sm text-gray-500">
                Loading food items...
              </p>
            ) : items.length === 0 ? (
              <p className="py-10 text-center text-sm text-gray-500">
                No food items assigned to this category.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-gray-100">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-0 flex-1">
                      {editingId === item.id ? (
                        <input
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-green-700"
                        />
                      ) : (
                        <p className="font-medium">{item.name}</p>
                      )}

                      <p
                        className={`mt-1 text-xs font-semibold ${
                          item.status === "available"
                            ? "text-green-700"
                            : "text-gray-500"
                        }`}
                      >
                        {item.status === "available"
                          ? "Available"
                          : "Unavailable"}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {editingId === item.id ? (
                        <>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleEditItem(item.id)}
                            className="text-sm font-semibold text-green-700"
                          >
                            Save
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditingName("");
                            }}
                            className="text-sm text-gray-500"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <label className="relative inline-flex cursor-pointer items-center">
                            <input
                              type="checkbox"
                              className="peer sr-only"
                              checked={item.status === "available"}
                              disabled={busyItem === item.id}
                              onChange={(e) =>
                                updateAvailability(
                                  item.id,
                                  e.target.checked
                                    ? "available"
                                    : "unavailable"
                                )
                              }
                            />

                            <div className="h-6 w-11 rounded-full bg-gray-300 transition-colors peer-checked:bg-green-700 peer-focus:ring-2 peer-focus:ring-green-300 after:absolute after:left-[3px] after:top-[3px] after:h-[18px] after:w-[18px] after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
                          </label>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(item.id);
                              setEditingName(item.name);
                            }}
                            className="text-sm font-medium text-blue-700 hover:underline"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item)}
                            className="text-sm font-medium text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-7 border-t border-gray-100 pt-6">
              <button
                type="button"
                onClick={handlePublish}
                disabled={saving || loading || !menuId}
                className="w-full rounded-xl bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
              >
                {saving
                  ? "Please wait..."
                  : published
                    ? "Publish Updates"
                    : "Publish Today's Menu"}
              </button>

              <p className="mt-2 text-center text-xs text-gray-500">
                Publishing makes this area's menu visible to students.
              </p>
            </div>
          </section>
        )}

        <a
          href="/"
          className="mt-8 inline-block text-sm text-gray-500 hover:text-green-700"
        >
          ← Back to Home
        </a>
      </div>
    </main>
  );
}
