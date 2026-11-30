"use client";

import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { submitReview } from "@/app/actions/reviews";

export function ReviewForm({ productId }: { productId: string }) {
  const [rating, setRating] = useState(5);
  const [state, action, pending] = useActionState(submitReview, { error: "" });
  return (
    <form action={action} className="space-y-3">
      <p className="text-sm font-semibold">Write a review</p>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)}>
            <Star className={`h-6 w-6 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
          </button>
        ))}
      </div>
      <textarea name="comment" required minLength={5} maxLength={1000} rows={3} placeholder="What did you like or dislike?" className="input" />
      {state.error && <p className="text-sm text-rose-600">{state.error}</p>}
      <button disabled={pending} className="btn-primary w-full">{pending ? "Posting…" : "Post review"}</button>
    </form>
  );
}
