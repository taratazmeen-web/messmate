
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Props = {
  areaId: string;
  foodItemId: string;
  foodItemName: string;
  onClose: () => void;
};

type RatingSummary = {
  food_item_id: string;
  average_rating: number;
  total_ratings: number;
};

export default function FoodRating({
  areaId,
  foodItemId,
  foodItemName,
  onClose,
}: Props) {
  const [average, setAverage] = useState<number | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedRating, setSelectedRating] = useState(0);
  const [alreadyRated, setAlreadyRated] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const storageKey = `messmate-rating-${areaId}-${foodItemId}`;

  useEffect(() => {
    let cancelled = false;

    async function loadRating() {
      setLoading(true);

      const previousRating = localStorage.getItem(storageKey);

      if (previousRating) {
        setAlreadyRated(true);
        setSelectedRating(Number(previousRating));
      }

      const { data, error: summaryError } = await supabase.rpc(
        "get_food_rating_summaries",
        {
          p_area_id: areaId,
          p_food_item_ids: [foodItemId],
        }
      );

      if (cancelled) return;

      if (summaryError) {
        setError("Could not load ratings. Please try again.");
      } else {
        const summary = (data as RatingSummary[] | null)?.[0];

        setAverage(
          summary ? Number(summary.average_rating) : null
        );

        setTotal(summary ? Number(summary.total_ratings) : 0);
      }

      setLoading(false);
    }

    loadRating();

    return () => {
      cancelled = true;
    };
  }, [areaId, foodItemId, storageKey]);

  async function submitRating(rating: number) {
    if (alreadyRated || submitting) return;

    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      let voterId = localStorage.getItem("messmate-voter-id");

      if (!voterId) {
        voterId = crypto.randomUUID();
        localStorage.setItem("messmate-voter-id", voterId);
      }

      const { error: insertError } = await supabase
        .from("food_ratings")
        .insert({
          area_id: areaId,
          food_item_id: foodItemId,
          voter_id: voterId,
          rating,
        });

      if (insertError) {
        if (insertError.code === "23505") {
          setAlreadyRated(true);
          setSelectedRating(rating);
          localStorage.setItem(storageKey, String(rating));
          setMessage("You've already rated this food.");
        } else {
          throw insertError;
        }
      } else {
        localStorage.setItem(storageKey, String(rating));
        setAlreadyRated(true);
        setSelectedRating(rating);
        setMessage("Thank you! Your rating has been submitted.");

        setAverage((previous) => {
          if (previous === null || total === 0) {
            return rating;
          }

          return Number(
            ((previous * total + rating) / (total + 1)).toFixed(1)
          );
        });

        setTotal((previous) => previous + 1);
      }
    } catch (err) {
      console.error("Rating submission error:", err);
      setError("Could not submit your rating. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="food-rating-title"
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-widest text-green-700">
              MESSMATE / FOOD RATING
            </p>

            <h2
              id="food-rating-title"
              className="mt-2 text-2xl font-bold text-gray-900"
            >
              {foodItemName}
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label="Close rating"
            className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
          >
            ✕
          </button>
        </div>

        <div className="mt-7 rounded-2xl bg-gray-50 p-5 text-center">
          {loading ? (
            <p className="text-sm text-gray-500">
              Loading ratings...
            </p>
          ) : (
            <>
              <p className="text-4xl font-bold text-gray-900">
                {average === null ? "—" : average.toFixed(1)}
              </p>

              <div className="mt-1 text-amber-400">
                {"★".repeat(
                  average === null
                    ? 0
                    : Math.round(average)
                )}
                <span className="text-gray-300">
                  {"★".repeat(
                    average === null
                      ? 5
                      : 5 - Math.round(average)
                  )}
                </span>
              </div>

              <p className="mt-2 text-sm text-gray-500">
                {total} {total === 1 ? "rating" : "ratings"}
              </p>
            </>
          )}
        </div>

        <div className="mt-7 text-center">
          <h3 className="text-lg font-bold text-gray-900">
            How would you rate this food?
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Only rate food you've actually tried.
          </p>

          <div className="mt-5 flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => submitRating(star)}
                disabled={alreadyRated || submitting || loading}
                aria-label={`Rate ${star} out of 5 stars`}
                className={`text-4xl transition hover:scale-110 disabled:cursor-not-allowed ${
                  star <= selectedRating
                    ? "text-amber-400"
                    : "text-gray-300"
                }`}
              >
                ★
              </button>
            ))}
          </div>

          {submitting && (
            <p className="mt-4 text-sm text-gray-500">
              Submitting your rating...
            </p>
          )}

          {message && (
            <p className="mt-4 text-sm font-medium text-green-700">
              {message}
            </p>
          )}

          {alreadyRated && !message && (
            <p className="mt-4 text-sm text-gray-500">
              You've already rated this food.
            </p>
          )}

          {error && (
            <p className="mt-4 text-sm text-red-600">
              {error}
            </p>
          )}
        </div>

        <button
          onClick={onClose}
          className="mt-7 w-full rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
        >
          Close
        </button>
      </section>
    </div>
  );
}
