import { Star } from "lucide-react";

// Five 18px stars, the first `rating` filled in the brand gold.
export function Stars({ rating }) {
  return (
    <span className="inline-flex gap-[1.5px]" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`size-[18px] ${n <= rating ? "fill-[#d39a3c] text-[#d39a3c]" : "fill-[#dadde2] text-[#dadde2]"}`}
          strokeWidth={1.5}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}
