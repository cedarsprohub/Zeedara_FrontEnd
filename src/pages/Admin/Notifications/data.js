import { FlaskConical, LifeBuoy, RotateCcw, Scissors, ShoppingCart, Star } from "lucide-react";
import { relativeTime } from "../Customers/data";

// Icon + tint per inbox kind (the design's cart / test-tube tiles).
export const TYPE_META = {
  order: { label: "Orders", icon: ShoppingCart },
  consultation: { label: "Clinic bookings", icon: FlaskConical },
  custom_wig: { label: "Custom wigs", icon: Scissors },
  support: { label: "Support", icon: LifeBuoy },
  return: { label: "Returns", icon: RotateCcw },
  review: { label: "Reviews", icon: Star },
};

const HOUR = 60 * 60 * 1000;

// "Just now", "3h ago", then the day-level wording ("Yesterday", "2 days ago").
export function whenLabel(value) {
  const age = Date.now() - new Date(value).getTime();
  if (age < HOUR) return age < 60 * 1000 ? "Just now" : `${Math.floor(age / 60000)}m ago`;
  if (age < 24 * HOUR) return `${Math.floor(age / HOUR)}h ago`;
  return relativeTime(value);
}

export const PAGE_SIZE = 20;
